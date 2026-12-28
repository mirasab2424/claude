import {
  addDays, addMonths, dayNumber, daysInMonth, fromDayNumber, isRealDay, makeDay, splitDay, startOfMonth, startOfWeek,
  weekday, type Day,
} from './day'

/**
 * Повторы. В базе это строка — подмножество RRULE (RFC 5545) без приставки «RRULE:».
 * Отличие от RFC: если такого числа в месяце нет (31-е, 29 февраля), берётся последний день месяца.
 * Начало отсчёта — дата самой задачи.
 */
export type Freq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export interface Repeat {
  freq: Freq
  interval: number
  /** Дни недели, понедельник = 0. Только для WEEKLY. */
  byDay?: number[]
  byMonthDay?: number
  byMonth?: number
  until?: Day
}

const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const FREQS: Freq[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']

export function formatRule(r: Repeat): string {
  const parts = [`FREQ=${r.freq}`]
  if (r.interval > 1) parts.push(`INTERVAL=${r.interval}`)
  if (r.byDay?.length) parts.push(`BYDAY=${[...new Set(r.byDay)].sort((a, b) => a - b).map((d) => CODES[d]).join(',')}`)
  if (r.byMonth) parts.push(`BYMONTH=${r.byMonth}`)
  if (r.byMonthDay) parts.push(`BYMONTHDAY=${r.byMonthDay}`)
  if (r.until) parts.push(`UNTIL=${r.until.replaceAll('-', '')}`)
  return parts.join(';')
}

/** Разбор строки из базы. Непонятное правило даёт null, а не наполовину верный повтор. */
export function parseRule(text: string | null | undefined): Repeat | null {
  if (!text) return null
  const r: Repeat = { freq: 'DAILY', interval: 1 }
  let hasFreq = false
  const int = (v: string, min: number, max: number) => {
    const n = Number(v)
    return Number.isInteger(n) && n >= min && n <= max ? n : null
  }
  for (const part of text.trim().replace(/^RRULE:/i, '').toUpperCase().split(';')) {
    const [key, value = ''] = part.split('=')
    if (key === 'FREQ') {
      if (!FREQS.includes(value as Freq)) return null
      r.freq = value as Freq
      hasFreq = true
    } else if (key === 'INTERVAL') {
      const n = int(value, 1, 999)
      if (n === null) return null
      r.interval = n
    } else if (key === 'BYDAY') {
      const days = value.split(',').map((c) => CODES.indexOf(c))
      if (days.includes(-1)) return null
      r.byDay = [...new Set(days)].sort((a, b) => a - b)
    } else if (key === 'BYMONTHDAY') {
      const n = int(value, 1, 31)
      if (n === null) return null
      r.byMonthDay = n
    } else if (key === 'BYMONTH') {
      const n = int(value, 1, 12)
      if (n === null) return null
      r.byMonth = n
    } else if (key === 'UNTIL') {
      const m = /^(\d{4})(\d{2})(\d{2})/.exec(value)
      if (!m || !isRealDay(+m[1]!, +m[2]!, +m[3]!)) return null
      r.until = `${m[1]}-${m[2]}-${m[3]}`
    } else return null
  }
  return hasFreq ? r : null
}

const clamp = (y: number, m: number, d: number): Day => makeDay(y, m, Math.min(d, daysInMonth(y, m)))

/** Все даты правила по порядку, начиная с `from` (но не раньше начала и не позже `to`). */
function* walk(r: Repeat, start: Day, from: Day, to: Day): Generator<Day> {
  const end = r.until && r.until < to ? r.until : to
  const first = from > start ? from : start
  if (first > end) return

  if (r.freq === 'DAILY') {
    const s = dayNumber(start)
    let n = s + Math.ceil((dayNumber(first) - s) / r.interval) * r.interval
    for (const last = dayNumber(end); n <= last; n += r.interval) yield fromDayNumber(n)
    return
  }

  if (r.freq === 'WEEKLY') {
    const days = r.byDay?.length ? r.byDay : [weekday(start)]
    const step = r.interval * 7
    const base = dayNumber(startOfWeek(start))
    const skipped = Math.floor((dayNumber(first) - base) / step)
    for (let week = base + skipped * step; week <= dayNumber(end); week += step) {
      for (const d of days) {
        const day = fromDayNumber(week + d)
        if (day > end) return
        if (day >= first) yield day
      }
    }
    return
  }

  const [sy, sm, sd] = splitDay(start)
  const dom = r.byMonthDay ?? sd
  const step = r.freq === 'MONTHLY' ? r.interval : r.interval * 12
  const base = r.freq === 'YEARLY' && r.byMonth ? makeDay(sy, r.byMonth, 1) : startOfMonth(start)
  const [by, bm] = splitDay(base)
  const [fy, fm] = splitDay(first)
  const skipped = Math.max(0, Math.floor((fy * 12 + fm - (by * 12 + bm)) / step))
  for (let i = skipped; ; i++) {
    const [y, m] = splitDay(addMonths(base, i * step))
    const day = clamp(y, m, dom)
    if (day > end) return
    if (day >= first) yield day
  }
}

const asRule = (rule: string | Repeat): Repeat | null => (typeof rule === 'string' ? parseRule(rule) : rule)

/** Даты повторяющейся задачи в промежутке, обе границы включены. Для календаря. */
export function occurrences(rule: string | Repeat, start: Day, from: Day, to: Day): Day[] {
  const r = asRule(rule)
  return r ? [...walk(r, start, from, to)] : []
}

/** Первая дата не раньше `from` или null, если повторы закончились. */
export function firstOccurrence(rule: string | Repeat, start: Day, from: Day): Day | null {
  const r = asRule(rule)
  if (!r) return null
  // Дальше одного шага искать незачем: число месяца прижимается к его концу, поэтому дата есть всегда.
  const horizon = addMonths(from > start ? from : start, r.interval * 12 + 12)
  const next = walk(r, start, from, r.freq === 'DAILY' ? addDays(horizon, r.interval) : horizon).next()
  return next.done ? null : next.value
}

/** Следующий день по правилу строго после `after`; `date` — день самой задачи. Для `registerRepeat()`. */
export const nextDate = (rule: string, date: Day, after: Day): Day | null => firstOccurrence(rule, date, addDays(after, 1))

const SHORT = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const EVERY = [
  'каждый понедельник', 'каждый вторник', 'каждую среду', 'каждый четверг', 'каждую пятницу', 'каждую субботу',
  'каждое воскресенье',
]
const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

export function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10
  const b = n % 100
  if (a === 1 && b !== 11) return one
  return a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many
}

/** Правило словами: «каждый вторник», «по вт и чт», «каждые 2 недели». */
export function describeRepeat(rule: string | Repeat): string {
  const r = asRule(rule)
  if (!r) return ''
  const n = r.interval
  const every = (one: string, few: string, many: string, single: string) =>
    n === 1 ? single : `${plural(n, 'каждый', 'каждые', 'каждые')} ${n} ${plural(n, one, few, many)}`
  let text: string
  if (r.freq === 'DAILY') text = n === 2 ? 'через день' : every('день', 'дня', 'дней', 'каждый день')
  else if (r.freq === 'WEEKLY') {
    const days = r.byDay ?? []
    const key = days.join('')
    const list = days.map((d) => SHORT[d]).join(', ').replace(/, (?=[^,]*$)/, ' и ')
    if (n > 1) text = `раз в ${n} ${plural(n, 'неделю', 'недели', 'недель')}${days.length ? `, ${list}` : ''}`
    else if (!days.length) text = 'каждую неделю'
    else if (key === '0123456') text = 'каждый день'
    else if (key === '01234') text = 'по будням'
    else if (key === '56') text = 'по выходным'
    else text = days.length === 1 ? EVERY[days[0]!]! : `по ${list}`
  } else if (r.freq === 'MONTHLY') {
    text = n === 1 ? 'каждый месяц' : `раз в ${n} ${plural(n, 'месяц', 'месяца', 'месяцев')}`
    if (r.byMonthDay) text += `, ${r.byMonthDay}-го`
  } else {
    text = n === 1 ? 'каждый год' : `раз в ${n} ${plural(n, 'год', 'года', 'лет')}`
    if (r.byMonthDay && r.byMonth) text += `, ${r.byMonthDay} ${MONTHS[r.byMonth - 1]}`
  }
  if (r.until) {
    const [y, m, d] = splitDay(r.until)
    text += ` до ${d} ${MONTHS[m - 1]} ${y}`
  }
  return text
}
