import { describe, expect, it } from 'vitest'
import type { PlanInput } from '../logic'
import { answers, at, brief, make, plan as day, WED } from './make'

const MON = '2027-01-04'
const plan = (tasks: PlanInput['tasks'], extra: Partial<PlanInput> = {}) => day(tasks, { scope: 'week', date: MON, now: at(6, 0, MON), ...extra })
const week = (id: string, extra = {}) => make(id, { horizon: 'week', date: MON, ...extra })

describe('неделя', () => {
  it('раскладывает задачи недели по свободным дням, одинаковые типы — по разным', () => {
    const p = plan([week('a', { duration_min: 60, area_id: 'sport' }), week('b', { duration_min: 60, area_id: 'sport' })])
    expect(brief(p)).toEqual(['a 2027-01-09', 'b 2027-01-10'])
    expect(p.items.every(item => item.start === null)).toBe(true)
  })

  it('большое дело делится на части по разным дням', () => {
    const p = plan([week('big', { duration_min: 300 })])
    expect(p.items.map(item => [item.step, item.duration])).toEqual(Array(4).fill([true, 75]))
    expect(new Set(p.items.map(item => item.date)).size).toBe(4)
    // Одна часть уже есть — предлагаем только остаток.
    const more = plan([week('big', { duration_min: 300 }), make('part', { parent_id: 'big', date: MON, duration_min: 240 })])
    expect(more.items).toMatchObject([{ key: 'big#2', duration: 60 }])
  })

  it('перегруженный день отдаёт менее важное', () => {
    const p = plan([
      make('must', { importance: 'must', duration_min: 300 }),
      make('want', { importance: 'want', duration_min: 200 }),
    ])
    expect(p.items).toMatchObject([{ key: 'want', kind: 'moved', reason: 'В свой день не помещается' }])
    expect(p.items[0]!.date).not.toBe(WED)
  })

  it('прошедшие дни не предлагаются, с воскресенья остаток уходит на следующую неделю', () => {
    const p = plan(['a', 'b', 'c'].map(id => week(id, { duration_min: 110 })), { now: at(19, 0, '2027-01-10') })
    expect(p.days.map(one => one.date)).toEqual(['2027-01-10'])
    expect(p.items).toHaveLength(1)
    expect(answers(p)).toEqual(['b move 2027-01-11', 'c move 2027-01-11'])
    expect(plan([week('a')], { now: at(6, 0, '2027-01-11') })).toMatchObject({ days: [], items: [] })
  })

  it('долг ставится в ближайший день', () => {
    expect(brief(plan([make('debt', { date: '2027-01-02', duration_min: 30 })]))).toEqual([`debt ${MON}`])
  })

  it('необязательного немного', () => {
    expect(plan(Array.from({ length: 20 }, (_, i) => make(`i${i}`, { date: null, duration_min: 30 }))).items).toHaveLength(5)
  })
})
