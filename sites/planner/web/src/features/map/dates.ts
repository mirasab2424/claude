import { periodEnd, periodStart } from '@/core/dates'
import type { Horizon } from '@/core/types'

export type PeriodKey = Exclude<Horizon, 'day'> | 'all' | 'custom'

export interface Range {
  from: string | null
  to: string | null
}

/** Календарные периоды: неделя с понедельника, месяц с 1-го числа. */
export function periodRange(period: PeriodKey, today: string, custom?: Range): Range {
  if (period === 'all') return { from: null, to: null }
  if (period === 'custom') {
    // Пустое поле даты приходит строкой ''
    const from = custom?.from || null
    const to = custom?.to || null
    return from && to && from > to ? { from: to, to: from } : { from, to }
  }
  return { from: periodStart(period, today), to: periodEnd(period, today) }
}

export function inRange(date: string, range: Range): boolean {
  return (!range.from || date >= range.from) && (!range.to || date <= range.to)
}

/** «Декабрь 2026» */
export function formatMonth(date: string): string {
  const [year, month] = date.split('-').map(Number)
  const name = new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(new Date(year!, month! - 1, 1))
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`
}
