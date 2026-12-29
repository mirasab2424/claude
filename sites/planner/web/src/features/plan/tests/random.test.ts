import { expect, it } from 'vitest'
import type { Task } from '@/core/types'
import { toClock, toMinutes, weekdayOf } from '@/features/calendar/logic/dates'
import type { Plan, PlanInput } from '../logic'
import { autoKey } from '../logic'
import { addDays } from '@/core/dates'
import { HOURS, make, plan, WED } from './make'

/** Одинаковая последовательность при каждом запуске: найденную ошибку можно повторить по номеру дня. */
function random(seed: number) {
  let state = seed + 1
  const next = () => {
    state = (state * 48271) % 2147483647
    return state / 2147483647
  }
  for (let i = 0; i < 5; i++) next()
  return { int: (n: number) => Math.floor(next() * n), pick: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!, chance: (p: number) => next() < p }
}

function randomDay(seed: number): PlanInput {
  const r = random(seed)
  const date = addDays('2027-01-04', r.int(7))
  const tasks = Array.from({ length: r.int(16) }, (_, i): Task => {
    const horizon = r.pick(['day', 'day', 'day', 'day', 'week', 'month', 'year'] as const)
    return make(`t${i}`, {
      horizon, importance: r.pick(['must', 'need', 'want']), sort: i, moved_count: r.int(5),
      date: horizon === 'day' ? r.pick([date, date, date, addDays(date, -2), addDays(date, 1), null]) : horizon === 'week' ? '2027-01-04' : '2027-01-01',
      start_time: horizon === 'day' && r.chance(0.4) ? toClock(r.int(95) * 15) : null,
      duration_min: r.chance(0.8) ? 5 + r.int(40) * 5 : null,
      parent_id: r.chance(0.3) ? `t${r.int(16)}` : null,
      repeat_rule: horizon === 'day' && r.chance(0.15) ? r.pick(['FREQ=DAILY', 'FREQ=WEEKLY;BYDAY=MO,WE']) : null,
    })
  })
  for (const task of tasks) if (!task.date) task.start_time = null
  const auto = Object.fromEntries(tasks.filter(task => task.start_time && r.chance(0.4)).map(task => [task.id, task.start_time!]))
  return { date, tasks, auto, now: { date, minutes: r.int(1440) }, scope: 'day', logs: [], settings: HOURS, occurrences: () => [] }
}

const essential = (input: PlanInput) => input.tasks.filter(task => task.horizon === 'day' && task.date !== null && task.date <= input.date).map(task => task.id)
const where = (p: Plan) => [...p.items.map(item => item.key), ...p.standing.map(one => one.task.id), ...p.giveUp.map(item => item.key)]

it('300 случайных дней: ничего не теряется, не пересекается и не попадает в сон и работу', () => {
  for (let seed = 0; seed < 300; seed++) {
    const input = randomDay(seed)
    const p = plan(input.tasks, input)
    const at = `день ${seed}`
    const all = where(p)
    expect(new Set(all).size, at).toBe(all.length)
    for (const id of essential(input)) expect(all, at).toContain(id)

    const work = HOURS.work[weekdayOf(input.date)]
    const slots = p.items.map(item => ({ id: item.key, start: toMinutes(item.start!), end: toMinutes(item.start!) + item.duration }))
    for (const slot of slots) {
      expect(slot.start, at).toBeGreaterThanOrEqual(Math.max(input.now.minutes, 7 * 60))
      expect(slot.end, at).toBeLessThanOrEqual(23 * 60)
      if (work) expect(slot.end <= toMinutes(work.start) || slot.start >= toMinutes(work.end), at).toBe(true)
    }
    const busy = [...slots, ...p.standing.filter(one => one.start).map(one => ({ id: one.task.id, start: toMinutes(one.start!), end: toMinutes(one.start!) + one.duration }))]
      .sort((a, b) => a.start - b.start)
    busy.forEach((slot, i) => { if (i) expect(slot.start, `${at}: ${busy[i - 1]!.id} и ${slot.id}`).toBeGreaterThanOrEqual(busy[i - 1]!.end) })
  }
})

it('300 случайных дней: принятый план не предлагает перестроить себя', () => {
  for (let seed = 0; seed < 300; seed++) {
    const input = randomDay(seed)
    const p = plan(input.tasks, input)
    const auto = { ...input.auto }
    const gone = new Map(p.giveUp.map(item => [item.key, item.action]))
    const tasks = input.tasks.map((task): Task => {
      const item = p.items.find(one => one.key === task.id)
      const action = gone.get(task.id)
      if (item) {
        auto[autoKey(task)] = item.start!
        return { ...task, horizon: 'day', date: item.date, start_time: item.start, duration_min: task.duration_min ?? item.duration }
      }
      if (action?.kind === 'move') return { ...task, date: action.date, start_time: null }
      return action && action.kind !== 'none' ? { ...task, status: 'skipped' } : task
    })
    for (const item of p.items.filter(one => one.step)) {
      tasks.push(make(item.key, { title: item.task.title, importance: item.task.importance, parent_id: item.task.id, date: item.date, start_time: item.start, duration_min: item.duration }))
      auto[item.key] = item.start!
    }
    // Новые идеи могли освободиться, но уже стоящее не должно прыгать.
    const again = plan(tasks, { ...input, tasks, auto })
    const placed = new Set(p.items.map(item => item.key))
    expect(again.items.filter(item => placed.has(item.key) && !item.step).map(item => `${item.key} ${item.reason}`), `день ${seed}`).toEqual([])
  }
})

it('несколько тысяч задач считаются быстро', () => {
  const tasks = Array.from({ length: 5000 }, (_, i) => make(`x${i}`, i < 4500
    ? { title: `Дело ${i % 200}`, status: 'done', date: '2026-10-01', start_time: '18:00', duration_min: 30 }
    : { date: i % 2 ? null : WED, duration_min: 30 }))
  const from = performance.now()
  plan(tasks)
  plan(tasks, { scope: 'week' })
  // Запас большой: проверяем, что время не растёт квадратично, а не скорость машины.
  expect(performance.now() - from).toBeLessThan(1500)
})
