import type { Area, Horizon, Review, Task, TaskComment } from '@/core/types'

export type { Horizon, Importance } from '@/core/types'

/** Календарный день YYYY-MM-DD, без часового пояса. */
export type Day = string

type Deletable = { deleted_at?: string | null }

/** Только те поля контракта, которые нужны итогам. */
export type TaskLike = Deletable &
  Pick<Task, 'id' | 'title' | 'importance' | 'area_id' | 'horizon' | 'parent_id' | 'date' | 'start_time' | 'duration_min' | 'repeat_rule' | 'status' | 'done_at' | 'moved_count'> & {
    /** Сумма time_logs. null — неизвестно, планом не подменяем. */
    spent_min: number | null
  }
export type CommentLike = Deletable & Pick<TaskComment, 'id' | 'task_id' | 'body' | 'rating' | 'created_at'>
export type AreaLike = Deletable & Pick<Area, 'id' | 'name'> & Partial<Pick<Area, 'color'>>
export type ReviewLike = Deletable & Pick<Review, 'id' | 'period' | 'period_start' | 'closed_at' | 'rating' | 'note' | 'moved_task_ids'>

export interface ReviewData {
  tasks: TaskLike[]
  comments: CommentLike[]
  areas: AreaLike[]
  reviews: ReviewLike[]
}

export interface Period {
  kind: Horizon
  start: Day
  end: Day
}

export const alive = <T extends Deletable>(rows: T[]): T[] => rows.filter((r) => !r.deleted_at)
