import { describe, expect, it } from 'vitest'
import { periodOf } from '../logic/dates'
import { GoalTree, tasksOf } from '../logic/goals'
import { make } from './make'

const tasks = [
  make('year', { horizon: 'year', date: '2027-01-01' }),
  make('jan', { horizon: 'month', date: '2027-01-01', parent_id: 'year' }),
  make('feb', { horizon: 'month', date: '2027-02-01', parent_id: 'year' }),
  make('week', { horizon: 'week', date: '2027-01-04', parent_id: 'jan' }),
  make('mon', { date: '2027-01-04', parent_id: 'week', status: 'done' }),
  make('tue', { date: '2027-01-05', parent_id: 'week' }),
  make('skipped', { date: '2027-01-07', parent_id: 'week', status: 'skipped' }),
]
const tree = new GoalTree(tasks)

describe('цели', () => {
  it('показывает путь от года до дня', () => {
    expect(tree.path(tasks[4]!).map(task => task.id)).toEqual(['year', 'jan', 'week'])
  })

  it('считает прогресс снизу вверх, пропущенное не мешает', () => {
    expect(tree.progress(tasks[3]!)).toBe(0.5)
    expect(tree.progress(tasks[0]!)).toBe(0.25)
  })

  it('не зацикливается на ошибочных связях', () => {
    const broken = [make('a', { horizon: 'week', parent_id: 'b' }), make('b', { horizon: 'week', parent_id: 'a' }), make('c', { parent_id: 'нет' })]
    const other = new GoalTree(broken)
    expect(other.progress(broken[0]!)).toBe(0)
    expect(other.path(broken[2]!)).toEqual([])
  })

  it('находит цели без шагов в периоде', () => {
    expect(tree.stalled(periodOf('week', '2027-01-04'))).toEqual([])
    expect(tree.stalled(periodOf('week', '2027-01-11')).map(task => task.id)).toEqual(['jan', 'year'])
    expect(tree.stalled(periodOf('month', '2027-03-01')).map(task => task.id)).toEqual(['year'])
  })
})

it('в периоде видны задачи только его размера, сделанные внизу', () => {
  expect(tasksOf(periodOf('month', '2027-01-20'), tasks).map(task => task.id)).toEqual(['jan'])
  const day = [make('done', { status: 'done' }), make('late', { start_time: '18:00' }), make('early', { start_time: '09:00' })]
  expect(tasksOf(periodOf('day', '2027-01-06'), day).map(task => task.id)).toEqual(['early', 'late', 'done'])
})
