import { useState, useEffect, useCallback } from 'react';
import { useWeb3React } from '@web3-react/core';
import { ethers } from 'ethers';
import PRESALE_ABI from '../abis/PresaleVault.json'; // ABI dosyanı buraya koymalısın

const ADDR_MAP = {
  11155111: import.meta.env.VITE_PRESALE_ADDRESS_LOCAL,
  97: import.meta.env.VITE_PRESALE_ADDRESS_LOCAL,
};

export const usePresale = () => {
  const { chainId, account, library, active } = useWeb3React();

  // Aktif ağın adresini al, desteklenmiyorsa Sepolia'yı fallback (varsayılan) yap
  const PRESALE_ADDRESS = ADDR_MAP[chainId] || ADDR_MAP[11155111];

  const [data, setData] = useState({
    totalRaised: '0',
    hardcap: '100',
    userTokens: '0',
    isWhitelisted: false,
    loading: true
  });

  const fetchContractData = useCallback(async () => {
    if (!active || !library) return;
    try {
      const contract = new ethers.Contract(PRESALE_ADDRESS, PRESALE_ABI, library.getSigner());
      
      // Kontratındaki fonksiyon isimlerine göre burayı güncelle
      const raised = await contract.totalRaised();
      const cap = await contract.hardcap();
      
      let userSt = '0';
      if (account) {
        userSt = await contract.purchasedTokens(account);
      }

      setData({
        totalRaised: ethers.utils.formatEther(raised),
        hardcap: ethers.utils.formatEther(cap),
        userTokens: ethers.utils.formatEther(userSt),
        loading: false
      });
    } catch (err) {
      console.error("Fetch error:", err);
      setData(prev => ({ ...prev, loading: false }));
    }
  }, [account, library, active]);

  useEffect(() => {
    fetchContractData();
    const interval = setInterval(fetchContractData, 15000); // 15 saniyede bir güncelle
    return () => clearInterval(interval);
  }, [fetchContractData]);

  return { ...data, refresh: fetchContractData };
};