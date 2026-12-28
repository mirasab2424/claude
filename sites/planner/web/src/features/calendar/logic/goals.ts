import { contains, overlaps, periodOf, type Period } from './dates'
import { byPriority } from './freeTime'
import type { CalendarTask, Horizon } from './types'

const LEVEL: Record<Horizon, number> = { year: 0, month: 1, week: 2, day: 3 }

/** Цель всегда крупнее шага: год > месяц > неделя > день. Уровни можно пропускать. */
export const canContain = (parent: Horizon, child: Horizon) => LEVEL[parent] < LEVEL[child]

export function nextHorizon(horizon: Horizon): Horizon | null {
  return ({ year: 'month', month: 'week', week: 'day', day: null } as const)[horizon]
}

export class GoalTree {
  private readonly byId: Map<string, CalendarTask>
  private readonly children = new Map<string, CalendarTask[]>()

  constructor(tasks: CalendarTask[]) {
    this.byId = new Map(tasks.map(task => [task.id, task]))
    for (const task of tasks) {
      const parent = task.parent_id ? this.byId.get(task.parent_id) : undefined
      // Связь «шаг крупнее цели» не учитываем: так в дереве не бывает колец.
      if (!parent || !canContain(parent.horizon, task.horizon)) continue
      const list = this.children.get(parent.id)
      if (list) list.push(task)
      else this.children.set(parent.id, [task])
    }
  }

  steps(id: string): CalendarTask[] {
    return [...(this.children.get(id) ?? [])].sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9') || byPriority(a, b))
  }

  /** Путь от годовой цели до самой задачи, без неё. */
  path(task: CalendarTask): CalendarTask[] {
    const parent = task.parent_id ? this.byId.get(task.parent_id) : undefined
    return parent && canContain(parent.horizon, task.horizon) ? [...this.path(parent), parent] : []
  }

  /** Доля сделанного, 0..1. Каждый прямой шаг весит одинаково, пропущенные не считаются. */
  progress(task: CalendarTask): number {
    if (task.status === 'done') return 1
    const steps = this.steps(task.id).filter(step => step.status !== 'skipped')
    return steps.length ? steps.reduce((sum, step) => sum + this.progress(step), 0) / steps.length : 0
  }

  /** Есть ли у цели, на любой глубине, шаг в этом периоде. */
  hasStepIn(id: string, period: Period): boolean {
    return this.steps(id).some(step => {
      const fits = step.horizon === period.horizon || canContain(period.horizon, step.horizon)
      return (fits && step.status !== 'skipped' && step.date !== null && contains(period, step.date)) || this.hasStepIn(step.id, period)
    })
  }

  /** Открытые цели, у которых в этом периоде нет ни одного шага: про них легко забыть. */
  stalled(period: Period): CalendarTask[] {
    return [...this.byId.values()]
      .filter(task => task.status === 'open' && task.date !== null && canContain(task.horizon, period.horizon))
      .filter(task => overlaps(periodOf(task.horizon, task.date!), period) && !this.hasStepIn(task.id, period))
      .sort((a, b) => LEVEL[b.horizon] - LEVEL[a.horizon] || byPriority(a, b))
  }
}

/** Задачи своего уровня в периоде: цели года в году, задачи дня в дне. */
export function tasksOf(period: Period, tasks: CalendarTask[]): CalendarTask[] {
  return tasks
    .filter(task => task.horizon === period.horizon && task.status !== 'skipped' && task.date !== null && contains(period, task.date))
    .sort((a, b) =>
      Number(a.status === 'done') - Number(b.status === 'done')
      || (a.start_time ?? '99').localeCompare(b.start_time ?? '99')
      || byPriority(a, b))
}
