import { describe, expect, it } from 'vitest'
import { dayLoad, findSlot, overdue, personalSlots, weekLoad, type DaySettings } from '../logic/freeTime'
import { make } from './make'

// Вымышленное расписание: работа с 10 до 14 в понедельник–четверг.
const work = { start: '10:00', end: '14:00' }
const settings: DaySettings = {
  awake: { start: '08:00', end: '22:00' },
  work: [work, work, work, work, null, null, null],
  routine_min: 120,
}
const WED = '2027-01-06'
const before = { date: '2027-01-04', minutes: 0 }

describe('свободное время дня', () => {
  it('вычитает работу и быт', () => {
    expect(personalSlots(WED, settings, before)).toEqual([{ start: 480, end: 600 }, { start: 840, end: 1320 }])
    expect(dayLoad(WED, [], settings, before).free).toBe(8 * 60)
    expect(dayLoad('2027-01-09', [], settings, before).free).toBe(12 * 60)
  })

  it('сегодня считает только оставшиеся часы', () => {
    const evening = { date: WED, minutes: 20 * 60 }
    expect(personalSlots(WED, settings, evening)).toEqual([{ start: 1200, end: 1320 }])
    // Остались 2 из 10 личных часов, значит и быта осталась пятая часть: 24 минуты.
    expect(dayLoad(WED, [], settings, evening).free).toBe(96)
  })

  it('в прошедшем дне места нет', () => {
    expect(dayLoad('2027-01-03', [make('a', { date: '2027-01-03', duration_min: 60 })], settings, before))
      .toMatchObject({ free: 0, planned: 0, overflow: [] })
  })

  it('задача в рабочие часы не тратит личное время', () => {
    const load = dayLoad(WED, [make('a', { start_time: '13:00', duration_min: 120 })], settings, before)
    expect(load.planned).toBe(60)
  })

  it('утренняя несделанная задача вечером всё ещё требует времени', () => {
    const load = dayLoad(WED, [make('a', { start_time: '08:00', duration_min: 90 })], settings, { date: WED, minutes: 20 * 60 })
    expect(load.planned).toBe(90)
  })

  it('место сначала получают важные задачи', () => {
    const load = dayLoad(WED, [
      make('want', { importance: 'want', duration_min: 120 }),
      make('must', { importance: 'must', duration_min: 300 }),
      make('need', { importance: 'need', duration_min: 120 }),
    ], settings, before)
    expect(load.overflow.map(task => task.id)).toEqual(['want'])
    expect(load.left).toBe(-60)
  })

  it('задачи без оценки показывает отдельно, сделанные не считает', () => {
    const load = dayLoad(WED, [make('a'), make('b', { status: 'done', duration_min: 60 })], settings, before)
    expect(load).toMatchObject({ planned: 0, unestimated: [{ id: 'a' }] })
  })
})

describe('неделя', () => {
  it('не считает дважды задачу недели, разбитую на дни', () => {
    const tasks = [
      make('week', { horizon: 'week', duration_min: 180 }),
      make('step', { parent_id: 'week', duration_min: 60 }),
      make('other', { horizon: 'week', duration_min: 30 }),
    ]
    const load = weekLoad(WED, tasks, settings, before)
    expect(load.planned).toBe(90)
    expect(load.unscheduled.map(task => task.id)).toEqual(['other'])
    expect(load.free).toBe(4 * 480 + 3 * 720)
  })

})

describe('поиск окна', () => {
  it('обходит работу и занятое время', () => {
    const tasks = [make('a', { start_time: '08:00', duration_min: 60 })]
    expect(findSlot(WED, 60, tasks, settings, before)).toBe('09:00')
    expect(findSlot(WED, 90, tasks, settings, before)).toBe('14:00')
    expect(findSlot(WED, 600, tasks, settings, before)).toBeNull()
  })

  it('сегодня предлагает время после текущего, ровно по четвертям часа', () => {
    expect(findSlot(WED, 30, [], settings, { date: WED, minutes: 15 * 60 + 7 })).toBe('15:15')
  })
})

it('собирает несделанное за прошлые дни, свежее сверху', () => {
  const tasks = [
    make('old', { date: '2027-01-02' }), make('fresh', { date: '2027-01-05' }), make('done', { date: '2027-01-05', status: 'done' }),
    make('today'), make('ancient', { date: '2026-10-01' }),
  ]
  expect(overdue(tasks, WED).map(task => task.id)).toEqual(['fresh', 'old'])
})

describe('дела через полночь', () => {
  const trip = make('trip', { date: '2027-01-05', start_time: '20:00', duration_min: 40 * 60 })

  it('занимают и следующие дни', () => {
    // Со вторника 20:00 до четверга 12:00: среда занята целиком, в четверг — утро до работы.
    expect(dayLoad(WED, [trip], settings, before)).toMatchObject({ planned: 600, overflow: [] })
    expect(dayLoad('2027-01-07', [trip], settings, before).planned).toBe(120)
    expect(dayLoad('2027-01-08', [trip], settings, before).planned).toBe(0)
    expect(findSlot(WED, 30, [trip], settings, before)).toBeNull()
  })

  it('вытесняют то, что без времени', () => {
    expect(dayLoad(WED, [trip, make('a', { duration_min: 60 })], settings, before).overflow.map(task => task.id)).toEqual(['a'])
  })

  it('не считаются хвостом, пока идут', () => {
    const night = make('night', { date: '2027-01-05', start_time: '23:00', duration_min: 120 })
    expect(overdue([night], WED, 30)).toEqual([])
    expect(overdue([night], WED, 61)).toEqual([night])
  })
})
