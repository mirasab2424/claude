// Второй круг: экраны и новые части. Правило повторов настоящее.
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { entriesToOps } from '@/features/capture/save'
import { firstOccurrence, nextDate, occurrences } from '@/features/capture/repeat'
import { addDays, periodEnd, weekday } from '@/core/dates'
import { uuidv5 } from '@/core/uuid'
import { closePlan, duePeriods, leftovers } from '@/features/reviews/logic/close'
import { saveClose } from '@/features/reviews/save'
import { open, type Device } from './device'

const at = (y: number, m: number, d: number, h: number) => vi.useFakeTimers({ toFake: ['Date'], now: new Date(y, m - 1, d, h) })
const day = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

/** То же, что кнопка закрытия на экране «Итоги». */
async function closeAll(d: Device, extra = {}) {
  const now = new Date()
  const data = { tasks: d.store.tasks.map((t) => ({ ...t, spent_min: null })), comments: [], areas: [], reviews: d.store.reviews }
  const due = duePeriods(data, now)
  await saveClose(d.store as never, closePlan(due, leftovers(data, due, day(now)), now, extra))
  return due
}

beforeEach(() => vi.unstubAllGlobals())
afterEach(() => void vi.useRealTimers())

it('C-09 длинное название с эмодзи на границе не обрезается посередине знака', () => {
  const task = { title: `${'а'.repeat(298)}🎉${'б'.repeat(20)}`, importance: 'need', areaId: null, newArea: null, horizon: 'day', date: null, startTime: null, durationMin: null, repeatRule: null, notes: '', place: null }
  const { ops } = entriesToOps([{ task: task as never }], { areas: [], places: [], tasks: [] }, '2027-01-06')
  const title = (ops[0]!.patch as { title: string }).title as string & { isWellFormed(): boolean }
  expect(title.isWellFormed()).toBe(true)
})

it('C-09 загрузка из календаря не разрезает эмодзи в длинном описании', async () => {
  const { readIcs } = await import('@/features/exchange/fromIcs')
  const text = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:qa-1', 'DTSTART;VALUE=DATE:20270107', 'SUMMARY:Тест', `DESCRIPTION:${'а'.repeat(18_999)}🎉 конец`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const notes = readIcs(text, '2027-01-06', 'UTC').items[0]!.notes as string & { isWellFormed(): boolean }
  expect(notes.isWellFormed()).toBe(true)
})

it('C-08 пока правка не сохраняется на устройстве, экран об этом говорит', async () => {
  const d = await open()
  const { default: AppShell } = await import('@/shell/AppShell.vue')
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:x(.*)*', component: { render: () => null } }] })
  await router.push('/')
  const page = mount(AppShell, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  const before = document.body.textContent
  d.core.saveState.failed = true
  await flushPromises()
  const after = document.body.textContent
  page.unmount()
  expect(after).not.toBe(before)
})

it('C-25 перенос на день позже не сбивает шаг «раз в две недели»', async () => {
  at(2027, 1, 10, 9) // воскресенье
  const d = await open()
  d.core.registerRepeat(nextDate)
  const t = await d.store.createTask({ title: 'а', date: '2027-01-10', repeat_rule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU' })
  await d.store.updateTask(t.id, { date: '2027-01-11' })
  at(2027, 1, 11, 9)
  await d.store.finishTask(t.id)
  expect(d.store.get('tasks', uuidv5('next', t.id))!.date).toBe('2027-01-24')
})

it('C-25 перенос на день позже не сбивает шаг «раз в три месяца»', async () => {
  at(2027, 1, 31, 9)
  const d = await open()
  d.core.registerRepeat(nextDate)
  const t = await d.store.createTask({ title: 'а', date: '2027-01-31', repeat_rule: 'FREQ=MONTHLY;INTERVAL=3;BYMONTHDAY=31' })
  await d.store.updateTask(t.id, { date: '2027-02-01' })
  at(2027, 2, 1, 9)
  await d.store.finishTask(t.id)
  expect(d.store.get('tasks', uuidv5('next', t.id))!.date).toBe('2027-04-30')
})

it('C-26 утром закрыли вчерашний день: ежедневная задача остаётся и на сегодня', async () => {
  at(2027, 1, 5, 20)
  const d = await open()
  d.core.registerRepeat(nextDate)
  await d.store.createTask({ title: 'а', date: '2027-01-05', repeat_rule: 'FREQ=DAILY' })
  at(2027, 1, 6, 8)
  expect((await closeAll(d)).map((p) => p.start)).toEqual(['2027-01-05'])
  expect(d.store.tasks.filter((t) => t.status === 'open').map((t) => t.date)).toEqual(['2027-01-06'])
})

it('C-27 дневная задача, отложенная «На следующей неделе», считается перенесённой', async () => {
  at(2027, 1, 6, 9)
  const d = await open()
  const { default: CalendarView } = await import('@/features/calendar/CalendarView.vue')
  const t = await d.store.createTask({ title: 'Тест', date: '2027-01-06', start_time: '10:00' })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/calendar', component: CalendarView }] })
  await router.push('/calendar?view=day')
  const page = mount(CalendarView, { global: { plugins: [router] }, attachTo: document.body })
  await page.get('[aria-label="Перенести: Тест"]').trigger('click')
  await page.findAll('.cal-quick button').find((b) => b.text().startsWith('На следующей неделе'))!.trigger('click')
  await flushPromises()
  await vi.waitFor(() => expect(d.store.get('tasks', t.id)).toMatchObject({ horizon: 'week', date: '2027-01-11' }))
  page.unmount()
  expect(d.store.get('tasks', t.id)!.moved_count).toBe(1)
})

// Проверенное без ошибок.
it('ок: правило повторов совпадает с перебором дней', () => {
  const pad = (n: number) => String(n).padStart(2, '0')
  const month = (d: string) => +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1
  const week = (d: string) => Math.floor(Date.parse(addDays(d, 1 - weekday(d))) / 6048e5 + 1)
  const dom = (d: string, n: number) => d === `${d.slice(0, 7)}-${pad(Math.min(n, +periodEnd('month', d).slice(8)))}`
  const codes = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
  const start = '2027-12-30'
  const cases: [string, (d: string) => boolean][] = []
  for (const n of [1, 2, 3, 5]) {
    cases.push([`FREQ=DAILY;INTERVAL=${n}`, (d) => ((Date.parse(d) - Date.parse(start)) / 864e5) % n === 0])
    cases.push([`FREQ=WEEKLY;INTERVAL=${n};BYDAY=MO,TH,SU`, (d) => (week(d) - week(start)) % n === 0 && ['MO', 'TH', 'SU'].includes(codes[weekday(d) - 1]!)])
    for (const m of [1, 29, 30, 31]) cases.push([`FREQ=MONTHLY;INTERVAL=${n};BYMONTHDAY=${m}`, (d) => (month(d) - month(start)) % n === 0 && dom(d, m)])
  }
  cases.push(['FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', (d) => d.slice(5, 7) === '02' && dom(d, 29)])
  for (const [rule, match] of cases) {
    const want: string[] = []
    for (let d = start; d <= '2029-03-05'; d = addDays(d, 1)) if (match(d)) want.push(d)
    expect(occurrences(rule, start, start, '2029-03-05'), rule).toEqual(want)
    const until = `${rule};UNTIL=20280229`
    expect(occurrences(until, start, start, '2029-03-05'), until).toEqual(want.filter((d) => d <= '2028-02-29'))
    for (const d of ['2027-12-31', '2028-02-28', '2028-02-29']) {
      expect(nextDate(rule, start, d), `${rule} после ${d}`).toBe(want.find((x) => x > d) ?? firstOccurrence(rule, start, addDays(d, 1)))
      expect(nextDate(until, start, d)).toBe(want.find((x) => x > d && x <= '2028-02-29') ?? null)
    }
  }
})

it('ок: закрытый день второй раз не предлагается', async () => {
  at(2027, 1, 5, 20)
  const d = await open()
  await d.store.createTask({ title: 'а', date: '2027-01-05' })
  expect((await closeAll(d)).length).toBeGreaterThan(0)
  expect(await closeAll(d)).toEqual([])
  expect(d.store.tasks[0]).toMatchObject({ date: '2027-01-06', moved_count: 1 })
})
