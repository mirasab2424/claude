/** Поля, которые нужны компонентам для показа. Полная модель — в CONTRACT.md. */
export type Importance = 'must' | 'need' | 'want'
export type Horizon = 'year' | 'month' | 'week' | 'day'
export type TaskStatus = 'open' | 'done' | 'skipped'
export type AreaColor = 'coral' | 'amber' | 'lime' | 'green' | 'teal' | 'blue' | 'violet' | 'pink'

export interface AreaView {
  id: string
  name: string
  color: string
  icon: string
}

export interface TaskView {
  id: string
  number: number | null
  title: string
  importance: Importance
  area_id: string | null
  horizon: Horizon
  parent_id: string | null
  date: string | null
  start_time: string | null
  duration_min: number | null
  repeat_rule: string | null
  status: TaskStatus
  notes: string | null
  place_id: string | null
}
