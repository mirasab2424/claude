import type { TimeLog } from '@/core/types'
import type { DaySettings } from '@/features/calendar/logic/freeTime'
import { make } from '@/features/calendar/tests/make'
import { occurrences } from '@/features/capture/repeat'
import { buildPlan, type Plan, type PlanInput } from '../logic'

export { make }
/** Среда. Выдуманный график: работа Пн–Пт 10:00–16:00. */
export const WED = '2027-01-06'
const work = { start: '10:00', end: '16:00' }
export const HOURS: DaySettings = { awake: { start: '07:00', end: '23:00' }, work: [work, work, work, work, work, null, null], routine_min: 180 }

export const log = (task_id: string, minutes: number, started_at = '2027-01-01T18:00:00'): TimeLog => ({
  id: `log-${task_id}`, task_id, started_at: new Date(started_at).toISOString(), duration_sec: minutes * 60, source: 'web', is_test: true,
  created_at: '', updated_at: '', deleted_at: null,
})

export const plan = (tasks: PlanInput['tasks'], extra: Partial<PlanInput> = {}): Plan =>
  buildPlan({ scope: 'day', date: WED, tasks, logs: [], settings: HOURS, now: { date: WED, minutes: 6 * 60 }, occurrences, ...extra })

export const at = (hours: number, minutes = 0, date = WED) => ({ date, minutes: hours * 60 + minutes })
/** Коротко: «ключ время». */
export const brief = (p: Plan) => p.items.map(item => `${item.key} ${item.start ?? item.date}`)
export const answers = (p: Plan) => p.giveUp.map(item => `${item.key} ${item.action.kind}${item.action.kind === 'move' ? ` ${item.action.date}` : ''}`)
