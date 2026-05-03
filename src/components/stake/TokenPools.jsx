import { useState, useMemo } from 'react';
import { useWeb3React } from '@web3-react/core';
import { ethers } from 'ethers';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Card from '@mui/material/Card';
import TextField from '@mui/material/TextField';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Typography from '@mui/material/Typography';
import { Box } from '@mui/material';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TierSelector from './TierSelector'; // Hazırladığımız bileşeni import ediyoruz

const CardLabel = ({ text }) => (
  <Typography color="text.secondary" sx={{ fontWeight: 500, fontSize: '0.9rem' }} variant="body1">
    {text}
  </Typography>
);

const CardValue = ({ text, color = "text.primary" }) => (
  <Typography sx={{ fontWeight: 600, textAlign: 'right', color: color }}>
    {text}
  </Typography>
);

const TokenPools = ({ ethBalance, onStake, onApprove, allowance }) => {
  const { active } = useWeb3React();
  const [amountToStake, setAmountToStake] = useState('');
  const [selectedTier, setSelectedTier] = useState(null);

  // Allowance kontrolü: Harcama izni girilen miktardan az mı?
  const needsApproval = useMemo(() => {
    if (!amountToStake || allowance === undefined) return true;
    try {
      const amountWei = ethers.utils.parseEther(amountToStake);
      return allowance.lt(amountWei);
    } catch {
      return true;
    }
  }, [amountToStake, allowance]);

  const handleAction = () => {
    if (needsApproval) {
      onApprove();
    } else {
      onStake(amountToStake, selectedTier.seconds);
    }
  };

  return (
    <Grid container spacing={0} justifyContent="center">
      <Grid item xs={12}>
        <Card
          elevation={0}
          sx={{
            borderRadius: 4,
            p: 1,
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(123, 97, 255, 0.1)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <CardContent>
            <Typography
              color="text.primary"
              sx={{ fontWeight: 'bold', mb: 3, fontFamily: 'Bebas Neue', letterSpacing: '0.05em' }}
              variant="h5"
            >
              DEPOSIT TOKENS
            </Typography>

            <Stack spacing={2} mb={3}>
              <Stack direction="row" justifyContent="space-between">
                <CardLabel text="Wallet Balance" />
                <CardValue text={`${ethBalance || '0.0'} VTX`} />
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <CardLabel text="Selected Tier APY" />
                <CardValue 
                  text={selectedTier ? selectedTier.apy : 'Select a tier'} 
                  color={selectedTier ? selectedTier.color : 'text.secondary'}
                />
              </Stack>
            </Stack>

            {/* Tier Seçimi */}
            <TierSelector 
              selectedTier={selectedTier} 
              onSelect={setSelectedTier} 
            />

            <Box mt={4}>
              <TextField
                type="number"
                id="amount-to-stake"
                label="Amount to stake"
                variant="outlined"
                fullWidth
                value={amountToStake}
                onChange={(e) => setAmountToStake(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'white',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                    '&:hover fieldset': { borderColor: 'var(--violet)' },
                  },
                  '& .MuiInputLabel-root': { color: 'var(--muted)' }
                }}
                InputProps={{
                  endAdornment: <InputAdornment position="end" sx={{ color: 'var(--dim)' }}>VTX</InputAdornment>,
                  autoComplete: 'off',
                }}
                helperText={`Available: ${ethBalance || '0.0'} VTX`}
              />
            </Box>
          </CardContent>

          <CardActions sx={{ px: 2, pb: 2 }}>
            <Button 
              fullWidth 
              variant="contained"
              disabled={!active || !amountToStake || !selectedTier || parseFloat(amountToStake) <= 0}
              onClick={handleAction}
              sx={{
                py: 1.5,
                background: needsApproval ? 'var(--cyan)' : 'var(--violet)',
                fontFamily: 'Bebas Neue',
                fontSize: '1.2rem',
                '&:hover': { background: 'var(--violet)', opacity: 0.9 }
              }}
            >
              {!active ? "CONNECT WALLET" : needsApproval ? "APPROVE VTX" : "STAKE NOW"}
            </Button>
          </CardActions>
        </Card>
      </Grid>
    </Grid>
  );
};

export default TokenPools;