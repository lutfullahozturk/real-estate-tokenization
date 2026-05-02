import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // SWC yerine standart plugin'e geçtik
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import path from 'path';

export default defineConfig({
  plugins: [
    react({
      // React 17 desteği için kritik ayar
      jsxRuntime: 'classic', 
    }),
    nodePolyfills({
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
  ],
  resolve: {
    alias: {
      'hooks': path.resolve(__dirname, './src/hooks'),
      'helpers': path.resolve(__dirname, './src/helpers'),
      'providers': path.resolve(__dirname, './src/providers'),
      'components': path.resolve(__dirname, './src/components'),
      'assets': path.resolve(__dirname, './src/assets'),
    },
  },
  server: {
    port: 5173,
  },
  // Bağımlılık çakışmalarını önlemek için taramayı optimize et
  optimizeDeps: {
    include: [
      'react-moralis',
      'moralis-v1',
      '@mui/material',
      'ethers'
    ]
  }
});