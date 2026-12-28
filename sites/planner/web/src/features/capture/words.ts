import { plain } from './save'

/** Сравнение слов без падежей: «в Олимпе» — это «Олимп», «маме» — это «мама». Приблизительно, без словаря. */
const ENDING = /^(.{3,}?)(?:[аеиоуы][мхй]|ями|ами|ого|его|ому|ему|ов|ев|[аеиоуыэюяьй])+$/u
export const stem = (word: string): string => (ENDING.exec(word)?.[1] ?? word).slice(0, 6)

const VERB = /(?:[аеиоуыя]ть(?:ся)?|йти(?:сь)?|вести|везти)$/u
const NOT_VERB = new Set(['память', 'кровать', 'сеть', 'мать', 'печать', 'тетрадь'])
export const isVerb = (word: string): boolean => VERB.test(word) && !NOT_VERB.has(word)

const SMALL = new Set('для или как что это мне мой моя мои при без над под про все всё его она они еще уже надо раз час день дня'.split(' '))

export interface Stems { nouns: Set<string>; verbs: Set<string>; first: string }

/** Значимые слова названия. Числа не важны: «Урок 5» и «Урок 6» — одно и то же дело. */
export function stems(title: string): Stems {
  const words = plain(title).split(' ').filter((w) => w.length >= 3 && !SMALL.has(w) && !/\d/.test(w))
  return {
    nouns: new Set(words.filter((w) => !isVerb(w)).map(stem)),
    verbs: new Set(words.filter(isVerb).map(stem)),
    first: words[0] ? stem(words[0]) : '',
  }
}

/** Похожие дела: «Зал» и «Зал с Ерланом», но не «Купить хлеб» и «Купить лампу». */
export function likeness(a: Stems, b: Stems): number {
  const nouns = [...a.nouns].filter((w) => b.nouns.has(w)).length
  if (!nouns) return 0
  const common = nouns + [...a.verbs].filter((w) => b.verbs.has(w)).length
  const part = common / (a.nouns.size + a.verbs.size + b.nouns.size + b.verbs.size - common)
  return part > 0.5 || (part === 0.5 && a.first === b.first) ? part : 0
}
