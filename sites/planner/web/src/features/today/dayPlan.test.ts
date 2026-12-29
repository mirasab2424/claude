import { describe, expect, it } from 'vitest'
import type { TaskView } from '@/ui'
import { buildDay, pickNext } from './dayPlan'

let n = 0
const task = (p: Partial<TaskView>): TaskView => ({
  id: `t${++n}`, number: n, title: 'Тест', importance: 'need', area_id: null, horizon: 'day', parent_id: null, date: '2027-01-06',
  start_time: null, duration_min: null, repeat_rule: null, status: 'open', notes: '', place_id: null, ...p,
})
const DAY = '2027-01-06' // среда

describe('buildDay', () => {
  it('раскладывает задачи: по времени, без времени по важности, сделанные отдельно', () => {
    const late = task({ start_time: '18:00' })
    const early = task({ start_time: '09:00', duration_min: 60 })
    const want = task({ importance: 'want', duration_min: 15 })
    const must = task({ importance: 'must' })
    const done = task({ status: 'done' })
    const skipped = task({ status: 'skipped' })
    const p = buildDay([late, early, want, must, done, skipped], DAY, DAY)
    expect(p.timed).toEqual([early, late])
    expect(p.anytime).toEqual([must, want])
    expect(p.finished).toEqual([done, skipped])
    expect([p.done, p.total, p.leftMin]).toEqual([1, 5, 75])
  })

  it('держит только что сделанную задачу на месте, но уже считает её', () => {
    const t = task({ start_time: '09:00', duration_min: 60, status: 'done' })
    const p = buildDay([t], DAY, DAY, t.id)
    expect(p.timed).toEqual([t])
    expect(p.finished).toEqual([])
    expect([p.done, p.total, p.leftMin]).toEqual([1, 1, 0])
    expect(pickNext(p, 9 * 60)).toBeNull()
  })

  it('показывает просроченное только на сегодняшнем дне', () => {
    const old = task({ date: '2027-01-04' })
    expect(buildDay([old], DAY, DAY).overdue).toEqual([old])
    expect(buildDay([old], '2027-01-07', DAY).overdue).toEqual([])
  })

  it('берёт цели текущего периода и считает их шаги', () => {
    const week = task({ horizon: 'week', date: '2027-01-10' }) // воскресенье той же недели
    const nextWeek = task({ horizon: 'week', date: '2027-01-11' })
    const year = task({ horizon: 'year', date: '2027-12-31' })
    const steps = [task({ parent_id: week.id, status: 'done' }), task({ parent_id: week.id }), task({ parent_id: week.id, status: 'skipped' })]
    const { goals } = buildDay([year, nextWeek, week, ...steps], DAY, DAY)
    expect(goals.map((g) => g.task)).toEqual([week, year])
    expect(goals[0]).toMatchObject({ done: 1, total: 2 })
  })

  it('показывает и будущую цель, если шаг к ней стоит на этот день', () => {
    const next = task({ horizon: 'month', date: '2027-02-01' })
    const step = task({ parent_id: next.id })
    expect(buildDay([next], DAY, DAY).goals).toEqual([])
    expect(buildDay([next, step], DAY, DAY).goals.map((g) => g.task)).toEqual([next])
  })
})

describe('pickNext', () => {
  const a = task({ start_time: '09:00', duration_min: 60 })
  const b = task({ start_time: '12:00' })
  const free = task({ importance: 'must' })
  const plan = buildDay([a, b, free], DAY, DAY)
  it('идущая, ближайшая, потом свободная', () => {
    expect(pickNext(plan, 9 * 60 + 20)).toMatchObject({ task: a, state: 'now', inMin: 40 })
    expect(pickNext(plan, 10 * 60)).toMatchObject({ task: free, state: 'free', inMin: 120 })
    expect(pickNext(plan, 11 * 60 + 30)).toMatchObject({ task: b, state: 'soon', inMin: 30 })
    expect(pickNext(buildDay([a, b], DAY, DAY), 10 * 60)).toMatchObject({ task: b, state: 'soon', inMin: 120 })
    expect(pickNext(plan, 20 * 60)).toMatchObject({ task: free, state: 'free' })
    expect(pickNext(buildDay([], DAY, DAY), 0)).toBeNull()
  })
})
