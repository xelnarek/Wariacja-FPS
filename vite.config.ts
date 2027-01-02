import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        id: './',
        name: 'Ember Abyss',
        short_name: 'Ember Abyss',
        description:
          'Gothic eldritch 3D arena FPS with eight weapon forms, armory skins, relic powers, dynamic weather, bestiary progression, and boss encounters.',
        theme_color: '#08070a',
        background_color: '#08070a',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ['*.{js,html,svg,png}', 'assets/*.{js,css,jpg,webp,glb,ktx2,woff2,mp3,wasm}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    // Only the glTF decoder is used by this game. Keep Three's general-purpose
    // decoder out of the service worker cache and the single-file edition.
    rolldownOptions: {
      output: {
        assetFileNames(asset) {
          const generic = asset.originalFileNames.some(name => /libs\/draco\/draco_/.test(name));
          return (generic ? 'assets/optional/' : 'assets/') + '[name]-[hash][extname]';
        },
      },
    },
  },
});
