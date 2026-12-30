import { addDays, KINDS, localDay, periodOf, prevPeriod, rank, type Period } from './period'
import { seriesOf } from './habits'
import { reviewFor } from './stats'
import { alive, type Day, type Horizon, type ReviewData, type TaskLike } from './types'

export type LeftoverAction = 'move' | 'done' | 'skip'

export interface Leftover {
  task: TaskLike
  /** Что произойдёт по одному касанию, если ничего не менять. */
  action: LeftoverAction
  moveTo: Day
}

export type TaskPatch = Partial<Pick<TaskLike, 'date' | 'start_time' | 'status' | 'done_at' | 'moved_count'>>

export interface ReviewDraft {
  period: Horizon
  period_start: Day
  closed_at: string
  rating: number | null
  note: string
  moved_task_ids: string[]
}

export interface ClosePlan {
  patches: { id: string; patch: TaskPatch }[]
  reviews: ReviewDraft[]
}

/** С какого часа предлагаем закрыть сегодняшний день, и сколько дней помним о незакрытом длинном периоде. */
export const EVENING_HOUR = 19
const GRACE_DAYS: Record<Horizon, number> = { day: 1, week: 3, month: 5, year: 14 }

/**
 * Что пора закрыть сейчас, от короткого к длинному. Всё закрывается одним касанием:
 * в последний вечер месяца это сразу день, неделя (если кончилась) и месяц.
 * Пропущенные дни не копятся: старше срока уже не предлагаем.
 */
export function duePeriods(data: ReviewData, now: Date): Period[] {
  const today = localDay(now)
  const evening = now.getHours() >= EVENING_HOUR
  const tasks = alive(data.tasks)
  const result: Period[] = []
  for (const kind of KINDS) {
    const current = periodOf(kind, today)
    const period = evening && current.end === today ? current : prevPeriod(current)
    if (today > addDays(period.end, GRACE_DAYS[kind]) || reviewFor(data.reviews, period)) continue
    // Пустой период закрывать незачем.
    const touched = tasks.some(
      (t) =>
        (t.date !== null && t.date >= period.start && t.date <= period.end) ||
        (t.done_at !== null && localDay(t.done_at) >= period.start && localDay(t.done_at) <= period.end),
    )
    if (touched) result.push(period)
  }
  return result
}

/** Незакрытые дела периодов вместе с хвостом прошлых дней: дела не должны теряться, если день не закрыли. */
export function leftovers(data: ReviewData, periods: Period[], today: Day): Leftover[] {
  const found = new Map<string, Leftover>()
  const habits = new Set(data.habits)
  for (const period of periods) {
    const target = addDays(period.end, 1) > today ? addDays(period.end, 1) : today
    for (const task of alive(data.tasks)) {
      if (task.status !== 'open' || task.date === null || found.has(task.id)) continue
      // Привычка сама переезжает на свой ближайший день, закрывать её нечем.
      if (habits.has(seriesOf(task))) continue
      if (rank(task.horizon) > rank(period.kind) || periodOf(task.horizon, task.date).end > period.end) continue
      // Повтор не переносим: у следующего дня будет свой. Цели хранят дату началом периода.
      found.set(task.id, { task, action: task.repeat_rule ? 'skip' : 'move', moveTo: periodOf(task.horizon, target).start })
    }
  }
  return [...found.values()]
}

export function closePlan(
  periods: Period[],
  items: Leftover[],
  now: Date,
  extra: { rating?: number | null; note?: string } = {},
): ClosePlan {
  const at = now.toISOString()
  const plan: ClosePlan = { patches: [], reviews: [] }
  const longest = periods.at(-1)
  for (const { task, action, moveTo } of items) {
    const patch: TaskPatch =
      action === 'move'
        ? { date: moveTo, start_time: null, moved_count: (task.moved_count ?? 0) + 1 } // время было на старый день
        : action === 'done'
          ? { status: 'done', done_at: doneMoment(task, periods, now) }
          : { status: 'skipped' }
    plan.patches.push({ id: task.id, patch })
  }
  for (const period of periods) {
    plan.reviews.push({
      period: period.kind,
      period_start: period.start,
      closed_at: at,
      // Оценка и заметка относятся к самому длинному из закрываемых периодов.
      rating: period === longest ? (extra.rating ?? null) : null,
      note: period === longest ? (extra.note?.trim() ?? '') : '',
      moved_task_ids: items
        .filter((i) => i.action === 'move' && i.task.date! >= period.start && i.task.date! <= period.end)
        .filter((i) => rank(i.task.horizon) <= rank(period.kind))
        .map((i) => i.task.id),
    })
  }
  return plan
}

/** Отметили утром то, что сделали вчера: засчитываем вчерашнему дню, а не сегодняшнему. */
function doneMoment(task: TaskLike, periods: Period[], now: Date): string {
  const today = localDay(now)
  const last = periods[0]?.end ?? today
  if (last >= today) return now.toISOString()
  const day = task.horizon === 'day' && task.date! < last ? task.date! : last
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d, 21, 0).toISOString()
}
