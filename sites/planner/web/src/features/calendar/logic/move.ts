import { contains, periodOf, toClock, type Period } from './dates'
import { byPriority, segmentOn, type Segment, type Slot } from './freeTime'
import { canContain } from './goals'
import type { CalendarTask, IsoDate, StepDraft, TaskPatch } from './types'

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

/** Прилипание к сетке: начало остаётся внутри суток, конец может уйти за полночь. */
export function snapMinutes(minutes: number, step = 15): number {
  return Math.max(0, Math.min(24 * 60 - step, Math.round(minutes / step) * step))
}

/** Новая длина задачи, которую тянут за нижний край: по 15 минут, не меньше 15 и не дальше полуночи. */
export function resizeTo(start: number, end: number, step = 15): number {
  const last = Math.floor((24 * 60 - start) / step) * step
  return Math.max(step, Math.min(last, Math.round((end - start) / step) * step))
}

export interface Lane extends Segment {
  task: CalendarTask
  lane: number
  lanes: number
}

/** Задачи одного часа, которым не хватило дорожек: на экране это одна кнопка «ещё 3». */
export interface Crowd extends Slot {
  tasks: CalendarTask[]
  lanes: number
}

/** Ниже этого блок не прочитать, поэтому короткие задачи рисуем чуть выше их времени. */
export const MIN_BLOCK = 28

/** Раскладка по дорожкам: пересекающиеся задачи стоят рядом, а не друг на друге. */
export function layoutDay(tasks: CalendarTask[], date: IsoDate, maxLanes = Infinity): { items: Lane[]; crowds: Crowd[] } {
  const all = tasks
    .flatMap<Lane>(task => {
      const segment = segmentOn(task, date, 30)
      if (!segment) return []
      // У самой полуночи место есть только сверху.
      const start = Math.min(segment.start, 24 * 60 - MIN_BLOCK)
      return [{ ...segment, start, end: Math.max(segment.end, start + MIN_BLOCK), task, lane: 0, lanes: 1 }]
    })
    .sort((a, b) => a.start - b.start || Number(a.task.status === 'done') - Number(b.task.status === 'done') || byPriority(a.task, b.task))

  const items: Lane[] = []
  const crowds: Crowd[] = []
  let group: Lane[] = []
  let groupEnd = -1
  const close = () => {
    const lanes = Math.min(maxLanes, Math.max(0, ...group.map(item => item.lane)) + 1)
    const crowded = group.some(item => item.lane >= maxLanes)
    for (const item of group) {
      item.lanes = lanes
      if (!crowded || item.lane < lanes - 1) {
        items.push(item)
        continue
      }
      const last = crowds.at(-1)
      if (last && item.start < last.end) {
        last.tasks.push(item.task)
        last.end = Math.max(last.end, item.end)
      } else crowds.push({ start: item.start, end: item.end, tasks: [item.task], lanes })
    }
    group = []
  }
  for (const item of all) {
    if (item.start >= groupEnd) close()
    const taken = new Set(group.filter(other => other.end > item.start).map(other => other.lane))
    while (taken.has(item.lane)) item.lane++
    group.push(item)
    groupEnd = Math.max(groupEnd, item.end)
  }
  close()
  return { items, crowds }
}
