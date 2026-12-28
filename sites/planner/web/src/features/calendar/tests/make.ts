import type { CalendarTask } from '../logic/types'

/** Тестовая задача: на день, открытая, без времени и оценки. */
export function make(id: string, fields: Partial<CalendarTask> = {}): CalendarTask {
  return {
    id, title: `Тест ${id}`, importance: 'need', horizon: 'day', status: 'open', parent_id: null, area_id: null,
    date: '2027-01-06', start_time: null, duration_min: null, sort: 0, number: null, notes: '', place_id: null,
    repeat_rule: null, series_id: null, remind_min: null, moved_count: 0, done_at: null, is_test: true,
    created_at: '2027-01-01T00:00:00.000Z', updated_at: '2027-01-01T00:00:00.000Z', deleted_at: null, ...fields,
  }
}
