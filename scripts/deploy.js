import pkg from "hardhat";
const { ethers } = pkg;

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);

  // 1. Token Dağıtımı (Argümanları kendi kontratına göre kontrol et)
  const Token = await ethers.getContractFactory("contracts/VaultXToken.sol:VaultXToken");
  const token = await Token.deploy(
    deployer.address, // owner
    deployer.address, // dex
    deployer.address, // cex
    deployer.address, // staking
    deployer.address, // team
    deployer.address, // ecosystem
    deployer.address, // rewards
    deployer.address  // airdrop
  );
  // v5 Düzeltmesi: waitForDeployment -> deployed
  await token.deployed();
  console.log("VaultXToken deployed to:", token.address);

  // 2. Presale Dağıtımı
  const Presale = await ethers.getContractFactory("VaultXPresale");
  const presale = await Presale.deploy();
  await presale.deployed();
  console.log("VaultXPresale deployed to:", presale.address);

  // 3. Initialize (Testlerdeki parametrelerin aynısı)
  const tx = await presale.initialize(
    token.address,
    ethers.utils.parseEther("0.1"),   // minContribution
    ethers.utils.parseEther("10"),    // maxContribution
    ethers.utils.parseEther("1"),     // softCap
    3600 * 24 * 30,             // cliff
    3600 * 24 * 365             // vesting
  );
  await tx.wait();
  console.log("Presale initialized!");

  // 4. Token Transferi (Satış için presale kontratına bakiye yükle)
  const transferTx = await token.transfer(presale.address, ethers.utils.parseUnits("1000000", 18));
  await transferTx.wait();
  console.log("1,000,000 tokens transferred to Presale contract.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });