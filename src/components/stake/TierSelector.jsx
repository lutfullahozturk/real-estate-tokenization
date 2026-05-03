import React from 'react';

const TIERS = [
  { 
    id: '30', 
    days: 30, 
    label: 'Bronze', 
    multiplier: '1x', 
    apy: '12.5%', 
    color: 'var(--cyan)',
    seconds: 30 * 24 * 60 * 60 
  },
  { 
    id: '90', 
    days: 90, 
    label: 'Silver', 
    multiplier: '1.5x', 
    apy: '24.8%', 
    color: 'var(--violet)',
    seconds: 90 * 24 * 60 * 60 
  },
  { 
    id: '180', 
    days: 180, 
    label: 'Gold', 
    multiplier: '2x', 
    apy: '48.2%', 
    color: 'var(--green)',
    seconds: 180 * 24 * 60 * 60 
  }
];

const TierSelector = ({ selectedTier, onSelect }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
      <label style={{ 
        fontFamily: 'Bebas Neue', 
        fontSize: 14, 
        color: 'var(--muted)', 
        letterSpacing: '0.05em' 
      }}>
        SELECT LOCK PERIOD
      </label>
      
      <div style={{ display: 'flex', gap: 10 }}>
        {TIERS.map((tier) => {
          const isSelected = selectedTier?.id === tier.id;
          
          return (
            <div
              key={tier.id}
              onClick={() => onSelect(tier)}
              style={{
                flex: 1,
                padding: '16px 12px',
                borderRadius: 12,
                cursor: 'pointer',
                background: isSelected ? `${tier.color}15` : 'rgba(255,255,255,0.03)',
                border: `2px solid ${isSelected ? tier.color : 'rgba(255,255,255,0.05)'}`,
                transition: 'all 0.2s ease',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              {isSelected && (
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 0,
                  height: 0,
                  borderStyle: 'solid',
                  borderWidth: '0 24px 24px 0',
                  borderColor: `transparent ${tier.color} transparent transparent`,
                }} />
              )}
              
              <div style={{ 
                fontFamily: 'Bebas Neue', 
                fontSize: 20, 
                color: isSelected ? tier.color : '#E8E8F0',
                lineHeight: 1
              }}>
                {tier.days} DAYS
              </div>
              
              <div style={{ 
                fontFamily: 'Fira Code', 
                fontSize: 9, 
                color: isSelected ? tier.color : 'var(--dim)',
                marginTop: 4,
                textTransform: 'uppercase',
                letterSpacing: '0.1em'
              }}>
                {tier.multiplier} Yield
              </div>

              <div style={{
                marginTop: 8,
                padding: '4px 0',
                background: isSelected ? `${tier.color}20` : 'transparent',
                borderRadius: 4,
                fontFamily: 'Space Grotesk',
                fontSize: 12,
                fontWeight: 'bold',
                color: isSelected ? '#FFF' : 'var(--muted)'
              }}>
                {tier.apy} APY
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TierSelector;