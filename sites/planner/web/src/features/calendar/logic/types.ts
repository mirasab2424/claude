import type { Horizon, Task } from '@/core/types'

export type { Horizon, Importance } from '@/core/types'

/** Дата без времени и часового пояса: «2027-01-31». */
export type IsoDate = string
/** Время суток: «09:30». */
export type ClockTime = string

export type CalendarTask = Task & {
  /** Будущий день повторяющейся задачи: id настоящей записи. Такие дни вычисляются и не хранятся. */
  repeat_of?: string
}

export type TaskPatch = Partial<Pick<Task, 'date' | 'start_time' | 'horizon'>>
export type StepDraft = Pick<Task, 'title' | 'importance' | 'area_id' | 'parent_id' | 'is_test' | 'start_time'> & { horizon: Horizon; date: IsoDate }
