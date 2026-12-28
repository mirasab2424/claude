/** Записи контракта (../../contract/schema.json). Совпадение полей проверяет tests/contract.test.ts. */

export interface Base {
  id: string
  created_at: string
  updated_at: string
  deleted_at: string | null
  is_test: boolean
}

export type Importance = 'must' | 'need' | 'want'
export type Horizon = 'year' | 'month' | 'week' | 'day'
export type Status = 'open' | 'done' | 'skipped'
export type AreaColor = 'coral' | 'amber' | 'lime' | 'green' | 'teal' | 'blue' | 'violet' | 'pink'

export interface Area extends Base {
  name: string
  color: AreaColor
  icon: string
  sort: number
}

export interface Task extends Base {
  /** Ставит сервер; до первой синхронизации null. */
  number: number | null
  title: string
  importance: Importance
  area_id: string | null
  horizon: Horizon
  parent_id: string | null
  date: string | null
  start_time: string | null
  duration_min: number | null
  remind_min: number | null
  repeat_rule: string | null
  series_id: string | null
  status: Status
  done_at: string | null
  moved_count: number
  notes: string
  place_id: string | null
  sort: number
}

export interface TaskComment extends Base {
  task_id: string
  body: string
  rating: number | null
}

export interface TimeLog extends Base {
  task_id: string
  started_at: string
  /** null: таймер идёт. */
  duration_sec: number | null
  source: 'watch' | 'phone' | 'web'
}

export interface Place extends Base {
  name: string
  lat: number
  lng: number
  area_id: string | null
  note: string
}

export interface Visit extends Base {
  place_id: string
  task_id: string | null
  date: string
  note: string
}

export interface Review extends Base {
  period: 'day' | 'week' | 'month' | 'year'
  period_start: string
  closed_at: string | null
  rating: number | null
  note: string
  moved_task_ids: string[]
}

export interface Template extends Base {
  name: string
  payload: Partial<Omit<Task, keyof Base>>
  use_count: number
  sort: number
}

export interface Setting extends Base {
  key: string
  value: unknown
}

export interface Tables {
  areas: Area
  tasks: Task
  task_comments: TaskComment
  time_logs: TimeLog
  places: Place
  visits: Visit
  reviews: Review
  templates: Template
  settings: Setting
}

export type TableName = keyof Tables
export type AnyRecord = Tables[TableName]
/** Что можно передать при создании: общие поля ставит хранилище. */
export type Draft<T extends TableName> = Partial<Omit<Tables[T], 'created_at' | 'updated_at'>>
export type Patch<T extends TableName> = Partial<Omit<Tables[T], 'id' | 'created_at' | 'updated_at'>>
