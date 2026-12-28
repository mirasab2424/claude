import { expect, it } from 'vitest'
import { addDays, daysOf, periodOf } from '../logic/dates'
import { withRepeats, type Occurrences } from '../logic/repeats'
import { make } from './make'

const daily: Occurrences = (_rule, _start, from, to) => daysOf({ horizon: 'week', from, to })
const week = periodOf('week', '2027-01-06')

it('достраивает только будущие дни открытой задачи', () => {
  const tasks = [make('run', { date: '2027-01-05', repeat_rule: 'FREQ=DAILY' }), make('done', { status: 'done', repeat_rule: 'FREQ=DAILY' }), make('once')]
  const added = withRepeats(tasks, week, '2027-01-07', daily).slice(3)
  expect(added.map(task => [task.repeat_of, task.date])).toEqual([['run', '2027-01-08'], ['run', '2027-01-09'], ['run', '2027-01-10']])
  expect(new Set(added.map(task => task.id)).size).toBe(3)
})

it('прошлую неделю не меняет', () => {
  const tasks = [make('run', { repeat_rule: 'FREQ=DAILY' })]
  expect(withRepeats(tasks, periodOf('week', addDays('2027-01-06', -7)), '2027-01-06', daily)).toBe(tasks)
})
