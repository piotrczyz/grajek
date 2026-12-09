/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Matches the welcome screen background so the Android splash and iOS status bar blend in.
const THEME_COLOR = '#ECEBF3';

// Build id sent with spike telemetry: the short commit SHA in CI, 'dev' locally.
const APP_BUILD = process.env.GITHUB_SHA?.slice(0, 7) || 'dev';

export default defineConfig({
  // Relative base keeps the build host- and path-agnostic (deploy target is still open).
  base: './',
  define: {
    __APP_BUILD__: JSON.stringify(APP_BUILD),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'autoUpdate',
      injectRegister: false,
      // globPatterns below already precache every file in dist/, icons included.
      includeManifestIcons: false,
      manifest: {
        id: './',
        name: 'Grajek',
        short_name: 'Grajek',
        description: 'Grajek – dziennik ćwiczeń na instrumencie dla uczniów szkół muzycznych.',
        lang: 'pl',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: THEME_COLOR,
        background_color: THEME_COLOR,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // manifest.webmanifest is added to the precache by the plugin itself.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // A new version takes over at once instead of waiting for every tab to close.
        // The plugin sets these only with injectRegister 'auto'; we register manually
        // (src/pwa/updates.ts), which also decides when the page reloads onto it.
        skipWaiting: true,
        clientsClaim: true,
        // Push and notificationclick handlers (F-02), plain JS from public/.
        importScripts: ['push-sw.js'],
        // No runtimeCaching: the app makes no requests to external origins. Its
        // only API is same-origin `/api` (never cached); push endpoints are
        // called by the server, and pushes arrive through the browser's push service.
      },
    }),
  ],
  server: {
    // `pnpm dev` talks to the local Functions emulator (`pnpm --dir functions emulators`).
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        rewrite: (path) => `/demo-grajek/europe-central2/api${path.replace(/^\/api/, '')}`,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
