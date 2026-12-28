import { addDays, type Period } from './dates'
import type { CalendarTask, IsoDate } from './types'

/** Дни повтора от from до to включительно. Само правило считает часть «быстрый ввод». */
export type Occurrences = (rule: string, start: IsoDate, from: IsoDate, to: IsoDate) => IsoDate[]

/** Добавляет к задачам будущие дни повторов в видимом периоде. Прошлое не достраиваем: там настоящие записи. */
export function withRepeats(tasks: CalendarTask[], period: Period, today: IsoDate, occurrences: Occurrences): CalendarTask[] {
  const future = tasks.flatMap(task => {
    if (!task.repeat_rule || !task.date || task.status !== 'open' || task.horizon !== 'day') return []
    // Следующая запись появится строго после самой задачи и после сегодняшнего дня (контракт, §4).
    const after = addDays(task.date > today ? task.date : today, 1)
    const from = after > period.from ? after : period.from
    if (from > period.to) return []
    return occurrences(task.repeat_rule, task.date, from, period.to)
      .map(date => ({ ...task, id: `${task.id}@${date}`, date, repeat_of: task.id }))
  })
  return future.length ? [...tasks, ...future] : tasks
}
