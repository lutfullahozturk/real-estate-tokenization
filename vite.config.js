import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { getPlugin } from 'react-devforge';
import rollupNodePolyFill from 'rollup-plugin-polyfill-node';
import { NodeGlobalsPolyfillPlugin } from '@esbuild-plugins/node-globals-polyfill';
import { NodeModulesPolyfillPlugin } from '@esbuild-plugins/node-modules-polyfill';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd());

  return {
    plugins: [
      react({
        // React 18 JSX Runtime hatasını önleyen ayar
        jsxRuntime: 'automatic',
      }),
      getPlugin()
    ],

    define: {
      // Çevresel değişkenleri ve Web3 için global tanımlamaları yapıyoruz
      'process.env': env,
      'global': 'globalThis',
    },

    resolve: {
      alias: {
        // Web3 & Node.js Polyfills (Cüzdan bağlantısı için kritik)
        crypto: 'crypto-browserify',
        stream: 'stream-browserify',
        buffer: 'buffer',
        util: 'util',
        assert: 'assert',
        process: 'process/browser',

        // Modül Çakışma Çözümleri
        'react/jsx-runtime': 'react/jsx-runtime',
        'prop-types': 'prop-types',
        'react-is': 'react-is',
        'hoist-non-react-statics': 'hoist-non-react-statics',

        // Proje Klasör Aliasları
        assets: '/src/assets',
        components: '/src/components',
        containers: '/src/containers',
        contracts: '/src/contracts',
        helpers: '/src/helpers',
        hooks: '/src/hooks',
        providers: '/src/providers'
      }
    },

    optimizeDeps: {
      // Burayı boşaltıyoruz veya siliyoruz. 
      // Artık MUI paketlerini Vite'den saklamıyoruz.
      exclude: [], 

      include: [
        'react',
        'react-dom',
        'buffer',
        'process',
        'ethers',
        'react-moralis',
        '@mui/material',
        '@mui/system',
        '@emotion/react',
        '@emotion/styled',
        '@mui/icons-material',
        '@mui/material/utils' // Hatanın kaynağı olan kritik parça
      ],
      esbuildOptions: {
        loader: { '.js': 'jsx' },
        define: { global: 'globalThis' },
        plugins: [
          NodeGlobalsPolyfillPlugin({ process: true, buffer: true }),
          NodeModulesPolyfillPlugin()
        ],
      }
    },

    build: {
      sourcemap: true,
      commonjsOptions: {
        include: [/node_modules/],
        transformMixedEsModules: true
      },
      rollupOptions: {
        plugins: [rollupNodePolyFill()]
      }
    },

    server: {
      fs: {
        // Üst klasörlerdeki dosyalara (node_modules vb.) erişim izni
        allow: ['..']
      }
    },

    base: command === 'build' ? env.VITE_BASE_URL : '/',
  };
});