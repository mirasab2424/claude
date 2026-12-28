import { defineConfig, type PlaywrightTestConfig } from '@playwright/test'

const DEV = 'http://localhost:5173'
const PREVIEW_PORT = process.env.E2E_PREVIEW_PORT ?? '4173'
const PREVIEW = `http://localhost:${PREVIEW_PORT}`
// По умолчанию — установленный Google Chrome. В CI: E2E_CHANNEL=chromium (после `npx playwright install chromium`).
const channel = process.env.E2E_CHANNEL ?? 'chrome'

const phone = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const desktop = { viewport: { width: 1440, height: 900 } }

const ui = /ui\/.*\.spec\.ts/
const offline = /offline\/.*\.spec\.ts/

const projects: PlaywrightTestConfig['projects'] = [
  { name: 'телефон-светлая', testMatch: ui, use: { ...phone, colorScheme: 'light' } },
  { name: 'телефон-тёмная', testMatch: ui, use: { ...phone, colorScheme: 'dark' } },
  { name: 'компьютер-светлая', testMatch: ui, use: { ...desktop, colorScheme: 'light' } },
  { name: 'компьютер-тёмная', testMatch: ui, use: { ...desktop, colorScheme: 'dark' } },
  // Хранилище не зависит от размера и темы, поэтому один раз.
  { name: 'хранилище', testMatch: /store\/.*\.spec\.ts/, use: { ...desktop } },
  { name: 'без-сети-телефон', testMatch: offline, use: { ...phone, baseURL: PREVIEW } },
  { name: 'без-сети-компьютер', testMatch: offline, use: { ...desktop, baseURL: PREVIEW } },
]

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  // Повторов нет намеренно: неустойчивый тест должен быть виден.
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: DEV,
    channel,
    locale: 'ru-RU',
    timezoneId: 'Asia/Almaty',
    actionTimeout: 5_000,
    trace: 'retain-on-failure',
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
