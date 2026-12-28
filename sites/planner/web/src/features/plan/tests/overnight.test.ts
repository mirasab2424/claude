import { expect, it } from 'vitest'
import { answers, at, brief, make, plan, WED } from './make'

const TUE = '2027-01-05'
const train = make('train', { date: TUE, start_time: '22:00', duration_min: 11 * 60, importance: 'want' })

it('дело, идущее со вчерашнего вечера, занимает утро и не считается долгом', () => {
  const p = plan([train, make('a', { duration_min: 20 })])
  // Поезд до 09:00, с 09:30 сборы и работа: до неё места нет.
  expect(brief(p)).toEqual(['a 16:30'])
  expect(p.giveUp).toEqual([])
  expect(p.standing.map(one => one.task.id)).toEqual(['train'])
})

it('закончившееся ночное дело без отметки остаётся долгом', () => {
  const short = { ...train, start_time: '23:30', duration_min: 60 }
  expect(plan([short], { now: at(17) }).items).toMatchObject([{ key: 'train', kind: 'overdue' }])
})

it('поездка на несколько дней: на неё не ставят дела, необходимое переезжает за неё', () => {
  const trip = make('trip', { date: TUE, start_time: '08:00', duration_min: 4 * 1440, importance: 'want' })
  const p = plan([trip, make('must', { importance: 'must', duration_min: 60 })])
  expect(p.items).toEqual([])
  expect(answers(p)).toEqual(['must move 2027-01-09'])
  const week = plan([trip, make('w', { horizon: 'week', date: '2027-01-04', duration_min: 60 })], { scope: 'week' })
  expect(brief(week).every(one => one >= 'w 2027-01-09')).toBe(true)
})

it('назначенное поверх ночного дела предлагается сдвинуть, а само ночное — нет', () => {
  const p = plan([train, make('call', { importance: 'must', start_time: '08:00', duration_min: 30 })], { date: WED })
  expect(p.items).toMatchObject([{ key: 'call', kind: 'clash', start: '16:30' }])
  expect(p.standing.map(one => one.task.id)).toEqual(['train'])
})
