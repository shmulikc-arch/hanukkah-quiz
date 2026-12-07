import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base = repo name on GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: '/hanukkah-quiz/',
});
