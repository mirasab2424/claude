import { toMinutes, weekStart, type TaskView } from '@/ui'

const WEIGHT = { must: 0, need: 1, want: 2 }

export interface GoalView { task: TaskView; done: number; total: number }
export interface DayPlan {
  overdue: TaskView[]
  timed: TaskView[]
  anytime: TaskView[]
  finished: TaskView[]
  goals: GoalView[]
  /** Сколько задач дня сделано и сколько всего (пропущенные не считаются). */
  done: number
  total: number
  /** Сумма длительностей ещё не сделанного, минуты. */
  leftMin: number
}

const byImportance = (a: TaskView, b: TaskView) => WEIGHT[a.importance] - WEIGHT[b.importance] || (a.number ?? 1e9) - (b.number ?? 1e9)
const byTime = (a: TaskView, b: TaskView) => a.start_time!.localeCompare(b.start_time!) || byImportance(a, b)

/** Цель относится к дню, если её период (неделя, месяц, год) включает этот день. Без даты — всегда. */
function covers(goal: TaskView, day: string): boolean {
  if (!goal.date) return true
  if (goal.horizon === 'week') return weekStart(goal.date) === weekStart(day)
  return goal.horizon === 'month' ? goal.date.slice(0, 7) === day.slice(0, 7) : goal.date.slice(0, 4) === day.slice(0, 4)
}

/** hold — только что отмеченная задача: остаётся на своём месте, пока её оценивают. */
export function buildDay(tasks: readonly TaskView[], day: string, today: string, hold: string | null = null): DayPlan {
  const isOpen = (t: TaskView) => t.status === 'open' || t.id === hold
  const daily = tasks.filter((t) => t.horizon === 'day')
  const mine = daily.filter((t) => t.date === day)
  const open = mine.filter(isOpen)
  const order = { week: 0, month: 1, year: 2, day: 3 }
  // Цель следующего месяца тоже видна, если шаг к ней стоит уже на этот день.
  const parents = new Set(mine.map((t) => t.parent_id))
  const goals = tasks
    .filter((t) => t.horizon !== 'day' && t.status === 'open' && (covers(t, day) || parents.has(t.id)))
    .sort((a, b) => order[a.horizon] - order[b.horizon] || byImportance(a, b))
    .map((task) => {
      const steps = tasks.filter((t) => t.parent_id === task.id && t.status !== 'skipped')
      return { task, done: steps.filter((t) => t.status === 'done').length, total: steps.length }
    })
  return {
    overdue: day === today
      ? daily.filter((t) => isOpen(t) && t.date !== null && t.date < today).sort((a, b) => a.date!.localeCompare(b.date!) || byImportance(a, b))
      : [],
    timed: open.filter((t) => t.start_time).sort(byTime),
    anytime: open.filter((t) => !t.start_time).sort(byImportance),
    finished: mine.filter((t) => !isOpen(t)),
    goals,
    done: mine.filter((t) => t.status === 'done').length,
    total: mine.filter((t) => t.status !== 'skipped').length,
    leftMin: open.reduce((sum, t) => sum + (t.status === 'open' ? (t.duration_min ?? 0) : 0), 0),
  }
}

/** Если до задачи со временем больше часа, предлагаем сначала дело без времени. */
const SOON_MIN = 60

/** Что делать сейчас: идущая задача, скорая, важная без времени, а если таких нет — ближайшая впереди. */
export function pickNext(plan: DayPlan, now: number): { task: TaskView; state: 'now' | 'soon' | 'free'; inMin: number } | null {
  const end = (t: TaskView) => toMinutes(t.start_time!) + (t.duration_min ?? 30)
  const timed = plan.timed.filter((t) => t.status === 'open')
  const current = timed.find((t) => toMinutes(t.start_time!) <= now && now < end(t))
  if (current) return { task: current, state: 'now', inMin: end(current) - now }
  const soon = timed.find((t) => toMinutes(t.start_time!) > now)
  const wait = soon ? toMinutes(soon.start_time!) - now : 0
  const free = plan.anytime.find((t) => t.status === 'open')
  if (soon && (wait <= SOON_MIN || !free)) return { task: soon, state: 'soon', inMin: wait }
  return free ? { task: free, state: 'free', inMin: wait } : null
}
