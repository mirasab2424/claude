import type { Task } from '@/core/types'
import { toClock, toMinutes, weekdayOf } from '@/features/calendar/logic/dates'
import { continuing, dayLoad, personalSlots, segmentOn, subtract, taskSlot, type DaySettings, type Moment, type Slot } from '@/features/calendar/logic/freeTime'
import type { CalendarTask, ClockTime, IsoDate } from '@/features/calendar/logic/types'

const STEP = 15
/** Пауза между делами. */
export const BREAK_MIN = 10
/** После подъёма, перед работой и после неё: собраться и доехать. */
const PAUSE_MIN = 30

export const largest = (slots: Slot[]) => Math.max(0, ...slots.map(slot => slot.end - slot.start))

/** Где можно ставить дела без своего времени. Быт вычитается отдельно, из общего запаса дня. */
export function openSlots(date: IsoDate, settings: DaySettings, now: Moment): Slot[] {
  let slots = personalSlots(date, settings, now)
  if (settings.routine_min < 2 * PAUSE_MIN) return slots
  const wake = toMinutes(settings.awake.start)
  slots = subtract(slots, { start: wake, end: wake + PAUSE_MIN })
  const work = settings.work[weekdayOf(date)]
  if (!work) return slots
  return subtract(slots, { start: toMinutes(work.start) - PAUSE_MIN, end: toMinutes(work.end) + PAUSE_MIN })
}

export const block = (slots: Slot[], start: number, duration: number) =>
  subtract(slots, { start: start - BREAK_MIN, end: start + duration + BREAK_MIN })

/** Начало, куда дело помещается целиком: ближайшее к привычному времени, иначе самое раннее. */
export function fitAt(slots: Slot[], duration: number, preferred: number | null): number | null {
  let best: number | null = null
  for (const slot of slots) {
    const first = Math.ceil(slot.start / STEP) * STEP
    if (first + duration > slot.end) continue
    if (preferred === null) return first
    const last = slot.end - duration
    const start = preferred <= first ? first : preferred <= last ? preferred : Math.max(first, Math.floor(last / STEP) * STEP)
    if (best === null || Math.abs(start - preferred) < Math.abs(best - preferred)) best = start
  }
  return best
}

export interface Fixed { task: CalendarTask; duration: number; start: number | null; /** Началось в прошлый день и ещё идёт: двигать нечего. */ tail?: boolean }

/** Ночной поезд или поездка на несколько дней: их часть, которая занимает этот день. */
export function tailsOn(date: IsoDate, tasks: CalendarTask[], now: Moment): Fixed[] {
  const from = date === now.date ? now.minutes : 0
  return continuing(date, tasks, from).filter(task => task.status === 'open').map(task => {
    const { start, end } = segmentOn(task, date)!
    return { task, start: Math.max(start, from), duration: end - Math.max(start, from), tail: true }
  })
}

/** Личное время дня после быта и того, что двигать нельзя. Может быть отрицательным. */
export function roomLeft(date: IsoDate, fixed: Fixed[], settings: DaySettings, now: Moment): { free: number; left: number } {
  const copies = fixed.map(({ task, duration, start }): CalendarTask =>
    ({ ...task, horizon: 'day', status: 'open', date, duration_min: duration, start_time: start === null ? null : toClock(start) }))
  const { free, left } = dayLoad(date, copies, settings, now)
  return { free, left }
}

export const endOf = (task: Task, duration: number) => taskSlot({ ...task, duration_min: duration })!.end
export const clock = (minutes: number | null): ClockTime | null => (minutes === null ? null : toClock(minutes))
