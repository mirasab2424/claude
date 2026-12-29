import { periodEnd, periodStart } from '@/core/dates'
import type { Area, Importance, Place, Task, TaskComment } from '@/core/types'
import { distance, normalize, stem, swapLayout, words } from './russian'

export type Where = 'title' | 'notes' | 'comments' | 'places' | 'ideas'
export type Period = 'today' | 'week' | 'month' | 'year' | 'past' | 'none'
export interface Filters {
  where: Where | null
  area: string | null
  importance: Importance | null
  period: Period | null
}
export const noFilters = (): Filters => ({ where: null, area: null, importance: null, period: null })

export interface Data {
  tasks: readonly Task[]
  comments: readonly TaskComment[]
  places: readonly Place[]
  areas: readonly Area[]
  ideas?: readonly Idea[]
}
export interface Idea { key: string; title: string; note: string; closed: boolean; area_id: string | null }
interface Field { kind: Where | 'extra'; text: string; terms: string[]; weight: number }
interface Doc { id: string; task?: Task; place?: Place; idea?: Idea; fields: Field[] }
export interface Hit {
  id: string
  task?: Task
  place?: Place
  idea?: Idea
  score: number
  /** Где нашлось, если не в названии. */
  found: { kind: 'notes' | 'comments'; text: string } | null
  terms: ReadonlySet<string>
  /** Сколько раз сделано повторяющееся дело: его записи показаны одной строкой. */
  times: number
}
export interface Index { docs: Doc[]; vocabulary: Map<string, string> }
export interface Result { hits: Hit[]; /** Запрос в другой раскладке, если нашлось только по нему. */ fixed: string | null }

const WEIGHT = { title: 10, notes: 4, comments: 4, places: 10, ideas: 10, extra: 2 }
const field = (kind: Field['kind'], text: string): Field => ({ kind, text, terms: words(text), weight: WEIGHT[kind] })

export function buildIndex(data: Data): Index {
  const areas = new Map(data.areas.map((a) => [a.id, a.name]))
  const places = new Map(data.places.map((p) => [p.id, p.name]))
  const comments = new Map<string, TaskComment[]>()
  for (const c of data.comments) if (c.body) comments.set(c.task_id, [...(comments.get(c.task_id) ?? []), c])
  const docs: Doc[] = data.tasks.map((task) => ({
    id: task.id, task,
    fields: [
      field('title', task.title),
      ...(task.notes ? [field('notes', task.notes)] : []),
      ...(comments.get(task.id) ?? []).map((c) => field('comments', c.body)),
      field('extra', [areas.get(task.area_id ?? ''), places.get(task.place_id ?? ''), task.number].filter(Boolean).join(' ')),
    ],
  }))
  for (const place of data.places) {
    docs.push({ id: place.id, place, fields: [field('places', place.name), field('extra', `${place.note} ${areas.get(place.area_id ?? '') ?? ''}`)] })
  }
  for (const idea of data.ideas ?? []) docs.push({ id: idea.key, idea, fields: [field('ideas', idea.title), field('extra', idea.note)] })
  const vocabulary = new Map<string, string>()
  for (const d of docs) for (const f of d.fields) for (const t of f.terms) if (!vocabulary.has(t)) vocabulary.set(t, stem(t))
  return { docs, vocabulary }
}

/** Насколько каждое слово записей похоже на слово запроса. Опечатки ищем, только если без них ничего нет. */
function similar(word: string, vocabulary: Map<string, string>): Map<string, number> {
  const out = new Map<string, number>()
  const base = stem(word)
  for (const [term, root] of vocabulary) {
    const score = term === word ? 1
      : root === base ? 0.9
        : term.startsWith(word) ? 0.8
          : base.length > 3 && term.startsWith(base) ? 0.7
            : word.length > 2 && term.includes(word) ? 0.4 : 0
    if (score) out.set(term, score)
  }
  if (out.size || word.length < 4 || /\d/.test(word)) return out
  const limit = word.length < 8 ? 1 : 2
  for (const [term, root] of vocabulary) {
    // Слово могли не дописать, поэтому сравниваем и с началом такой же длины
    const d = Math.min(distance(word, term, limit), distance(base, root, limit), distance(word, term.slice(0, word.length), limit))
    if (d <= limit && term.length > 2) out.set(term, 0.5 - d * 0.1)
  }
  return out
}

export function inPeriod(task: Pick<Task, 'date' | 'horizon'>, period: Period, today: string): boolean {
  if (period === 'none') return !task.date
  if (!task.date) return false
  const [from, to] = [periodStart(task.horizon, task.date), periodEnd(task.horizon, task.date)]
  if (period === 'past') return to < today
  const span = period === 'today' ? 'day' : period
  return from <= periodEnd(span, today) && to >= periodStart(span, today)
}

function passes(d: Doc, f: Filters, today: string): boolean {
  if (d.place) return (!f.where || f.where === 'places') && !f.importance && !f.period && (!f.area || d.place.area_id === f.area)
  if (d.idea) return (!f.where || f.where === 'ideas') && !f.importance && !f.period && (!f.area || d.idea.area_id === f.area)
  const t = d.task!
  return f.where !== 'places' && f.where !== 'ideas' && (!f.area || t.area_id === f.area) && (!f.importance || t.importance === f.importance) && (!f.period || inPeriod(t, f.period, today))
}

/** Близкие к сегодняшнему дню — выше, затем открытые, затем остальное. */
function order(a: Hit, b: Hit, today: string): number {
  const open = (h: Hit) => (h.task?.status === 'open' ? 0 : 1)
  const far = (h: Hit) => (h.task?.date ? Math.abs(Date.parse(h.task.date) - Date.parse(today)) : 1e13)
  return b.score - a.score || open(a) - open(b) || far(a) - far(b)
}

function run(index: Index, query: string, filters: Filters, today: string): Hit[] {
  const asked = words(query)
  const matches = asked.map((w) => similar(w, index.vocabulary))
  const phrase = normalize(query.trim())
  const hits: Hit[] = []
  for (const d of index.docs) {
    if (!passes(d, filters, today)) continue
    const fields = filters.where && filters.where !== 'places' && filters.where !== 'ideas' ? d.fields.filter((f) => f.kind === filters.where) : d.fields
    if (!fields.length) continue
    const terms = new Set<string>()
    let score = 0
    let best: { field: Field; score: number } | null = null
    const byField = new Map<Field, number>()
    const all = matches.every((m) => {
      let top = 0
      for (const f of fields) {
        let own = 0
        for (const t of f.terms) {
          const s = m.get(t)
          if (!s) continue
          terms.add(t)
          own = Math.max(own, s)
        }
        if (own) byField.set(f, (byField.get(f) ?? 0) + own * f.weight)
        top = Math.max(top, own * f.weight)
      }
      score += top
      return top > 0
    })
    if (!all) continue
    for (const [f, s] of byField) if (!best || s > best.score) best = { field: f, score: s }
    if (phrase && normalize(fields[0]!.text).includes(phrase)) score += 5
    const kind = best?.field.kind
    hits.push({
      id: d.id, task: d.task, place: d.place, idea: d.idea, terms, score, times: 0,
      found: kind === 'notes' || kind === 'comments' ? { kind, text: best!.field.text } : null,
    })
  }
  return oncePerSeries(hits.sort((a, b) => order(a, b, today)))
}

/** Ежедневное дело копит сотни одинаковых записей. Оставляем верхнюю (открытую или ближайшую); найденное в тексте не прячем. */
function oncePerSeries(hits: Hit[]): Hit[] {
  const first = new Map<string, Hit>()
  return hits.filter((h) => {
    const key = !h.found && (h.task?.series_id ?? h.task?.id)
    if (!key) return true
    const top = first.get(key) ?? h
    if (h.task!.status === 'done') top.times++
    if (top !== h) return false
    first.set(key, h)
    return true
  })
}

export function search(index: Index, query: string, filters: Filters, today: string): Result {
  if (!words(query).length && !Object.values(filters).some(Boolean)) return { hits: [], fixed: null }
  const hits = run(index, query, filters, today)
  if (hits.length || !query.trim()) return { hits, fixed: null }
  const fixed = swapLayout(query.trim())
  const again = words(fixed).length ? run(index, fixed, filters, today) : []
  return { hits: again, fixed: again.length ? fixed : null }
}

/** Делит текст на куски для подсветки. Длинный текст обрезается вокруг первого совпадения. */
export function pieces(text: string, terms: ReadonlySet<string>, max = Infinity): { text: string; hit: boolean }[] {
  let line = text.replace(/\s+/g, ' ')
  if (line.length > max) {
    const at = [...line.matchAll(/[\p{L}\p{N}]+/gu)].find((m) => terms.has(normalize(m[0])))?.index ?? 0
    const from = at > max * 0.6 ? line.indexOf(' ', at - Math.round(max * 0.4)) + 1 : 0
    line = `${from ? '…' : ''}${line.slice(from, from + max).trimEnd()}${from + max < line.length ? '…' : ''}`
  }
  return line.split(/([\p{L}\p{N}]+)/u).filter(Boolean).map((t) => ({ text: t, hit: terms.has(normalize(t)) }))
}
