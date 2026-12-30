import { weeklyGoal } from '@/features/wishes/logic/habits'
import { addDays, inPeriod, localDay, periodOf, type Period } from './period'
import { alive, type Day, type TaskLike } from './types'

export interface HabitStats {
  series: string
  /** Последняя запись серии: её название, тип и карточка. */
  task: TaskLike
  goal: number
  /** Дней с отметкой в периоде. */
  count: number
  /** Недель периода, где цель взята. */
  weeksReached: number
  /** Лучшая серия недель подряд с целью внутри периода. */
  bestRun: number
  /** Полные недели периода, начиная с первой отметки: сколько вышло и какой была цель. */
  weeks: { count: number; goal: number }[]
}

export const seriesOf = (t: Pick<TaskLike, 'id' | 'series_id'>): string => t.series_id ?? t.id

/** Привычки периода. Считаем то, что получилось; пропущенные дни не показываем и не вычитаем. */
export function habitStats(tasks: TaskLike[], series: string[], period: Period, today: Day): HabitStats[] {
  const records = new Map<string, TaskLike[]>(series.map((s) => [s, []]))
  for (const t of alive(tasks)) records.get(seriesOf(t))?.push(t)

  return [...records].flatMap(([key, list]) => {
    const ruled = list
      .filter((t) => weeklyGoal(t.repeat_rule) !== null && t.date !== null)
      .sort((a, b) => a.date!.localeCompare(b.date!))
    const latest = ruled.at(-1)
    if (!latest) return []
    const days = [...new Set(list.flatMap((t) => (t.status === 'done' && t.done_at ? [localDay(t.done_at)] : [])))].sort()
    const count = days.filter((d) => inPeriod(d, period)).length
    // В прошлом периоде привычки могло ещё не быть: ноль отметок там ни о чём не говорит.
    if (!count && period.end < today) return []

    /** Цель могли менять: берём правило, которое действовало в ту неделю. */
    const goalAt = (end: Day) => weeklyGoal((ruled.findLast((t) => t.date! <= end) ?? ruled[0]!).repeat_rule)!
    const weeks: HabitStats['weeks'] = []
    let weeksReached = 0
    let run = 0
    let bestRun = 0
    for (let week = periodOf('week', period.start); week.start <= period.end; week = periodOf('week', addDays(week.end, 1))) {
      // Неделя принадлежит периоду, в котором закончилась.
      if (week.end > period.end || !days[0] || week.end < days[0] || week.start > today) continue
      const n = days.filter((d) => inPeriod(d, week)).length
      const goal = goalAt(week.end)
      const reached = n >= goal
      if (reached) weeksReached++
      // Неоконченная неделя серию не прерывает.
      if (reached || week.end < today) run = reached ? run + 1 : 0
      bestRun = Math.max(bestRun, run)
      if (week.end < today) weeks.push({ count: n, goal })
    }
    return [{ series: key, task: latest, goal: goalAt(period.end), count, weeksReached, bestRun, weeks }]
  })
}
