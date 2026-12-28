import { focusTime, type FocusTime } from './focus'
import { habitStats, seriesOf, type HabitStats } from './habits'
import { planMatch, type PlanMatch } from './planMatch'
import { triedIdeas, waitingIdeas, type Tried } from './tries'
import { inPeriod, localDay, periodOf, rank, type Period } from './period'
import { goalProgress, indexChildren, type GoalProgress } from './progress'
import {
  alive, type AreaLike, type CommentLike, type Day, type Importance, type ReviewData, type ReviewLike, type TaskLike,
} from './types'

export interface Share {
  key: string | null
  label: string
  planned: number
  /** Сделано из запланированного. */
  plannedDone: number
  /** Сделано всего, вместе с незапланированным. */
  done: number
  /** Минуты по таймеру за период, вместе с незаконченными делами. */
  spentMin: number
}

export interface TimeCheck {
  /** Только сделанные задачи, где известны и план, и факт. */
  tasks: TaskLike[]
  planMin: number
  factMin: number
}

export interface PeriodStats {
  period: Period
  closed: ReviewLike | null
  planned: TaskLike[]
  /** Запланированное, чей срок уже прошёл или которое закрыто: только по нему можно судить. */
  due: TaskLike[]
  plannedDone: TaskLike[]
  /** Всё, что сделано в периоде. */
  done: TaskLike[]
  moved: TaskLike[]
  skipped: TaskLike[]
  /** Сделано сверх плана, без привычек. */
  extra: TaskLike[]
  byArea: Share[]
  byImportance: Share[]
  time: TimeCheck
  focus: FocusTime
  habits: HabitStats[]
  tried: Tried[]
  /** Сколько идей ждёт дольше этого периода. */
  waiting: number
  match: PlanMatch
  /** Цели этого периода и более длинных, на которые он приходится. */
  goals: GoalProgress[]
  comments: { comment: CommentLike; task: TaskLike }[]
}

export const IMPORTANCE_LABEL: Record<Importance, string> = {
  must: 'Необходимо',
  need: 'Нужно',
  want: 'Хочется',
}

const doneDay = (t: TaskLike): Day | null => (t.status === 'done' && t.done_at ? localDay(t.done_at) : null)

export function timeCheck(done: TaskLike[]): TimeCheck {
  const tasks = done.filter((t) => (t.duration_min ?? 0) > 0 && (t.spent_min ?? 0) > 0)
  return {
    tasks,
    planMin: tasks.reduce((sum, t) => sum + t.duration_min!, 0),
    factMin: tasks.reduce((sum, t) => sum + t.spent_min!, 0),
  }
}

export function reviewFor(reviews: ReviewLike[], period: Period): ReviewLike | null {
  return (
    alive(reviews)
      .filter((r) => r.period === period.kind && r.period_start === period.start)
      .find((r) => r.closed_at !== null) ?? null
  )
}

export function periodStats(data: ReviewData, period: Period, today: Day): PeriodStats {
  const tasks = alive(data.tasks)
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const children = indexChildren(tasks)
  // Дела — задачи без подзадач. Цели с шагами показываем отдельно, иначе работа посчитается дважды.
  const items = tasks.filter((t) => !children.has(t.id))
  const closed = reviewFor(data.reviews, period)

  // Перенос меняет дату задачи, поэтому «было запланировано» восстанавливаем из закрытых итогов.
  const movedIds = new Set(
    alive(data.reviews)
      .filter((r) => rank(r.period) <= rank(period.kind) && inPeriod(r.period_start, period))
      // Неделя на стыке месяцев не лежит в месяце целиком, её переносы уже есть в итогах дней.
      .filter((r) => periodOf(r.period, r.period_start).end <= period.end)
      .flatMap((r) => r.moved_task_ids),
  )
  const isDatedHere = (t: TaskLike) => inPeriod(t.date, period) && rank(t.horizon) <= rank(period.kind)
  const habitSet = new Set(data.habits)
  const isHabit = (t: TaskLike) => habitSet.has(seriesOf(t))
  const planned = items.filter((t) => !isHabit(t) && (isDatedHere(t) || movedIds.has(t.id)))
  const moved = planned.filter((t) => movedIds.has(t.id) && !isDatedHere(t))
  const movedSet = new Set(moved)
  // Перенесённую и сделанную позже задачу этому периоду не засчитываем.
  const plannedDone = planned.filter((t) => t.status === 'done' && (!movedSet.has(t) || inPeriod(doneDay(t), period)))
  const plannedSet = new Set(planned)
  const plannedDoneSet = new Set(plannedDone)
  const due = planned.filter(
    (t) => closed || movedSet.has(t) || t.status !== 'open' || (t.date !== null && periodOf(t.horizon, t.date).end < today),
  )
  const done = items.filter((t) => inPeriod(doneDay(t), period))

  const focus = focusTime(data.logs, period)
  const timedTasks = tasks.filter((t) => focus.byTask.has(t.id))

  const share = (key: string | null, label: string, match: (t: TaskLike) => boolean): Share => {
    const mine = done.filter(match)
    return {
      key,
      label,
      planned: due.filter(match).length,
      plannedDone: due.filter((t) => match(t) && plannedDoneSet.has(t)).length,
      done: mine.length,
      spentMin: timedTasks.filter(match).reduce((sum, t) => sum + focus.byTask.get(t.id)!, 0),
    }
  }
  const areas: AreaLike[] = alive(data.areas)
  const areaIds = new Set(areas.map((a) => a.id))
  const byArea = [
    ...areas.map((a) => share(a.id, a.name, (t) => t.area_id === a.id)),
    share(null, 'Без типа', (t) => !t.area_id || !areaIds.has(t.area_id)),
  ]
    .filter((s) => s.planned || s.done || s.spentMin)
    .sort((a, b) => b.done - a.done || b.planned - a.planned)
  const byImportance = (['must', 'need', 'want'] as const)
    .map((i) => share(i, IMPORTANCE_LABEL[i], (t) => t.importance === i))
    .filter((s) => s.planned || s.done || s.spentMin)

  const goals = tasks
    .filter((t) => t.horizon !== 'day' && t.date !== null && t.status !== 'skipped')
    .filter((t) => {
      // Неделя на стыке месяцев или лет относится к целям обоих.
      const own = periodOf(t.horizon, t.date!)
      return rank(t.horizon) >= rank(period.kind) && own.start <= period.end && own.end >= period.start
    })
    .sort((a, b) => rank(b.horizon) - rank(a.horizon))
    .map((t) => goalProgress(t, children, period))

  const comments = alive(data.comments)
    .flatMap((comment) => {
      const task = byId.get(comment.task_id)
      if (!task) return []
      return inPeriod(doneDay(task) ?? localDay(comment.created_at), period) ? [{ comment, task }] : []
    })
    .sort((a, b) => b.comment.created_at.localeCompare(a.comment.created_at))

  return {
    period, closed, planned, due, plannedDone, done, moved,
    skipped: planned.filter((t) => t.status === 'skipped'),
    byArea, byImportance, time: timeCheck(done), focus, goals, comments,
    extra: done.filter((t) => !plannedSet.has(t) && !isHabit(t)),
    habits: habitStats(tasks, data.habits, period, today),
    tried: triedIdeas(data.ideas, tasks, data.comments, period),
    waiting: waitingIdeas(data.ideas, tasks, period),
    match: planMatch(data.plans, tasks, period, today),
  }
}

const normal = (title: string) => title.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')

/**
 * Что вы писали об этом же деле раньше. Показывается в карточке задачи до начала работы.
 * Совпадение только точное (то же название): похожесть угадывать не пытаемся.
 */
export function pastComments(task: TaskLike, tasks: TaskLike[], comments: CommentLike[], limit = 3): CommentLike[] {
  const title = normal(task.title)
  if (!title) return []
  const same = new Set(alive(tasks).filter((t) => t.id !== task.id && normal(t.title) === title).map((t) => t.id))
  return alive(comments)
    .filter((c) => same.has(c.task_id) && c.body.trim())
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
}
