import { certainPlace, nearbyPlaces, type Nearby, type Position } from './geo'
import type { MapTask, Place, Visit } from './types'

export type QuickAction =
  /** Сомнений нет: отмечаем сразу, с кнопкой «Отменить» */
  | { kind: 'mark'; place: Place }
  /** Рядом несколько мест или положение неточное */
  | { kind: 'choose'; nearby: Nearby[]; position: Position }
  /** Здесь ещё не были: спрашиваем только название */
  | { kind: 'create'; position: Position }

/** Что делать по кнопке «Я здесь». */
export function quickAction(position: Position, places: Place[]): QuickAction {
  const nearby = nearbyPlaces(position, places)
  const place = certainPlace(position, nearby)
  if (place) return { kind: 'mark', place }
  return nearby.length ? { kind: 'choose', nearby, position } : { kind: 'create', position }
}

/**
 * Задача дня, к которой относится отметка: только когда она одна.
 * Если задач несколько, не угадываем, их предложит окно «Связать с задачей».
 */
export function taskForVisit(place: Place, date: string, tasks: MapTask[]): MapTask | null {
  const matching = linkableTasks(date, tasks).filter((t) => t.place_id === place.id)
  return (matching.length === 1 && matching[0]) || null
}

/** Задачи, которые можно связать с отметкой за этот день. */
export function linkableTasks(date: string, tasks: MapTask[]): MapTask[] {
  return tasks.filter(
    (t) => (t.status === 'done' ? t.done_date === date : t.status === 'open' && t.horizon === 'day' && t.date === date),
  )
}

/** Такая отметка уже есть: второе нажатие не создаёт копию. */
export function sameVisit(visits: Visit[], placeId: string, date: string, taskId: string | null): Visit | null {
  return visits.find((v) => v.place_id === placeId && v.date === date && v.task_id === taskId) ?? null
}
