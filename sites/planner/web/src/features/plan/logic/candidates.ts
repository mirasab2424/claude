import type { Task } from '@/core/types'
import { contains, dayAndMonth, diffDays, periodOf, toMinutes, weekdayOf, WEEKDAYS_SHORT } from '@/features/calendar/logic/dates'
import { continuing, overdue } from '@/features/calendar/logic/freeTime'
import { GoalTree } from '@/features/calendar/logic/goals'
import type { ClockTime, IsoDate } from '@/features/calendar/logic/types'
import { plural } from '@/ui/dates'
import type { History } from './estimate'
import { inThisWeek, readPersonal, type Personal } from './habits'
import type { Candidate, Kind, PlanInput } from './types'

/** Повтор — одна серия: время, найденное для неё один раз, остаётся и у следующих записей. */
export const autoKey = (task: Pick<Task, 'id' | 'series_id'>) => task.series_id ?? task.id

export const isAuto = (task: Task, auto: PlanInput['auto'] = {}) => !!task.start_time && auto[autoKey(task)] === task.start_time

/** Отложенная столько раз задача скорее не нужна, чем не успевается. */
export const OFTEN_MOVED = 3
/** Дольше этого за один подход не предлагаем: большое дело делим на части. */
export const LONG_MIN = 120
export const PART_MIN = 90
const GOAL_STEP_MAX = 60

const IMPORTANCE = { must: 60, need: 30, want: 0 }
const KIND: Record<Kind, number> = { late: 30, clash: 30, own: 25, moved: 25, overdue: 20, week: 5, habit: 25, goal: 5, idea: 0 }
export const RANK = { must: 0, need: 1, want: 2 }

/** Чем больше, тем раньше получает место. Важность решает, срок и цель уточняют. */
export function scoreOf(task: Task, kind: Kind, daysLeft: number | null, towardsYear: boolean): number {
  const due = daysLeft === null ? 0 : daysLeft <= 1 ? 20 : daysLeft <= 2 ? 10 : 0
  return IMPORTANCE[task.importance] + KIND[kind] + due + (towardsYear ? 10 : 0) + (task.moved_count >= 2 ? 5 : 0)
}

const quote = (title: string) => `«${title}»`
const times = (n: number) => `${n} ${plural(n, 'раз', 'раза', 'раз')}`

export class Candidates {
  readonly tree: GoalTree
  readonly personal: Personal

  constructor(private readonly input: PlanInput, readonly history: History) {
    this.tree = new GoalTree(input.tasks)
    this.personal = readPersonal(input.tasks, input.prefs ?? [], input.now.date)
  }

  /** Обычное время повтора, если сдвиг был в другой день. */
  home(task: Task, on: IsoDate): ClockTime | null {
    const home = this.input.home?.[autoKey(task)]
    return home && task.repeat_rule && home.date < on ? home.time : null
  }

  make(task: Task, kind: Kind, on: IsoDate, extra: Partial<Candidate> = {}): Candidate {
    const { minutes, source } = this.history.estimate(task)
    const root = this.tree.path(task)[0] ?? (extra.step ? task : undefined)
    const daysLeft = task.horizon === 'week' && task.date ? diffDays(on, periodOf('week', task.date).to) : null
    const own = this.home(task, on) ?? task.start_time
    return {
      key: task.id, task, kind, step: false, source,
      // Часть уже сделана: планируем остаток.
      duration: extra.duration ?? Math.max(15, minutes - Math.floor(this.history.spentOn(task.id))),
      score: scoreOf(task, kind, daysLeft, root?.horizon === 'year') + this.bonus(task, on),
      preferred: own ? toMinutes(own) : this.history.usualStart(task.title),
      reason: this.reason(task, kind, daysLeft, root, on),
      ...extra,
    }
  }

  /** Норма недели на исходе — почти как «нужно»; норма есть — можно и пропустить. Выбранная идея тоже весомее прочих «хочется». */
  private bonus(task: Task, on: IsoDate): number {
    if (this.personal.wishSteps.has(task.id)) return 30
    const habit = this.personal.habits.get(task.id)
    if (!habit || !inThisWeek(on, this.input.now.date)) return 0
    if (!habit.left) return -15
    return habit.left >= habit.days ? 30 : 10
  }

  private habitText(task: Task, on: IsoDate): string {
    const habit = this.personal.habits.get(task.id)
    if (!habit || !inThisWeek(on, this.input.now.date)) return ''
    return habit.left ? `до нормы недели ещё ${times(habit.left)}` : 'норма недели уже есть'
  }

  /** Привычке не хватит дней по правилу: её ближайший раз можно сделать раньше, следующий придёт сам. */
  habits(from: IsoDate): Candidate[] {
    if (!inThisWeek(from, this.input.now.date)) return []
    return [...this.personal.habits.values()]
      .filter(({ task, short, doneToday }) => short > 0 && task.date! > from && !(doneToday && from === this.input.now.date))
      .map(({ task }) => this.make(task, 'habit', from))
  }

  private reason(task: Task, kind: Kind, daysLeft: number | null, root: Task | undefined, on: IsoDate): string {
    const goal = root && root.id !== task.id ? `шаг к цели ${quote(root.title)}` : ''
    const parts: string[] = []
    if (kind === 'late') parts.push(`${task.start_time} уже прошло`)
    if (kind === 'overdue') {
      parts.push(task.moved_count >= 2 ? `откладывалось ${times(task.moved_count)}` : `осталось с ${WEEKDAYS_SHORT[weekdayOf(task.date!)]!.toLowerCase()}, ${dayAndMonth(task.date!)}`)
    }
    if (kind === 'week') {
      parts.push(daysLeft === null || daysLeft > 2 ? 'задача этой недели' : daysLeft <= 0 ? 'последний день недели' : `до конца недели ${daysLeft} ${plural(daysLeft, 'день', 'дня', 'дней')}`)
    }
    if (kind === 'goal') parts.push('на этой неделе к цели ещё нет шагов')
    if (kind === 'idea') parts.push('ждёт свободного времени')
    if (this.personal.wishSteps.has(task.id)) parts.push('идея, которую вы выбрали попробовать')
    const habit = this.habitText(task, on)
    if (habit) parts.push(habit)
    if (task.importance === 'must' && kind !== 'goal') parts.push('необходимо')
    if (goal) parts.push(goal)
    if (!parts.length && kind === 'own') parts.push('стоит на этот день')
    const text = parts.slice(0, 2).join(', ')
    return text && text[0]!.toUpperCase() + text.slice(1)
  }

  /** Незавершённое с прошлых дней. */
  overdue(on: IsoDate): Candidate[] {
    // Начатое вчера и ещё идущее — не долг.
    const { date, minutes } = this.input.now
    const running = new Set(continuing(date, this.input.tasks, minutes).map(task => task.id))
    return overdue(this.input.tasks, date).filter(task => !running.has(task.id)).map(task => this.make(task, 'overdue', on))
  }

  /** Задачи недели, которым не выбран день. Большие отдаём частями. */
  week(on: IsoDate): Candidate[] {
    const week = periodOf('week', on)
    return this.input.tasks
      .filter(task => task.horizon === 'week' && task.status === 'open' && task.date !== null && contains(week, task.date))
      .flatMap(task => {
        const steps = this.tree.steps(task.id).filter(step => step.status !== 'skipped')
        const whole = this.make(task, 'week', on)
        const rest = whole.duration - steps.reduce((sum, step) => sum + (step.duration_min ?? 0), 0)
        if (steps.length) {
          // Без оценки непонятно, хватает ли уже сделанных шагов.
          if (!task.duration_min || steps.some(step => step.duration_min === null) || rest < 30) return []
        } else if (whole.duration <= LONG_MIN) return [whole]
        const count = Math.ceil(rest / PART_MIN)
        return Array.from({ length: count }, (_, i) => ({
          ...whole, key: `${task.id}#${steps.length + i + 1}`, step: true, duration: Math.ceil(rest / count / 5) * 5,
          // Следующие части уступают другим задачам: важно начать, а не занять весь день.
          score: whole.score - i * 15,
        }))
      })
  }

  /** Задачи без даты. */
  ideas(on: IsoDate): Candidate[] {
    return this.input.tasks
      .filter(task => task.status === 'open' && task.date === null && (task.horizon === 'day' || task.horizon === 'week') && !this.tree.steps(task.id).length)
      .filter(task => this.history.estimate(task).minutes <= LONG_MIN)
      .map(task => this.make(task, 'idea', on))
  }

  /** Цели месяца и года, о которых на этой неделе забыли. Только нижние: шаг к месяцу — это и шаг к году. */
  goals(on: IsoDate, taken: Candidate[]): Candidate[] {
    const week = periodOf('week', on)
    const covered = new Set(taken.flatMap(item => this.tree.path(item.task).map(goal => goal.id)))
    const stalled = this.tree.stalled(week).filter(goal => goal.horizon !== 'week' && !covered.has(goal.id))
    const parents = new Set(stalled.flatMap(goal => this.tree.path(goal).map(parent => parent.id)))
    return stalled.filter(goal => !parents.has(goal.id)).map(goal => {
      // У цели оценка — на всю цель, поэтому шаг берём по похожим делам и не длиннее часа.
      const { minutes, source } = this.history.estimate({ ...goal, duration_min: null })
      return this.make(goal, 'goal', on, { key: `${goal.id}#1`, step: true, duration: Math.min(GOAL_STEP_MAX, minutes), source })
    })
  }
}
