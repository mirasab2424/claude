import type { Page } from '@playwright/test'
import { expect, heading, open, pending, TABS, test, testData } from '../../support/fixtures'
import { readDb } from '../../support/store'

/** Демо-СБОРКА с настоящим service worker (vite preview), а не dev-сервер. */
const N = testData.tasks.length

async function firstVisit(page: Page) {
  await open(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  // clientsClaim: после установки worker берёт под управление и уже открытую страницу.
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
}

test('после первого захода перезагрузка без сети работает', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.reload()
  await expect(heading(page, 'Сегодня')).toBeVisible()
  await expect(page.getByText(`Задач: ${N}`, { exact: true })).toBeVisible()
})

test('без сети открываются и те вкладки, куда ещё не заходили', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  for (const tab of TABS.slice(1)) {
    await page.getByRole('link', { name: tab.name }).click()
    await expect(heading(page, tab.name)).toBeVisible()
  }
})

test('без сети работает прямой заход по адресу и по ссылке на задачу', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  for (const url of ['/calendar', '/map?task=00000000-0000-4000-8000-000000000000']) {
    const fresh = await context.newPage()
    await fresh.goto(url)
    await expect(heading(fresh, url === '/calendar' ? 'Календарь' : 'Карта')).toBeVisible()
    await fresh.close()
  }
})

test('запись, сделанная в базе, видна после перезагрузки без сети', async ({ page, context }) => {
  // Экрана создания нет, а модуль хранилища из сборки недоступен, поэтому пишем прямо в IndexedDB.
  await firstVisit(page)
  await context.setOffline(true)
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('planner-demo')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const tx = req.result.transaction('records', 'readwrite')
          const s = tx.objectStore('records')
          const all = s.getAll()
          all.onsuccess = () => {
            const task = all.result.find((r) => r.table === 'tasks')
            const id = crypto.randomUUID()
            s.put({ ...task, key: `tasks:${id}`, value: { ...task.value, id, title: 'QA: без сети' } })
          }
          tx.oncomplete = () => (req.result.close(), resolve())
          tx.onerror = () => reject(tx.error)
        }
      }),
  )
  await page.reload()
  await expect(page.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
  expect((await readDb(page, 'records')).some((r) => r.value.title === 'QA: без сети')).toBe(true)
})

test('сборка: манифест для установки доступен и заполнен', async ({ page }) => {
  await open(page)
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const res = await page.request.get(href!)
  expect(res.ok()).toBe(true)
  expect(await res.json()).toMatchObject({ lang: 'ru', start_url: '/', display: 'standalone' })
})

test('интерфейс без сети: создать задачу и увидеть её после перезагрузки', { tag: '@ожидает' }, async ({ page, context }) => {
  pending('нет экрана создания (features/capture пуста)')
  const { proposed } = await import('../../support/proposed-ui')
  const ui = proposed(page)
  await firstVisit(page)
  await context.setOffline(true)
  await ui.newTask.click()
  await ui.title.fill('QA: без сети')
  await ui.save.click()
  await page.reload()
  await expect(ui.task('QA: без сети')).toBeVisible()
})

test('карта без сети: понятное сообщение вместо пустых плиток', { tag: '@ожидает' }, async ({ page, context }) => {
  pending('карты ещё нет; плитки по контракту §8 не кэшируются, поэтому нужно сообщение')
  await firstVisit(page)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Карта' }).click()
  await expect(page.getByRole('status')).toContainText(/нет (сети|связи|интернета)/i)
})
