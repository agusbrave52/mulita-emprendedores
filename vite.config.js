import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'patron-cocina.svg', 'mulita-blanca.png'],
      manifest: {
        name: 'Mulita Emprendedores',
        short_name: 'Mulita',
        description: 'Calculá el costo real de tus recetas y cuánto ganás en cada venta.',
        theme_color: '#1c4f3e',
        background_color: '#1f5c48',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        lang: 'es-UY',
        categories: ['food', 'business', 'productivity'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Android recorta este en círculo, por eso tiene más margen.
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // No cacheamos las llamadas a Firebase: los datos siempre se piden frescos.
        navigateFallbackDenylist: [/^\/__/, /firestore/, /identitytoolkit/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
