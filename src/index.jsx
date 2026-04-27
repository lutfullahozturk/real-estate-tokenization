import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// 1. Web3 ve Sağlayıcılar (Providers)
import { MoralisDappProvider } from './providers/MoralisDappProvider/MoralisDappProvider';
import { Web3ReactProvider } from '@web3-react/core';
import { providers } from 'ethers';
import { MoralisProvider } from 'react-moralis';

// 2. MUI Temelleri (Önce bunları import ediyoruz ki sistem ayağa kalksın)
import CssBaseline from '@mui/material/CssBaseline';
import ThemeProvider from '@mui/material/styles/ThemeProvider';
import createTheme from '@mui/material/styles/createTheme';

// 3. Tema Ayarları (Opsiyonel ama projenin patlamaması için tanımlamak iyidir)
const theme = createTheme({
  palette: {
    mode: 'dark', // veya 'light'
  },
});

const getLibrary = (provider) => {
  const library = new providers.Web3Provider(provider);
  library.pollingInterval = 12000;
  return library;
};

const container = document.getElementById('root');
const root = createRoot(container);

root.render(
  <React.StrictMode>
    <MoralisProvider initializeOnMount={false}>
      <Web3ReactProvider getLibrary={getLibrary}>
        <MoralisDappProvider>
          {/* 4. En dışta MUI ThemeProvider ve CssBaseline olmalı */}
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <App />
          </ThemeProvider>
        </MoralisDappProvider>
      </Web3ReactProvider>
    </MoralisProvider>
  </React.StrictMode>
);