import { weekday } from '@/core/dates'
import type { Place, Task } from '@/core/types'
import { addDays, dayNumber, type Day } from '@/features/capture/day'
import { parseRule } from '@/features/capture/repeat'
import { wallOf } from './parse'
import { deviceZone, offsetAt, wallToUtc } from './zones'

/** Запись файла .ics, который понимают Google, Samsung, Outlook и Apple. */
const DAY_MS = 86_400_000
const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const compact = (day: Day) => day.replaceAll('-', '')
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const stampOf = (utc: number) => `${new Date(utc).toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`
const wallText = (wall: number) => stampOf(wall).slice(0, -1)

export const escapeText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** Строка не длиннее 75 байт, продолжение с пробела; букву пополам не режем. */
export function fold(line: string): string {
  const size = (c: string) => { const n = c.codePointAt(0)!; return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4 }
  let out = ''
  let used = 0
  for (const c of line) {
    const n = size(c)
    if (used + n > 75) {
      out += '\r\n '
      used = 1
    }
    out += c
    used += n
  }
  return out
}

/** Наш повтор → обычное правило. Наше «31-го» в коротком месяце — последний день, у других программ такой день пропадает. */
export function ruleText(rule: string, day: Day, time: string | null, zone: string): string | null {
  const r = parseRule(rule)
  if (!r) return null
  const parts = [`FREQ=${r.freq}`]
  if (r.interval > 1) parts.push(`INTERVAL=${r.interval}`)
  if (r.freq === 'WEEKLY') parts.push(`BYDAY=${r.byDay?.length ? r.byDay.map((d) => CODES[d]).join(',') : CODES[weekday(day) - 1]}`)
  if (r.freq === 'YEARLY') parts.push(`BYMONTH=${r.byMonth ?? Number(day.slice(5, 7))}`)
  if (r.freq === 'MONTHLY' || r.freq === 'YEARLY') {
    const dom = r.byMonthDay ?? Number(day.slice(8))
    parts.push(dom <= 28 ? `BYMONTHDAY=${dom}` : `BYMONTHDAY=${[28, 29, 30, 31].filter((d) => d <= dom).join(',')};BYSETPOS=-1`)
  }
  if (r.until) parts.push(`UNTIL=${time ? stampOf(wallToUtc(wallOf(r.until, 1439), zone)) : compact(r.until)}`)
  return parts.join(';')
}

/** Описание пояса: его требует формат, если событие повторяется по местному времени. */
function zoneBlock(zone: string, from: Day, to: Day): string[] {
  const text = (ms: number) => {
    const m = Math.abs(ms) / 60_000
    return `${ms < 0 ? '-' : '+'}${String(Math.floor(m / 60)).padStart(2, '0')}${String(Math.round(m % 60)).padStart(2, '0')}`
  }
  const first = dayNumber(from) * DAY_MS
  let offset = offsetAt(first, zone)
  const block = (kind: string, wall: number, before: number, after: number) => [`BEGIN:${kind}`, `DTSTART:${wallText(wall)}`, `TZOFFSETFROM:${text(before)}`, `TZOFFSETTO:${text(after)}`, `END:${kind}`]
  const out = ['BEGIN:VTIMEZONE', `TZID:${zone}`, ...block('STANDARD', first, offset, offset)]
  for (let t = first; t < dayNumber(to) * DAY_MS; t += DAY_MS) {
    const next = offsetAt(t + DAY_MS, zone)
    if (next === offset) continue
    let [lo, hi] = [t, t + DAY_MS]
    while (hi - lo > 60_000) {
      const mid = Math.floor((lo + hi) / 120_000) * 60_000
      if (offsetAt(mid, zone) === offset) lo = mid
      else hi = mid
    }
    out.push(...block(next > offset ? 'DAYLIGHT' : 'STANDARD', hi + offset, offset, next))
    offset = next
  }
  return [...out, 'END:VTIMEZONE']
}

export const uidOf = (t: Pick<Task, 'id' | 'series_id' | 'repeat_rule' | 'status'>) =>
  t.repeat_rule && t.status === 'open' ? `series-${t.series_id ?? t.id}@planner` : `${t.id}@planner`

export interface ExportOptions { done: boolean; notes: boolean; test: boolean }

/** Что попадёт в файл: дела с днём. Цели недели, месяца и года занимали бы календарь целиком. */
export const exportable = (tasks: Task[], o: ExportOptions) =>
  tasks.filter((t) => t.horizon === 'day' && t.date && (o.test || !t.is_test) && (t.status === 'open' || (o.done && t.status === 'done')))

export function toIcs(tasks: Task[], places: Place[], options: { notes: boolean; now?: number; zone?: string }): string {
  const zone = options.zone ?? deviceZone()
  const now = stampOf(options.now ?? Date.now())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Planirovanie zhizni//RU', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Планирование жизни']
  const zoned = tasks.filter((t) => t.start_time && t.repeat_rule && t.status === 'open').map((t) => t.date!).sort()
  if (zoned.length && zone !== 'UTC') lines.push(...zoneBlock(zone, addDays(zoned[0]!, -1), addDays(zoned.at(-1)!, 366 * 3)))

  for (const t of tasks) {
    const day = t.date!
    const rule = t.repeat_rule && t.status === 'open' ? ruleText(t.repeat_rule, day, t.start_time, zone) : null
    const place = places.find((p) => p.id === t.place_id)
    lines.push('BEGIN:VEVENT', `UID:${uidOf(t)}`, `DTSTAMP:${now}`, `LAST-MODIFIED:${stampOf(Date.parse(t.updated_at))}`, `SEQUENCE:${Math.max(0, Math.floor(Date.parse(t.updated_at) / 1000) - 1_750_000_000)}`)
    lines.push(`SUMMARY:${escapeText(`${t.status === 'done' ? '✓ ' : ''}${t.title}`)}`)
    if (t.start_time) {
      const wall = wallOf(day, minutes(t.start_time))
      // Без длины событие в чужом календаре почти не видно, поэтому пишем полчаса.
      const length = t.duration_min || 30
      if (rule && zone !== 'UTC') lines.push(`DTSTART;TZID=${zone}:${wallText(wall)}`, `DURATION:PT${length}M`)
      else if (rule) lines.push(`DTSTART:${stampOf(wall)}`, `DURATION:PT${length}M`)
      else {
        const utc = wallToUtc(wall, zone)
        lines.push(`DTSTART:${stampOf(utc)}`, `DTEND:${stampOf(utc + length * 60_000)}`)
      }
    } else lines.push(`DTSTART;VALUE=DATE:${compact(day)}`, `DTEND;VALUE=DATE:${compact(addDays(day, 1))}`, 'TRANSP:TRANSPARENT')
    if (rule) lines.push(`RRULE:${rule}`)
    if (options.notes && t.notes.trim()) lines.push(`DESCRIPTION:${escapeText(t.notes.trim())}`)
    if (place) lines.push(`LOCATION:${escapeText(place.name)}`)
    if (t.status === 'open' && t.start_time && t.remind_min !== null) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:-PT${t.remind_min}M`, `DESCRIPTION:${escapeText(t.title)}`, 'END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  return `${[...lines, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`
}
