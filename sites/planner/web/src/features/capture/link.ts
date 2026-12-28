import type { Place, Task } from '@/core/types'
import { plain } from './save'
import { stem, stems } from './words'

/** Места и цели, названные в тексте своими именами. */
export type PlaceRef = Pick<Place, 'id' | 'name' | 'created_at'>
export type GoalRef = Pick<Task, 'id' | 'title' | 'horizon' | 'created_at'>

const LEVEL: Record<Task['horizon'], number> = { year: 0, month: 1, week: 2, day: 3 }
const AT = new Set(['в', 'во', 'на', 'у', 'к', 'ко', 'около', 'возле'])

/**
 * Место по названию: «Тренировка в Олимпе». Название из одного слова часто бывает и обычным словом
 * («Дом», «Работа»), поэтому рядом нужен предлог. Подходят два места — не выбираем ни одного.
 */
export function placeByName<P extends PlaceRef>(title: string, places: readonly P[]): P | null {
  const words = plain(title).split(' ')
  const forms = words.map(stem)
  let best: P[] = []
  let length = 0
  for (const place of places) {
    const name = plain(place.name).split(' ').filter(Boolean).map(stem)
    if (!name.length || name.length < length) continue
    const found = forms.some((_, i) => {
      if (!name.every((w, j) => forms[i + j] === w)) return false
      if (name.length > 1 || AT.has(words[i - 1]!)) return true
      if (words[i] === 'дома' || words[i] === 'домой') return true
      return i === 0 && (words.length === 1 || words[1] === 'с' || words[1] === 'со')
    })
    if (!found) continue
    if (name.length > length) best = []
    length = name.length
    best.push(place)
  }
  return best.length === 1 ? best[0]! : null
}

/** Цели крупнее самой задачи: задача на неделю не может вести к цели на день. */
export const goalsFor = <G extends GoalRef>(horizon: Task['horizon'], goals: readonly G[]): G[] =>
  goals.filter((g) => LEVEL[g.horizon] < LEVEL[horizon])

/**
 * sure — цель названа целиком, связь ставится сама. maybe — совпало одно слово («Английский» и «Выучить английский»):
 * это только предложение, потому что «Починить велосипед» не ведёт к «Купить велосипед».
 */
export function goalByName<G extends GoalRef>(title: string, goals: readonly G[], limit = 2): { sure: G | null; maybe: G[] } {
  const t = stems(title)
  const sure: G[] = []
  const maybe: G[] = []
  for (const goal of goals) {
    const g = stems(goal.title)
    const nouns = [...g.nouns].filter((w) => t.nouns.has(w)).length
    if (!nouns) continue
    const verbs = [...g.verbs].every((w) => t.verbs.has(w))
    const whole = nouns === g.nouns.size && (nouns >= 2 || (verbs && g.verbs.size > 0))
    ;(whole ? sure : maybe).push(goal)
  }
  return sure.length === 1 ? { sure: sure[0]!, maybe: [] } : { sure: null, maybe: [...sure, ...maybe].slice(0, limit) }
}
