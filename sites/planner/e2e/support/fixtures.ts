import { test as base, expect, type BrowserContext, type Page } from '@playwright/test'

/** Числа из contract/test-data.json и default-areas.json. */
export { default as testData } from '../../contract/test-data.json' with { type: 'json' }

/** Среда, 16 декабря 2026, 10:00 местного времени: середина недели и месяца, до вечерних задач. */
export const NOW = '2026-12-16T10:00:00+05:00'
export const TODAY = '2026-12-16'
export const TOMORROW = '2026-12-17'

export const TABS = [
  { path: '/', name: 'Сегодня' },
  { path: '/calendar', name: 'Календарь' },
  { path: '/map', name: 'Карта' },
  { path: '/reviews', name: 'Итоги' },
  { path: '/settings', name: 'Настройки' },
] as const

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

export type Options = {
  /** Время при открытии страницы; дальше часы идут как обычно. */
  now: string
  /** Есть ли плитки карты. Настоящий сервер не запрашивается никогда. */
  tiles: 'есть' | 'нет сети'
}

/** Любая ошибка в консоли, исключение или запрос на чужой сервер роняет тест, даже если он про другое. */
export const test = base.extend<Options & { guard: void }>({
  now: [NOW, { option: true }],
  tiles: ['есть', { option: true }],
  guard: [
    async ({ context, now, tiles }, use) => {
      const problems: string[] = []
      context.on('console', (m) => {
        // Обрыв сети в тестах без интернета вызываем сами.
        if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text())) problems.push(m.text())
      })
      context.on('weberror', (e) => problems.push(String(e.error())))
      await context.route(
        (url) => url.hostname !== 'localhost' && url.protocol.startsWith('http'),
        (route) => {
          if (new URL(route.request().url()).hostname !== 'tile.openstreetmap.org') {
            problems.push(`запрос на чужой сервер: ${route.request().url()}`)
            return route.abort()
          }
          return tiles === 'есть' ? route.fulfill({ contentType: 'image/png', body: PIXEL }) : route.abort('internetdisconnected')
        },
      )
      await context.clock.install({ time: new Date(now) })
      await use()
      expect(problems, 'ошибки в консоли и чужие запросы').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

/**
 * Известная ошибка продукта или недоделка: ожидание правильное, сейчас не выполняется.
 * E2E_PENDING=1 снимает пропуск и запускает тела таких тестов.
 */
export const known = (reason: string) => test.fixme(!process.env.E2E_PENDING, reason)

/**
 * Ждёт, пока приложение допишет правки в IndexedDB. Экран меняется раньше записи, и мгновенная перезагрузка
 * изредка теряет правку (наблюдение в docs/qa/A-e2e.md). Человек так быстро не нажимает, тест — да.
 */
export async function settled(page: Page) {
  if (!page.url().startsWith('http')) return
  await page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === 'planner-demo')) return
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('planner-demo')
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        // Наша запись встаёт в очередь за уже начатыми записями приложения.
        const tx = req.result.transaction(['records', 'dirty'], 'readwrite')
        tx.objectStore('records').count()
        tx.oncomplete = () => (req.result.close(), resolve())
        tx.onerror = () => reject(tx.error)
      }
    })
  })
}

const sections = (page: Page) => page.getByRole('navigation', { name: 'Разделы' })
const acquainted = new WeakSet<BrowserContext>()

/**
 * Открывает экран. Первый заход в чистый браузер всегда на «Сегодня»: там продукт предлагает знакомство,
 * и мы закрываем его крестиком, как человек, которому оно не нужно. Само знакомство — tests/ui/start.spec.ts.
 */
export async function open(page: Page, path = '/') {
  await settled(page)
  if (!acquainted.has(page.context())) {
    await page.goto('/')
    const start = page.getByRole('dialog', { name: 'Настройка перед началом' })
    await start.getByRole('button', { name: 'Закрыть' }).click()
    await expect(start).toBeHidden()
    acquainted.add(page.context())
    if (path === '/') return
    await settled(page)
  }
  await page.goto(path)
  await expect(sections(page)).toBeVisible()
}

export async function reload(page: Page) {
  await settled(page)
  await page.reload()
  await expect(sections(page).or(page.getByRole('dialog', { name: 'Задача', exact: true })).first()).toBeVisible()
}
