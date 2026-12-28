import { rank } from './period'
import { count, factor } from './text'
import { timeCheck, type PeriodStats } from './stats'
import type { AreaLike } from './types'

export type ConclusionId =
  | 'must-behind' | 'stuck-task' | 'overload' | 'estimate' | 'low-rating' | 'goal-ready' | 'goal-no-step' | 'area-gone' | 'all-done'

export interface Conclusion {
  id: ConclusionId
  tone: 'good' | 'attention'
  /** Факт с числами, на которых он держится. */
  fact: string
  /** Что с этим сделать. */
  advice: string | null
  taskId?: string
}

/** Пороги. Меньше данных — молчим: вывод по двум задачам был бы выдумкой. */
export const LIMITS = {
  judged: 5, // дел со сроком, чтобы судить о выполнении
  group: 3, // дел в группе, чтобы её сравнивать
  gap: 0.25, // разница долей; меньше — случайность
  timed: 5, // дел с планом и фактом, чтобы судить об оценках
  timeOff: 0.2, // отклонение времени, которое стоит внимания
  sameWay: 0.6, // доля дел, отклонившихся в ту же сторону
  moves: 3, // переносов одной задачи
  ratings: 3, // оценок по одному типу
  shown: 3, // выводов на экране
}

export const enoughData = (s: PeriodStats): boolean => s.due.length >= LIMITS.judged

type Rule = (s: PeriodStats, prev: PeriodStats | null, areas: AreaLike[]) => Conclusion | null

const mustBehind: Rule = (s) => {
  if (!enoughData(s)) return null
  const must = s.byImportance.find((i) => i.key === 'must')
  const rest = s.byImportance.filter((i) => i.key !== 'must')
  const restPlanned = rest.reduce((n, i) => n + i.planned, 0)
  const restDone = rest.reduce((n, i) => n + i.plannedDone, 0)
  if (!must || must.planned < LIMITS.group || restPlanned < LIMITS.group) return null
  if (restDone / restPlanned - must.plannedDone / must.planned < LIMITS.gap) return null
  return {
    id: 'must-behind',
    tone: 'attention',
    fact: `Необходимое: сделано ${must.plannedDone} из ${must.planned}. Остальное: ${restDone} из ${restPlanned}.`,
    advice: 'Начинайте день с одного необходимого дела.',
  }
}

const stuckTask: Rule = (s) => {
  const task = s.planned
    .filter((t) => t.status === 'open' && (t.moved_count ?? 0) >= LIMITS.moves)
    .sort((a, b) => b.moved_count! - a.moved_count!)[0]
  if (!task) return null
  return {
    id: 'stuck-task',
    tone: 'attention',
    fact: `«${task.title}» переносится уже ${count(task.moved_count!, 'раз', 'раза', 'раз')}.`,
    advice: 'Разбейте на маленький первый шаг или откажитесь от неё.',
    taskId: task.id,
  }
}

const overload: Rule = (s) => {
  if (s.period.kind === 'day' || s.due.length < LIMITS.judged * 2) return null
  const done = s.due.filter((t) => s.plannedDone.includes(t)).length
  if (done / s.due.length >= 0.6) return null
  return {
    id: 'overload',
    tone: 'attention',
    fact: `Сделано ${done} из ${count(s.due.length, 'запланированного дела', 'запланированных дел', 'запланированных дел')}.`,
    advice: 'Запланируйте на следующий раз меньше: оставьте то, что важнее.',
  }
}

const estimate: Rule = (s, _prev, areas) => {
  // Сначала ищем тип, где промах заметнее: такой совет точнее общего.
  const groups = [
    ...areas.map((a) => ({ label: a.name as string | null, check: timeCheck(s.done.filter((t) => t.area_id === a.id)) })),
    { label: null, check: s.time },
  ]
  for (const { label, check } of groups
    .filter((g) => g.check.tasks.length >= LIMITS.timed)
    .sort((a, b) => Math.abs(Math.log(b.check.factMin / b.check.planMin)) - Math.abs(Math.log(a.check.factMin / a.check.planMin)))) {
    const ratio = check.factMin / check.planMin
    if (Math.abs(ratio - 1) < LIMITS.timeOff) continue
    const longer = ratio > 1
    // Одна затянувшаяся задача — ещё не закономерность.
    const agree = check.tasks.filter((t) => (longer ? t.spent_min! > t.duration_min! : t.spent_min! < t.duration_min!)).length
    if (agree / check.tasks.length < LIMITS.sameWay) continue
    return {
      id: 'estimate',
      tone: 'attention',
      fact:
        `${label ? `${label}: времени` : 'Времени'} уходит в ${factor(longer ? ratio : 1 / ratio)} раза ${longer ? 'больше' : 'меньше'}, ` +
        `чем в плане (по ${count(check.tasks.length, 'делу', 'делам', 'делам')}).`,
      advice: longer ? 'Закладывайте в план больше времени.' : 'Можно планировать короче.',
    }
  }
  return null
}

const lowRating: Rule = (s, _prev, areas) => {
  const worst = areas
    .map((a) => {
      const r = s.comments.filter((c) => c.task.area_id === a.id && c.comment.rating !== null).map((c) => c.comment.rating!)
      return { a, n: r.length, avg: r.reduce((x, y) => x + y, 0) / r.length }
    })
    .filter((x) => x.n >= LIMITS.ratings && x.avg <= 2.5)
    .sort((x, y) => x.avg - y.avg)[0]
  if (!worst) return null
  return {
    id: 'low-rating',
    tone: 'attention',
    fact: `${worst.a.name}: средняя оценка ${factor(worst.avg)} из 5 (${count(worst.n, 'оценка', 'оценки', 'оценок')}).`,
    advice: 'Перечитайте свои комментарии ниже: что мешало?',
  }
}

const goalReady: Rule = (s) => {
  // Цели отсортированы от года к неделе; закрывать начинаем с самой мелкой.
  const g = s.goals.findLast((x) => x.goal.status === 'open' && x.stepsTotal > 0 && x.stepsDone === x.stepsTotal)
  if (!g) return null
  return {
    id: 'goal-ready',
    tone: 'good',
    fact: `«${g.goal.title}»: сделаны все шаги (${g.stepsTotal}).`,
    advice: 'Отметьте цель выполненной или добавьте следующий шаг.',
    taskId: g.goal.id,
  }
}

const goalNoStep: Rule = (s) => {
  // Днём не напоминаем: это вопрос недели и дольше.
  if (s.period.kind === 'day') return null
  const g = s.goals.find(
    (x) => x.goal.status === 'open' && rank(x.goal.horizon) > rank(s.period.kind) &&
      x.doneInPeriod === 0 && !x.hasScheduledStep && (x.stepsTotal === 0 || x.stepsDone < x.stepsTotal),
  )
  if (!g) return null
  return {
    id: 'goal-no-step',
    tone: 'attention',
    fact: `«${g.goal.title}»: за этот период ни одного шага, и следующий не назначен.`,
    advice: 'Поставьте один небольшой шаг в календарь.',
    taskId: g.goal.id,
  }
}

const areaGone: Rule = (s, prev) => {
  if (s.period.kind === 'day' || !prev || !s.closed || !enoughData(s)) return null
  const gone = prev.byArea.find((p) => p.key !== null && p.done >= LIMITS.group && !s.byArea.some((a) => a.key === p.key && a.done))
  if (!gone) return null
  return {
    id: 'area-gone',
    tone: 'attention',
    fact: `${gone.label}: в прошлый раз сделано ${gone.done}, в этот — ничего.`,
    advice: 'Если это всё ещё важно, запланируйте хотя бы одно дело.',
  }
}

const allDone: Rule = (s) =>
  s.due.length >= LIMITS.group && s.due.length === s.planned.length && s.plannedDone.length === s.planned.length
    ? { id: 'all-done', tone: 'good', fact: `Сделано всё запланированное: ${s.planned.length} из ${s.planned.length}.`, advice: null }
    : null

/** По важности: сверху то, что сильнее меняет следующий план. */
const RULES: Rule[] = [allDone, mustBehind, stuckTask, goalReady, overload, estimate, goalNoStep, lowRating, areaGone]

export function conclusions(s: PeriodStats, prev: PeriodStats | null, areas: AreaLike[], limit = LIMITS.shown): Conclusion[] {
  return RULES.flatMap((rule) => rule(s, prev, areas) ?? []).slice(0, limit)
}
