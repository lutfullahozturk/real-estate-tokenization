import React from 'react';
import { 
  Box, 
  Card, 
  Typography, 
  Grid, 
  Divider, 
  Chip,
  LinearProgress
} from '@mui/material';
import { usePresale } from '../../hooks/usePresale';
import Countdown from 'react-countdown';

const VestingPanel = () => {
  // usePresale hook'undan dinamik verileri çekiyoruz
  const { purchased, unlocked, nextUnlock, loading } = usePresale();

  // Yüzde hesaplama: (Açılan / Toplam) * 100
  const percentReleased = purchased > 0 
    ? (parseFloat(unlocked) / parseFloat(purchased)) * 100 
    : 0;

  // Kilitli miktar hesaplama
  const lockedAmount = (parseFloat(purchased) - parseFloat(unlocked)).toFixed(2);

  // Geri sayım render fonksiyonu (isteğe bağlı)
  const renderer = ({ days, hours, minutes, seconds, completed }) => {
    if (completed) return <Typography variant="body1" color="success.main">Kilitler Açıldı</Typography>;
    return (
      <Typography variant="body1">
        {days}g {hours}s {minutes}dk {seconds}sn
      </Typography>
    );
  };

  if (loading) return <Typography>Yükleniyor...</Typography>;

  return (
    <Card sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper', border: '1px solid rgba(255,255,255,0.1)' }}>
      <Typography variant="h6" gutterBottom fontWeight="bold">
        Vesting Programım
      </Typography>
      
      <Grid container spacing={3} sx={{ mt: 1 }}>
        {/* Toplam Satın Alınan */}
        <Grid item xs={12} sm={6}>
          <Typography variant="caption" color="text.secondary">Toplam Satın Alınan</Typography>
          <Typography variant="h5" fontWeight="bold">
            {Number(purchased).toLocaleString()} $VaultX
          </Typography>
        </Grid>

        {/* Bir Sonraki Kilit Açılışı */}
        <Grid item xs={12} sm={6}>
          <Typography variant="caption" color="text.secondary">Sonraki Kilit Açılışı</Typography>
          {nextUnlock && nextUnlock !== "Tarih Belirlenmedi" ? (
            <Typography variant="body1" fontWeight="medium">{nextUnlock}</Typography>
          ) : (
            <Typography variant="body1">Tarih Belirlenmedi</Typography>
          )}
        </Grid>

        <Grid item xs={12}>
          <Divider />
        </Grid>

        {/* İlerleme Durumu */}
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2">Açılan Token Oranı</Typography>
            <Typography variant="body2" fontWeight="bold">%{percentReleased.toFixed(2)}</Typography>
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={percentReleased} 
            sx={{ height: 8, borderRadius: 4, bgcolor: 'grey.900', '& .MuiLinearProgress-bar': { borderRadius: 4 } }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="caption" color="success.main">
              {Number(unlocked).toLocaleString()} Açıldı / Çekilebilir
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {lockedAmount > 0 ? lockedAmount : 0} Kilitli
            </Typography>
          </Box>
        </Grid>
      </Grid>
    </Card>
  );
};

export default VestingPanel;