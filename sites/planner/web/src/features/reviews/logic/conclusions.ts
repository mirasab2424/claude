import { rank } from './period'
import { count, factor } from './text'
import { timeCheck, type PeriodStats } from './stats'
import type { AreaLike } from './types'

export type ConclusionId =
  | 'must-behind' | 'stuck-task' | 'overload' | 'estimate' | 'low-rating' | 'goal-ready' | 'goal-no-step' | 'area-gone' | 'all-done' | 'plan-part' | 'plan-match' | 'habit-run' | 'habit-goal' | 'ideas-wait'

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
  planDays: 5, // дней с принятым планом
  planItems: 5, // дел в одной части дня
  habitWeeks: 4, // полных недель привычки, чтобы советовать другую цель
  habitRun: 3, // недель подряд, которые стоит отметить
  ideas: 3, // идей в ожидании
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

const PART = { morning: 'Утром (до 12:00)', day: 'Днём (12:00–18:00)', evening: 'Вечером (после 18:00)' }
/** Часть дня, где план сбывается заметно реже, чем в остальное время. */
const planPart: Rule = ({ match: m }) => {
  if (m.days < LIMITS.planDays) return null
  const all = Object.values(m.parts).reduce((x, p) => ({ planned: x.planned + p.planned, done: x.done + p.done }), { planned: 0, done: 0 })
  const weak = (['morning', 'day', 'evening'] as const)
    .map((key) => {
      const p = m.parts[key]
      const other = { planned: all.planned - p.planned, done: all.done - p.done }
      return { key, p, other, gap: other.done / other.planned - p.done / p.planned }
    })
    .filter((x) => x.p.planned >= LIMITS.planItems && x.other.planned >= LIMITS.planItems && x.gap >= LIMITS.gap)
    .sort((a, b) => b.gap - a.gap)[0]
  if (!weak) return null
  return {
    id: 'plan-part',
    tone: 'attention',
    fact: `${PART[weak.key]} из плана дня сделано ${weak.p.done} из ${weak.p.planned}, в остальное время ${weak.other.done} из ${weak.other.planned}.`,
    advice: 'Ставьте важное на другое время.',
  }
}

const planFit: Rule = ({ match: m }) => {
  if (m.days < LIMITS.planDays || m.planned < LIMITS.judged * 2) return null
  const rate = m.done / m.planned
  if (rate >= 0.6 && rate < 0.8) return null
  return {
    id: 'plan-match',
    tone: rate >= 0.8 ? 'good' : 'attention',
    fact: `План дня за ${count(m.days, 'день', 'дня', 'дней')}: в свой день сделано ${m.done} из ${m.planned}.`,
    advice: rate >= 0.8 ? null : `Принимайте меньше: обычно выходит ${count(Math.max(1, Math.round(m.done / m.days)), 'дело', 'дела', 'дел')} в день.`,
  }
}

const habitRun: Rule = (s) => {
  if (rank(s.period.kind) < rank('month')) return null
  const h = [...s.habits].sort((a, b) => b.bestRun - a.bestRun)[0]
  if (!h || h.bestRun < LIMITS.habitRun) return null
  return {
    id: 'habit-run',
    tone: 'good',
    fact: `«${h.task.title}»: цель недели взята ${count(h.bestRun, 'неделю', 'недели', 'недель')} подряд.`,
    advice: null,
  }
}

/** Не упрёк, а подстройка: цель должна быть такой, чтобы её брать. */
const habitGoal: Rule = (s) => {
  for (const h of s.habits) {
    const recent = h.weeks.slice(-LIMITS.habitWeeks)
    if (recent.length < LIMITS.habitWeeks || h.goal < 2 || recent.some((w) => w.goal !== h.goal || w.count >= h.goal)) continue
    const usual = recent.map((w) => w.count).sort((a, b) => a - b)[Math.floor(recent.length / 2)]!
    if (usual < 1) continue
    return {
      id: 'habit-goal',
      tone: 'attention',
      fact: `«${h.task.title}»: обычно выходит ${count(usual, 'раз', 'раза', 'раз')} в неделю, а цель ${h.goal}.`,
      advice: `Можно поставить цель ${usual} и брать её спокойно.`,
      taskId: h.task.id,
    }
  }
  return null
}

const ideasWait: Rule = (s) => {
  if (rank(s.period.kind) < rank('month') || !s.closed || s.tried.length || s.waiting < LIMITS.ideas) return null
  return {
    id: 'ideas-wait',
    tone: 'attention',
    fact: `В «Хочу попробовать» ${count(s.waiting, 'идея ждёт', 'идеи ждут', 'идей ждут')} уже ${s.period.kind === 'year' ? 'больше года' : 'больше месяца'}.`,
    advice: 'Выберите одну и поставьте ей день.',
  }
}

const allDone: Rule = (s) =>
  s.due.length >= LIMITS.group && s.due.length === s.planned.length && s.plannedDone.length === s.planned.length
    ? { id: 'all-done', tone: 'good', fact: `Сделано всё запланированное: ${s.planned.length} из ${s.planned.length}.`, advice: null }
    : null

/** По важности: сверху то, что сильнее меняет следующий план. */
const RULES: Rule[] = [allDone, mustBehind, stuckTask, goalReady, overload, planPart, estimate, planFit, goalNoStep, habitRun, habitGoal, lowRating, areaGone, ideasWait]

export function conclusions(s: PeriodStats, prev: PeriodStats | null, areas: AreaLike[], limit = LIMITS.shown): Conclusion[] {
  return RULES.flatMap((rule) => rule(s, prev, areas) ?? []).slice(0, limit)
}
