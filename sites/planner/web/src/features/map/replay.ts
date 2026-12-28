import { addDays, periodEnd, periodStart } from '@/core/dates'
import { formatMonth, inRange, type Range } from './dates'
import type { Place, PlaceEvent } from './types'

export type ReplayKind = 'month' | 'year'

export interface ReplayDay {
  date: string
  events: PlaceEvent[]
}

export const replayRange = (kind: ReplayKind, day: string): Range => ({ from: periodStart(kind, day), to: periodEnd(kind, day) })

/** Любой день соседнего периода. */
export const shiftReplay = (kind: ReplayKind, day: string, step: 1 | -1): string =>
  step > 0 ? addDays(periodEnd(kind, day), 1) : addDays(periodStart(kind, day), -1)

export const replayTitle = (kind: ReplayKind, day: string): string => (kind === 'year' ? day.slice(0, 4) : formatMonth(day))

/** Дни, когда что-то было, по порядку. Пустые дни пропускаем: смотреть на них незачем. */
export function replayDays(events: PlaceEvent[], range: Range): ReplayDay[] {
  const days = new Map<string, PlaceEvent[]>()
  for (const e of events) {
    if (!inRange(e.date, range)) continue
    const day = days.get(e.date)
    if (day) day.push(e)
    else days.set(e.date, [e])
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({ date, events: list }))
}

/** Пауза между днями: месяц идёт спокойно, целый год укладывается примерно в полминуты. */
export const stepDelay = (days: number): number => Math.round(Math.min(1100, Math.max(140, 30_000 / Math.max(1, days))))

/** Последние разные остановки для линии пути, старые первыми. */
export function trail(days: ReplayDay[], index: number, length = 6): Place[] {
  const stops: Place[] = []
  for (let i = index; i >= 0 && stops.length < length; i--) {
    for (const e of days[i]!.events) if (stops.at(-1)?.id !== e.place.id && stops.length < length) stops.push(e.place)
  }
  return stops.reverse()
}

export interface ReplaySummary {
  visits: number
  places: number
  /** Места, где до этого периода не были ни разу */
  fresh: Place[]
  /** Чаще всего; null, если явного любимца нет */
  top: { place: Place; count: number } | null
}

/** Итог периода. all — все события, чтобы отличить новые места от знакомых. */
export function replaySummary(all: PlaceEvent[], days: ReplayDay[]): ReplaySummary {
  const counts = new Map<string, { place: Place; count: number }>()
  for (const e of days.flatMap((d) => d.events)) {
    const seen = counts.get(e.place.id)
    if (seen) seen.count++
    else counts.set(e.place.id, { place: e.place, count: 1 })
  }
  const start = days[0]?.date ?? ''
  const before = new Set(all.filter((e) => e.date < start).map((e) => e.place.id))
  const ranked = [...counts.values()].sort((a, b) => b.count - a.count)
  const [first, second] = ranked
  return {
    visits: ranked.reduce((sum, r) => sum + r.count, 0),
    places: ranked.length,
    fresh: ranked.filter((r) => !before.has(r.place.id)).map((r) => r.place),
    top: first && first.count > 1 && first.count > (second?.count ?? 0) ? first : null,
  }
}
