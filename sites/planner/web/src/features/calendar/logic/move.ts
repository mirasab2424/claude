import { contains, periodOf, toClock, toMinutes, type Period } from './dates'
import { canContain } from './goals'
import type { CalendarTask, StepDraft, TaskPatch } from './types'

export interface DropTarget {
  period: Period
  /** Минуты от полуночи — если бросили на шкалу времени; null — в список «без времени». */
  minutes?: number | null
}

export type MoveResult =
  | { kind: 'patch'; id: string; patch: TaskPatch }
  | { kind: 'step'; draft: StepDraft }
  | { kind: 'none' }

/**
 * Что значит «перетащили задачу сюда»:
 * — на период того же размера или крупнее: у задачи меняется срок (и размер);
 * — задача недели на день: ей выбрали день, она становится задачей дня;
 * — цель года, цель месяца или задача недели с шагами на меньший период: цель остаётся
 *   на месте, а внутри появляется её шаг с тем же названием.
 */
export function moveTask(task: CalendarTask, target: DropTarget, hasSteps: boolean): MoveResult {
  const { horizon, from } = target.period
  const start_time = horizon !== 'day' || target.minutes === null
    ? null
    : target.minutes === undefined ? task.start_time : toClock(target.minutes)

  const isGoal = task.horizon === 'year' || task.horizon === 'month' || hasSteps
  if (isGoal && canContain(task.horizon, horizon)) {
    const { title, importance, area_id, is_test } = task
    return { kind: 'step', draft: { title, importance, area_id, is_test, parent_id: task.id, horizon, date: from, start_time } }
  }

  const patch: TaskPatch = {}
  if (task.horizon !== horizon) patch.horizon = horizon
  if (task.date === null || !contains(periodOf(horizon, from), task.date) || task.horizon !== horizon) patch.date = from
  if (task.start_time !== start_time) patch.start_time = start_time
  return Object.keys(patch).length ? { kind: 'patch', id: task.id, patch } : { kind: 'none' }
}

/** Прилипание к сетке: задача целиком остаётся внутри суток. */
export function snapMinutes(minutes: number, duration: number, step = 15): number {
  return Math.max(0, Math.min(Math.floor((24 * 60 - duration) / step) * step, Math.round(minutes / step) * step))
}

export interface Lane {
  task: CalendarTask
  start: number
  end: number
  lane: number
  lanes: number
}

/** Раскладка по дорожкам: пересекающиеся задачи стоят рядом, а не друг на друге. */
export function layoutDay(tasks: CalendarTask[], fallback = 30): Lane[] {
  const items = tasks
    .filter(task => task.start_time)
    .map(task => {
      const start = toMinutes(task.start_time!)
      return { task, start, end: start + Math.max(15, task.duration_min ?? fallback), lane: 0, lanes: 1 }
    })
    .sort((a, b) => a.start - b.start || b.end - a.end)

  let group: Lane[] = []
  let groupEnd = -1
  const close = () => {
    const lanes = Math.max(0, ...group.map(item => item.lane)) + 1
    for (const item of group) item.lanes = lanes
    group = []
  }
  for (const item of items) {
    if (item.start >= groupEnd) close()
    const taken = new Set(group.filter(other => other.end > item.start).map(other => other.lane))
    while (taken.has(item.lane)) item.lane++
    group.push(item)
    groupEnd = Math.max(groupEnd, item.end)
  }
  close()
  return items
}
