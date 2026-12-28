import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Relative asset paths, so the same build works at its GitHub Pages address
 * (vayikra-studios-one.github.io/David-and-Saul/) and anywhere else it is served from.
 */
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
