import { inPeriod, type Period } from './period'
import type { Day } from './types'

/** Закрытый отрезок таймера: на какую задачу и в какой день. */
export interface LogLike {
  task_id: string
  day: Day
  min: number
}

export interface FocusTime {
  min: number
  days: number
  byTask: Map<string, number>
}

/** Время периода по таймеру, в том числе по делам, которые ещё не закончены. */
export function focusTime(logs: LogLike[], period: Period): FocusTime {
  const byTask = new Map<string, number>()
  const days = new Set<Day>()
  let min = 0
  for (const log of logs) {
    if (!inPeriod(log.day, period)) continue
    min += log.min
    days.add(log.day)
    byTask.set(log.task_id, (byTask.get(log.task_id) ?? 0) + log.min)
  }
  return { min, days: days.size, byTask }
}
