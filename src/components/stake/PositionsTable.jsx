import React from 'react';
import { ethers } from 'ethers';

const PositionsTable = ({ positions, loading, onClaim, onUnstake }) => {
  
  if (loading) return <div style={{ color: 'var(--muted)', fontFamily: 'Fira Code' }}>Loading positions...</div>;
  if (positions.length === 0) return <div style={{ color: 'var(--dim)', fontStyle: 'italic' }}>No active positions found.</div>;

  return (
    <div style={{ overflowX: 'auto', background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(123,97,255,0.1)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(123,97,255,0.2)' }}>
            <th style={headerStyle}>AMOUNT</th>
            <th style={headerStyle}>APY / TIER</th>
            <th style={headerStyle}>PENDING REWARDS</th>
            <th style={headerStyle}>UNLOCK IN</th>
            <th style={headerStyle}>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((pos, index) => {
            const isLocked = Date.now() / 1000 < pos.unlockTime;
            
            return (
              <tr key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={cellStyle}>
                  <div style={{ color: '#E8E8F0', fontWeight: 'bold' }}>{ethers.utils.formatEther(pos.amount)} VTX</div>
                </td>
                <td style={cellStyle}>
                  <div style={{ color: 'var(--cyan)' }}>{pos.multiplier}x Multiplier</div>
                  <div style={{ fontSize: 10, color: 'var(--dim)' }}>{pos.lockPeriod / 86400} Days</div>
                </td>
                <td style={cellStyle}>
                  <div style={{ color: 'var(--green)', fontFamily: 'Fira Code' }}>
                    +{ethers.utils.formatEther(pos.pendingRewards)} VTX
                  </div>
                </td>
                <td style={cellStyle}>
                  <div style={{ fontSize: 13, color: isLocked ? 'var(--muted)' : 'var(--green)' }}>
                    {isLocked ? <Countdown date={pos.unlockTime * 1000} /> : "Unlocked"}
                  </div>
                </td>
                <td style={cellStyle}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button 
                      onClick={() => onClaim(index)}
                      className="btn-claim"
                      disabled={pos.pendingRewards.isZero()}
                    >
                      Claim
                    </button>
                    <button 
                      onClick={() => onUnstake(index)}
                      className="btn-unstake"
                      style={{ background: isLocked ? 'rgba(255,0,0,0.1)' : 'rgba(0,255,0,0.1)' }}
                    >
                      {isLocked ? "Exit (10% Penalty)" : "Unstake"}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <style>{`
        .btn-claim {
          background: var(--violet);
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 11px;
          font-weight: bold;
        }
        .btn-unstake {
          border: 1px solid rgba(255,255,255,0.1);
          color: white;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 11px;
        }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </div>
  );
};

const headerStyle = {
  padding: '16px',
  fontFamily: 'Bebas Neue',
  fontSize: 14,
  letterSpacing: '0.05em',
  color: 'var(--muted)'
};

const cellStyle = {
  padding: '16px',
  fontFamily: 'Space Grotesk',
  fontSize: 14
};

// Basit Geri Sayım Yardımcısı
const Countdown = ({ date }) => {
  const [timeLeft, setTimeLeft] = React.useState(Math.max(0, Math.floor((date - Date.now()) / 1000)));

  React.useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (timeLeft === 0) return "Ready";
  
  const d = Math.floor(timeLeft / 86400);
  const h = Math.floor((timeLeft % 86400) / 3600);
  const m = Math.floor((timeLeft % 3600) / 60);
  
  return `${d}d ${h}h ${m}m`;
};

export default PositionsTable;