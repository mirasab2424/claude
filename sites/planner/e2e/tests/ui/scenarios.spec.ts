import type { Page } from '@playwright/test'
import { expect, open, pending, test, testData } from '../../support/fixtures'
import { proposed } from '../../support/proposed-ui'

/**
 * Сценарии для экранов, которых ещё нет. Тесты ПРОПУСКАЮТСЯ и ничего не подтверждают.
 * Названия кнопок — предложение (README.md), при появлении экранов их нужно сверить.
 */
const TITLE = 'QA: проверочная задача'
const EXISTING = 'Тест: позвонить родным'

const isoDay = (page: Page, shift: number) =>
  page.evaluate((n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }, shift)
const dayLabel = (page: Page, shift: number) =>
  page.evaluate((n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')
  }, shift)

async function createTask(page: Page, shift = 0, place?: string) {
  const ui = proposed(page)
  await ui.newTask.click()
  await ui.title.fill(TITLE)
  await ui.date.fill(await isoDay(page, shift))
  if (place) await ui.place.selectOption({ label: place })
  await ui.save.click()
  await expect(ui.form).toBeHidden()
}

test.describe('сценарии интерфейса', { tag: '@ожидает' }, () => {
  test('создать задачу: видна на «Сегодня» и после перезагрузки', async ({ page }) => {
    pending('нет экрана создания (features/capture пуста)')
    await open(page)
    await createTask(page)
    await expect(proposed(page).task(TITLE)).toBeVisible()
    await page.reload()
    await expect(proposed(page).task(TITLE)).toBeVisible()
  })

  test('перенести на завтра: уходит с «Сегодня», появляется в календаре', async ({ page }) => {
    pending('нет карточки задачи и переноса (features/task пуста)')
    const ui = proposed(page)
    await open(page)
    await ui.openTask(EXISTING).click()
    await ui.move.click()
    await ui.tomorrow.click()
    await open(page)
    await expect(ui.task(EXISTING)).toHaveCount(0)
    await open(page, '/calendar')
    await expect(ui.day(await dayLabel(page, 1)).getByText(EXISTING)).toBeVisible()
  })

  test('выполнить: отметка остаётся после перезагрузки и снимается', async ({ page }) => {
    pending('нет списка задач и отметки: TodayView.vue — заглушка')
    const ui = proposed(page)
    await open(page)
    await ui.done(EXISTING).check()
    await page.reload()
    await expect(ui.done(EXISTING)).toBeChecked()
    await ui.done(EXISTING).uncheck()
    await expect(ui.done(EXISTING)).not.toBeChecked()
  })

  test('добавить комментарий: виден в карточке после перезагрузки', async ({ page }) => {
    pending('нет карточки задачи (features/task пуста)')
    const ui = proposed(page)
    await open(page)
    await ui.openTask(EXISTING).click()
    await expect(page).toHaveURL(/[?&]task=[0-9a-f-]{36}/)
    await ui.comment.fill('QA: вывод')
    await ui.sendComment.click()
    await page.reload()
    await expect(ui.card.getByText('QA: вывод')).toBeVisible()
  })

  test('найти задачу в календаре', async ({ page }) => {
    pending('CalendarView.vue — заглушка, показывает только число задач')
    await open(page, '/calendar')
    await expect(proposed(page).day(await dayLabel(page, 0)).getByText(EXISTING)).toBeVisible()
  })

  test('найти задачу на карте по её месту', async ({ page }) => {
    pending('MapView.vue — заглушка, карты и меток нет')
    const ui = proposed(page)
    await open(page, '/map')
    for (const p of testData.places) await expect(ui.marker(p.name)).toBeVisible()
    await ui.marker('Тест: Центральный парк').click()
    await expect(page.getByText('Тест: пробежка 5 км')).toBeVisible()
  })

  test('весь путь: создать с местом → перенести → выполнить → комментарий → календарь → карта', async ({ page }) => {
    pending('нет ни одного из нужных экранов')
    const ui = proposed(page)
    const place = 'Тест: Байтерек'
    await open(page)
    await createTask(page, 0, place)
    await ui.openTask(TITLE).click()
    await ui.move.click()
    await ui.tomorrow.click()
    await open(page, '/calendar')
    const day = ui.day(await dayLabel(page, 1))
    await day.getByText(TITLE).click()
    await ui.comment.fill('QA: вывод')
    await ui.sendComment.click()
    await expect(ui.card.getByText('QA: вывод')).toBeVisible()
    await open(page, '/calendar')
    await ui.done(TITLE).check()
    await open(page, '/map')
    await ui.marker(place).click()
    await expect(page.getByText(TITLE)).toBeVisible()
  })

  test('ссылка ?task=<uuid> открывает карточку на любом пути', async ({ page }) => {
    pending('параметр task пока никто не читает (контракт §8)')
    const ui = proposed(page)
    await open(page)
    await ui.openTask(EXISTING).click()
    const id = new URL(page.url()).searchParams.get('task')
    for (const path of ['/', '/calendar', '/map', '/reviews']) {
      await open(page, `${path}?task=${id}`)
      await expect(ui.card.getByText(EXISTING)).toBeVisible()
    }
  })

  test('тестовые записи помечены', async ({ page }) => {
    pending('контракт §2 требует пометку is_test, списков задач ещё нет')
    await open(page)
    await expect(proposed(page).task(EXISTING).getByText('тест', { exact: true })).toBeVisible()
  })
})
