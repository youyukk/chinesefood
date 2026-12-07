import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        farm: resolve(root, 'farm.html'),
        field: resolve(root, 'field.html'),
        kitchen: resolve(root, 'kitchen.html'),
        unlock: resolve(root, 'unlock.html'),
        pricing: resolve(root, 'pricing.html'),
        terms: resolve(root, 'terms.html'),
        privacy: resolve(root, 'privacy.html'),
        refund: resolve(root, 'refund.html'),
        acceptableUse: resolve(root, 'acceptable-use.html'),
        support: resolve(root, 'support.html'),
      },
    },
  },
  server: {
    port: 5178,
    strictPort: false,
  },
});
