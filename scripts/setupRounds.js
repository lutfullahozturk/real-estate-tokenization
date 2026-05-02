import hre from "hardhat";

async function main() {
  // En son deploy ettiğin kontrat adresi
  const contractAddress = "0xC2ca2b13F0E5982BC8ccE854C69353388E0940D4";
  const Presale = await hre.ethers.getContractAt("VaultXPresale", contractAddress);

  const now = Math.floor(Date.now() / 1000);
  const oneHour = 3600;
  const oneDay = 86400;

  console.log("--- Satış Aşamaları Kurulumu Başlatıldı ---");

  // 1. ROUND: SEED SALE (En Ucuz - Hemen Başlar)
  // Oran: 1 ETH = 5000 VTX | Limit: 10 ETH | Whitelist: Kapalı
  console.log("1. Round (Seed) ekleniyor...");
  await Presale.addRound(
    5000, 
    now, 
    now + (oneHour * 2), // 2 saat sürer
    hre.ethers.utils.parseEther("10"), 
    false
  );

  // 2. ROUND: PRIVATE SALE (Orta Fiyat - 2 Saat Sonra Başlar)
  // Oran: 1 ETH = 3000 VTX | Limit: 20 ETH | Whitelist: Kapalı
  console.log("2. Round (Private) ekleniyor...");
  await Presale.addRound(
    3000, 
    now + (oneHour * 2) + 1, 
    now + oneDay, // 1 gün sürer
    hre.ethers.utils.parseEther("20"), 
    false
  );

  // 3. ROUND: PUBLIC SALE (En Pahalı - 1 Gün Sonra Başlar)
  // Oran: 1 ETH = 1000 VTX | Limit: 50 ETH | Whitelist: Kapalı
  console.log("3. Round (Public) ekleniyor...");
  await Presale.addRound(
    1000, 
    now + oneDay + 1, 
    now + (oneDay * 7), // 1 hafta sürer
    hre.ethers.utils.parseEther("50"), 
    false
  );

  console.log("------------------------------------------");
  console.log("Tüm aşamalar başarıyla eklendi!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});