import type { Page } from '@playwright/test'
import { expect, known, open, reload, test, testData } from '../../support/fixtures'
import { count, openWithStore, readDb, record } from '../../support/store'
import { ui } from '../../support/ui'

/**
 * УРОВЕНЬ ХРАНИЛИЩА. Действия вызываются из кода, а не кнопками: эти тесты не доказывают,
 * что сценарий доступен человеку. Интерфейс — в tests/ui/scenarios.spec.ts, работа без сети — в tests/offline.
 */
const N = testData.tasks.length

const create = (page: Page, draft: object = {}) =>
  page.evaluate(async (d) => {
    const { store, dates } = window.qa
    return store.createTask({ title: 'QA: задача', date: dates.today(), ...d })
  }, draft)

test('две вкладки, открытые первый раз одновременно, не удваивают данные', async ({ page, context }) => {
  const second = await context.newPage()
  await Promise.all([page.goto('/'), second.goto('/')])
  for (const p of [page, second]) await expect(p.getByText('Сделано 0 из 4')).toBeVisible()
  expect((await readDb(page, 'records')).filter((r) => r.table === 'tasks')).toHaveLength(N)
})

test.describe('действия', () => {
  test.beforeEach(async ({ page }) => openWithStore(page))

  test('тест получает тот же экземпляр хранилища, что и экран', async ({ page }) => {
    expect(await count(page)).toBe(N)
    await create(page)
    // Перезагрузки не было: строка появилась через общую реактивность.
    await expect(ui(page).row('QA: задача')).toHaveCount(1)
  })

  test('создать: значения по умолчанию, очередь отправки, сохранность', async ({ page }) => {
    const task = await create(page)
    expect(task).toMatchObject({ number: null, status: 'open', importance: 'need', horizon: 'day', moved_count: 0, done_at: null, deleted_at: null, is_test: false })
    expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    const dirty = (await readDb(page, 'dirty')).find((d) => d.id === task.id)
    expect(Object.keys(dirty.fields)).toEqual(expect.arrayContaining(['title', 'date', 'status', 'created_at']))
    await reload(page)
    await expect(ui(page).row('QA: задача')).toHaveCount(1)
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
    await reload(page)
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
    await reload(page)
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

  test('комментарий с оценкой не теряется', async ({ page }) => {
    const { id } = await create(page)
    const comment = await page.evaluate((id) => window.qa.store.addComment(id, 'QA: вывод', 5), id)
    await reload(page)
    expect(await record(page, 'task_comments', comment.id)).toMatchObject({ task_id: id, body: 'QA: вывод', rating: 5 })
  })

  test('удаление мягкое и отменяется', async ({ page }) => {
    const { id } = await create(page)
    await page.evaluate(async (id) => Object.assign(window, { undo: await window.qa.store.remove('tasks', id) }), id)
    await expect(ui(page).row('QA: задача')).toHaveCount(0)
    expect((await record(page, 'tasks', id)).deleted_at).toBeTruthy()
    await page.evaluate(() => (window as any).undo())
    await expect(ui(page).row('QA: задача')).toHaveCount(1)
  })

  test('правка в одной вкладке видна в другой', async ({ page, context }) => {
    const second = await context.newPage()
    await open(second, '/calendar')
    await create(page)
    await expect(ui(second).check('QA: задача')).toBeVisible()
  })

  test('повторяющаяся задача после выполнения получает следующую запись по правилу', async ({ page }) => {
    // Среда, 16 декабря: каждый вторник и четверг → 17 декабря, дальше 22-е.
    const { id } = await create(page, { repeat_rule: 'FREQ=WEEKLY;BYDAY=TU,TH' })
    const dates = await page.evaluate(async (id) => {
      const { store } = window.qa
      const next = () => store.tasks.find((t: any) => t.series_id === id && t.status === 'open')
      await store.finishTask(id)
      const first = next()
      await store.finishTask(first.id)
      return [first.date, next().date]
    }, id)
    expect(dates).toEqual(['2026-12-17', '2026-12-22'])
  })

  test('повторная отметка «выполнено» не удваивает время и вывод', { tag: '@известная-ошибка' }, async ({ page }) => {
    known('A-4: finishTask не проверяет, что задача уже выполнена (store.ts:163)')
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

  test('правка несуществующей задачи не создаёт задачу без названия', { tag: '@известная-ошибка' }, async ({ page }) => {
    known('A-5: commit создаёт запись, если id не найден (store.ts:57)')
    const created = await page.evaluate(async () => {
      const { store, dates } = window.qa
      const before = store.tasks.length
      await store.updateTask('11111111-1111-4111-8111-111111111111', { date: dates.today() })
      return store.tasks.length - before
    })
    expect(created).toBe(0)
  })
})
