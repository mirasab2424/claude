import { addDays, periodOf, type Period } from './dates'
import type { CalendarTask, IsoDate } from './types'

/** Дни повтора от from до to включительно. Само правило считает часть «быстрый ввод». */
export type Occurrences = (rule: string, start: IsoDate, from: IsoDate, to: IsoDate) => IsoDate[]

/** Добавляет к задачам будущие повторы в видимом периоде. Прошлое не достраиваем: там настоящие записи. goals — ещё и дела недели, месяца и года. */
export function withRepeats(tasks: CalendarTask[], period: Period, today: IsoDate, occurrences: Occurrences, goals = false): CalendarTask[] {
  const future = tasks.flatMap(task => {
    if (!task.repeat_rule || !task.date || task.status !== 'open' || (task.horizon !== 'day' && !goals)) return []
    // Следующая запись появится строго после самой задачи и после сегодняшнего дня (контракт, §4).
    const after = addDays(task.date > today ? task.date : today, 1)
    const from = after > period.from ? after : period.from
    if (from > period.to) return []
    const days = occurrences(task.repeat_rule, task.date, from, period.to)
    // Цель недели или месяца — одна на период, даже если правило называет в нём несколько дней.
    const own = periodOf(task.horizon, task.date).from
    const starts = task.horizon === 'day' ? days : [...new Set(days.map(day => periodOf(task.horizon, day).from))].filter(day => day !== own)
    return starts.map(date => ({ ...task, id: `${task.id}@${date}`, date, repeat_of: task.id }))
  })
  return future.length ? [...tasks, ...future] : tasks
}

/** Дело почти на каждый день: в месяце оно заслонило бы всё остальное, поэтому показываем только число. */
function isEveryday(task: CalendarTask): boolean {
  const rule = task.repeat_rule
  if (!rule || /INTERVAL=(?!1(;|$))/.test(rule)) return false
  return /FREQ=DAILY/.test(rule) || (/BYDAY=([^;]+)/.exec(rule)?.[1]?.split(',').length ?? 0) >= 5
}

/** Проверка для всего списка: отметка привычки задним числом хранится без правила, её выдаёт общая серия. */
export function everydayIn(tasks: CalendarTask[]): (task: CalendarTask) => boolean {
  const series = new Set(tasks.filter(isEveryday).map(task => task.series_id ?? task.repeat_of ?? task.id))
  return task => isEveryday(task) || (task.series_id !== null && series.has(task.series_id))
}
