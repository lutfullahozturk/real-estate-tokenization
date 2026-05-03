const { expect } = require("chai");
const { ethers, network } = require("hardhat");

describe("VaultXStaking Integration Tests", function () {
  let Staking, staking, Token, token, owner, addr1, treasury;
  const STAKE_AMOUNT = ethers.utils.parseEther("1000");
  const PERIOD_30 = 30 * 24 * 60 * 60; // 30 gün

  beforeEach(async function () {
    [owner, addr1, treasury] = await ethers.getSigners();

    // 1. Tokenı Deploy Et
    Token = await ethers.getContractFactory("VaultXToken"); // Token kontrat isminiz neyse
    token = await Token.deploy();
    
    // 2. Staking Kontratını Deploy Et
    Staking = await ethers.getContractFactory("VaultXStaking");
    staking = await Staking.deploy(token.address, treasury.address);

    // 3. Test kullanıcısına token ver ve onay (approve) al
    await token.transfer(addr1.address, STAKE_AMOUNT.mul(2));
    await token.connect(addr1).approve(staking.address, STAKE_AMOUNT.mul(2));
  });

  it("Gereksinim: Erken çıkışta %10 ceza hazineye gitmeli", async function () {
    await staking.connect(addr1).stake(STAKE_AMOUNT, PERIOD_30);
    
    const treasuryInitialBalance = await token.balanceOf(treasury.address);
    
    // Vade dolmadan (hemen) çıkış yap
    await staking.connect(addr1).unstake(0);

    const penalty = STAKE_AMOUNT.mul(10).div(100); // %10
    const treasuryFinalBalance = await token.balanceOf(treasury.address);
    
    expect(treasuryFinalBalance.sub(treasuryInitialBalance)).to.equal(penalty);
    console.log("Ceza başarıyla hazineye iletildi.");
  });

  it("Gereksinim: Blok bazlı ödül birikimi (Reward Accrual)", async function () {
    await staking.connect(addr1).stake(STAKE_AMOUNT, PERIOD_30);
    
    // 12 blok ileri sar (Görevde 12 blokta bir polling istenmişti)
    for (let i = 0; i < 12; i++) {
      await network.provider.send("evm_mine");
    }

    const pending = await staking.calculatePendingRewards(addr1.address, 0);
    expect(pending).to.be.gt(0);
    console.log("12 blok sonra biriken ödül:", ethers.utils.formatEther(pending));
  });
});