import type { Horizon } from './types'

/** Все даты — местные дни YYYY-MM-DD; внутри считаем в UTC, чтобы перевод часов не сдвигал день. */
const pad = (n: number, w = 2) => String(n).padStart(w, '0')

export function localDay(d: Date | string = new Date()): string {
  const x = typeof d === 'string' ? new Date(d) : d
  return `${pad(x.getFullYear(), 4)}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export const today = () => localDay()

const parse = (day: string) => new Date(`${day}T00:00:00Z`)
const show = (d: Date) => d.toISOString().slice(0, 10)

export function addDays(day: string, n: number): string {
  const d = parse(day)
  d.setUTCDate(d.getUTCDate() + n)
  return show(d)
}

/** 1 — понедельник … 7 — воскресенье. */
export const weekday = (day: string) => parse(day).getUTCDay() || 7

/** Первый день периода, в который попадает day. */
export function periodStart(horizon: Horizon, day: string): string {
  if (horizon === 'week') return addDays(day, 1 - weekday(day))
  if (horizon === 'month') return `${day.slice(0, 7)}-01`
  if (horizon === 'year') return `${day.slice(0, 4)}-01-01`
  return day
}

/** Последний день периода, в который попадает day. */
export function periodEnd(horizon: Horizon, day: string): string {
  const start = periodStart(horizon, day)
  if (horizon === 'week') return addDays(start, 6)
  if (horizon === 'day') return start
  const d = parse(start)
  if (horizon === 'month') d.setUTCMonth(d.getUTCMonth() + 1)
  else d.setUTCFullYear(d.getUTCFullYear() + 1)
  return addDays(show(d), -1)
}

let last = 0
let offset = 0
/** На сколько часы сервера впереди часов устройства, мс. Узнаёт синхронизация. */
export const setClockOffset = (ms: number) => void (offset = ms)
export const serverNow = () => Date.now() + offset

/** Время правки по часам сервера, растущее в пределах вкладки. */
export function stamp(): string {
  const now = serverNow()
  // Часы перевели назад: не тянем за собой ошибочное будущее, порядок правок одной записи держит store.
  last = now > last || last - now > 5000 ? now : last + 1
  return new Date(last).toISOString()
}
