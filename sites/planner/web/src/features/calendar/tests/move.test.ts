import { describe, expect, it } from 'vitest'
import { periodOf } from '../logic/dates'
import { layoutDay, moveTask, snapMinutes } from '../logic/move'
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

it('прилипает к 15 минутам и не выходит за сутки', () => {
  expect(snapMinutes(608, 60)).toBe(615)
  expect(snapMinutes(-20, 60)).toBe(0)
  expect(snapMinutes(1439, 50)).toBe(1380)
})

it('ставит пересекающиеся задачи рядом', () => {
  const lanes = layoutDay([
    make('a', { start_time: '10:00', duration_min: 60 }), make('b', { start_time: '10:30', duration_min: 60 }),
    make('c', { start_time: '11:00', duration_min: 30 }), make('d', { start_time: '12:00' }), make('e'),
  ])
  expect(lanes.map(item => [item.task.id, item.lane, item.lanes])).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]])
})
