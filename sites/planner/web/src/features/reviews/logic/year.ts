import { inPeriod, localDay, periodOf, type Period } from './period'
import type { PeriodStats } from './stats'
import { alive, type CommentLike, type Day, type ReviewData, type TaskLike } from './types'

export interface YearDay {
  date: Day
  count: number
  /** Тип, которого в этот день было больше всего. */
  area: string | null
}
export interface YearMonth {
  start: Day
  days: YearDay[]
  activeDays: number
}
export interface YearStory {
  done: number
  activeDays: number
  months: YearMonth[]
  /** Типы, которые встречаются на календаре года, по числу дней. */
  areas: (string | null)[]
  goalsDone: TaskLike[]
  newPlaces: { id: string; name: string; day: Day }[]
  moments: { comment: CommentLike; task: TaskLike; day: Day }[]
  notes: { start: Day; note: string }[]
}

const MOMENTS = 6

/** Год, к которому хочется вернуться: только то, что было, без процентов и промахов. */
export function yearStory(data: ReviewData, stats: PeriodStats): YearStory {
  const year: Period = stats.period
  const byDay = new Map<Day, Map<string | null, number>>()
  for (const t of stats.done) {
    const day = localDay(t.done_at!)
    const areas = byDay.get(day) ?? new Map<string | null, number>()
    byDay.set(day, areas.set(t.area_id, (areas.get(t.area_id) ?? 0) + 1))
  }

  const areaDays = new Map<string | null, number>()
  const months = Array.from({ length: 12 }, (_, i): YearMonth => {
    const month = periodOf('month', `${year.start.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`)
    const days = Array.from({ length: Number(month.end.slice(8)) }, (_, d): YearDay => {
      const date = `${month.start.slice(0, 8)}${String(d + 1).padStart(2, '0')}`
      const top = [...(byDay.get(date) ?? [])].sort((a, b) => b[1] - a[1])
      if (top[0]) areaDays.set(top[0][0], (areaDays.get(top[0][0]) ?? 0) + 1)
      return { date, count: top.reduce((n, [, k]) => n + k, 0), area: top[0]?.[0] ?? null }
    })
    return { start: month.start, days, activeDays: days.filter((d) => d.count).length }
  })

  const firstSeen = new Map<string, { id: string; name: string; day: Day }>()
  for (const p of [...data.placeDays].sort((a, b) => a.day.localeCompare(b.day))) if (!firstSeen.has(p.id)) firstSeen.set(p.id, p)

  const best = stats.comments
    .filter(({ comment }) => comment.rating === 5 && comment.body.trim())
    .map(({ comment, task }) => ({ comment, task, day: task.done_at ? localDay(task.done_at) : localDay(comment.created_at) }))
    .sort((a, b) => a.day.localeCompare(b.day))

  return {
    done: stats.done.length,
    activeDays: byDay.size,
    months,
    areas: [...areaDays].sort((a, b) => b[1] - a[1]).map(([id]) => id),
    goalsDone: alive(data.tasks)
      .filter((t) => (t.horizon === 'year' || t.horizon === 'month') && t.status === 'done' && t.done_at && inPeriod(localDay(t.done_at), year))
      .sort((a, b) => a.done_at!.localeCompare(b.done_at!)),
    newPlaces: [...firstSeen.values()].filter((p) => inPeriod(p.day, year)),
    moments: spreadOut(best),
    notes: alive(data.reviews)
      .filter((r) => r.period === 'month' && inPeriod(r.period_start, year) && r.note.trim())
      .sort((a, b) => a.period_start.localeCompare(b.period_start))
      .map((r) => ({ start: r.period_start, note: r.note.trim() })),
  }
}

/** Моменты из разных месяцев: сначала по одному от каждого, потом вторые, пока не наберётся. */
function spreadOut<T extends { day: Day }>(sorted: T[]): T[] {
  const seen = new Map<string, number>()
  const turn = new Map(sorted.map((m) => {
    const n = seen.get(m.day.slice(0, 7)) ?? 0
    seen.set(m.day.slice(0, 7), n + 1)
    return [m, n] as const
  }))
  // При равенстве порядок по дате сохраняется, но берём равномерно по году, а не только его начало.
  const rounds = [...new Set(turn.values())].sort((a, b) => a - b)
  const chosen: T[] = []
  for (const round of rounds) {
    const pool = sorted.filter((m) => turn.get(m) === round)
    const free = MOMENTS - chosen.length
    if (free <= 0) break
    chosen.push(...(pool.length <= free ? pool : Array.from({ length: free }, (_, i) => pool[Math.floor((i * pool.length) / free)]!)))
  }
  return chosen.sort((a, b) => a.day.localeCompare(b.day))
}
