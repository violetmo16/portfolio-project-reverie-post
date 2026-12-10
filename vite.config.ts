import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Two sites from one repo, like a product site and its campaign page in the wild.
// Both share the React code in src/ (components, styles, tokens).
//
//   Main demo  root: .         public/          npm run dev (5173)          npm run build          -> dist/
//   Landing    root: landing/  landing/public/  npm run dev:landing (5176)  npm run build:landing  -> dist-landing/
//
// Live: reverie-post-demo.vercel.app and reverie-post-landing.vercel.app (two Vercel projects;
// the landing project's build settings live in Vercel, so both share vercel.json).
const MAIN_SITE_URL = 'https://reverie-post-demo.vercel.app';
const MAIN_SITE_DEV_URL = 'http://localhost:5173';

export default defineConfig(({ mode, command }) => {
  const landing = mode === 'landing';
  return {
    plugins: [react()],
    root: landing ? 'landing' : '.',
    server: { port: landing ? 5176 : 5173 },
    // Where the landing's "Explore" / "See the plans" links point (the main site is a different origin).
    define: { 'import.meta.env.VITE_MAIN_SITE_URL': JSON.stringify(landing ? (command === 'build' ? MAIN_SITE_URL : MAIN_SITE_DEV_URL) : '') },
    build: landing ? { outDir: '../dist-landing', emptyOutDir: true } : { outDir: 'dist' },
  };
});
