import { expect } from "chai";
import pkg from "hardhat";
const { ethers } = pkg;

import pkgHelpers from "@nomicfoundation/hardhat-network-helpers";
const { time } = pkgHelpers;

import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";

describe("VaultX Presale Full Logic", function () {
  let presale, token, owner, buyer, dex, cex, staking, team, ecosystem, rewards, airdrop;
  // v5'te BigNumber kullanımı daha güvenlidir
  const RATE = ethers.BigNumber.from("1000"); 

  beforeEach(async function () {
    // 1. Hesapları Al
    [owner, buyer, dex, cex, staking, team, ecosystem, rewards, airdrop] = await ethers.getSigners();

    // 2. Token Dağıtımı
    const Token = await ethers.getContractFactory("contracts/VaultXToken.sol:VaultXToken");
    token = await Token.deploy(
      owner.address, dex.address, cex.address, staking.address, 
      team.address, ecosystem.address, rewards.address, airdrop.address
    );
    // v5 Düzeltmesi: waitForDeployment -> deployed
    await token.deployed();

    // 3. Presale Dağıtımı
    const Presale = await ethers.getContractFactory("VaultXPresale");
    presale = await Presale.deploy();
    await presale.deployed();

    // 4. Initialize
    // v5 Düzeltmesi: getAddress() -> .address | parseEther -> utils.parseEther
    await presale.initialize(
      token.address,
      ethers.utils.parseEther("0.1"),   
      ethers.utils.parseEther("10"),    
      ethers.utils.parseEther("1"),     
      3600 * 24 * 30,             
      3600 * 24 * 365             
    );

    // 5. Tokenları Presale'e Aktar
    await token.transfer(presale.address, ethers.utils.parseUnits("1000000", 18));
  });

  it("Should allow user to buy tokens in a Public Round", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    
    await time.increaseTo(now + 20);

    const depositAmount = ethers.utils.parseEther("1");
    await expect(presale.connect(buyer).deposit([], { value: depositAmount }))
      .to.emit(presale, "TokensPurchased");

    const buyerData = await presale.buyers(buyer.address);
    // v5 Düzeltmesi: BigNumber çarpımı .mul() ile yapılır
    expect(buyerData.vtxAllocated).to.equal(depositAmount.mul(RATE));
  });

  it("Should handle vesting math correctly (Cliff Period)", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);
    await presale.connect(buyer).deposit([], { value: ethers.utils.parseEther("1") });

    const vestingStart = now + 2000;
    await presale.setVestingStart(vestingStart);

    expect(await presale.totalClaimable(buyer.address)).to.equal(0);

    await time.increaseTo(vestingStart + (3600 * 24 * 15)); 
    expect(await presale.totalClaimable(buyer.address)).to.equal(0);

    await time.increaseTo(vestingStart + (3600 * 24 * 31));
    const claimable = await presale.totalClaimable(buyer.address);
    expect(claimable).to.be.gt(0); 
  });

  it("Should allow whitelisted users and block others (Merkle Proof)", async function () {
    const now = await time.latest();
    const whitelistedAddresses = [buyer.address, owner.address];
    const leaves = whitelistedAddresses.map(addr => keccak256(addr));
    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const root = tree.getHexRoot();

    await presale.updateMerkleRoot(root);
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), true); 
    
    await time.increaseTo(now + 20);

    const leaf = keccak256(buyer.address);
    const proof = tree.getHexProof(leaf);
    
    await expect(presale.connect(buyer).deposit(proof, { value: ethers.utils.parseEther("1") }))
      .to.emit(presale, "TokensPurchased");

    await expect(presale.connect(airdrop).deposit([], { value: ethers.utils.parseEther("1") }))
      .to.be.revertedWithCustomError(presale, "NotInWhitelist");
  });

  it("Should allow claiming vested tokens after cliff", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);
    await presale.connect(buyer).deposit([], { value: ethers.utils.parseEther("1") });

    const vestingStart = now + 2000;
    await presale.setVestingStart(vestingStart);
    
    await time.increaseTo(vestingStart + (3600 * 24 * 31));

    const claimable = await presale.totalClaimable(buyer.address);
    
    await expect(presale.connect(buyer).claimVested())
      .to.emit(presale, "VestingClaimed");
      
    const buyerData = await presale.buyers(buyer.address);
    // v5 Düzeltmesi: closeTo kullanımı BigNumber ile
    expect(buyerData.vtxClaimed).to.be.closeTo(claimable, ethers.utils.parseUnits("1", 15));
  });

  it("Should enforce min/max contribution limits", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);

    await expect(presale.connect(buyer).deposit([], { value: ethers.utils.parseEther("0.05") }))
      .to.be.revertedWithCustomError(presale, "BelowMinContribution");
  });

  it("Should handle Softcap Failure and allow refunds", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);

    await presale.connect(buyer).deposit([], { value: ethers.utils.parseEther("0.5") });
    await time.increaseTo(now + 1001);

    const State = { PENDING: 0, ACTIVE: 1, SUCCESS: 2, FAILED: 3 };
    expect(await presale.currentState()).to.equal(State.FAILED);
  });

  it("Should allow refunds if Softcap is not met", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);

    const depositAmount = ethers.utils.parseEther("0.5");
    await presale.connect(buyer).deposit([], { value: depositAmount });

    await time.increaseTo(now + 1001);
    expect(await presale.currentState()).to.equal(3); 

    const balanceBefore = await ethers.provider.getBalance(buyer.address);

    const tx = await presale.connect(buyer).refund();
    const receipt = await tx.wait();
    
    // v5 Düzeltmesi: gasUsed ve effectiveGasPrice çarpımı .mul()
    const gasUsed = receipt.gasUsed.mul(receipt.effectiveGasPrice);

    const balanceAfter = await ethers.provider.getBalance(buyer.address);
    expect(balanceAfter.add(gasUsed)).to.equal(balanceBefore.add(depositAmount));

    await expect(presale.connect(buyer).refund())
      .to.be.revertedWithCustomError(presale, "NothingToWithdraw");
  });

  it("Should allow owner to withdraw funds after SUCCESS", async function () {
    const now = await time.latest();
    await presale.addRound(RATE, now + 10, now + 1000, ethers.utils.parseEther("100"), false);
    await time.increaseTo(now + 20);

    await presale.connect(buyer).deposit([], { value: ethers.utils.parseEther("2") });

    await time.increaseTo(now + 1001);
    expect(await presale.currentState()).to.equal(2); 

    const balanceBefore = await ethers.provider.getBalance(owner.address);
    
    const tx = await presale.withdrawEth();
    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed.mul(receipt.effectiveGasPrice);

    const balanceAfter = await ethers.provider.getBalance(owner.address);
    expect(balanceAfter.add(gasUsed)).to.equal(balanceBefore.add(ethers.utils.parseEther("2")));
  });
});