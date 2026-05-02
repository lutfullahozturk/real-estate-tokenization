import { useState, useEffect, useCallback, useMemo, act } from 'react';
import { useWeb3React } from '@web3-react/core';
import { ethers } from 'ethers';
import PRESALE_ABI from '../contracts/presale.json';
import { BakeryDiningSharp } from '@mui/icons-material';

export const usePresale = () => {
  const { account, library, active, chainId } = useWeb3React();
  const [ethBalance, setEthBalance] = useState('0'); //
  const [data, setData] = useState({
    totalRaised: '0',
    hardcap: '0',
    purchased: '0',
    userBaseDeposit: '0',
    state: 0,
    rate: 0,
    loading: true
  });

  // Ağ değişimine göre doğru adresi seçelim
  const PRESALE_ADDRESS = useMemo(() => {
    if (chainId === 11155111) return import.meta.env.VITE_PRESALE_ADDRESS_SEPOLIA;
    return import.meta.env.VITE_PRESALE_ADDRESS_LOCAL;
  }, [chainId]);

  const fetchContractData = useCallback(async () => {
    if (!active || !library || !PRESALE_ADDRESS || PRESALE_ADDRESS === "undefined") return;

    try {
      const contract = new ethers.Contract(
        PRESALE_ADDRESS,
        PRESALE_ABI.abi || PRESALE_ABI,
        library
      );

      // fetchContractData içinde bakiyeyi de çekelim
      const balance = await library.getBalance(account);
      const formatted = ethers.utils.formatEther(balance);      
      setEthBalance(formatted);

      // 1. Kontratın Genel Ayarlarını ve Durumunu Çek
      // ABI'nizde 'metrics' fonksiyonu mevcut
      const [config, currentState, contractMetrics] = await Promise.all([
        contract.config(),
        contract.currentState(),
        contract.metrics()
      ]);

      // 2. Aktif Round ve Cap Bilgileri
      let currentHardCap = ethers.utils.formatEther(config.softCap);
      let activeRoundId = 0;
      let activeRate = 0;
      let nextUnlockDate = "Tarih Belirlenmedi";

      try {
        activeRoundId = await contract.getActiveRoundId();
        const roundInfo = await contract.rounds(activeRoundId);

        activeRate = roundInfo.ratePerEth ? roundInfo.ratePerEth.toNumber() : 0;

        // Next Unlock Date Hesaplama (Örn: endTime'dan sonra kilit açılıyorsa)
        if (roundInfo.endTime && roundInfo.endTime.gt(0)) {
          const date = new Date(roundInfo.endTime.toNumber() * 1000);
          nextUnlockDate = date.toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
          });
        }

        currentHardCap = ethers.utils.formatEther(roundInfo.hardCap);

      } catch (e) {
        console.error("Round detayları alınırken hata oluştu:", e);
      }

      // 3. Kullanıcıya Özel Veriler
      let purchased = '0';
      let ethDeposited = '0';
      let claimable = '0'; // Yeni: claim edilebilir miktar

      if (account) {
        const [buyer, claimableWei] = await Promise.all([
          contract.buyers(account),
          contract.totalClaimable(account)
        ]);

        ethDeposited = ethers.utils.formatEther(buyer.ethDeposited);
        purchased = ethers.utils.formatEther(buyer.vtxAllocated);
        claimable = ethers.utils.formatEther(claimableWei);
      }

      const raised = ethers.utils.formatEther(contractMetrics.totalRaisedEth);
      const progress = parseFloat(currentHardCap) > 0
        ? (parseFloat(raised) / parseFloat(currentHardCap)) * 100
        : 0;

      setData({
        totalRaised: raised,
        hardcap: currentHardCap,
        userBaseDeposit: ethDeposited,
        progress: progress.toFixed(2),
        state: currentState,
        purchased: purchased,        // Toplam Satın Alınan
        unlocked: claimable,         // Açılan (Claim edilebilir)
        locked: (parseFloat(purchased) - parseFloat(claimable)).toFixed(2), // Kilitli kalan
        nextUnlock: nextUnlockDate,  // Tarih
        rate: activeRate,
        loading: false,
        chainId: chainId,
        active: active,
      });

    } catch (err) {
      console.error("Metrik Çekme Hatası:", err);
      setData(prev => ({ ...prev, loading: false }));
    }
  }, [account, library, active, PRESALE_ADDRESS]);

  const buyTokens = async (amountInEth) => {
    if (!library || !account || !PRESALE_ADDRESS) return;
    try {
      const signer = library.getSigner();
      const contract = new ethers.Contract(
        PRESALE_ADDRESS,
        PRESALE_ABI.abi || PRESALE_ABI,
        signer
      );

      // usePresale.js içindeki deposit kısmı
      const tx = await contract.deposit([], {
        value: ethers.utils.parseEther(amountInEth)
      });

      await tx.wait();
      fetchContractData();
      return { success: true };
    } catch (err) {
      console.error("Purchase Error:", err);
      return { success: false, error: err };
    }
  };

  const claimTokens = async () => {
    if (!library || !account || !PRESALE_ADDRESS) return;

    // Opsiyonel: Kullanıcının çekilebilir bakiyesi 0 ise işlemi hiç başlatma
    if (parseFloat(data.unlocked) <= 0) {
      console.warn("Çekilebilir tokenınız bulunmuyor.");
      return { success: false, error: "No tokens to claim" };
    }

    try {
      const signer = library.getSigner();
      const contract = new ethers.Contract(PRESALE_ADDRESS, PRESALE_ABI.abi || PRESALE_ABI, signer);

      // İşlem başlatılıyor
      const tx = await contract.claim();
      await tx.wait();

      // İşlem bitince verileri (purchased, unlocked, locked) tekrar çek
      fetchContractData();

      return { success: true };
    } catch (err) {
      console.error("Claim Hatası:", err);
      return { success: false, error: err };
    }
  };

  useEffect(() => {
    fetchContractData();
    const interval = setInterval(fetchContractData, 10000); // 10 saniyede bir güncelle
    return () => clearInterval(interval);
  }, [fetchContractData]);

  return { ...data, ethBalance, buyTokens, refresh: fetchContractData };
};