import { describe, expect, it } from 'vitest'
import { periodOf } from '../logic/dates'
import { layoutDay, moveTask, resizeTo, snapMinutes } from '../logic/move'
import { make } from './make'

const day = periodOf('day', '2027-01-08')

describe('перенос', () => {
  it('на другой день сохраняет время', () => {
    expect(moveTask(make('a', { start_time: '18:00' }), { period: day }, false))
      .toEqual({ kind: 'patch', id: 'a', patch: { date: '2027-01-08' } })
  })

  it('на шкалу ставит время, в список — снимает', () => {
    const task = make('a', { date: '2027-01-08', start_time: '18:00' })
    expect(moveTask(task, { period: day, minutes: 570 }, false)).toMatchObject({ patch: { start_time: '09:30' } })
    expect(moveTask(task, { period: day, minutes: null }, false)).toMatchObject({ patch: { start_time: null } })
  })

  it('на то же место ничего не меняет', () => {
    expect(moveTask(make('a', { date: '2027-01-08' }), { period: day }, false)).toEqual({ kind: 'none' })
    expect(moveTask(make('w', { horizon: 'week', date: '2027-01-06' }), { period: periodOf('week', '2027-01-04') }, false)).toEqual({ kind: 'none' })
  })

  it('задаче недели выбирает день', () => {
    expect(moveTask(make('a', { horizon: 'week', date: '2027-01-04', parent_id: 'goal' }), { period: day }, false))
      .toEqual({ kind: 'patch', id: 'a', patch: { horizon: 'day', date: '2027-01-08' } })
  })

  it('цель остаётся на месте и получает шаг', () => {
    const goal = make('goal', { horizon: 'month', date: '2027-01-01', importance: 'must', area_id: 'area' })
    expect(moveTask(goal, { period: day }, false)).toEqual({
      kind: 'step',
      draft: { title: 'Тест goal', importance: 'must', area_id: 'area', is_test: true, parent_id: 'goal', horizon: 'day', date: '2027-01-08', start_time: null },
    })
    expect(moveTask(make('w', { horizon: 'week' }), { period: day }, true).kind).toBe('step')
    expect(moveTask(goal, { period: periodOf('month', '2027-02-01') }, true)).toMatchObject({ kind: 'patch', patch: { date: '2027-02-01' } })
  })

  it('задача дня возвращается в неделю без времени', () => {
    expect(moveTask(make('a', { start_time: '10:00' }), { period: periodOf('week', '2027-01-06') }, false))
      .toMatchObject({ patch: { horizon: 'week', date: '2027-01-04', start_time: null } })
  })
})

it('прилипает к 15 минутам и начинается в пределах суток', () => {
  expect(snapMinutes(608)).toBe(615)
  expect(snapMinutes(-20)).toBe(0)
  expect(snapMinutes(1439)).toBe(1425)
})

describe('шкала дня', () => {
  const at = (id: string, start_time: string, duration_min: number | null = 60, fields = {}) => make(id, { start_time, duration_min, ...fields })
  const DAY = '2027-01-06'

  it('ставит пересекающиеся задачи рядом', () => {
    const { items } = layoutDay([at('a', '10:00'), at('b', '10:30'), at('c', '11:00', 30), at('d', '12:00', null), make('e')], DAY)
    expect(items.map(item => [item.task.id, item.lane, item.lanes])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]])
  })

  it('лишние задачи одного часа собирает в «ещё»: на виду остаются открытые и важные', () => {
    const { items, crowds } = layoutDay([
      at('done', '10:00', 60, { status: 'done', importance: 'must' }), at('want', '10:00', 60, { importance: 'want' }), at('must', '10:00', 60, { importance: 'must' }),
      at('late', '10:30', 60), at('alone', '15:00'),
    ], DAY, 2)
    expect(items.map(item => item.task.id)).toEqual(['must', 'alone'])
    expect(crowds).toEqual([{ start: 600, end: 690, lanes: 2, tasks: [expect.objectContaining({ id: 'want' }), expect.objectContaining({ id: 'done' }), expect.objectContaining({ id: 'late' })] }])
    expect(items[1]!.lanes).toBe(1)
  })

  it('ровно столько задач, сколько дорожек, показывает без «ещё»', () => {
    const { items, crowds } = layoutDay([at('a', '10:00'), at('b', '10:00')], DAY, 2)
    expect([items.length, crowds.length]).toEqual([2, 0])
  })

  it('короткие задачи подряд не налезают друг на друга', () => {
    const { items } = layoutDay([at('a', '10:00', 5), at('b', '10:05', 5)], DAY)
    expect(items.map(item => item.lane)).toEqual([0, 1])
  })

  it('дело через полночь делится между днями', () => {
    const night = at('night', '23:00', 120)
    expect(layoutDay([night], DAY).items[0]).toMatchObject({ start: 1380, end: 1440, after: true, before: false })
    expect(layoutDay([night], '2027-01-07').items[0]).toMatchObject({ start: 0, end: 60, after: false, before: true })
    expect(layoutDay([night], '2027-01-08').items).toEqual([])
    expect(layoutDay([at('x', '23:55', 5)], DAY).items[0]).toMatchObject({ end: 1440 })
  })
})

it('длина тянется по 15 минут, не короче 15 и не дальше полуночи', () => {
  expect(resizeTo(600, 672)).toBe(75)
  expect(resizeTo(600, 500)).toBe(15)
  expect(resizeTo(1400, 2000)).toBe(30)
  expect(resizeTo(1435, 1440)).toBe(15)
})
