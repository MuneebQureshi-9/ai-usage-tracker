import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import { resolve } from 'path';
import manifest from './manifest.json';

export default defineConfig({
  plugins: [
    crx({ manifest }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: false, // Disables <link rel="modulepreload"> to fix cross-world extension resource mismatch warnings
    sourcemap: process.env.NODE_ENV === 'development',
    rollupOptions: {
      input: {
        options: resolve(__dirname, 'src/options/options.html'),
        dashboard: resolve(__dirname, 'src/dashboard/dashboard.html'),
      },
    },
  },
});
