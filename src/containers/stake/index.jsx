import React, { useState, useEffect, useCallback } from 'react';
import { useWeb3React } from '@web3-react/core';
import { ethers } from 'ethers';
import TokenPools from '../../components/stake/TokenPools';
import StakeSteps from '../../components/stake/StakeSteps';
import HowToStake from '../../components/stake/HowToStake';
import ParticleCanvas from '../../components/ui/ParticleCanvas';
import AccountDetails from '../../components/account/AccountDetails'; // Gereksinim: AccountDetails kullanımı
import PositionsTable from '../../components/stake/PositionsTable'; // Yeni bileşen
import TierSelector from '../../components/stake/TierSelector'; // Yeni bileşen

// Görev: 3 Lock Tier (30, 90, 180 gün)
const APR_DATA = [
  { l: '30-Day Lock', v: '12.5%', c: 'var(--cyan)', multiplier: '1x' },
  { l: '90-Day Lock', v: '24.8%', c: 'var(--violet)', multiplier: '1.5x' },
  { l: '180-Day Lock', v: '48.2%', c: 'var(--green)', multiplier: '2x' }
];

export default function Stake() {
  const { account, library, active } = useWeb3React();
  const [vtxBalance, setVtxBalance] = useState('0');
  const [allowance, setAllowance] = useState(ethers.BigNumber.from(0));
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Verileri Çekme (Balance, Allowance, Positions)
  const fetchData = useCallback(async () => {
    if (!active || !account || !library) return;
    
    try {
      const signer = library.getSigner();
      // Kontrat Instance'larını oluştur (Örn: vtxContract ve stakingContract)
      
      // Örnek bakiye ve izin çekme:
      // const bal = await vtxContract.balanceOf(account);
      // const allow = await vtxContract.allowance(account, STAKING_ADDRESS);
      // setVtxBalance(ethers.utils.formatEther(bal));
      // setAllowance(allow);
      
      setLoading(false);
    } catch (err) {
      console.error("Veri çekme hatası:", err);
    }
  }, [active, account, library]);

  // 2. Onay (Approve) Fonksiyonu
  const handleApprove = async () => {
    try {
      const signer = library.getSigner();
      // const tx = await vtxContract.connect(signer).approve(STAKING_ADDRESS, ethers.constants.MaxUint256);
      // await tx.wait();
      fetchData(); // Güncel izin miktarını tekrar çek
    } catch (err) {
      console.error("Approve hatası:", err);
    }
  };

  // 3. Stake Etme Fonksiyonu
  const handleStake = async (amount, seconds) => {
    try {
      const signer = library.getSigner();
      const amountWei = ethers.utils.parseEther(amount);
      // const tx = await stakingContract.connect(signer).stake(amountWei, seconds);
      // await tx.wait();
      fetchData(); // Pozisyonları güncelle
    } catch (err) {
      console.error("Stake hatası:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ink)' }}>
      <div style={{ maxWidth: 1440, margin: '0 auto', padding: '100px 60px' }}>
        <AccountDetails />

        <div style={{ display: 'flex', gap: 48, marginTop: 40 }}>
          {/* Sol: Pozisyonlar */}
          <div style={{ flex: 1 }}>
             <PositionsTable 
               positions={positions} 
               loading={loading}
               onClaim={(id) => console.log("Claim", id)}
               onUnstake={(id) => console.log("Unstake", id)}
             />
          </div>

          {/* Sağ: Stake Paneli (Props'lar burada geçiliyor) */}
          <div style={{ flex: '0 0 440px' }}>
            <TokenPools 
              ethBalance={vtxBalance} 
              allowance={allowance}
              onApprove={handleApprove}
              onStake={handleStake}
            />
          </div>
        </div>
      </div>
    </div>
  );
}