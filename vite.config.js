import { defineConfig } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // base path untuk GitHub Pages deployment
  base: '/catering-mas-r/',

  build: {
    outDir: 'dist',
    rollupOptions: {
      // multi-page input
      input: {
        main:     resolve(__dirname, 'index.html'),
        menu:     resolve(__dirname, 'menu.html'),
        checkout: resolve(__dirname, 'checkout.html'),
        admin:    resolve(__dirname, 'admin.html'),
      },
    },
  },

  server: {
    port: 5173,
    open: true,
  },
});
