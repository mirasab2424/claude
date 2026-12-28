/** Даты хранятся строками ГГГГ-ММ-ДД в местном времени, поэтому toISOString здесь не используется. */
const LOCALE = 'ru-RU'
const pad = (n: number) => String(n).padStart(2, '0')

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export function addDays(key: string, days: number): string {
  const d = fromKey(key)
  d.setDate(d.getDate() + days)
  return toKey(d)
}

/** Понедельник недели, в которую входит день. */
export const weekStart = (key: string) => addDays(key, -((fromKey(key).getDay() + 6) % 7))
export const weekDays = (key: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(key), i))

export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h! * 60 + (m || 0)
}
export const toTime = (min: number) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h && `${h} ч`, (m || !h) && `${m} мин`].filter(Boolean).join(' ')
}

export const weekdayShort = (key: string) => fromKey(key).toLocaleDateString(LOCALE, { weekday: 'short' })
export const weekdayLong = (key: string) => fromKey(key).toLocaleDateString(LOCALE, { weekday: 'long' })
export const monthGenitive = (key: string) =>
  fromKey(key).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' }).replace(/^\d+\s*/, '')

/** «Сегодня», «Завтра», «Вчера», иначе «пт, 2 января» (год — только если он другой). */
export function relativeDay(key: string, today: string): string {
  if (key === today) return 'Сегодня'
  if (key === addDays(today, 1)) return 'Завтра'
  if (key === addDays(today, -1)) return 'Вчера'
  const year = key.slice(0, 4) !== today.slice(0, 4) ? ` ${key.slice(0, 4)}` : ''
  return `${weekdayShort(key)}, ${fromKey(key).getDate()} ${monthGenitive(key)}${year}`
}

/** Русское склонение: plural(3, 'задача', 'задачи', 'задач'). */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b === 1) return one
  return b > 1 && b < 5 ? few : many
}
