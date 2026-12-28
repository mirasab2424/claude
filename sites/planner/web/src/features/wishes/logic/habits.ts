import { addDays, localDay, periodEnd, periodStart, weekday } from '@/core/dates'
import type { Op } from '@/core/store'
import type { Draft, Setting, Task } from '@/core/types'
import { uuidv4, uuidv5 } from '@/core/uuid'
import { firstOccurrence, formatRule, nextDate, parseRule } from '@/features/capture/repeat'

/**
 * Привычка — обычная повторяющаяся задача плюс запись settings `habit:<series_id>`.
 * Цель «сколько раз в неделю» берётся из правила повтора, дни в нём — подсказка: засчитывается любой день недели.
 */
const PREFIX = 'habit:'
export const WEEKS = 8

export interface HabitWeek { start: string; count: number; reached: boolean }
export interface HabitDay { date: string; done: boolean; planned: boolean; future: boolean }
export interface Habit {
  series: string
  /** Открытая запись повтора. */
  task: Task
  goal: number
  days: HabitDay[]
  count: number
  /** Прошлые недели по порядку, начиная с той, где была первая отметка. */
  weeks: HabitWeek[]
  total: number
  is_test: boolean
}

const seriesOf = (t: Task) => t.series_id ?? t.id
const doneDay = (t: Task) => (t.status === 'done' && t.done_at ? localDay(t.done_at) : null)

/** Сколько раз в неделю просит правило; null — правило не недельное, привычкой быть не может. */
export function weeklyGoal(rule: string | null): number | null {
  const r = parseRule(rule)
  if (!r || r.interval !== 1) return null
  if (r.freq === 'DAILY') return 7
  return r.freq === 'WEEKLY' ? r.byDay?.length || 1 : null
}

/** Дни недели для «N раз», понедельник = 0: с отдыхом между ними. */
const SPREAD: number[][] = [[], [2], [1, 3], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]
export const spread = (times: number) => SPREAD[Math.min(7, Math.max(1, times))]!

export const ruleFor = (days: number[]) =>
  days.length === 7 ? formatRule({ freq: 'DAILY', interval: 1 }) : formatRule({ freq: 'WEEKLY', interval: 1, byDay: days })

/** Открытая запись каждой серии: самая ранняя. */
function openBySeries(tasks: readonly Task[]): Map<string, Task> {
  const open = new Map<string, Task>()
  for (const t of tasks) {
    if (t.status !== 'open' || !t.date || t.horizon !== 'day' || weeklyGoal(t.repeat_rule) === null) continue
    const was = open.get(seriesOf(t))
    if (!was || t.date < was.date!) open.set(seriesOf(t), t)
  }
  return open
}

export function buildHabits(tasks: readonly Task[], settings: readonly Setting[], today: string): Habit[] {
  const open = openBySeries(tasks)
  const keys = settings.filter((s) => s.key.startsWith(PREFIX)).sort((a, b) => a.created_at.localeCompare(b.created_at))
  if (!keys.length) return []
  const marks = new Map<string, Set<string>>()
  for (const t of tasks) {
    const day = doneDay(t)
    if (!day) continue
    const set = marks.get(seriesOf(t)) ?? new Set()
    marks.set(seriesOf(t), set.add(day))
  }
  const monday = periodStart('week', today)
  return keys.flatMap((s) => {
    const series = s.key.slice(PREFIX.length)
    const task = open.get(series)
    if (!task) return []
    const done = marks.get(series) ?? new Set<string>()
    const goal = weeklyGoal(task.repeat_rule)!
    const countFrom = (start: string) => [...done].filter((d) => d >= start && d <= addDays(start, 6)).length
    const first = [...done].sort()[0]
    const weeks: HabitWeek[] = []
    for (let i = WEEKS; i >= 1; i--) {
      const start = addDays(monday, -7 * i)
      if (!first || addDays(start, 6) < first) continue
      const count = countFrom(start)
      weeks.push({ start, count, reached: count >= goal })
    }
    const rule = parseRule(task.repeat_rule)!
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i)
      const byRule = rule.freq === 'DAILY' || (rule.byDay?.length ? rule.byDay.includes(i) : weekday(task.date!) - 1 === i)
      return { date, done: done.has(date), planned: byRule && date >= today && date >= task.date!, future: date > today }
    })
    return [{ series, task, goal, days, count: countFrom(monday), weeks, total: done.size, is_test: task.is_test }]
  })
}

export interface HabitTotal { id: string; title: string; area_id: string | null; count: number; goal: number }
/** Сколько дней привычка отмечена с start по end. Для итогов. */
export function habitTotals(tasks: readonly Task[], settings: readonly Setting[], today: string, start: string, end: string): HabitTotal[] {
  return buildHabits(tasks, settings, today).map((h) => {
    const days = new Set(tasks.filter((t) => seriesOf(t) === h.series).map(doneDay).filter((d) => d && d >= start && d <= end))
    return { id: h.task.id, title: h.task.title, area_id: h.task.area_id, count: days.size, goal: h.goal }
  })
}

/** Повторяющиеся дела, которые ещё не привычки: их можно добавить одним касанием. */
export function habitCandidates(tasks: readonly Task[], settings: readonly Setting[]): Task[] {
  const known = new Set(settings.filter((s) => s.key.startsWith(PREFIX)).map((s) => s.key.slice(PREFIX.length)))
  return [...openBySeries(tasks)].filter(([series]) => !known.has(series)).map(([, t]) => t)
}

/** Мягкие слова: говорим о том, что получилось, пропуски не считаем. */
export function habitText(h: Pick<Habit, 'count' | 'goal' | 'weeks' | 'total'>): string {
  const left = h.goal - h.count
  if (left <= 0) return h.count > h.goal ? 'Больше, чем задумано' : 'Неделя получилась'
  if (h.count) return `Ещё ${left} до цели недели`
  if (!h.total) return 'Начните с любого дня'
  return h.weeks.at(-1)?.count === 0 ? 'Можно просто продолжить' : 'Новая неделя'
}

export const habitOp = (series: string, today: string, is_test: boolean): Op => ({
  table: 'settings', id: uuidv5(`setting:${PREFIX}${series}`), patch: { key: PREFIX + series, value: { added: today }, is_test, deleted_at: null },
})
/** Убрать из привычек; повтор и история остаются. */
export const unhabitOp = (series: string): Op => ({
  table: 'settings', id: uuidv5(`setting:${PREFIX}${series}`), patch: { deleted_at: new Date().toISOString() },
})

/**
 * Пропущенный день привычки не копится в «С прошлых дней»: открытая запись переезжает на ближайший день по правилу,
 * сегодня или позже. Переносом это не считается, а сам прошедший день можно отметить на экране привычек.
 */
export function rollOps(tasks: readonly Task[], settings: readonly Setting[], today: string, runningTask: string | null = null): Op[] {
  return buildHabits(tasks, settings, today).flatMap(({ task }): Op[] => {
    if (task.date! >= today || task.id === runningTask) return []
    const date = firstOccurrence(task.repeat_rule!, task.date!, today)
    return date ? [{ table: 'tasks', id: task.id, patch: { date } }] : []
  })
}

export interface HabitDraft {
  title: string
  days: number[]
  duration_min: number | null
  area_id: string | null
  place_id?: string | null
  notes?: string
  is_test?: boolean
  /** Уже сделанная проба: станет первой отметкой привычки. */
  tried?: Task
}

export function createHabitOps(d: HabitDraft, today: string): Op[] {
  const id = uuidv4()
  const rule = ruleFor(d.days)
  const is_test = d.is_test ?? false
  const start = d.tried && doneDay(d.tried) === today ? addDays(today, 1) : today
  const ops: Op[] = [
    {
      table: 'tasks', id,
      patch: {
        title: d.title.trim(), horizon: 'day', importance: 'want', repeat_rule: rule, date: firstOccurrence(rule, start, start)!,
        series_id: id, duration_min: d.duration_min, area_id: d.area_id, place_id: d.place_id ?? null, notes: d.notes ?? '', is_test,
      },
    },
    habitOp(id, today, is_test),
  ]
  if (d.tried && !d.tried.series_id) ops.push({ table: 'tasks', id: d.tried.id, patch: { series_id: id } })
  return ops
}

export type MarkPlan = { finish: string } | { ops: Op[] }

/** Отметить день. Сегодняшнюю запись завершает хранилище, для другого дня добавляется сделанная запись. */
export function markDay(h: Habit, day: string, today: string): MarkPlan {
  const { task } = h
  const rule = task.repeat_rule!
  if (day === today && task.date! <= today) return { finish: task.id }
  const { id: _i, number: _n, created_at: _c, updated_at: _u, ...copy } = task
  const done: Draft<'tasks'> = {
    ...copy, date: day, status: 'done', repeat_rule: null, series_id: h.series, moved_count: 0,
    done_at: day === today ? new Date().toISOString() : new Date(`${day}T12:00:00`).toISOString(),
  }
  const ops: Op[] = [{ table: 'tasks', id: uuidv4(), patch: done }]
  // Прошлый день закрывает и хвост до него. «Сегодня вместо пятницы» засчитывает пятницу, а ежедневное завтра остаётся.
  const early = day === today && h.goal < 7 && task.date! <= periodEnd('week', today)
  if (task.date! <= day || early) {
    const date = nextDate(rule, task.date!, task.date! > day ? task.date! : day)
    if (date) ops.push({ table: 'tasks', id: task.id, patch: { date } })
  }
  return { ops }
}

/** Снять отметку дня. */
export function unmarkDay(series: string, day: string, today: string, tasks: readonly Task[]): { reopen: string } | { ops: Op[] } {
  const marks = tasks.filter((t) => seriesOf(t) === series && doneDay(t) === day)
  const only = marks.length === 1 ? marks[0]! : null
  if (only?.repeat_rule && day === today) {
    const next = tasks.find((t) => t.id === uuidv5('next', only.id))
    if (next?.status === 'open') return { reopen: only.id }
  }
  return {
    ops: marks.map((t): Op => ({
      table: 'tasks', id: t.id,
      // Запись, которую создала сама отметка, убирается; запись повтора остаётся в истории как пропущенная
      patch: t.repeat_rule ? { status: 'skipped', done_at: null } : { deleted_at: new Date().toISOString() },
    })),
  }
}
