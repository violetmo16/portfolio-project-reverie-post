import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    // Main site + the standalone scroll landing page (served at /landing/)
    rollupOptions: { input: { main: 'index.html', landing: 'landing/index.html' } },
  },
});
