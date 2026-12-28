import { defineConfig, type PlaywrightTestConfig } from '@playwright/test'
import type { Options } from './support/fixtures'

const DEV = 'http://localhost:5173'
const PREVIEW_PORT = process.env.E2E_PREVIEW_PORT ?? '4173'
const PREVIEW = `http://localhost:${PREVIEW_PORT}`
// По умолчанию — установленный Google Chrome. В CI: E2E_CHANNEL=chromium (после `npx playwright install chromium`).
const channel = process.env.E2E_CHANNEL ?? 'chrome'

// Интерфейс проверяем на сборке, как у человека; service worker — отдельно, в tests/offline.
const built = { baseURL: PREVIEW, serviceWorkers: 'block' as const }
const phone = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const desktop = { viewport: { width: 1440, height: 900 } }

const ui = /ui\/.*\.spec\.ts/
const offline = /offline\/.*\.spec\.ts/

// Поведение от темы не зависит: полный набор идёт на двух сочетаниях, на двух других — главное (метка @все-темы).
const allThemes = /@все-темы/

const projects: PlaywrightTestConfig<Options>['projects'] = [
  { name: 'телефон-светлая', testMatch: ui, use: { ...phone, ...built, colorScheme: 'light' } },
  { name: 'телефон-тёмная', testMatch: ui, grep: allThemes, use: { ...phone, ...built, colorScheme: 'dark' } },
  { name: 'компьютер-светлая', testMatch: ui, grep: allThemes, use: { ...desktop, ...built, colorScheme: 'light' } },
  { name: 'компьютер-тёмная', testMatch: ui, use: { ...desktop, ...built, colorScheme: 'dark' } },
  // Хранилище не зависит от размера и темы, поэтому один раз.
  { name: 'хранилище', testMatch: /store\/.*\.spec\.ts/, use: { ...desktop } },
  { name: 'без-сети-телефон', testMatch: offline, use: { ...phone, baseURL: PREVIEW, tiles: 'нет сети' } },
  { name: 'без-сети-компьютер', testMatch: offline, use: { ...desktop, baseURL: PREVIEW, tiles: 'нет сети' } },
]

export default defineConfig<Options>({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 5,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  // Повторов нет намеренно: неустойчивый тест должен быть виден.
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: DEV,
    channel,
    // Второй заслон: даже мимо подмены ни один запрос не уйдёт в интернет.
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] },
    locale: 'ru-RU',
    timezoneId: 'Asia/Almaty',
    // Продукт поддерживает эту настройку системы; без анимаций набор быстрее и устойчивее.
    contextOptions: { reducedMotion: 'reduce' },
    actionTimeout: 5_000,
    // Запись хода заметно замедляет набор; для разбора падения: npx playwright test --trace on.
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects,
  webServer: [
    { command: 'npm run dev:demo -- --port 5173 --strictPort', cwd: '../web', url: DEV, reuseExistingServer: !process.env.CI, timeout: 60_000 },
    {
      // Всегда свежая сборка: чужой сервер на этом порту не используем, иначе проверили бы старый код.
      command: `npx vite build --mode demo --outDir dist-demo/e2e --emptyOutDir && npx vite preview --outDir dist-demo/e2e --port ${PREVIEW_PORT} --strictPort`,
      cwd: '../web', url: PREVIEW, reuseExistingServer: false, timeout: 120_000,
    },
  ],
})
