import { defineConfig } from 'vite';

// Percorsi relativi: la build funziona anche in una sottocartella.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
