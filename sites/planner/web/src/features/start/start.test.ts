import { expect, it } from 'vitest'
import type { Area, Task } from '@/core/types'
import { DEFAULT_DAY_HOURS } from '@/features/calendar/dayHours'
import { pickHint } from './hints'
import { areaOps, formFromHours, goalOps, goalPeriodLabel, goalStart, hoursError, hoursFromForm } from './logic'

const day = (start: string, end: string) => ({ start, end })

it('шесть дней с короткой субботой сохраняются и читаются обратно', () => {
  const form = { ...formFromHours(DEFAULT_DAY_HOURS, false), days: 6 as const, start: '10:00', end: '17:00', saturdayEnd: '14:00' }
  const saved = hoursFromForm(form, DEFAULT_DAY_HOURS)
  expect(saved.work).toEqual([...Array(5).fill(day('10:00', '17:00')), day('10:00', '14:00'), null])
  expect(formFromHours(saved, true)).toEqual(form)
})

it('необычное расписание не портится повторной настройкой', () => {
  const own = { ...DEFAULT_DAY_HOURS, work: [day('10:00', '14:00'), null, day('12:00', '20:00'), null, null, null, null] }
  const form = formFromHours(own, true)
  expect(form.days).toBe('own')
  expect(hoursFromForm(form, own).work).toEqual(own.work)
  expect(formFromHours(DEFAULT_DAY_HOURS, true).days).toBe(0)
})

it('не принимает конец раньше начала', () => {
  const form = formFromHours(DEFAULT_DAY_HOURS, false)
  expect(hoursError(form)).toBe('')
  expect(hoursError({ ...form, end: '08:00' })).not.toBe('')
  expect(hoursError({ ...form, saturdayEnd: '08:00' })).toBe('')
  expect(hoursError({ ...form, days: 6, saturdayEnd: '08:00' })).not.toBe('')
  expect(hoursError({ ...form, wake: '23:30' })).not.toBe('')
})

it('цель в самом конце периода ложится на следующий', () => {
  expect(goalStart('month', '2026-12-28')).toBe('2027-01-01')
  expect(goalStart('year', '2026-12-28')).toBe('2027-01-01')
  expect(goalStart('week', '2026-12-28')).toBe('2026-12-28')
  expect(goalStart('week', '2027-01-02')).toBe('2027-01-04')
  expect(goalStart('month', '2027-01-10')).toBe('2027-01-01')
  expect(goalPeriodLabel('month', '2027-01-01')).toBe('январь 2027')
})

it('первый шаг привязан к цели, пустое не создаётся', () => {
  const [goal, step] = goalOps({ title: ' Цель ', horizon: 'month', area_id: 'a', step: 'Шаг' }, '2027-01-10', 4)
  expect(goal!.patch).toMatchObject({ title: 'Цель', horizon: 'month', date: '2027-01-01', area_id: 'a' })
  expect(step!.patch).toMatchObject({ title: 'Шаг', horizon: 'day', date: '2027-01-10', parent_id: goal!.id })
  expect(goalOps({ title: '', horizon: 'month', area_id: null, step: 'Шаг' }, '2027-01-10', 0)[0]!.patch).toMatchObject({ parent_id: null })
  expect(goalOps({ title: ' ', horizon: 'month', area_id: null, step: '' }, '2027-01-10', 0)).toEqual([])
})

it('лишние типы удаляются, новый получает свободный цвет', () => {
  const areas = [{ id: '1', color: 'green', sort: 0 }, { id: '2', color: 'pink', sort: 1 }] as Area[]
  const ops = areaOps(areas, new Set(['2']), ['Музыка'], '2027-01-01T00:00:00.000Z')
  expect(ops[0]).toMatchObject({ id: '2', patch: { deleted_at: '2027-01-01T00:00:00.000Z' } })
  expect(ops[1]!.patch).toMatchObject({ name: 'Музыка', color: 'pink', sort: 2 })
})

it('подсказка ждёт своего повода и не повторяется', () => {
  const none = () => false
  const s = { tasks: [] as Task[], places: [] }
  expect(pickHint('today', s, '2027-01-10', none)).toBeNull()
  s.tasks.push({ horizon: 'day', status: 'open', date: '2027-01-10' } as Task)
  expect(pickHint('today', s, '2027-01-10', none)?.name).toBe('check')
  expect(pickHint('today', s, '2027-01-10', (n) => n === 'check')).toBeNull()
  expect(pickHint('calendar', s, '2027-01-10', none)?.name).toBe('move')
})
