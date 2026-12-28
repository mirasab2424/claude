import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Планирование жизни',
        short_name: 'План',
        description: 'Задачи, календарь, карта и итоги в одном месте',
        lang: 'ru',
        start_url: '/',
        display: 'standalone',
        background_color: '#f1f0f3',
        theme_color: '#f1f0f3',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // API и проверка браузера хостинга всегда идут на сервер. Плитки карты не кэшируем (правила OSM).
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/gate/, /[?&]i=\d/],
      },
    }),
  ],
  resolve: {
    alias: {
      '@contract': fileURLToPath(new URL('../contract', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:8000', '/gate': 'http://localhost:8000' },
  },
  test: { environment: 'happy-dom', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] },
})
