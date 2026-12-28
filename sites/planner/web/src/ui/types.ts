import type { Area, Task } from '@/core/types'

export type { AreaColor, Horizon, Importance, Status as TaskStatus } from '@/core/types'

/** Часть полей записи, которой хватает компонентам: можно показать и черновик, которого ещё нет в хранилище. */
export type AreaView = Pick<Area, 'id' | 'name' | 'icon'> & { color: string }
export type TaskView = Pick<Task,
  'id' | 'number' | 'title' | 'importance' | 'area_id' | 'horizon' | 'parent_id' | 'date' | 'start_time' | 'duration_min' | 'repeat_rule' | 'status' | 'notes' | 'place_id'
> & { is_test?: boolean }
