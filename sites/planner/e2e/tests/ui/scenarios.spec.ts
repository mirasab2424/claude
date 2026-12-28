import type { Page } from '@playwright/test'
import { expect, known, open, reload, test, testData, TODAY, TOMORROW } from '../../support/fixtures'
import { addTask, ui } from '../../support/ui'

/** Сценарии через настоящие кнопки. Начальные данные — contract/test-data.json, «сейчас» — среда, 16 декабря 2026, 10:00. */
const NEW = 'QA проверочное дело'
const CALL = 'Тест: позвонить родным'
const RUN = 'Тест: пробежка 5 км'
const WORDS = 'Тест: 20 новых слов'

const tomorrowInCalendar = (page: Page) => open(page, `/calendar?view=day&date=${TOMORROW}`)

test('создать: задача появляется на «Сегодня» и остаётся после перезагрузки', { tag: '@все-темы' }, async ({ page }) => {
  const u = ui(page)
  await open(page)
  await addTask(page, NEW)
  await expect(u.row(NEW)).toHaveCount(1)
  await reload(page)
  await expect(u.row(NEW)).toHaveCount(1)
})

test('создать строкой «завтра в 18:30 на час»: день, время и длительность понятны календарю', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await addTask(page, `${NEW} завтра в 18:30 на час`)
  await expect(u.row(NEW)).toHaveCount(0)
  await open(page, `/calendar?view=week&date=${TODAY}`)
  await expect(u.open(NEW)).toHaveAccessibleName(`${NEW} 18:30 · 1 ч`)
  await u.open(NEW).click()
  await expect(u.card.getByLabel('Другой день')).toHaveValue(TOMORROW)
  await expect(u.card.getByLabel('Начало')).toHaveValue('18:30')
})

test('создание отменяется', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await addTask(page, NEW)
  await u.undo.click()
  await expect(u.row(NEW)).toHaveCount(0)
  await reload(page)
  await expect(u.row(CALL)).toHaveCount(1)
  await expect(u.row(NEW)).toHaveCount(0)
})

test('перенести из карточки на завтра, найти в календаре, отменить', { tag: '@все-темы' }, async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.open(CALL).click()
  await u.card.getByRole('button', { name: 'На завтра' }).click()
  await expect(u.card).toBeHidden()
  await expect(u.toast).toContainText('Перенесено на завтра')
  await expect(u.row(CALL)).toHaveCount(0)
  await u.undo.click()
  await expect(u.row(CALL)).toHaveCount(1)

  await u.open(CALL).click()
  await u.card.getByRole('button', { name: 'На завтра' }).click()
  await expect(u.row(CALL)).toHaveCount(0)
  await tomorrowInCalendar(page)
  await expect(u.check(CALL)).toBeVisible()
})

test('перенести из календаря: «Завтра» в два нажатия', async ({ page }) => {
  const u = ui(page)
  await open(page, '/calendar')
  await page.getByRole('button', { name: `Перенести: ${WORDS}` }).click()
  await page.getByRole('dialog', { name: `Перенести «${WORDS}»` }).getByRole('button', { name: /^Завтра/ }).click()
  await expect(u.toast).toContainText('Перенесено на 17 декабря')
  await expect(u.check(WORDS)).toHaveCount(0)
  await tomorrowInCalendar(page)
  await expect(u.check(WORDS)).toBeVisible()
})

test('перенести смахиванием влево', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'жест есть только на сенсорном экране')
  const u = ui(page)
  await open(page)
  // В середину экрана: внизу строку закрывает меню.
  await u.open(CALL).evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const box = (await u.open(CALL).boundingBox())!
  const y = box.y + box.height / 2
  const touch = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await send('touchStart', 300)
  for (let x = 280; x >= 160; x -= 20) await send('touchMove', x)
  await send('touchEnd', 160)
  await expect(u.toast).toContainText('Перенесено на завтра')
  await expect(u.row(CALL)).toHaveCount(0)
})

test('выполнить: отметка, оценка и вывод сохраняются, видны в карточке и «Итогах»', { tag: '@все-темы' }, async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.check(CALL).click()
  await expect(u.check(CALL)).toBeChecked()
  const strip = u.row(CALL)
  await strip.getByRole('button', { name: 'Хорошо' }).click()
  await strip.getByLabel('Комментарий').fill('QA вывод')
  await strip.getByRole('button', { name: 'Готово' }).click()
  await reload(page)
  await u.finished.locator('summary').click()
  await expect(u.check(CALL)).toBeChecked()
  await u.open(CALL).click()
  await expect(u.card.getByRole('listitem').filter({ hasText: 'QA вывод' })).toContainText('хорошо')
  await u.cardClose.click()
  await page.getByRole('link', { name: 'Итоги', exact: true }).click()
  await page.getByRole('button', { name: 'Следующий период' }).click()
  await expect(page.getByRole('button', { name: `${CALL} · 4 из 5 QA вывод` })).toBeVisible()
})

test('вернуть выполненную в работу', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.check(CALL).click()
  await expect(u.check(CALL)).toBeChecked()
  await u.check(CALL).click()
  await expect(u.check(CALL)).not.toBeChecked()
  await reload(page)
  await expect(u.check(CALL)).not.toBeChecked()
})

test('добавить комментарий в карточке: остаётся после перезагрузки', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.open(CALL).click()
  await expect(page).toHaveURL(/[?&]task=[0-9a-f-]{36}/)
  await u.card.getByRole('button', { name: 'Сделано' }).click()
  await u.card.getByLabel('Новый комментарий').fill('QA вывод из карточки')
  await u.card.getByRole('button', { name: 'Добавить комментарий' }).click()
  await expect(u.card.getByRole('listitem').filter({ hasText: 'QA вывод из карточки' })).toHaveCount(1)
  await reload(page)
  await expect(u.card.getByRole('listitem').filter({ hasText: 'QA вывод из карточки' })).toHaveCount(1)
})

test('найти задачу в календаре: день, неделя, месяц', { tag: '@все-темы' }, async ({ page, isMobile }) => {
  const u = ui(page)
  await open(page, '/calendar')
  const scale = page.getByRole('group', { name: 'Масштаб календаря' })
  for (const view of ['День', 'Неделя', 'Месяц']) {
    await scale.getByRole('button', { name: view }).click()
    await expect(scale.getByRole('button', { name: view })).toHaveAttribute('aria-pressed', 'true')
    await expect(u.open(CALL)).toBeVisible()
    // На телефоне задачи месяца — цветные полоски, нажатие открывает день.
    if (isMobile && view === 'Месяц') break
    await u.open(CALL).click()
    await expect(u.cardTitle).toHaveValue(CALL)
    await u.cardClose.click()
    await expect(u.card).toBeHidden()
  }
  await page.getByRole('button', { name: /^17 декабря, задач/ }).click()
  await expect(page.getByRole('heading', { name: 'Четверг, 17 декабря' })).toBeVisible()
  await expect(u.open('Тест: силовая тренировка')).toBeVisible()
})

test('найти на карте: метка, история места, переход к задаче', { tag: '@все-темы' }, async ({ page }) => {
  const u = ui(page)
  await open(page, '/map')
  // Подсказка при первом заходе закрывает метку, см. A-8 ниже.
  await page.getByRole('complementary', { name: 'Подсказка' }).getByRole('button', { name: 'Понятно' }).click()
  const map = page.getByRole('region', { name: 'Карта мест' })
  for (const p of testData.places) await expect(page.getByRole('listitem').filter({ hasText: p.name })).toBeVisible()
  await map.getByRole('button', { name: 'Тест: Центральный парк' }).click()
  await expect(page.getByRole('heading', { name: 'Тест: Центральный парк' })).toBeVisible()
  await page.getByRole('button', { name: 'Тест: пробежка 4 км' }).click()
  await expect(u.cardTitle).toHaveValue('Тест: пробежка 4 км')
})

test('выполненная задача с местом сама становится посещением', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.check(RUN).click()
  await expect(u.check(RUN)).toBeChecked()
  await page.getByRole('link', { name: 'Карта' }).click()
  const park = page.getByRole('listitem').filter({ hasText: 'Тест: Центральный парк' })
  await expect(park).toContainText('сегодня')
  await expect(park).toContainText('3 раза')
  await park.getByRole('button').click()
  await expect(page.getByRole('button', { name: RUN })).toBeVisible()
})

test('повтор: после выполнения есть следующая запись, после отмены отметки её нет', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.check(WORDS).click()
  await expect(u.check(WORDS)).toBeChecked()
  // Будущие повторы календарь показывает без кружка; кружок есть только у настоящей записи.
  await tomorrowInCalendar(page)
  await expect(u.check(WORDS)).toHaveCount(1)
  await expect(u.check(WORDS)).not.toBeChecked()
  await open(page)
  await u.finished.locator('summary').click()
  await u.check(WORDS).click()
  await expect(u.finished).toHaveCount(0)
  await tomorrowInCalendar(page)
  await expect(u.open(WORDS)).toBeVisible()
  await expect(u.check(WORDS)).toHaveCount(0)
})

test('весь путь: создать → место → перенести → выполнить → комментарий → календарь → карта', { tag: '@все-темы' }, async ({ page }) => {
  const u = ui(page)
  await open(page)
  await addTask(page, NEW)
  await u.open(NEW).click()
  await u.card.getByRole('button', { name: /^Место/ }).click()
  await u.card.getByRole('button', { name: 'Тест: Байтерек' }).click()
  await u.card.getByRole('button', { name: 'На завтра' }).click()
  await expect(u.row(NEW)).toHaveCount(0)
  await tomorrowInCalendar(page)
  await u.check(NEW).click()
  await expect(u.check(NEW)).toBeChecked()
  await u.open(NEW).click()
  await u.card.getByLabel('Новый комментарий').fill('QA весь путь')
  await u.card.getByLabel('Новый комментарий').press('Enter')
  await expect(u.card.getByRole('listitem').filter({ hasText: 'QA весь путь' })).toHaveCount(1)
  await u.cardClose.click()
  await open(page, `/calendar?view=month&date=${TODAY}`)
  await expect(u.open(NEW)).toBeVisible()
  await open(page, '/map')
  await page.getByRole('listitem').filter({ hasText: 'Тест: Байтерек' }).getByRole('button').click()
  await expect(page.getByRole('button', { name: NEW })).toBeVisible()
})

test('ссылка ?task=<uuid> открывает карточку на любом пути, «назад» закрывает', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await u.open(CALL).click()
  await expect(u.cardTitle).toHaveValue(CALL)
  const id = new URL(page.url()).searchParams.get('task')
  await page.goBack()
  await expect(u.card).toBeHidden()
  for (const path of ['/calendar', '/map', '/reviews', '/settings']) {
    await page.goto(`${path}?task=${id}`)
    await expect(u.cardTitle).toHaveValue(CALL)
  }
})

test('тестовые записи помечены в списке, карточке и календаре', async ({ page }) => {
  const u = ui(page)
  await open(page)
  await expect(u.row(CALL).getByRole('img', { name: 'Тестовая запись' })).toBeVisible()
  await u.open(CALL).click()
  await expect(u.card.getByText('Тест', { exact: true })).toBeVisible()
  await open(page, '/calendar?view=week')
  await expect(u.open(CALL)).toHaveAccessibleName(/тест$/)
})

test('клавиатура: N открывает ввод, Enter добавляет, Esc закрывает', async ({ page, isMobile }) => {
  test.skip(isMobile, 'клавиатура есть у компьютера')
  const u = ui(page)
  await open(page)
  await page.keyboard.press('n')
  await expect(u.captureText).toBeFocused()
  await page.keyboard.type(NEW)
  await page.keyboard.press('Enter')
  await expect(u.capture.getByRole('status').filter({ hasText: NEW })).toBeVisible()
  await expect(u.captureText).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(u.capture).toBeHidden()
  await expect(u.row(NEW)).toHaveCount(1)
})

test('двойное нажатие на «Сделано» под дугой закрывает одну задачу, а не две', { tag: '@известная-ошибка' }, async ({ page }) => {
  known('A-6: после первого нажатия под той же кнопкой уже следующая задача (TodayView.vue, toggle(next.task))')
  await open(page)
  await expect(page.getByText(/^Сделано 0 из 4/)).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Сделано', exact: true }).dblclick()
  await expect(page.getByText(/^Сделано [1-4] из 4/)).toBeVisible()
  await expect(page.getByText(/^Сделано 1 из 4/)).toBeVisible()
})

test('название, набранное прямо перед перезагрузкой, сохраняется', { tag: '@известная-ошибка' }, async ({ page }) => {
  known('A-7: текст карточки пишется через 500 мс и при уходе со страницы не дописывается (TaskCard.vue, draft)')
  const u = ui(page)
  await open(page)
  await u.open(CALL).click()
  await u.cardTitle.fill(`${CALL} вечером`)
  await reload(page)
  await expect(u.cardTitle).toHaveValue(`${CALL} вечером`)
})

test('подсказка на карте не закрывает метки мест', { tag: '@известная-ошибка' }, async ({ page, isMobile }) => {
  test.skip(!isMobile, 'на компьютере подсказка стоит внизу слева')
  known('A-8: подсказка лежит поверх карты, а масштаб подбирается без её учёта (StartHost.vue, .hint.top)')
  await open(page, '/map')
  await expect(page.getByRole('complementary', { name: 'Подсказка' })).toBeVisible()
  await page.getByRole('region', { name: 'Карта мест' }).getByRole('button', { name: 'Тест: Центральный парк' }).click()
  await expect(page.getByRole('heading', { name: 'Тест: Центральный парк' })).toBeVisible()
})
