import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
  },
  server: {
    port: 5178,
    strictPort: false,
  },
});
