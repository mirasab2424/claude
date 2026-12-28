import { addDays, periodEnd, periodStart, weekday } from '@/core/dates'
import type { ClockTime, Horizon, IsoDate } from './types'

export { addDays }

const DAY_MS = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')

export function minutesOf(now: Date): number {
  return now.getHours() * 60 + now.getMinutes()
}

/** 31 января + 1 месяц = 28 февраля, а не 3 марта. */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const count = +date.slice(0, 4) * 12 + +date.slice(5, 7) - 1 + months
  const first = `${Math.floor(count / 12)}-${pad((count % 12) + 1)}-01`
  const last = periodEnd('month', first)
  const same = first.slice(0, 8) + date.slice(8)
  return same < last ? same : last
}

export function diffDays(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS)
}

/** Понедельник — 0, воскресенье — 6: номер в списках по дням недели. */
export const weekdayOf = (date: IsoDate) => weekday(date) - 1

/** Номер недели по ISO: неделя принадлежит году, в котором её четверг. */
export function weekNumber(date: IsoDate): number {
  const thursday = addDays(date, 3 - weekdayOf(date))
  return Math.floor(diffDays(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1
}

export interface Period {
  horizon: Horizon
  from: IsoDate
  to: IsoDate
}

export function periodOf(horizon: Horizon, date: IsoDate): Period {
  return { horizon, from: periodStart(horizon, date), to: periodEnd(horizon, date) }
}

export function shiftPeriod(period: Period, step: number): Period {
  const { horizon, from } = period
  if (horizon === 'day' || horizon === 'week') return periodOf(horizon, addDays(from, step * (horizon === 'week' ? 7 : 1)))
  return periodOf(horizon, addMonths(from, step * (horizon === 'year' ? 12 : 1)))
}

export const contains = (period: Period, date: IsoDate) => date >= period.from && date <= period.to

export const overlaps = (a: Period, b: Period) => a.from <= b.to && b.from <= a.to

export function daysOf(period: Period): IsoDate[] {
  return Array.from({ length: diffDays(period.from, period.to) + 1 }, (_, i) => addDays(period.from, i))
}

/** Сетка месяца целыми неделями: от 4 до 6 строк по 7 дней. */
export function monthGrid(date: IsoDate): IsoDate[][] {
  const month = periodOf('month', date)
  const days = daysOf({ horizon: 'month', from: periodOf('week', month.from).from, to: periodOf('week', month.to).to })
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7))
}

export function monthsOf(date: IsoDate): Period[] {
  return Array.from({ length: 12 }, (_, i) => periodOf('month', `${date.slice(0, 4)}-${pad(i + 1)}-01`))
}

export function toMinutes(time: ClockTime): number {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time)
  const minutes = match ? +match[1]! * 60 + +match[2]! : NaN
  if (!match || +match[2]! > 59 || minutes > 24 * 60) throw new RangeError(`Неверное время: ${time}`)
  return minutes
}

export function toClock(minutes: number): ClockTime {
  const safe = Math.max(0, Math.min(24 * 60, Math.round(minutes)))
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`
}

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']
const MONTHS_OF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEKDAYS = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']
export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const monthIndex = (date: IsoDate) => +date.slice(5, 7) - 1
export const dayNumber = (date: IsoDate) => +date.slice(8)
export const monthName = (date: IsoDate) => MONTHS[monthIndex(date)]!
export const weekdayName = (date: IsoDate) => WEEKDAYS[weekdayOf(date)]!
export const dayAndMonth = (date: IsoDate) => `${dayNumber(date)} ${MONTHS_OF[monthIndex(date)]}`

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/** Заголовок периода: «Понедельник, 4 января», «4–10 января», «Январь 2027», «2027». */
export function periodTitle(period: Period): string {
  const { horizon, from, to } = period
  if (horizon === 'day') return `${capital(weekdayName(from))}, ${dayAndMonth(from)}`
  if (horizon === 'month') return `${capital(monthName(from))} ${from.slice(0, 4)}`
  if (horizon === 'year') return from.slice(0, 4)
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${dayNumber(from)}–${dayAndMonth(to)}`
    : `${dayAndMonth(from)} – ${dayAndMonth(to)}`
}
