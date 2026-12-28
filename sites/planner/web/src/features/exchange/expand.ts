import { addDays, dayNumber, daysInMonth, fromDayNumber, makeDay, splitDay, weekday, type Day } from '@/features/capture/day'
import { firstOccurrence, formatRule, type Repeat } from '@/features/capture/repeat'

/** Правило повтора чужого календаря (RFC 5545) шире нашего: сначала читаем полностью, потом упрощаем. */
export type Rule = Record<string, string>
const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const KNOWN = ['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS', 'WKST', 'UNTIL', 'COUNT']
const YEARS_AHEAD = 30

export const readRule = (text: string): Rule =>
  Object.fromEntries(text.toUpperCase().split(';').filter(Boolean).map((p) => p.split('=') as [string, string]))

const ints = (v?: string) => (v ? v.split(',').map(Number) : [])
const days = (v?: string) =>
  (v ? v.split(',') : []).map((x) => ({ nth: parseInt(x, 10) || 0, day: CODES.indexOf(x.slice(-2)) }))

/**
 * Дни правила с начала по `to`, по порядку. `until` — последний допустимый день.
 * null — правило, которое мы не понимаем.
 */
export function expand(rule: Rule, start: Day, to: Day, until: Day | null = null): Day[] | null {
  const freq = rule.FREQ
  if (Object.keys(rule).some((k) => !KNOWN.includes(k)) || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq ?? '')) return null
  const interval = Math.max(1, Number(rule.INTERVAL) || 1)
  const byDay = days(rule.BYDAY)
  const byMonthDay = ints(rule.BYMONTHDAY)
  const byMonth = ints(rule.BYMONTH)
  const setPos = ints(rule.BYSETPOS)
  const count = Number(rule.COUNT) || Infinity
  const [sy, sm, sd] = splitDay(start)
  const s = dayNumber(start)
  if (byDay.some((d) => d.day < 0) || (byDay.some((d) => d.nth) && !(freq === 'MONTHLY' || (freq === 'YEARLY' && byMonth.length)))) return null
  const wkst = Math.max(0, CODES.indexOf(rule.WKST ?? 'MO'))
  const weekOf = (n: number) => Math.floor((n + 3 - wkst) / 7)
  const end = dayNumber(until && until < to ? until : to)

  const startDay = weekday(start)
  const wanted = byDay.length ? new Set(byDay.map((d) => d.day)) : null
  const fits = (n: number): number | null => {
    // Сначала дешёвые проверки по номеру дня: у старых повторов позади тысячи дней.
    const wd = (((n + 3) % 7) + 7) % 7
    if (wanted && !wanted.has(wd)) return null
    if (freq === 'WEEKLY' && !wanted && wd !== startDay) return null
    if (!byMonth.length && !byMonthDay.length) {
      if (freq === 'DAILY') return n - s
      if (freq === 'WEEKLY') return weekOf(n) - weekOf(s)
    }
    const [y, m, d] = splitDay(fromDayNumber(n))
    const len = daysInMonth(y, m)
    if (byMonth.length && !byMonth.includes(m)) return null
    const inMonthDays = byMonthDay.some((x) => (x > 0 ? x === d : len + 1 + x === d))
    const inDays = byDay.some((x) => x.day === wd && (!x.nth || (x.nth > 0 ? Math.ceil(d / 7) === x.nth : Math.ceil((len - d + 1) / 7) === -x.nth)))
    if (byMonthDay.length && !inMonthDays) return null
    if (byDay.length && !inDays) return null
    if (freq === 'DAILY') return n - s
    if (freq === 'WEEKLY') return weekOf(n) - weekOf(s)
    const free = !byDay.length && !byMonthDay.length
    if (free && d !== sd) return null
    if (freq === 'MONTHLY') return y * 12 + m - (sy * 12 + sm)
    return free && !byMonth.length && m !== sm ? null : y - sy
  }

  const out: Day[] = []
  let period = NaN
  let set: number[] = []
  const flush = () => {
    const chosen = setPos.length ? set.filter((_, i) => setPos.includes(i + 1) || setPos.includes(i - set.length)) : set
    for (const n of chosen) if (n >= s && n <= end && out.length < count) out.push(fromDayNumber(n))
    set = []
  }
  // Для BYSETPOS период нужен целиком, поэтому начинаем с его начала и заканчиваем за его концом.
  const from = freq === 'YEARLY' ? dayNumber(makeDay(sy, 1, 1)) : freq === 'MONTHLY' ? dayNumber(makeDay(sy, sm, 1)) : s - 6
  // Первый день события входит в счёт всегда, даже если правилу не подходит.
  if (fits(s) === null) out.push(start)
  for (let n = from; n <= end + (setPos.length ? 366 : 0) && out.length < count; n++) {
    const p = fits(n)
    if (p === null || p < 0 || p % interval) continue
    if (p !== period) flush()
    period = p
    set.push(n)
  }
  flush()
  return out
}

/** Наше правило, равное чужому, или null, если точно его не выразить. shift — сдвиг дня из-за часового пояса. */
export function simplify(rule: Rule, start: Day, until: Day | null, shift = 0): Repeat | null {
  const interval = Math.max(1, Number(rule.INTERVAL) || 1)
  const local = addDays(start, shift)
  const byDay = days(rule.BYDAY)
  const monthDays = ints(rule.BYMONTHDAY)
  const months = ints(rule.BYMONTH)
  if (Object.keys(rule).some((k) => !KNOWN.includes(k)) || interval > 999) return null
  let end = until
  if (rule.COUNT) {
    const far = addDays(start, 366 * YEARS_AHEAD)
    const all = expand(rule, start, far)
    if (!all) return null
    if (all.length >= Number(rule.COUNT)) end = all.at(-1)!
  }
  const base = { interval, ...(end ? { until: addDays(end, shift) } : {}) }
  const plainDays = byDay.every((d) => !d.nth && d.day >= 0)
  const shifted = byDay.map((d) => (d.day + shift + 7) % 7).sort((a, b) => a - b)

  if (rule.FREQ === 'DAILY') {
    if (rule.BYSETPOS || monthDays.length || months.length) return null
    if (!byDay.length) return { freq: 'DAILY', ...base }
    return interval === 1 && plainDays ? { freq: 'WEEKLY', ...base, byDay: shifted } : null
  }
  if (rule.FREQ === 'WEEKLY') {
    if (rule.BYSETPOS || monthDays.length || months.length || !plainDays) return null
    if (interval > 1 && byDay.length > 1 && (shift || (rule.WKST ?? 'MO') !== 'MO')) return null
    return { freq: 'WEEKLY', ...base, byDay: byDay.length ? shifted : [weekday(local)] }
  }
  if (shift || byDay.length) return null
  // «28,29,30,31, последний из них» и «-1» — это наше «31-го или в последний день месяца».
  let dom: number
  if (rule.BYSETPOS) {
    if (rule.BYSETPOS !== '-1' || monthDays[0] !== 28 || monthDays.some((d, i) => d !== 28 + i)) return null
    dom = monthDays.at(-1)!
  } else {
    if (monthDays.length > 1) return null
    dom = monthDays[0] ?? splitDay(start)[2]
    if (dom === -1) dom = 31
  }
  if (dom < 1 || dom > 31) return null
  if (rule.FREQ === 'MONTHLY') return months.length ? null : { freq: 'MONTHLY', ...base, byMonthDay: dom }
  if (rule.FREQ === 'YEARLY') return months.length > 1 || (monthDays.length && !months.length) ? null : { freq: 'YEARLY', ...base, byMonth: months[0] ?? splitDay(start)[1], byMonthDay: dom }
  return null
}

export { firstOccurrence, formatRule }
