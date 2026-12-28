import type { Task } from '@/core/types'
import type { ParsedTask } from './parse'
import { plain } from './save'

/** Подсказки из своей же истории: чем дольше пользуешься, тем меньше заполнять. */
type Past = Pick<Task, 'title' | 'area_id' | 'duration_min' | 'importance' | 'created_at' | 'series_id' | 'id'>

export interface Suggestion {
  title: string
  area_id: string | null
  duration_min: number | null
  importance: Task['importance']
  count: number
  last: string
}

/** Одинаковые названия — одна подсказка со свойствами последней записи. Повторы одной серии считаются за раз. */
export function pastTitles(tasks: readonly Past[]): Suggestion[] {
  const map = new Map<string, Suggestion & { series: Set<string> }>()
  for (const t of tasks) {
    const key = plain(t.title)
    if (!key) continue
    const known = map.get(key)
    const series = known?.series ?? new Set<string>()
    series.add(t.series_id ?? t.id)
    const fresh = !known || t.created_at >= known.last
    map.set(key, {
      ...(fresh ? { title: t.title, area_id: t.area_id, duration_min: t.duration_min, importance: t.importance, last: t.created_at } : known),
      count: series.size, series,
    })
  }
  return [...map.values()].map(({ series: _, ...s }) => s).sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
}

/** Подходящие прошлые задачи: каждое набранное слово начинает какое-то слово названия. */
export function matchPast(query: string, past: Suggestion[], limit = 3): Suggestion[] {
  const q = plain(query)
  if (q.length < 2) return []
  const words = q.split(' ')
  return past.filter((s) => {
    const title = plain(s.title)
    return title !== q && words.every((w) => title.split(' ').some((t) => t.startsWith(w)))
  }).slice(0, limit)
}

/** Частые дела для добавления одним касанием. */
export const frequent = (past: Suggestion[], except: string[], limit = 4): Suggestion[] => {
  const skip = new Set(except.map(plain))
  return past.filter((s) => s.count >= 2 && !skip.has(plain(s.title))).slice(0, limit)
}

/** Тип по прошлым задачам с теми же словами. Молчит, если уверенности нет. */
export function learnArea(title: string, tasks: readonly Past[]): string | null {
  const stem = (w: string) => w.slice(0, 6)
  const words = new Set(plain(title).split(' ').filter((w) => w.length >= 4).map(stem))
  if (!words.size) return null
  const votes = new Map<string, number>()
  let total = 0
  for (const t of tasks) {
    if (!t.area_id || !plain(t.title).split(' ').some((w) => w.length >= 4 && words.has(stem(w)))) continue
    votes.set(t.area_id, (votes.get(t.area_id) ?? 0) + 1)
    total++
  }
  const best = [...votes].sort((a, b) => b[1] - a[1])[0]
  return best && best[1] >= 2 && best[1] / total >= 0.7 ? best[0] : null
}

/** Дополняет разобранную задачу тем, что известно из прошлых. Сказанное в тексте не трогает. */
export function enrich(task: ParsedTask, past: Suggestion[], tasks: readonly Past[]): ParsedTask {
  const same = past.find((s) => plain(s.title) === plain(task.title))
  const said = new Set(task.tokens.map((t) => t.kind))
  const open = !said.has('area') && !task.newArea && (!task.areaId || task.areaGuessed)
  const area = open ? (same?.area_id ?? learnArea(task.title, tasks)) : null
  return {
    ...task,
    ...(area ? { areaId: area, areaGuessed: true } : {}),
    ...(same && !said.has('importance') ? { importance: same.importance } : {}),
    ...(same && task.durationMin === null ? { durationMin: same.duration_min } : {}),
  }
}
