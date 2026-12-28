import { expect, it } from 'vitest'
import { addDays, daysOf, periodOf } from '../logic/dates'
import { everydayIn, withRepeats, type Occurrences } from '../logic/repeats'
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

it('повторяющаяся цель недели появляется один раз в каждой неделе, и только если её просят', () => {
  const month = periodOf('month', '2027-01-06')
  const tasks = [make('goal', { horizon: 'week', date: '2027-01-04', repeat_rule: 'FREQ=DAILY' })]
  expect(withRepeats(tasks, month, '2027-01-06', daily, true).slice(1).map(task => task.date)).toEqual(['2027-01-11', '2027-01-18', '2027-01-25'])
  expect(withRepeats(tasks, month, '2027-01-06', daily)).toBe(tasks)
})

it('отличает ежедневное от редкого', () => {
  const is = (repeat_rule: string | null) => everydayIn([])(make('a', { repeat_rule }))
  expect([is('FREQ=DAILY'), is('FREQ=DAILY;INTERVAL=1'), is('FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR')]).toEqual([true, true, true])
  expect([is('FREQ=DAILY;INTERVAL=3'), is('FREQ=WEEKLY;BYDAY=TU,TH'), is('FREQ=DAILY;INTERVAL=10'), is(null)]).toEqual([false, false, false, false])
})

it('отметку привычки без правила узнаёт по серии', () => {
  const mark = make('mark', { status: 'done', series_id: 'first' })
  expect(everydayIn([make('first', { repeat_rule: 'FREQ=DAILY' }), mark])(mark)).toBe(true)
  expect(everydayIn([make('first', { repeat_rule: 'FREQ=WEEKLY;BYDAY=MO' }), mark])(mark)).toBe(false)
})
