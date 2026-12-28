import { inject, type ComputedRef, type InjectionKey } from 'vue'
import type { Area } from '@/core/types'
import type { DaySettings, Moment } from './logic/freeTime'
import type { GoalTree } from './logic/goals'
import type { DropTarget } from './logic/move'
import type { CalendarTask, ClockTime, Horizon, IsoDate } from './logic/types'

/** Заготовка новой задачи: что уже понятно по месту, где нажали «+». */
export interface NewTask {
  horizon: Horizon
  date: IsoDate
  start_time?: ClockTime | null
  parent_id?: string | null
}

/** Общее для всех видов календаря, чтобы не передавать одно и то же через каждый компонент. */
export interface CalendarContext {
  tasks: ComputedRef<CalendarTask[]>
  tree: ComputedRef<GoalTree>
  settings: ComputedRef<DaySettings>
  now: ComputedRef<Moment>
  areaOf: (task: CalendarTask) => Area | undefined
  go: (view: Horizon, date: IsoDate) => void
  /** Касание открывает карточку, а в режиме выбора или с Ctrl — выбирает задачу. */
  open: (task: CalendarTask, event?: MouseEvent) => void
  isPicked: (task: CalendarTask) => boolean
  toggle: (task: CalendarTask) => void
  add: (draft: NewTask) => void
  askMove: (task: CalendarTask) => void
  /** Переносит сразу несколько задач; отмена возвращает все. */
  moveAll: (tasks: CalendarTask[], target: DropTarget) => void
  resize: (task: CalendarTask, minutes: number) => void
}

export const CALENDAR: InjectionKey<CalendarContext> = Symbol('calendar')

export function useCalendar(): CalendarContext {
  const context = inject(CALENDAR)
  if (!context) throw new Error('useCalendar работает только внутри CalendarView')
  return context
}
