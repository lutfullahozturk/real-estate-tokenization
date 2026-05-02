import { useState, useEffect, Fragment } from 'react';
import { ethers } from 'ethers';
import { useWeb3React } from '@web3-react/core';
import { Grid, Stack, Typography, Card, CardContent, Button, TextField, InputAdornment, Box, LinearProgress, Chip } from '@mui/material';
// ABI dosyanın yolu (Hardhat'ten gelen JSON)
import PRESALE_ABI from '../../../contracts/presale.json';
import Alert from '../../ui/Alert';
import moment from 'moment';

// .env'den gelen adresler
const ADDR_MAP = {
  11155111: import.meta.env.VITE_PRESALE_ADDRESS_LOCAL,
  97: import.meta.env.VITE_PRESALE_ADDRESS_LOCAL,
  31337: import.meta.env.VITE_PRESALE_ADDRESS_LOCAL
};

const StatRow = ({ label, value, highlight }) => (
  <Stack direction="row" justifyContent="space-between" alignItems="center"
    sx={{ py: 1.5, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
    <Typography sx={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '12px', color: 'var(--muted)' }}>{label}</Typography>
    <Typography sx={{ fontFamily: '"Space Grotesk", sans-serif', fontSize: '12px', color: highlight ? 'var(--cyan)' : '#e8e8f0', fontWeight: highlight ? 600 : 400 }}>{value}</Typography>
  </Stack>
);

const Opened = () => {
  const { account, library, chainId } = useWeb3React();
  const [amount, setAmount] = useState(0.1);
  const [vtxOut, setVtxOut] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    raised: 0,
    hardcap: 0,
    rate: 2000000,
    userPurchased: 0,
    userVested: 0,
    state: 'Inactive'
  });

  // Konsola yazdırıp kontrol edelim (F12'den bak)
  useEffect(() => {
    console.log("Cüzdan ChainID:", chainId);
    console.log("Kullanılan Adres:", ADDR_MAP[chainId] || "Adres Bulunamadı");
  }, [chainId]);

  const PRESALE_ADDRESS = useMemo(() => {
    if (chainId === 31337) return import.meta.env.VITE_PRESALE_ADDRESS_LOCAL;
    if (chainId === 11155111) return import.meta.env.VITE_PRESALE_ADDRESS_SEPOLIA;
    // Hiçbiri değilse local'e zorla (Test aşamasında olduğun için)
    return import.meta.env.VITE_PRESALE_ADDRESS_LOCAL;
  }, [chainId]);

  const getInfo = async () => {
    if (!library || !PRESALE_ADDRESS) return;
    try {
      const provider = library.getSigner();
      const contract = new ethers.Contract(PRESALE_ADDRESS, PRESALE_ABI.abi || PRESALE_ABI, provider);

      // 1. Genel Durum (Raised Amount, Num Buyers vb.)
      const currentStatus = await contract.status();
      const raised = ethers.utils.formatEther(currentStatus.raised_amount);

      // 2. Presale Ayarları (Hardcap, Rates)
      const info = await contract.presale_info();
      const hc = ethers.utils.formatEther(info.hardcap);
      const currentRate = await contract.token_rate(); // Aktif turdaki rate

      // 3. Kullanıcı Bilgisi (Cüzdan bağlıysa)
      let userTokens = "0";
      let userInvestment = "0";
      if (account) {
        const buyerData = await contract.buyers(account);
        userInvestment = ethers.utils.formatEther(buyerData.base); // Yatırılan ETH/BNB
        userTokens = ethers.utils.formatEther(buyerData.sale); // Kazanılan VTX
      }

      // 4. State Map (Kontratındaki presaleStatus() çıktısına göre)
      const stateCode = await contract.presaleStatus();
      const stateMap = {
        1: 'Public Active',
        2: 'Paused',
        3: 'Soft-Cap Active',
        4: 'Success',
        5: 'Failed'
      };

      setStats({
        raised: parseFloat(raised),
        hardcap: parseFloat(hc),
        rate: parseInt(currentRate),
        userPurchased: parseFloat(userTokens),
        userInvestment: parseFloat(userInvestment),
        state: stateMap[stateCode] || 'Unknown'
      });
    } catch (err) {
      console.error("ABI Fetch Error:", err);
    }
  };

  useEffect(() => {
    getInfo();
    const interval = setInterval(getInfo, 10000);
    return () => clearInterval(interval);
  }, [account, chainId, library]);

  // VTX Output Hesaplama
  useEffect(() => {
    const v = parseFloat(amount) || 0;
    setVtxOut((v * stats.rate).toLocaleString());
  }, [amount, stats.rate]);

  // Satın Alma Fonksiyonu (deposit)
  const handleBuy = async () => {
    if (!account || !amount) return;
    setLoading(true);
    try {
      const signer = library.getSigner();
      const contract = new ethers.Contract(PRESALE_ADDRESS, PRESALE_ABI, signer);

      // Kontratında 'deposit' fonksiyonu payable ve parametre almıyor (value gönderiliyor)
      const tx = await contract.deposit({
        value: ethers.utils.parseEther(String(amount))
      });

      await tx.wait();
      getInfo(); // Verileri tazele
    } catch (err) {
      console.error("Transaction Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const progressPct = stats.hardcap > 0 ? (stats.raised / stats.hardcap) * 100 : 0;

  return (
    <Card sx={{ background: 'var(--surface)', border: '1px solid rgba(0,212,255,.12)', borderRadius: '16px' }}>
      <CardContent sx={{ p: 4 }}>
        <Stack direction="row" justifyContent="space-between" mb={3}>
          <Typography variant="h5" sx={{ fontFamily: 'Bebas Neue', color: '#E8E8F0' }}>Presale Active</Typography>
          <Chip label="Round 1" sx={{ bgcolor: 'rgba(0,212,255,.1)', color: 'var(--cyan)', fontFamily: 'Fira Code' }} />
        </Stack>

        {/* Progress Bar */}
        <Box sx={{ mb: 4 }}>
          <Stack direction="row" justifyContent="space-between" mb={1}>
            <Typography sx={{ color: 'var(--muted)', fontSize: 12 }}>Raised: {stats.raised} ETH</Typography>
            <Typography sx={{ color: 'var(--cyan)', fontSize: 12, fontWeight: 700 }}>{progressPct.toFixed(2)}%</Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={progressPct}
            sx={{ height: 10, borderRadius: 5, bgcolor: 'rgba(255,255,255,.05)', '& .MuiLinearProgress-bar': { bgcolor: 'var(--cyan)' } }}
          />
        </Box>

        {/* Input Area */}
        <Stack spacing={2} mb={3}>
          <TextField
            label="Amount (ETH)"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            fullWidth
            InputProps={{ endAdornment: <InputAdornment position="end">ETH</InputAdornment> }}
          />
          <TextField
            label="You Receive"
            value={vtxOut}
            fullWidth
            disabled
            InputProps={{ endAdornment: <InputAdornment position="end">VTX</InputAdornment> }}
          />
        </Stack>

        <Button
          fullWidth
          variant="contained"
          size="large"
          onClick={handleBuy}
          disabled={loading}
          sx={{ bgcolor: 'var(--cyan)', color: 'var(--ink)', fontWeight: 700, '&:hover': { bgcolor: 'var(--cyan)', opacity: 0.9 } }}
        >
          {loading ? 'Processing...' : 'Contribute Now'}
        </Button>

        <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,.05)' }} />

        {/* User Statistics / Vesting Preview */}
        <Typography sx={{ fontFamily: 'Bebas Neue', color: '#E8E8F0', mt: 4, mb: 2 }}>
          Your Statistics & Vesting
        </Typography>

        {/* Yatırılan miktar - Süreç devam ederken en önemli bilgi */}
        <StatRow
          label="Total Investment"
          value={`${stats.userInvestment.toFixed(4)} ETH`}
          highlight
        />

        {/* Toplam kazanılan token */}
        <StatRow
          label="Total VTX Allocated"
          value={`${stats.userPurchased.toLocaleString()} VTX`}
          highlight
        />

        <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.03)' }} />

        {/* Task-02 Spesifik: Unlocked & Date */}
        <StatRow
          label="Unlocked Tokens"
          value={stats.state === 'Success' ? `${stats.userPurchased} VTX` : "0 VTX"}
        />

        <StatRow
          label="Next Unlock Date"
          value={stats.state === 'Success' ? "Available Now" : "TGE + 30 Days"}
        />

        {/* Kilit durumu yüzdesel */}
        <StatRow
          label="Vesting Status"
          value={stats.state === 'Success' ? "0% Locked" : "100% Locked"}
        />
      </CardContent>
    </Card>
  );
};

export default Opened;