import type { Op } from '@/core/store'
import type { Setting } from '@/core/types'
import { uuidv5 } from '@/core/uuid'
import type { PlannedDay } from './logic/planMatch'

/**
 * Что человек принял из предложенного плана: settings `planned:<день>` → `{items: {<id задачи>: "HH:MM" или null}}`.
 * Нужно итогам: после выполнения и переносов по самой задаче уже не видно, на какой день её предлагали.
 */
const PREFIX = 'planned:'

export function readPlanned(settings: readonly Setting[]): PlannedDay[] {
  return settings.flatMap((s) => {
    const date = s.key.startsWith(PREFIX) ? s.key.slice(PREFIX.length) : ''
    const items = (s.value as { items?: unknown } | null)?.items
    if (s.deleted_at || !/^\d{4}-\d\d-\d\d$/.test(date) || !items || typeof items !== 'object' || Array.isArray(items)) return []
    return [{ date, items: Object.entries(items).map(([id, start]) => ({ id, start: typeof start === 'string' ? start : null })) }]
  })
}

export interface Accepted { id: string; date: string; start: string | null; is_test: boolean }

/** Дописывает принятое к уже записанным дням. Перенесённое на другой день раньше срока промахом не считается. */
export function plannedOps(accepted: Accepted[], settings: readonly Setting[], today: string): Op[] {
  const before = new Map(readPlanned(settings).map((d) => [d.date, Object.fromEntries(d.items.map((i) => [i.id, i.start]))]))
  const next = new Map<string, Record<string, string | null>>()
  const edit = (date: string) => {
    if (!next.has(date)) next.set(date, { ...before.get(date) })
    return next.get(date)!
  }
  for (const item of accepted) {
    for (const [date, items] of before) if (date > today && date !== item.date && item.id in items) delete edit(date)[item.id]
    edit(item.date)[item.id] = item.start
  }
  return [...next].map(([date, items]) => ({
    table: 'settings', id: uuidv5(`setting:${PREFIX}${date}`),
    patch: { key: PREFIX + date, value: { items }, is_test: accepted.every((a) => a.is_test), deleted_at: null },
  }))
}
