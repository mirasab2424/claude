import type { Task } from '@/core/types'
import { addDays, periodOf, toMinutes } from '@/features/calendar/logic/dates'
import { withRepeats } from '@/features/calendar/logic/repeats'
import type { IsoDate } from '@/features/calendar/logic/types'
import { OFTEN_MOVED } from './candidates'
import type { History } from './estimate'
import { block, fitAt, largest, openSlots, roomLeft, tailsOn, type Fixed } from './room'
import type { GiveUp, GiveUpAction, PlanInput } from './types'

/** Насколько вперёд ищем день для переноса. */
const AHEAD_DAYS = 14

export type Refused = Pick<GiveUp, 'task' | 'duration' | 'reason' | 'byHand'>

/** Для каждого непоместившегося дела — готовый ответ: перенести, пропустить повтор или отпустить. */
export function giveUps(input: PlanInput, history: History, refused: Refused[], after: IsoDate, taken: { key: string }[]): GiveUp[] {
  if (!refused.length) return []
  const { settings, now } = input
  const gone = new Set([...refused.map(item => item.task.id), ...taken.map(item => item.key)])
  const period = { horizon: 'month' as const, from: addDays(after, 1), to: addDays(after, AHEAD_DAYS) }
  const all = withRepeats(input.tasks.filter(task => !gone.has(task.id)), period, now.date, input.occurrences)
  const days = Array.from({ length: AHEAD_DAYS }, (_, i) => {
    const date = addDays(after, i + 1)
    const fixed: Fixed[] = all
      .filter(task => task.horizon === 'day' && task.status === 'open' && task.date === date)
      .map(task => ({ task, duration: history.estimate(task).minutes, start: task.start_time ? toMinutes(task.start_time) : null }))
    fixed.push(...tailsOn(date, all, now))
    let slots = openSlots(date, settings, now)
    for (const item of fixed) if (item.start !== null) slots = block(slots, item.start, item.duration)
    return { date, left: roomLeft(date, fixed, settings, now).left, slots }
  })

  const answer = (task: Task, duration: number, byHand: boolean): GiveUpAction => {
    if (task.repeat_rule) return { kind: 'skip' }
    if (!byHand && task.importance === 'want' && task.moved_count >= OFTEN_MOVED) return { kind: 'cancel' }
    // Начало окна не важно: время подберём в тот день. Здесь — только поместится ли.
    const day = days.find(one => one.left >= duration && largest(one.slots) >= duration && fitAt(one.slots, duration, null) !== null)
    if (!day) return { kind: 'none' }
    day.left -= duration
    day.slots = block(day.slots, fitAt(day.slots, duration, null)!, duration)
    return { kind: 'move', date: day.date, horizon: 'day' }
  }
  return refused.map(item => ({ ...item, key: item.task.id, action: answer(item.task, item.duration, item.byHand) }))
}

/** Задаче недели, которой не хватило места, — следующая неделя. */
export const nextWeek = (date: IsoDate): GiveUpAction => ({ kind: 'move', date: addDays(periodOf('week', date).to, 1), horizon: 'week' })
