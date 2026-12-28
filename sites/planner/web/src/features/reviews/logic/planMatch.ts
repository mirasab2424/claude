import { inPeriod, localDay, type Period } from './period'
import { alive, type Day, type TaskLike } from './types'

export interface PlannedDay {
  date: Day
  items: { id: string; start: string | null }[]
}

export type DayPart = 'morning' | 'day' | 'evening'
export interface PlanMatch {
  /** Дней с принятым планом, которые уже прошли. */
  days: number
  planned: number
  /** Сделано в тот же день. */
  done: number
  parts: Record<DayPart, { planned: number; done: number }>
}

const partOf = (start: string): DayPart => (start < '12:00' ? 'morning' : start < '18:00' ? 'day' : 'evening')

/** Насколько принятый план дня совпал со сделанным. Сегодняшний день ещё не кончился и не считается. */
export function planMatch(plans: PlannedDay[], tasks: TaskLike[], period: Period, today: Day): PlanMatch {
  const byId = new Map(alive(tasks).map((t) => [t.id, t]))
  const none = () => ({ planned: 0, done: 0 })
  const result: PlanMatch = { days: 0, planned: 0, done: 0, parts: { morning: none(), day: none(), evening: none() } }
  for (const { date, items } of plans) {
    if (date >= today || !inPeriod(date, period)) continue
    // Удалённое дело больше не нужно: ни совпадением, ни промахом оно не считается.
    const known = items.flatMap((i) => (byId.has(i.id) ? [{ start: i.start, task: byId.get(i.id)! }] : []))
    if (!known.length) continue
    result.days++
    for (const { start, task } of known) {
      const hit = task.status === 'done' && task.done_at !== null && localDay(task.done_at) === date ? 1 : 0
      result.planned++
      result.done += hit
      if (start) {
        const part = result.parts[partOf(start)]
        part.planned++
        part.done += hit
      }
    }
  }
  return result
}
