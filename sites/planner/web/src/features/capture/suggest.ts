import { periodEnd } from '@/core/dates'
import type { Task } from '@/core/types'
import { guessArea } from './areas'
import { goalByName, goalsFor, placeByName, type GoalRef, type PlaceRef } from './link'
import type { AreaRef, ParsedTask } from './parse'
import { plain } from './save'
import { likeness, stems, type Stems } from './words'

/**
 * Подсказки из своей же истории: чем дольше пользуешься, тем меньше заполнять.
 * Отдельного списка поправок нет: исправленная задача и есть поправка, где бы её ни исправили —
 * здесь, в карточке, на телефоне или часах. Всё считается в браузере.
 */
type Past = Pick<Task, 'title' | 'area_id' | 'duration_min' | 'importance' | 'created_at' | 'series_id' | 'id' | 'place_id' | 'parent_id'>

export interface Suggestion {
  title: string
  area_id: string | null
  duration_min: number | null
  importance: Task['importance']
  place_id: string | null
  parent_id: string | null
  stems: Stems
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
      ...(fresh ? { title: t.title, area_id: t.area_id, duration_min: t.duration_min, importance: t.importance, place_id: t.place_id, parent_id: t.parent_id, stems: known?.stems ?? stems(t.title), last: t.created_at } : known),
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

/** Последнее похожее дело, в котором это поле заполнено. */
function similar<K extends 'area_id' | 'duration_min' | 'place_id' | 'parent_id'>(
  title: string, past: Suggestion[], field: K, fits: (v: NonNullable<Suggestion[K]>) => boolean = () => true,
): NonNullable<Suggestion[K]> | null {
  const words = stems(title)
  let best: Suggestion | null = null
  let score = 0
  for (const s of past) {
    const value = s[field]
    if (value === null || !fits(value)) continue
    const like = likeness(words, s.stems)
    if (like > score || (like > 0 && like === score && s.last > best!.last)) { best = s; score = like }
  }
  return best ? (best[field] as NonNullable<Suggestion[K]>) : null
}

/**
 * Тип по прошлым задачам с теми же словами. Молчит, если уверенности нет.
 * Задача, где человек выбрал не то, что подсказал словарь, — поправка: её достаточно одной.
 */
export function learnArea(title: string, past: Suggestion[], areas: readonly AreaRef[]): string | null {
  const known = new Set(areas.map((a) => a.id))
  const like = similar(title, past, 'area_id', (id) => known.has(id))
  if (like) return like
  const { nouns, verbs } = stems(title)
  const votes = new Map<string, number>()
  let total = 0
  for (const s of past) {
    if (!s.area_id || !known.has(s.area_id)) continue
    const noun = [...nouns].some((w) => w.length >= 4 && s.stems.nouns.has(w))
    if (!noun && ![...verbs].some((w) => s.stems.verbs.has(w))) continue
    // «Купить» и «сделать» бывают о чём угодно, поэтому общий глагол весит меньше
    const weight = !noun ? 0.7 : guessArea(s.title, [...areas])?.id === s.area_id ? 1 : 2
    votes.set(s.area_id, (votes.get(s.area_id) ?? 0) + weight)
    total += weight
  }
  const best = [...votes].sort((a, b) => b[1] - a[1])[0]
  return best && best[1] >= 2 && best[1] / total >= 0.7 ? best[0] : null
}

export interface Known { areas: readonly (AreaRef & { created_at?: string })[]; places: readonly PlaceRef[]; goals: readonly GoalRef[] }
export interface Enriched extends ParsedTask { placeId: string | null; parentId: string | null }

/** Дополняет разобранную задачу тем, что известно из прошлых. Сказанное в тексте не трогает. */
export function enrich(task: ParsedTask, past: Suggestion[], known: Known): Enriched {
  const name = plain(task.title)
  const same = name ? past.find((s) => plain(s.title) === name) : undefined
  const said = new Set(task.tokens.map((t) => t.kind))
  /** В прошлый раз подсказка уже была возможна, но человек её убрал: второй раз не предлагаем. */
  const refused = (value: string | null, hint: { created_at?: string } | null | undefined) =>
    !!same && value === null && !!hint?.created_at && hint.created_at <= same.last

  const out: Enriched = { ...task, placeId: null, parentId: null }
  if (!name) return out

  if (!said.has('area') && !task.newArea && (!task.areaId || task.areaGuessed)) {
    const mine = known.areas.find((a) => a.id === same?.area_id)
    const guess = known.areas.find((a) => a.id === task.areaId)
    if (mine) Object.assign(out, { areaId: mine.id, areaGuessed: true })
    else if (refused(same?.area_id ?? null, guess)) Object.assign(out, { areaId: null, areaGuessed: false })
    else {
      const area = learnArea(task.title, past, known.areas)
      if (area) Object.assign(out, { areaId: area, areaGuessed: true })
    }
  }
  if (same && !said.has('importance')) out.importance = same.importance
  if (task.durationMin === null) out.durationMin = same ? same.duration_min : similar(task.title, past, 'duration_min')

  if (!task.place && task.horizon === 'day') {
    const places = new Set(known.places.map((p) => p.id))
    const named = placeByName(task.title, known.places)
    if (same?.place_id && places.has(same.place_id)) out.placeId = same.place_id
    else if (named) out.placeId = refused(same?.place_id ?? null, named) ? null : named.id
    else if (!same) out.placeId = similar(task.title, past, 'place_id', (id) => places.has(id))
  }

  const goals = goalsFor(task.horizon, known.goals)
  const ids = new Set(goals.map((g) => g.id))
  const { sure } = goalByName(task.title, goals)
  if (same?.parent_id && ids.has(same.parent_id)) out.parentId = same.parent_id
  else if (sure) out.parentId = refused(same?.parent_id ?? null, sure) ? null : sure.id
  else if (!same) out.parentId = similar(task.title, past, 'parent_id', (id) => ids.has(id))
  return out
}

/** Открытые цели, срок которых ещё не вышел. */
export const openGoals = (tasks: readonly Task[], today: string): Task[] =>
  tasks.filter((t) => t.horizon !== 'day' && t.status === 'open' && (!t.date || periodEnd(t.horizon, t.date) >= today))
