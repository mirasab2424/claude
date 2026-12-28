import { addDays, contains, daysOf, diffDays, periodOf, toClock, toMinutes, weekdayOf } from './dates'
import type { CalendarTask, ClockTime, Importance, IsoDate } from './types'

export interface TimeRange {
  start: ClockTime
  end: ClockTime
}

/** Настройка `day_hours`, читается через dayHours.ts. Своё расписание хранится в данных пользователя, не в коде. */
export interface DaySettings {
  /** Время, когда человек не спит. */
  awake: TimeRange
  /** Работа по дням с понедельника; null — выходной. */
  work: (TimeRange | null)[]
  /** Сколько минут в день уходит на еду, дорогу и быт. */
  routine_min: number
}

/** Полуинтервал [start, end) в минутах от полуночи. */
export interface Slot {
  start: number
  end: number
}

/** «Сейчас» передаём снаружи: прошедшие часы сегодняшнего дня уже не свободны. */
export interface Moment {
  date: IsoDate
  minutes: number
}

const WEIGHT: Record<Importance, number> = { must: 0, need: 1, want: 2 }

export function byPriority(a: CalendarTask, b: CalendarTask): number {
  return WEIGHT[a.importance] - WEIGHT[b.importance] || a.sort - b.sort
    || a.created_at.localeCompare(b.created_at) || a.title.localeCompare(b.title, 'ru', { numeric: true })
}

const slotOf = (range: TimeRange): Slot => ({ start: toMinutes(range.start), end: toMinutes(range.end) })
const size = (slots: Slot[]) => slots.reduce((sum, slot) => sum + slot.end - slot.start, 0)

export function subtract(slots: Slot[], busy: Slot): Slot[] {
  return slots.flatMap(slot => {
    if (busy.end <= slot.start || busy.start >= slot.end) return [slot]
    return [
      { start: slot.start, end: busy.start },
      { start: busy.end, end: slot.end },
    ].filter(part => part.end > part.start)
  })
}

/** Личное время дня: не сон и не работа. Для сегодня — только то, что осталось. */
export function personalSlots(date: IsoDate, settings: DaySettings, now: Moment): Slot[] {
  if (date < now.date) return []
  let slots = [slotOf(settings.awake)]
  const work = settings.work[weekdayOf(date)]
  if (work) slots = subtract(slots, slotOf(work))
  return date === now.date ? subtract(slots, { start: 0, end: now.minutes }) : slots
}

export function taskSlot(task: CalendarTask, fallback = 0): Slot | null {
  if (!task.start_time) return null
  const start = toMinutes(task.start_time)
  return { start, end: Math.min(24 * 60, start + (task.duration_min ?? fallback)) }
}

export interface Segment extends Slot {
  /** Началась в прошлые дни. */
  before: boolean
  /** Продолжится завтра. */
  after: boolean
}

/** Часть задачи, которая приходится на этот день: ночная смена или поездка идут через полночь. */
export function segmentOn(task: CalendarTask, date: IsoDate, fallback = 0): Segment | null {
  if (task.horizon !== 'day' || !task.start_time || !task.date || task.date > date) return null
  const length = task.duration_min ?? fallback
  if (task.date < date && length <= 0) return null
  const start = toMinutes(task.start_time) - (task.date === date ? 0 : diffDays(task.date, date) * 1440)
  const end = start + length
  if (end <= 0 && start < 0) return null
  return { start: Math.max(0, start), end: Math.min(1440, end), before: start < 0, after: end > 1440 }
}

/** Задачи прошлых дней, которые ещё идут в этот день. */
export function continuing(date: IsoDate, tasks: CalendarTask[], from = 0): CalendarTask[] {
  return tasks.filter(task => {
    if (!task.date || task.date >= date || task.status === 'skipped') return false
    const segment = segmentOn(task, date)
    return segment !== null && segment.end > from
  })
}

export interface DayLoad {
  date: IsoDate
  /** Личное время за вычетом быта. */
  free: number
  /** Сколько его займут открытые задачи дня. */
  planned: number
  /** free − planned, может быть отрицательным. */
  left: number
  /** Не помещаются: сначала место получают важные. */
  overflow: CalendarTask[]
  /** Без оценки времени: в расчёт не входят, показываем отдельно. */
  unestimated: CalendarTask[]
}

/** Быт списываем в доле оставшегося дня: вечером он уже в основном позади. */
function routineFor(date: IsoDate, settings: DaySettings, now: Moment): number {
  if (date !== now.date) return settings.routine_min
  const whole = size(personalSlots(date, settings, { date, minutes: 0 }))
  return whole ? Math.round((settings.routine_min * size(personalSlots(date, settings, now))) / whole) : 0
}

/** Сколько личного времени займёт задача. Задача внутри рабочих часов свободное время не тратит. */
function costOf(task: CalendarTask, slots: Slot[]): number {
  const slot = taskSlot(task)
  if (!slot) return task.duration_min ?? 0
  return size(slots) - size(subtract(slots, slot))
}

export function dayLoad(date: IsoDate, tasks: CalendarTask[], settings: DaySettings, now: Moment): DayLoad {
  // Прошедший день ни вместить, ни обещать ничего не может: его хвосты показывает overdue().
  if (date < now.date) return { date, free: 0, planned: 0, left: 0, overflow: [], unestimated: [] }

  const open = tasks.filter(task => task.horizon === 'day' && task.date === date && task.status === 'open')
  const free = Math.max(0, size(personalSlots(date, settings, now)) - routineFor(date, settings, now))
  // Стоимость считаем по целому дню: несделанная утренняя задача вечером всё ещё требует времени.
  const slots = personalSlots(date, settings, { date, minutes: 0 })
  const estimated = open.filter(task => task.duration_min !== null)

  // Начатое раньше и идущее сегодня тоже занимает день, но «не помещается» к нему не относится.
  const tails = continuing(date, tasks).filter(task => task.status === 'open')
    .reduce((sum, task) => sum + size(slots) - size(subtract(slots, segmentOn(task, date)!)), 0)
  let left = free - tails
  const overflow: CalendarTask[] = []
  // Задачи с назначенным временем уже занимают место, остальные делят остаток по важности.
  const queue = [...estimated].sort((a, b) => Number(!a.start_time) - Number(!b.start_time) || byPriority(a, b))
  for (const task of queue) {
    const cost = costOf(task, slots)
    if (cost > left) overflow.push(task)
    else left -= cost
  }
  const planned = tails + estimated.reduce((sum, task) => sum + costOf(task, slots), 0)

  return { date, free, planned, left: free - planned, overflow, unestimated: open.filter(task => task.duration_min === null) }
}

export interface WeekLoad {
  days: DayLoad[]
  free: number
  planned: number
  left: number
  /** Задачи недели, которым ещё не выбран день. */
  unscheduled: CalendarTask[]
  unestimated: CalendarTask[]
}

export function weekLoad(date: IsoDate, tasks: CalendarTask[], settings: DaySettings, now: Moment): WeekLoad {
  const week = periodOf('week', date)
  const days = daysOf(week).map(day => dayLoad(day, tasks, settings, now))
  const unscheduled = tasks
    .filter(task => task.horizon === 'week' && task.status === 'open' && task.date !== null && contains(week, task.date))
    // Если у задачи недели есть шаги по дням, время уже посчитано в них.
    .filter(task => !tasks.some(child => child.parent_id === task.id && child.status !== 'skipped'))
    .sort(byPriority)
  const free = days.reduce((sum, day) => sum + day.free, 0)
  const planned = days.reduce((sum, day) => sum + day.planned, 0) + unscheduled.reduce((sum, task) => sum + (task.duration_min ?? 0), 0)

  return {
    days,
    free,
    planned,
    left: free - planned,
    unscheduled,
    unestimated: [...days.flatMap(day => day.unestimated), ...unscheduled.filter(task => task.duration_min === null)],
  }
}

/** Первое свободное окно дня, куда задача помещается целиком; null — такого нет. */
export function findSlot(
  date: IsoDate, duration: number, tasks: CalendarTask[], settings: DaySettings, now: Moment, step = 15,
): ClockTime | null {
  let slots = personalSlots(date, settings, now)
  for (const task of tasks) {
    const busy = task.status === 'open' ? segmentOn(task, date, 30) : null
    if (busy) slots = subtract(slots, busy)
  }
  for (const slot of slots) {
    const start = Math.ceil(slot.start / step) * step
    if (start + duration <= slot.end) return toClock(start)
  }
  return null
}

/** Открытые задачи прошлых дней, ближайшие сверху. С временем minutes то, что началось вчера и ещё идёт, сюда не входит. */
export function overdue(tasks: CalendarTask[], today: IsoDate, minutes = 1440, days = 30): CalendarTask[] {
  const since = addDays(today, -days)
  return tasks
    .filter(task => task.horizon === 'day' && task.status === 'open' && task.date !== null && task.date < today && task.date >= since)
    .filter(task => (segmentOn(task, today)?.end ?? 0) <= minutes)
    .sort((a, b) => (a.date === b.date ? byPriority(a, b) : a.date! < b.date! ? 1 : -1))
}
