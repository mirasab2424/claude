import { formatMonth, inRange, type Range } from './dates'
import type { MapData, Place, PlaceEvent } from './types'

/** Все события карты, новые сверху. */
export function buildEvents(data: MapData): PlaceEvent[] {
  const places = new Map(data.places.map((p) => [p.id, p]))
  const tasks = new Map(data.tasks.map((t) => [t.id, t]))
  const events: PlaceEvent[] = []
  const marked = new Set<string>()

  for (const visit of data.visits) {
    const place = places.get(visit.place_id)
    if (!place) continue
    const task = (visit.task_id && tasks.get(visit.task_id)) || null
    if (task) marked.add(`${task.id}|${visit.date}`)
    events.push({
      key: `visit:${visit.id}`,
      place,
      date: visit.date,
      area_id: task?.area_id ?? place.area_id,
      task,
      visit,
      note: visit.note,
    })
  }

  for (const task of data.tasks) {
    const place = task.place_id ? places.get(task.place_id) : undefined
    const date = task.done_date
    if (!place || task.status !== 'done' || !date) continue
    // Отметка с этой задачей в этот же день уже есть: второй раз не считаем.
    if (marked.has(`${task.id}|${date}`)) continue
    events.push({
      key: `task:${task.id}`,
      place,
      date,
      area_id: task.area_id ?? place.area_id,
      task,
      visit: null,
      note: '',
    })
  }

  return events.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key))
}

export interface EventFilter {
  /** Пусто — все типы */
  areaIds: string[]
  range: Range
}

export function filterEvents(events: PlaceEvent[], filter: EventFilter): PlaceEvent[] {
  return events.filter(
    (e) =>
      inRange(e.date, filter.range) &&
      (!filter.areaIds.length || (e.area_id !== null && filter.areaIds.includes(e.area_id))),
  )
}

export interface PlaceSummary {
  place: Place
  count: number
  last: string | null
  /** Тип, который встречается здесь чаще всего: по нему красится точка */
  area_id: string | null
}

/** Места с числом посещений: сначала те, где были недавно. */
export function summarizePlaces(events: PlaceEvent[], places: Place[] = []): PlaceSummary[] {
  const groups = new Map<string, { place: Place; events: PlaceEvent[] }>()
  for (const place of places) groups.set(place.id, { place, events: [] })
  for (const e of events) {
    const group = groups.get(e.place.id) ?? { place: e.place, events: [] }
    group.events.push(e)
    groups.set(e.place.id, group)
  }
  return [...groups.values()]
    .map(({ place, events: list }) => ({
      place,
      count: list.length,
      last: list.reduce<string | null>((max, e) => (!max || e.date > max ? e.date : max), null),
      area_id: topArea(list) ?? place.area_id,
    }))
    .sort(
      (a, b) =>
        (b.last ?? '').localeCompare(a.last ?? '') ||
        b.count - a.count ||
        a.place.name.localeCompare(b.place.name, 'ru'),
    )
}

function topArea(events: PlaceEvent[]): string | null {
  const counts = new Map<string, number>()
  for (const e of events) if (e.area_id) counts.set(e.area_id, (counts.get(e.area_id) ?? 0) + 1)
  let top: string | null = null
  for (const [id, n] of counts) if (!top || n > counts.get(top)!) top = id
  return top
}

export function groupByMonth(events: PlaceEvent[]): { title: string; events: PlaceEvent[] }[] {
  const groups = new Map<string, { title: string; events: PlaceEvent[] }>()
  for (const e of events) {
    const key = e.date.slice(0, 7)
    if (!groups.has(key)) groups.set(key, { title: formatMonth(e.date), events: [] })
    groups.get(key)!.events.push(e)
  }
  return [...groups.values()]
}
