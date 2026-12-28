import type { Op } from '@/core/store'
import type { Area, Patch, Place, Task } from '@/core/types'
import type { Day } from '@/features/capture/day'
import { describeRepeat } from '@/features/capture/repeat'
import { findPlace, plain } from '@/features/capture/save'
import type { IcsItem } from './fromIcs'

/** new — нет у нас; same — уже есть; changed — есть, но в файле иначе; twin — похожая задача; removed — вы её удаляли. */
export type RowState = 'new' | 'same' | 'changed' | 'twin' | 'removed'
export interface Row { item: IcsItem; state: RowState; task: Task | null; patch: Patch<'tasks'>; was: string }
export interface Have { get: (id: string) => Task | undefined; tasks: Task[]; areas: Area[]; places: Place[] }

export const showDay = (day: Day) => day.split('-').reverse().slice(0, 2).join('.')
export function whenText(t: Pick<Task, 'date' | 'start_time' | 'duration_min' | 'repeat_rule'>, today: Day): string {
  const year = t.date && t.date.slice(0, 4) !== today.slice(0, 4) ? `.${t.date.slice(0, 4)}` : ''
  return [
    t.date ? showDay(t.date) + year : 'без даты', t.start_time ?? '', t.duration_min ? `${t.duration_min} мин` : '', describeRepeat(t.repeat_rule ?? ''),
  ].filter(Boolean).join(', ')
}

export function compare(items: IcsItem[], have: Have, today: Day): Row[] {
  const twins = new Set(have.tasks.map((t) => `${plain(t.title)}|${t.date}|${t.start_time ?? ''}`))
  const series = new Map(have.tasks.filter((t) => t.status === 'open' && t.series_id).map((t) => [t.series_id!, t]))
  const seen = new Set<string>()
  const rows: Row[] = []
  for (const item of items) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    // Повтор после отметки живёт под новым id, но помнит, с какой записи начался.
    const task = series.get(item.id) ?? have.get(item.id) ?? null
    const row: Row = { item, task, state: 'new', patch: {}, was: '' }
    rows.push(row)
    if (!task) {
      if (twins.has(`${plain(item.title)}|${item.date}|${item.start_time ?? ''}`)) row.state = 'twin'
    } else if (task.deleted_at) row.state = 'removed'
    else {
      row.state = 'same'
      if (task.status !== 'open') continue
      const set = (key: 'title' | 'date' | 'start_time' | 'duration_min' | 'repeat_rule', value: never) => {
        if ((task[key] ?? null) !== value) (row.patch as Record<string, unknown>)[key] = value
      }
      set('title', item.title.slice(0, 300) as never)
      set('start_time', item.start_time as never)
      set('repeat_rule', item.repeat_rule as never)
      // Своим делам без длительности мы сами пишем в файл полчаса; это не изменение.
      if (item.duration_min !== null && !(task.duration_min === null && item.duration_min === 30)) set('duration_min', item.duration_min as never)
      // День повтора уходит вперёд с каждой отметкой, сам по себе он не изменение.
      if (!item.repeat_rule || 'repeat_rule' in row.patch) set('date', item.date as never)
      if (Object.keys(row.patch).length) {
        row.state = 'changed'
        row.was = [row.patch.title ? `«${task.title}»` : '', whenText(task, today)].filter(Boolean).join(', ')
      }
    }
  }
  return rows
}

export function rowsToOps(rows: Row[], have: Have, areaId: string | null): Op[] {
  let sort = Math.max(0, ...have.tasks.map((t) => t.sort))
  return rows.flatMap((r): Op[] => {
    const { item } = r
    if (r.state === 'same') return []
    if (r.state === 'changed') return [{ table: 'tasks', id: r.task!.id, patch: r.patch }]
    const place = item.place ? findPlace(item.place, have.places) : null
    const area = item.category ? have.areas.find((a) => plain(a.name) === plain(item.category)) : undefined
    const done = item.past || item.status === 'done'
    const day = item.date
    return [{
      table: 'tasks', id: item.id,
      patch: {
        title: item.title.length > 300 ? `${item.title.slice(0, 299)}…` : item.title,
        horizon: 'day', date: day, start_time: item.start_time, duration_min: item.duration_min || null, remind_min: item.remind_min,
        repeat_rule: done ? null : item.repeat_rule, area_id: area?.id ?? areaId, place_id: place?.id ?? null,
        notes: [item.title.length > 300 ? item.title : '', item.notes, item.place && !place ? `Место: ${item.place}` : ''].filter(Boolean).join('\n').slice(0, 20_000),
        // Прошедшее берут ради истории: незавершённым оно сразу стало бы просроченным.
        status: done ? 'done' : 'open',
        done_at: done ? new Date(day ? `${day}T${item.start_time ?? '12:00'}:00` : Date.now()).toISOString() : null,
        deleted_at: null, sort: ++sort,
      },
    }]
  })
}
