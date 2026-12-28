import { addDays, dayNumber, fromDayNumber, isRealDay, type Day } from '@/features/capture/day'
import { expand, readRule } from './expand'
import { knownZone, toWall, wallToUtc, type Zone } from './zones'

/** Чтение файлов .ics (RFC 5545): Google, Samsung, Outlook, Apple. */
export interface Prop { value: string; params: Record<string, string> }
export interface Block { name: string; props: Record<string, Prop[]>; blocks: Block[] }

/** Момент из файла: день и минуты в поясе самого события; utc — точное время, если пояс известен. */
export interface When { day: Day; min: number | null; utc: number | null }

const DAY_MS = 86_400_000

export function readBlocks(text: string): Block {
  const root: Block = { name: '', props: {}, blocks: [] }
  const stack = [root]
  for (const line of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')) {
    // Двоеточие внутри кавычек параметра значение не начинает.
    const m = /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^";:,]*)(?:,(?:"[^"]*"|[^";:,]*))*)*):(.*)$/.exec(line)
    if (!m) continue
    const name = m[1]!.toUpperCase()
    const value = m[3]!
    const top = stack.at(-1)!
    if (name === 'BEGIN') {
      const block: Block = { name: value.trim().toUpperCase(), props: {}, blocks: [] }
      top.blocks.push(block)
      stack.push(block)
    } else if (name === 'END') {
      if (stack.length > 1) stack.pop()
    } else {
      const params: Record<string, string> = {}
      for (const p of m[2]!.matchAll(/;([\w-]+)=((?:"[^"]*"|[^";])*)/g)) params[p[1]!.toUpperCase()] = p[2]!.replaceAll('"', '')
      ;(Object.hasOwn(top.props, name) ? top.props[name]! : (top.props[name] = [])).push({ value, params })
    }
  }
  return root
}

export const unescapeText = (s: string) => s.replace(/\\([nN,;\\])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c))

/** Google кладёт в описание HTML. Берём только текст. */
export function textOf(prop: Prop | undefined): string {
  const s = unescapeText(prop?.value ?? '').trim()
  if (!/<\/?(a|b|br|div|i|li|ol|p|span|strong|u|ul)\b[^>]*>/i.test(s)) return s
  const html = s.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n')
  return (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}

/** Минуты из «PT1H30M», «-P1D»; null — не разобрали. */
export function durationMin(text: string): number | null {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text.trim())
  if (!m) return null
  const n = (i: number) => Number(m[i] ?? 0)
  return (m[1] === '-' ? -1 : 1) * (n(2) * 10080 + n(3) * 1440 + n(4) * 60 + n(5) + Math.round(n(6) / 60))
}

/** Пояса, описанные в самом файле: нужны для имён вроде «Central Asia Standard Time». */
export function fileZones(calendar: Block): Map<string, Zone> {
  const zones = new Map<string, Zone>()
  for (const z of calendar.blocks.filter((b) => b.name === 'VTIMEZONE')) {
    const id = z.props.TZID?.[0]?.value
    const rules = z.blocks.flatMap((b) => {
      // Outlook пишет начало пояса 1601 годом.
      const start = readWall((b.props.DTSTART?.[0]?.value ?? '').replace(/^1[0-8]\d\d/, '1970'))
      const m = /^([+-])(\d\d)(\d\d)/.exec(b.props.TZOFFSETTO?.[0]?.value ?? '')
      if (!start || !m) return []
      const rule = b.props.RRULE?.[0]?.value
      return [{ start, rule: rule ? readRule(rule) : null, offset: (m[1] === '-' ? -1 : 1) * (+m[2]! * 60 + +m[3]!) * 60_000 }]
    })
    if (!id || !rules.length) continue
    zones.set(id, {
      toUtc(wall) {
        const day = fromDayNumber(Math.floor(wall / DAY_MS))
        let best = { at: -Infinity, offset: rules[0]!.offset }
        for (const r of rules) {
          const until = r.rule?.UNTIL ? (readWall(r.rule.UNTIL)?.day ?? null) : null
          // Правило ежегодное: хватает последних двух лет.
          const near = `${Number(day.slice(0, 4)) - 2}${r.start.day.slice(4, 8)}01`
          const days = r.rule ? (expand(r.rule, near > r.start.day ? near : r.start.day, day, until) ?? []) : []
          const at = Math.max(...[r.start.day, ...days].map((d) => wallOf(d, r.start.min ?? 0)).filter((x) => x <= wall))
          if (at > best.at) best = { at, offset: r.offset }
        }
        return wall - best.offset
      },
    })
  }
  return zones
}

function readWall(value: string): { day: Day; min: number | null; utc: boolean } | null {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value.trim())
  if (!m || !isRealDay(+m[1]!, +m[2]!, +m[3]!)) return null
  return { day: `${m[1]}-${m[2]}-${m[3]}`, min: m[4] === undefined ? null : +m[4] * 60 + +m[5]!, utc: !!m[7] }
}

export const wallOf = (day: Day, min: number) => dayNumber(day) * DAY_MS + min * 60_000
export const splitWall = (wall: number) => ({ day: fromDayNumber(Math.floor(wall / DAY_MS)), min: Math.floor((((wall % DAY_MS) + DAY_MS) % DAY_MS) / 60_000) })

export class Clock {
  constructor(private zones: Map<string, Zone>, private device: string, private fallback: string | null) {}
  /** Пояса, которые не удалось распознать: их время берём как местное. */
  unknown = new Set<string>()

  zoneOf(prop: Prop): Zone | null {
    if (/Z$/.test(prop.value.trim())) return { toUtc: (w) => w }
    const id = prop.params.TZID ?? this.fallback
    if (!id) return null
    const known = knownZone(id)
    if (known) return { toUtc: (w) => wallToUtc(w, known) }
    const own = this.zones.get(id)
    if (!own) this.unknown.add(id)
    return own ?? null
  }

  read(prop: Prop | undefined): (When & { zone: Zone | null }) | null {
    const w = prop && readWall(prop.value.split(',')[0]!)
    if (!prop || !w) return null
    const zone = w.min === null ? null : this.zoneOf(prop)
    return { day: w.day, min: w.min, zone, utc: zone && w.min !== null ? zone.toUtc(wallOf(w.day, w.min)) : null }
  }

  /** День и минуты на часах этого устройства. */
  local(day: Day, min: number | null, zone: Zone | null): { day: Day; min: number | null } {
    if (min === null || !zone) return { day, min }
    return splitWall(toWall(zone.toUtc(wallOf(day, min)), this.device))
  }

  /** День точного времени в поясе события: так сравниваем исключения и конец повтора. */
  dayIn(when: When, like: When & { zone: Zone | null }): { day: Day; min: number | null } {
    if (when.utc === null || like.utc === null || like.min === null) return when
    const guess = splitWall(when.utc + wallOf(like.day, like.min) - like.utc)
    // Летнее время могло сдвинуть час: ищем день, в который событие начинается ровно в это время.
    for (const n of [0, -1, 1]) {
      const day = addDays(guess.day, n)
      if (like.zone!.toUtc(wallOf(day, like.min)) === when.utc) return { day, min: like.min }
    }
    return guess
  }
}

