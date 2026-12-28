import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { addDays, localDay, periodEnd, periodStart, today, weekday } from '@/core/dates'
import { uuidv5 } from '@/core/uuid'
import { open } from './device'

const daily = (_r: string, _d: string, after: string) => addDays(after, 1)
beforeEach(() => vi.unstubAllGlobals())
afterEach(() => vi.useRealTimers())

it('C-05 повторяющаяся задача не обрывается после выполнения', async () => {
  const d = await open()
  await import('@/App.vue') // правило подключает само приложение, как в main.ts
  const t = await d.store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  await d.store.finishTask(t.id)
  expect(d.store.tasks.filter((x) => x.status === 'open').map((x) => x.date)).toEqual([addDays(today(), 1)])
})

it('C-11 время из формы завершения — итог, а не прибавка к таймеру', async () => {
  const d = await open()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T10:00:00Z') })
  const t = await d.store.createTask({ title: 'а' })
  await d.store.startTimer(t.id)
  vi.setSystemTime(new Date('2026-12-28T10:30:00Z'))
  await d.store.finishTask(t.id, 'done', { spent_min: 30 })
  expect(d.store.spentMin(t.id)).toBe(30)
})

it('C-12 после синхронизации с другим устройством идёт один таймер', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'а' })
  await d.store.startTimer(t.id)
  const mine = d.store.runningTimer!
  const early = 'aaaaaaaa-0000-4000-8000-000000000001'
  await d.core.applyRemote({ time_logs: [{ ...mine, id: early, started_at: new Date(Date.parse(mine.started_at) - 60000).toISOString(), source: 'phone' }] })
  // Лишний таймер закрывает модуль фокуса: он стоит в каркасе на всех экранах.
  const { default: FocusHost } = await import('@/features/focus')
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
  await router.push('/')
  const page = mount(FocusHost, { global: { plugins: [router] } })
  await vi.waitFor(() => expect(d.store.timeLogs.filter((l) => l.duration_sec === null).map((l) => l.id)).toEqual([mine.id]), 5000)
  expect(d.store.get('time_logs', early)!.duration_sec).toBe(60)
  page.unmount()
})

it('C-13 отмена отметки не удаляет следующую запись, если её уже выполнили', async () => {
  const d = await open()
  d.core.registerRepeat(daily)
  const t = await d.store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  const undo = await d.store.finishTask(t.id)
  const next = uuidv5('next', t.id)
  await d.store.finishTask(next)
  await undo()
  expect(d.store.get('tasks', next)).toMatchObject({ status: 'done', deleted_at: null })
})

it('C-13 отмена пропуска после выполнения не оставляет открытую задачу с done_at', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'а', date: today() })
  const undo = await d.store.finishTask(t.id, 'skipped')
  await d.store.finishTask(t.id, 'done')
  await undo()
  const now = d.store.get('tasks', t.id)!
  expect((now.status === 'done') === (now.done_at !== null)).toBe(true)
})

it('C-13 повторная отметка возвращает следующую запись с её заметками', async () => {
  const d = await open()
  d.core.registerRepeat(daily)
  const t = await d.store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  await d.store.finishTask(t.id)
  const next = uuidv5('next', t.id)
  await d.store.updateTask(next, { notes: 'взять коврик' })
  await d.store.reopenTask(t.id)
  await d.store.finishTask(t.id)
  expect(d.store.get('tasks', next)).toMatchObject({ deleted_at: null, notes: 'взять коврик' })
})

it('C-14 другой день внутри той же недели — не перенос недельной задачи', async () => {
  const d = await open()
  const t = await d.store.createTask({ title: 'а', horizon: 'week', date: '2026-12-28' })
  await d.store.updateTask(t.id, { date: '2026-12-30' })
  expect(d.store.get('tasks', t.id)!.moved_count).toBe(0)
})

// Ниже — проверенное без ошибок: эти тесты зелёные и сейчас.
it('ок: пропуск, затем выполнение и возврат не плодят записи повтора', async () => {
  const d = await open()
  d.core.registerRepeat(daily)
  const t = await d.store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY', is_test: true })
  await d.store.finishTask(t.id, 'skipped')
  await d.store.finishTask(t.id, 'done')
  expect(d.store.tasks).toHaveLength(2)
  expect(d.store.tasks.every((x) => x.is_test)).toBe(true)
  await d.store.reopenTask(t.id)
  expect(d.store.tasks.map((x) => x.id)).toEqual([t.id])
  expect(d.store.get('tasks', t.id)).toMatchObject({ status: 'open', done_at: null })
})

it('ок: дни и границы периодов не зависят от пояса и перевода часов', () => {
  let day = '2026-01-01'
  for (let i = 0; i < 1100; i++) {
    const next = addDays(day, 1)
    expect(addDays(next, -1)).toBe(day)
    expect(weekday(next)).toBe((weekday(day) % 7) + 1)
    for (const h of ['week', 'month', 'year'] as const) {
      expect(periodStart(h, day) <= day && day <= periodEnd(h, day)).toBe(true)
      expect(periodStart(h, addDays(periodEnd(h, day), 1))).toBe(addDays(periodEnd(h, day), 1))
    }
    day = next
  }
  expect(periodEnd('month', '2026-01-31')).toBe('2026-01-31')
  expect(periodEnd('month', '2026-03-31')).toBe('2026-03-31')
  const x = new Date(2026, 2, 29, 0, 0, 1)
  expect(localDay(x)).toBe('2026-03-29')
  expect(localDay(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31')
})
