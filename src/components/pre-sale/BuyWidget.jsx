import React, { useState } from 'react';
import {
  Box,
  Card,
  Typography,
  LinearProgress,
  TextField,
  Button,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  Alert,
  Chip
} from '@mui/material';
import { usePresale } from '../../hooks/usePresale';
import Countdown from 'react-countdown';

const BuyWidget = () => {
  const { totalRaised, hardcap, roundName, buyTokens, loading, state, rate, active, chainId, ethBalance } = usePresale();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('ETH');
  const [txLoading, setTxLoading] = useState(false);
  const [error, setError] = useState(null);

  // Artık sabit 100000 yerine data içindeki rate'i kullanıyoruz
  const estimatedVTX = amount && !isNaN(amount) && rate > 0
    ? (parseFloat(amount) * rate).toLocaleString()
    : '0';

  // İlerleme yüzdesi hesaplama
  const progress = hardcap > 0 ? (Number(totalRaised) / Number(hardcap)) * 100 : 0;

  // Countdown Renderer
  const renderer = ({ days, hours, minutes, seconds, completed }) => {
    if (completed) return <Typography color="error.main">Round Bitti</Typography>;
    return (
      <Typography variant="body2" sx={{ fontFamily: 'Fira Code', fontWeight: 'bold' }}>
        {days}g {hours}s {minutes}dk
      </Typography>
    );
  };

  // Sepolia Network ID: 11155111
  const isWrongNetwork = active && chainId !== 11155111;
  const isInsufficientBalance = active && parseFloat(ethBalance) < parseFloat(amount || 0);
  console.log({active : active, ethBalance: ethBalance, amount: amount})
  // Butonun ne yazacağını belirleyen mantık
  const getButtonText = () => {
    if (!active) return "CONNECT YOUR WALLET";
    if (isWrongNetwork) return "CHANGE NETWORK TO SEPOLIA";
    if (txLoading) return "PROCESSING...";
    if (isInsufficientBalance) return "INSUFFICIENT BALANCE";
    return "BUY NOW";
  };

  const handleBuy = async () => {
    setError(null);
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      return setError("Lütfen geçerli bir miktar girin.");
    }

    setTxLoading(true);
    const result = await buyTokens(amount);
    if (!result.success) {
      setError("İşlem başarısız: " + (result.error?.message || "Bilinmeyen hata"));
    } else {
      setAmount('');
    }
    setTxLoading(false);
  };

  return (
    <Card sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper', boxShadow: 3, border: '1px solid rgba(0,212,255,0.1)' }}>
      {/* Round Bilgisi ve Progress */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Chip
            label={roundName || "Pre-Seed Round"}
            color="primary"
            sx={{ fontFamily: "'Orbitron'", fontWeight: 600, borderRadius: 1 }}
          />
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" color="text.secondary" display="block">KALAN SÜRE</Typography>
            <Countdown date={Date.now() + 5000000} renderer={renderer} />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2" color="text.secondary">İlerleme</Typography>
          <Typography variant="body2" fontWeight="bold">
            {totalRaised} / {hardcap} ETH
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={progress > 100 ? 100 : progress}
          sx={{
            height: 10,
            borderRadius: 5,
            bgcolor: 'grey.900',
            '& .MuiLinearProgress-bar': {
              transition: 'transform 0.4s linear',
              background: 'linear-gradient(90deg, #00D4FF, #7B61FF)'
            }
          }}
        />
      </Box>

      <Divider sx={{ my: 3, opacity: 0.1 }} />

      {/* Para Birimi Seçici */}
      <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, color: 'text.secondary' }}>Ödeme Yöntemi</Typography>
      <ToggleButtonGroup
        value={currency}
        exclusive
        onChange={(e, val) => val && setCurrency(val)}
        fullWidth
        sx={{ mb: 3 }}
      >
        <ToggleButton value="ETH" sx={{ py: 1 }}>ETH</ToggleButton>
        <ToggleButton value="BNB" sx={{ py: 1 }}>BNB</ToggleButton>
      </ToggleButtonGroup>

      {/* Input ve Tahmini Çıktı */}
      <TextField
        fullWidth
        label="Yatırılacak Miktar"
        variant="outlined"
        placeholder="0.0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        sx={{ mb: 1 }}
        InputProps={{
          endAdornment: <Typography variant="body2" sx={{ ml: 1, fontWeight: 'bold' }}>{currency}</Typography>
        }}
        helperText={amount > 0 ? `Tahmini Alınacak: ${estimatedVTX} $VaultX` : ""}
        FormHelperTextProps={{ sx: { color: 'primary.main', fontWeight: 'bold' } }}
      />

      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}

      <Button
        fullWidth
        variant="contained"
        size="large"
        disabled={loading || txLoading || isWrongNetwork || isInsufficientBalance}
        onClick={handleBuy}
        sx={{
          py: 2,
          fontWeight: 'bold',
          fontSize: '1rem',
          fontFamily: "'Orbitron'",
          background: 'linear-gradient(45deg, #00D4FF 30%, #7B61FF 90%)',
          boxShadow: '0 4px 15px rgba(0, 212, 255, 0.3)',
          '&:hover': {
            background: 'linear-gradient(45deg, #0047FF 30%, #00D4FF 90%)',
          }
        }}
      >
        {getButtonText()}
      </Button>

      <Typography variant="caption" display="block" sx={{ mt: 2, textAlign: 'center', color: 'text.secondary' }}>
        * <strong>Slippage:</strong> %0.5 tolerans uygulanır. Fiyat dalgalanmalarına karşı koruma sağlar.
      </Typography>
    </Card>
  );
};

export default BuyWidget;