import { expect, heading, pending, test, testData } from '../../support/fixtures'
import { attach, openWithStore, readDb, record } from '../../support/store'

/**
 * УРОВЕНЬ ХРАНИЛИЩА. Действия вызываются из кода, а не кнопками: эти тесты не доказывают,
 * что сценарий доступен человеку. Интерфейс — в tests/ui/scenarios.spec.ts.
 */
const N = testData.tasks.length

const create = (page: import('@playwright/test').Page, draft: object = {}) =>
  page.evaluate(async (d) => {
    const { store, dates } = window.qa
    return store.createTask({ title: 'QA: задача', date: dates.today(), ...d })
  }, draft)

test.beforeEach(async ({ page }) => openWithStore(page))

test('тест получает тот же экземпляр хранилища, что и экран', async ({ page }) => {
  await expect(page.getByText(`Задач: ${N}`, { exact: true })).toBeVisible()
  await create(page)
  // Перезагрузки не было: число на экране изменилось через общую реактивность.
  await expect(page.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
})

test('создать: значения по умолчанию, очередь отправки, сохранность', async ({ page }) => {
  const task = await create(page)
  expect(task).toMatchObject({ number: null, status: 'open', importance: 'need', horizon: 'day', moved_count: 0, done_at: null, deleted_at: null, is_test: false })
  expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  const dirty = (await readDb(page, 'dirty')).find((d) => d.id === task.id)
  expect(Object.keys(dirty.fields)).toEqual(expect.arrayContaining(['title', 'date', 'status', 'created_at']))
  await page.reload()
  await expect(page.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
  expect(await record(page, 'tasks', task.id)).toEqual(task)
})

test('перенести: позже — счётчик растёт, раньше — нет, отмена возвращает', async ({ page }) => {
  const { id, date } = await create(page)
  const r = await page.evaluate(async (id) => {
    const { store, dates } = window.qa
    const day = (n: number) => dates.addDays(dates.today(), n)
    const state = () => { const t = store.get('tasks', id); return [t.date, t.moved_count] }
    const undo = await store.updateTask(id, { date: day(1) })
    const later = state()
    await undo()
    const undone = state()
    await store.updateTask(id, { date: day(3) })
    await store.updateTask(id, { date: day(2) })
    return { later, undone, last: state(), d1: day(1), d2: day(2) }
  }, id)
  expect(r.later).toEqual([r.d1, 1])
  expect(r.undone).toEqual([date, 0])
  expect(r.last).toEqual([r.d2, 1])
  await page.reload()
  expect(await record(page, 'tasks', id)).toMatchObject({ date: r.d2, moved_count: 1 })
})

test('выполнить с временем и выводом, отменить, выполнить снова', async ({ page }) => {
  const { id } = await create(page)
  const r = await page.evaluate(async (id) => {
    const { store, dates } = window.qa
    const state = () => {
      const t = store.get('tasks', id)
      return { status: t.status, doneToday: store.doneDay(t) === dates.today(), spent: store.spentMin(id), comments: store.commentsOf(id).map((c: any) => [c.body, c.rating]) }
    }
    const undo = await store.finishTask(id, 'done', { spent_min: 25, rating: 4, comment: '  QA: вывод  ' })
    const done = state()
    await undo()
    const undone = state()
    await store.finishTask(id)
    return { done, undone, again: state() }
  }, id)
  expect(r.done).toEqual({ status: 'done', doneToday: true, spent: 25, comments: [['QA: вывод', 4]] })
  expect(r.undone).toEqual({ status: 'open', doneToday: false, spent: null, comments: [] })
  // Время не указано — факт неизвестен, а не равен плану (контракт §3).
  expect(r.again).toEqual({ status: 'done', doneToday: true, spent: null, comments: [] })
  await page.reload()
  expect(await record(page, 'tasks', id)).toMatchObject({ status: 'done', done_at: expect.any(String) })
})

test('вернуть выполненную в работу', async ({ page }) => {
  const { id } = await create(page)
  await page.evaluate(async (id) => {
    await window.qa.store.finishTask(id)
    await window.qa.store.reopenTask(id)
  }, id)
  expect(await record(page, 'tasks', id)).toMatchObject({ status: 'open', done_at: null })
})

test('комментарий: сохраняется, попадает в «Итоги» и не теряется', async ({ page }) => {
  const { id } = await create(page)
  const comment = await page.evaluate((id) => window.qa.store.addComment(id, 'QA: вывод', 5), id)
  const total = testData.tasks.filter((t) => 'rating' in t).length + 1
  await page.getByRole('link', { name: 'Итоги' }).click()
  await expect(page.getByText(`Оценок: ${total}`, { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText(`Оценок: ${total}`, { exact: true })).toBeVisible()
  expect(await record(page, 'task_comments', comment.id)).toMatchObject({ task_id: id, body: 'QA: вывод', rating: 5 })
})

test('новая задача и место доходят до «Календаря» и «Карты»', async ({ page }) => {
  // Пока на этих экранах есть только числа. Поиск самой задачи — в tests/ui/scenarios.spec.ts.
  const place = await page.evaluate(() => window.qa.store.create('places', { name: 'QA: место', lat: 51.1, lng: 71.4 }))
  const task = await create(page, { place_id: place.id })
  await page.getByRole('link', { name: 'Календарь' }).click()
  await expect(page.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Карта' }).click()
  await expect(page.getByText(`Мест: ${testData.places.length + 1}`, { exact: true })).toBeVisible()
  expect((await record(page, 'tasks', task.id)).place_id).toBe(place.id)
})

test('удаление мягкое и отменяется', async ({ page }) => {
  const { id } = await create(page)
  await page.evaluate(async (id) => Object.assign(window, { undo: await window.qa.store.remove('tasks', id) }), id)
  await expect(page.getByText(`Задач: ${N}`, { exact: true })).toBeVisible()
  expect((await record(page, 'tasks', id)).deleted_at).toBeTruthy()
  await page.evaluate(() => (window as any).undo())
  await expect(page.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
})

test('правка в одной вкладке видна в другой', async ({ page, context }) => {
  const second = await context.newPage()
  await openWithStore(second, '/calendar')
  await create(page)
  await expect(second.getByText(`Задач: ${N + 1}`, { exact: true })).toBeVisible()
})

test('две вкладки, открытые первый раз одновременно, не удваивают данные', async ({ browser }) => {
  const fresh = await browser.newContext({ baseURL: test.info().project.use.baseURL ?? 'http://localhost:5173' })
  const pages = [await fresh.newPage(), await fresh.newPage()]
  await Promise.all(pages.map((p) => p.goto('/')))
  for (const p of pages) await expect(p.getByText(`Задач: ${N}`, { exact: true })).toBeVisible()
  expect((await readDb(pages[0]!, 'records')).filter((r) => r.table === 'tasks')).toHaveLength(N)
  await fresh.close()
})

test('без сети: создать, перенести, выполнить и прокомментировать', async ({ page, context }) => {
  await context.setOffline(true)
  const { id } = await create(page)
  await page.evaluate(async (id) => {
    const { store, dates } = window.qa
    await store.updateTask(id, { date: dates.addDays(dates.today(), 1) })
    await store.finishTask(id, 'done', { comment: 'QA: без сети' })
  }, id)
  await context.setOffline(false)
  await page.goto('/')
  await expect(heading(page, 'Сегодня')).toBeVisible()
  await attach(page)
  expect(await record(page, 'tasks', id)).toMatchObject({ status: 'done', moved_count: 1 })
  expect(await page.evaluate((id) => window.qa.store.commentsOf(id).map((c: any) => c.body), id)).toEqual(['QA: без сети'])
})

test('повторяющаяся задача после выполнения получает следующую запись', { tag: '@ожидает' }, async ({ page }) => {
  pending('A-3: правило повторов не подключено, registerRepeat никто не вызывает')
  const { id } = await create(page, { repeat_rule: 'FREQ=DAILY' })
  const next = await page.evaluate(async (id) => {
    const { store, dates } = window.qa
    await store.finishTask(id)
    const t = store.tasks.find((t: any) => t.series_id === id)
    return t && { date: t.date, expected: dates.addDays(dates.today(), 1), status: t.status }
  }, id)
  expect(next).toBeTruthy()
  expect(next).toMatchObject({ date: next!.expected, status: 'open' })
})

test('повторная отметка «выполнено» не удваивает время и вывод', { tag: '@ожидает' }, async ({ page }) => {
  pending('A-4: finishTask не проверяет, что задача уже выполнена (store.ts:163)')
  const { id } = await create(page)
  const r = await page.evaluate(async (id) => {
    const { store } = window.qa
    const extra = { spent_min: 25, comment: 'QA: вывод' }
    // Двойное нажатие: второй вызов приходит раньше, чем закончился первый.
    await Promise.all([store.finishTask(id, 'done', extra), store.finishTask(id, 'done', extra)])
    return { spent: store.spentMin(id), comments: store.commentsOf(id).length }
  }, id)
  expect(r).toEqual({ spent: 25, comments: 1 })
})

test('правка несуществующей задачи не создаёт задачу без названия', { tag: '@ожидает' }, async ({ page }) => {
  pending('A-5: commit создаёт запись, если id не найден (store.ts:57)')
  const created = await page.evaluate(async () => {
    const { store, dates } = window.qa
    const before = store.tasks.length
    await store.updateTask('11111111-1111-4111-8111-111111111111', { date: dates.today() })
    return store.tasks.length - before
  })
  expect(created).toBe(0)
})
