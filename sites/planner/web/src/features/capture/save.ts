import { today as currentDay } from '@/core/dates'
import type { Op } from '@/core/store'
import type { Area, AreaColor, Draft, Place, Task } from '@/core/types'
import { uuidv4 } from '@/core/uuid'
import type { Day } from './day'
import type { ParsedTask } from './parse'

/** Разобранная задача → правки хранилища. Всё одним шагом, поэтому и отмена одна. */
export interface Entry {
  task: Pick<ParsedTask, 'title' | 'importance' | 'areaId' | 'newArea' | 'horizon' | 'date' | 'startTime' | 'durationMin' | 'repeatRule' | 'notes' | 'place'>
  done?: boolean
  comment?: string
  /** Индекс родителя в этом же наборе. */
  parent?: number | null
  /** Поля, которых нет в тексте: цель, место, выбранные на другом экране. */
  extra?: Draft<'tasks'>
}

export interface Existing { areas: Area[]; places: Place[]; tasks: readonly Pick<Task, 'sort'>[] }

const COLORS: AreaColor[] = ['green', 'pink', 'teal', 'amber', 'violet', 'lime', 'blue', 'coral']
const TITLE_MAX = 300
export const plain = (s: string) => s.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function findPlace(name: string, places: Place[]): Place | null {
  const n = plain(name)
  const exact = places.find((p) => plain(p.name) === n)
  if (exact) return exact
  const close = places.filter((p) => plain(p.name).startsWith(n))
  return close.length === 1 ? close[0]! : null
}

function doneAt(date: Day | null, horizon: string, today: Day): string {
  // Сделанное в прошлом относим к полудню того дня, чтобы оно попало в свой день в любом часовом поясе
  return date && horizon === 'day' && date < today ? new Date(`${date}T12:00:00`).toISOString() : new Date().toISOString()
}

export function entriesToOps(entries: Entry[], have: Existing, today: Day = currentDay()): { ops: Op[]; ids: string[] } {
  const ops: Op[] = []
  const created = new Map<string, string>()
  const ids = entries.map(() => uuidv4())
  let sort = Math.max(0, ...have.tasks.map((t) => t.sort))

  const areaOf = (t: Entry['task']): string | null => {
    if (t.areaId || !t.newArea) return t.areaId
    const key = plain(t.newArea)
    const known = have.areas.find((a) => plain(a.name) === key)
    if (known) return known.id
    if (!created.has(key)) {
      const id = uuidv4()
      const used = new Set<string>(have.areas.map((a) => a.color))
      const color = COLORS.filter((c) => !used.has(c))[created.size] ?? COLORS[(have.areas.length + created.size) % COLORS.length]!
      const last = Math.max(0, ...have.areas.map((a) => a.sort))
      ops.push({ table: 'areas', id, patch: { name: t.newArea, color, icon: 'sparkles', sort: last + 1 + created.size } })
      created.set(key, id)
    }
    return created.get(key)!
  }

  entries.forEach(({ task: t, done, comment, parent, extra }, i) => {
    const place = t.place ? findPlace(t.place, have.places) : null
    const notes = [
      t.title.length > TITLE_MAX ? t.title : '',
      t.notes,
      // Нового места без координат не создаём, но название сохраняем
      t.place && !place ? `Место: ${t.place}` : '',
    ].filter(Boolean).join('\n')
    ops.push({
      table: 'tasks', id: ids[i]!,
      patch: {
        ...extra,
        title: t.title.length > TITLE_MAX ? `${t.title.slice(0, TITLE_MAX - 1)}…` : t.title,
        importance: t.importance, area_id: areaOf(t), horizon: t.horizon, date: t.date,
        start_time: t.horizon === 'day' && t.date ? t.startTime : null,
        duration_min: t.durationMin,
        // Сделанная запись — история, повторять её не нужно
        repeat_rule: done ? null : t.repeatRule,
        notes, sort: ++sort,
        ...(place ? { place_id: place.id } : {}),
        ...(parent == null ? {} : { parent_id: ids[parent]! }),
        ...(done ? { status: 'done' as const, done_at: doneAt(t.date, t.horizon, today) } : {}),
      },
    })
    if (comment?.trim()) ops.push({ table: 'task_comments', id: uuidv4(), patch: { task_id: ids[i]!, body: comment.trim(), rating: null } })
  })
  return { ops, ids }
}
