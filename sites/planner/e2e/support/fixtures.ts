import { test as base, expect, type Page } from '@playwright/test'

/** Числа из contract/test-data.json и default-areas.json. */
export { default as testData } from '../../contract/test-data.json' with { type: 'json' }

export const TABS = [
  { path: '/', name: 'Сегодня' },
  { path: '/calendar', name: 'Календарь' },
  { path: '/map', name: 'Карта' },
  { path: '/reviews', name: 'Итоги' },
  { path: '/settings', name: 'Настройки' },
] as const

/** Любая ошибка в консоли или необработанное исключение роняет тест, даже если он про другое. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ context }, use) => {
      const errors: string[] = []
      context.on('console', (m) => {
        // Обрыв сети в тестах без интернета вызываем сами.
        if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text())
      })
      context.on('weberror', (e) => errors.push(String(e.error())))
      await use(errors)
      expect(errors, 'ошибки в консоли браузера').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

/**
 * Тест, который пока не может пройти: экрана нет или ошибка ещё не исправлена.
 * E2E_PENDING=1 снимает пропуск и запускает тела таких тестов.
 */
export const pending = (reason: string) => test.fixme(!process.env.E2E_PENDING, reason)

export const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

export async function open(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.getByRole('navigation')).toBeVisible()
}
