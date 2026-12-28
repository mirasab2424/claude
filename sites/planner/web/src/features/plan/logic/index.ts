import type { Task } from '@/core/types'
import { toMinutes } from '@/features/calendar/logic/dates'
import { taskSlot } from '@/features/calendar/logic/freeTime'
import { planDay } from './planDay'
import { planWeek } from './planWeek'
import { BREAK_MIN } from './room'
import type { Candidate, Plan, PlanInput, PlanItem } from './types'

export type * from './types'
export { autoKey, isAuto } from './candidates'

export const buildPlan = (input: PlanInput): Plan => (input.scope === 'day' ? planDay(input) : planWeek(input))

/** Чем заменить дело: что поместится на его место, лучшее сверху. */
export function swapsFor(plan: Plan, item: PlanItem, limit = 4): Candidate[] {
  const day = plan.days.find(one => one.date === item.date)
  if (!day) return []
  let room = item.duration + Math.max(0, day.free - day.planned)
  if (item.start) {
    const start = toMinutes(item.start)
    const next = [...plan.items, ...plan.standing].flatMap(one => (one.start && toMinutes(one.start) > start ? [toMinutes(one.start)] : []))
    if (next.length) room = Math.min(room, Math.min(...next) - start - BREAK_MIN)
  }
  return plan.spare.filter(one => one.duration <= Math.max(room, item.duration) && one.task.id !== item.task.id).slice(0, limit)
}

/** Сколько дел сегодня уже не по плану: время прошло, а отметки нет. */
export const behind = (tasks: readonly Task[], today: string, minutes: number): number =>
  tasks.filter(task => task.horizon === 'day' && task.status === 'open' && task.date === today && task.start_time !== null
    && taskSlot(task, 30)!.end <= minutes).length
