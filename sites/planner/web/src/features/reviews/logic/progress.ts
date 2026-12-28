import { inPeriod, localDay, type Period } from './period'
import { alive, type Day, type TaskLike } from './types'

export interface GoalProgress {
  goal: TaskLike
  /** Шаги — самые мелкие задачи под целью. Пропущенные не считаются. */
  stepsDone: number
  stepsTotal: number
  /** null — у цели нет шагов, процент взять неоткуда. */
  percent: number | null
  doneInPeriod: number
  lastStepDay: Day | null
  /** Есть ли открытый шаг, у которого уже стоит дата. */
  hasScheduledStep: boolean
}

export type ChildIndex = Map<string, TaskLike[]>

export function indexChildren(tasks: TaskLike[]): ChildIndex {
  const index: ChildIndex = new Map()
  for (const t of alive(tasks)) {
    if (!t.parent_id) continue
    const list = index.get(t.parent_id)
    if (list) list.push(t)
    else index.set(t.parent_id, [t])
  }
  return index
}

/** Листья под целью. Устойчиво к циклам в parent_id: их может принести синхронизация. */
export function stepsOf(goal: TaskLike, children: ChildIndex): TaskLike[] {
  const seen = new Set([goal.id])
  const steps: TaskLike[] = []
  const walk = (task: TaskLike) => {
    for (const child of children.get(task.id) ?? []) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      if (child.status === 'skipped') continue
      const before = steps.length
      walk(child)
      // Под закрытой промежуточной целью остаются только сделанные шаги: открытые уже не нужны.
      const own = child.status === 'done' ? steps.splice(before).filter((s) => s.status === 'done') : steps.splice(before)
      steps.push(...(own.length ? own : [child]))
    }
  }
  walk(goal)
  return steps
}

export function goalProgress(goal: TaskLike, children: ChildIndex, period: Period): GoalProgress {
  const steps = stepsOf(goal, children)
  const done = steps.filter((s) => s.status === 'done')
  const days = done.flatMap((s) => (s.done_at ? [localDay(s.done_at)] : [])).sort()
  const percent = goal.status === 'done' ? 100 : steps.length ? Math.floor((done.length / steps.length) * 100) : null
  return {
    goal,
    stepsDone: done.length,
    stepsTotal: steps.length,
    percent,
    doneInPeriod: days.filter((d) => inPeriod(d, period)).length,
    lastStepDay: days.at(-1) ?? null,
    hasScheduledStep: steps.some((s) => s.status === 'open' && s.date !== null),
  }
}
