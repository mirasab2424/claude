/** Дни как строки «ГГГГ-ММ-ДД»: без часовых поясов и перевода часов. */
export type Day = string

const pad = (n: number, size = 2) => String(n).padStart(size, '0')

export const makeDay = (y: number, m: number, d: number): Day => `${pad(y, 4)}-${pad(m)}-${pad(d)}`

export const localDay = (now: Date): Day => makeDay(now.getFullYear(), now.getMonth() + 1, now.getDate())

export function splitDay(day: Day): [number, number, number] {
  const [y, m, d] = day.split('-').map(Number)
  return [y!, m!, d!]
}

export const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate()

export const isRealDay = (y: number, m: number, d: number): boolean =>
  y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m)

/** Номер дня от 1970-01-01. */
export function dayNumber(day: Day): number {
  const [y, m, d] = splitDay(day)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

export function fromDayNumber(n: number): Day {
  const t = new Date(n * 86_400_000)
  return makeDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

export const addDays = (day: Day, n: number): Day => fromDayNumber(dayNumber(day) + n)

/** Сдвиг на месяцы. 31-е число в коротком месяце становится последним днём. */
export function addMonths(day: Day, n: number): Day {
  const [y, m, d] = splitDay(day)
  const index = y * 12 + (m - 1) + n
  const ny = Math.floor(index / 12)
  const nm = (index % 12) + 1
  return makeDay(ny, nm, Math.min(d, daysInMonth(ny, nm)))
}

/** Понедельник = 0, воскресенье = 6. */
export const weekday = (day: Day): number => (((dayNumber(day) + 3) % 7) + 7) % 7

export const startOfWeek = (day: Day): Day => addDays(day, -weekday(day))
export const startOfMonth = (day: Day): Day => `${day.slice(0, 7)}-01`
export const startOfYear = (day: Day): Day => `${day.slice(0, 4)}-01-01`
