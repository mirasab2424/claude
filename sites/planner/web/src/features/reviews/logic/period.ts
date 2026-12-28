import { addDays, localDay, periodEnd, periodStart } from '@/core/dates'
import type { Day, Horizon, Period } from './types'

export { addDays, localDay }
export type { Period }

/** От короткого к длинному: в этом порядке периоды и закрываются. */
export const KINDS: Horizon[] = ['day', 'week', 'month', 'year']
export const rank = (kind: Horizon): number => KINDS.indexOf(kind)

export const periodOf = (kind: Horizon, day: Day): Period => ({ kind, start: periodStart(kind, day), end: periodEnd(kind, day) })
export const nextPeriod = (p: Period): Period => periodOf(p.kind, addDays(p.end, 1))
export const prevPeriod = (p: Period): Period => periodOf(p.kind, addDays(p.start, -1))
export const inPeriod = (day: Day | null, p: Period): boolean => day !== null && day >= p.start && day <= p.end

const fmt = (day: Day, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ru-RU', { ...options, timeZone: 'UTC' }).format(new Date(day))

export const formatDay = (day: Day): string => fmt(day, { day: 'numeric', month: 'long' })
export const monthName = (day: Day): string => fmt(day, { month: 'long' })

export function periodLabel(p: Period): string {
  if (p.kind === 'day') return fmt(p.start, { weekday: 'long', day: 'numeric', month: 'long' })
  if (p.kind === 'week') {
    const sameMonth = p.start.slice(0, 7) === p.end.slice(0, 7)
    const from = sameMonth ? String(Number(p.start.slice(8))) : fmt(p.start, { day: 'numeric', month: 'long' })
    return `${from} – ${fmt(p.end, { day: 'numeric', month: 'long' })}`
  }
  if (p.kind === 'month') return `${fmt(p.start, { month: 'long' })} ${p.start.slice(0, 4)}`
  return `${p.start.slice(0, 4)} год`
}
