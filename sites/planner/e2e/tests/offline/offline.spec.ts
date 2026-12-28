import type { Page } from '@playwright/test'
import { expect, open, reload, test, testData } from '../../support/fixtures'
import { addTask, ui } from '../../support/ui'

/** Демо-СБОРКА с настоящим service worker (vite preview). Плитки карты в этих проектах недоступны всегда. */
const NEW = 'QA дело без сети'
const CALL = 'Тест: позвонить родным'

/** Первый заход с сетью, дальше сети нет. */
async function goOffline(page: Page) {
  await open(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  // clientsClaim: после установки worker берёт под управление и уже открытую страницу.
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await page.context().setOffline(true)
}

test('создать без сети: задача остаётся после перезагрузки', async ({ page }) => {
  const u = ui(page)
  await goOffline(page)
  await addTask(page, NEW)
  await reload(page)
  await expect(u.row(NEW)).toHaveCount(1)
})

test('выполнить, прокомментировать и перенести без сети', async ({ page }) => {
  const u = ui(page)
  await goOffline(page)
  await u.check(CALL).click()
  await u.row(CALL).getByRole('button', { name: 'Отлично' }).click()
  await u.row(CALL).getByLabel('Комментарий').fill('QA без сети')
  await u.row(CALL).getByRole('button', { name: 'Готово' }).click()
  await u.open('Тест: пробежка 5 км').click()
  await u.card.getByRole('button', { name: 'На завтра' }).click()
  await expect(u.row('Тест: пробежка 5 км')).toHaveCount(0)
  await reload(page)
  await expect(u.row('Тест: пробежка 5 км')).toHaveCount(0)
  await u.finished.locator('summary').click()
  await expect(u.check(CALL)).toBeChecked()
  await u.open(CALL).click()
  await expect(u.card.getByText('QA без сети')).toBeVisible()
})

test('без сети открываются вкладки, куда ещё не заходили, и прямые адреса', async ({ page }) => {
  await goOffline(page)
  await page.getByRole('link', { name: 'Календарь' }).click()
  await expect(page.getByRole('group', { name: 'Масштаб календаря' })).toBeVisible()
  await page.getByRole('link', { name: 'Итоги', exact: true }).click()
  await expect(page.getByRole('radiogroup', { name: 'Период итогов' })).toBeVisible()
  await open(page, '/settings')
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  await open(page, '/calendar?view=week')
  await expect(ui(page).check(CALL)).toBeVisible()
  await page.goto('/calendar?task=00000000-0000-4000-8000-000000000000')
  await expect(ui(page).card.getByText('Задача не найдена')).toBeVisible()
})

test('карта без плиток: понятное сообщение, места и отметки работают', async ({ page }) => {
  await goOffline(page)
  await page.getByRole('link', { name: 'Карта' }).click()
  await expect(page.getByText('Карта не загрузилась: нет сети.')).toBeVisible()
  for (const p of testData.places) await expect(page.getByRole('listitem').filter({ hasText: p.name })).toBeVisible()
  await page.getByRole('listitem').filter({ hasText: 'Тест: Байтерек' }).getByRole('button').click()
  await page.getByRole('button', { name: 'Отметить', exact: true }).click()
  await expect(ui(page).toast.filter({ hasText: 'Отмечено: Тест: Байтерек' })).toBeVisible()
  await reload(page)
  await expect(page.getByRole('listitem').filter({ hasText: 'Тест: Байтерек' })).toContainText('3 раза')
})

test('манифест для установки доступен и заполнен', async ({ page }) => {
  await open(page)
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const res = await page.request.get(href!)
  expect(res.ok()).toBe(true)
  expect(await res.json()).toMatchObject({ lang: 'ru', start_url: '/', display: 'standalone' })
})
