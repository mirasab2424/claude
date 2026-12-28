import { addDays, periodEnd, periodStart } from '@/core/dates'
import type { Op } from '@/core/store'
import type { Area, AreaColor, Draft } from '@/core/types'
import { uuidv4 } from '@/core/uuid'
import type { DaySettings } from '@/features/calendar/logic/freeTime'

/** Ключи таблицы settings. У каждой подсказки свой ключ, чтобы два устройства не затирали друг друга. */
export const START_KEY = 'start'
export const hintKey = (name: string) => `hint:${name}`

export type WorkDays = 0 | 5 | 6 | 'own'
export interface HoursForm {
  days: WorkDays
  start: string
  end: string
  /** Суббота часто короче остальных дней. */
  saturdayEnd: string
  wake: string
  sleep: string
}

/** Сохранённые часы → форма. Необычное расписание не упрощаем: 'own' оставляет его как есть. */
export function formFromHours(hours: DaySettings, isSet: boolean): HoursForm {
  const form: HoursForm = { days: 5, start: '09:00', end: '18:00', saturdayEnd: '18:00', wake: hours.awake.start, sleep: hours.awake.end }
  if (!isSet) return form
  const first = hours.work[0]
  const days = hours.work.filter(Boolean).length
  if (!days) return { ...form, days: 0 }
  if (first) {
    const saturday = hours.work[5]
    Object.assign(form, { start: first.start, end: first.end, saturdayEnd: saturday?.end ?? first.end })
    for (const n of [5, 6] as const) {
      if (JSON.stringify(workOf({ ...form, days: n })) === JSON.stringify(hours.work.map((r) => (r ? { start: r.start, end: r.end } : null)))) return { ...form, days: n }
    }
  }
  return { ...form, days: 'own' }
}

function workOf(f: HoursForm): DaySettings['work'] {
  const count = Number(f.days)
  return Array.from({ length: 7 }, (_, i) => (i < count ? { start: f.start, end: i === 5 ? f.saturdayEnd : f.end } : null))
}

export function hoursError(f: HoursForm): string {
  if (!f.wake || !f.sleep || f.wake >= f.sleep) return 'День должен начинаться раньше, чем кончается'
  if (f.days === 0 || f.days === 'own') return ''
  const ends = f.days === 6 ? [f.end, f.saturdayEnd] : [f.end]
  return !f.start || ends.some((end) => !end || end <= f.start) ? 'Конец работы должен быть позже начала' : ''
}

export const hoursFromForm = (f: HoursForm, current: DaySettings): DaySettings => ({
  awake: { start: f.wake, end: f.sleep },
  work: f.days === 'own' ? current.work : workOf(f),
  routine_min: current.routine_min,
})

const COLORS: AreaColor[] = ['green', 'pink', 'teal', 'amber', 'violet', 'lime', 'blue', 'coral']
/** Убранные типы удаляются, новые получают ещё не занятые цвета. */
export function areaOps(areas: readonly Area[], off: ReadonlySet<string>, added: readonly string[], now = new Date().toISOString()): Op[] {
  const kept = areas.filter((a) => !off.has(a.id))
  const used = new Set(kept.map((a) => a.color))
  const free = COLORS.filter((c) => !used.has(c))
  const last = Math.max(0, ...areas.map((a) => a.sort))
  return [
    ...areas.filter((a) => off.has(a.id)).map((a): Op => ({ table: 'areas', id: a.id, patch: { deleted_at: now } })),
    ...added.map((name, i): Op => ({
      table: 'areas', id: uuidv4(),
      patch: { name, icon: 'sparkles', color: free[i] ?? COLORS[i % COLORS.length]!, sort: last + 1 + i },
    })),
  ]
}

export type GoalHorizon = 'week' | 'month' | 'year'
/** Сколько последних дней периода уже не хватает на новую цель. */
const TAIL = { week: 2, month: 7, year: 31 }

/** Первый день периода для новой цели: если текущий вот-вот кончится, берём следующий. */
export function goalStart(horizon: GoalHorizon, today: string): string {
  const end = periodEnd(horizon, today)
  return addDays(today, TAIL[horizon]) > end ? addDays(end, 1) : periodStart(horizon, today)
}

export function goalPeriodLabel(horizon: GoalHorizon, start: string): string {
  const show = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T00:00:00Z`).toLocaleDateString('ru-RU', { ...options, timeZone: 'UTC' })
  if (horizon === 'year') return `${start.slice(0, 4)} год`
  if (horizon === 'month') return `${show(start, { month: 'long' })} ${start.slice(0, 4)}`
  const range: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
  return `${show(start, range)} — ${show(addDays(start, 6), range)}`
}

export interface GoalForm { title: string; horizon: GoalHorizon; area_id: string | null; step: string }

/** Цель и первый шаг на сегодня. Можно заполнить только одно из двух. */
export function goalOps(f: GoalForm, today: string, sort: number): Op[] {
  const title = f.title.trim()
  const step = f.step.trim()
  const goalId = uuidv4()
  const common: Draft<'tasks'> = { area_id: f.area_id, importance: 'need' }
  const ops: Op[] = []
  if (title) ops.push({ table: 'tasks', id: goalId, patch: { ...common, title, horizon: f.horizon, date: goalStart(f.horizon, today), sort: sort + 1 } })
  if (step) ops.push({ table: 'tasks', id: uuidv4(), patch: { ...common, title: step, horizon: 'day', date: today, parent_id: title ? goalId : null, sort: sort + 2 } })
  return ops
}
