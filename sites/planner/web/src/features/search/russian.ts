/** Слова запроса и записей приводятся к одному виду: регистр, ё, окончания. */
export const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
export const words = (s: string): string[] => normalize(s).match(/[\p{L}\p{N}]+/gu) ?? []

const VOWEL = 'аеиоуыэюя'
const GERUND = /(?:(?<=[ая])(?:вшись|вши|в)|ившись|ывшись|ивши|ывши|ив|ыв)$/
const ADJECTIVE = /(?:ими|ыми|его|ого|ему|ому|ее|ие|ые|ое|ей|ий|ый|ой|ем|им|ым|ом|их|ых|ую|юю|ая|яя|ою|ею)$/
const PARTICIPLE = /(?:(?<=[ая])(?:ем|нн|вш|ющ|щ)|ивш|ывш|ующ)$/
const VERB = /(?:(?<=[ая])(?:ете|йте|ешь|нно|ла|на|ли|ем|ло|но|ет|ют|ны|ть|й|л|н)|ейте|уйте|ила|ыла|ена|ите|или|ыли|ило|ыло|ено|ует|уют|ены|ить|ыть|ишь|ей|уй|ил|ыл|им|ым|ен|ят|ит|ыт|ую|ю)$/
const NOUN = /(?:иями|ями|ами|ией|иям|ием|иях|ев|ов|ие|ье|еи|ии|ей|ой|ий|ям|ем|ам|ом|ах|ях|ию|ью|ия|ья|а|е|и|й|о|у|ы|ь|ю|я)$/

/** Основа русского слова по алгоритму Snowball; беглая гласная убирается: «пробежек» и «пробежка» совпадают. */
export function stem(word: string): string {
  const v = [...word].findIndex((c) => VOWEL.includes(c))
  if (v < 0 || !/^[а-я]+$/.test(word)) return word
  // «дня», «сны»: единственная гласная и есть окончание
  if (v === word.length - 1 && (v === 2 || v === 3)) return word.slice(0, v)
  const head = word.slice(0, v + 1)
  let rv = word.slice(v + 1)
  const cut = (re: RegExp) => {
    const next = rv.replace(re, '')
    const changed = next !== rv
    rv = next
    return changed
  }
  if (!cut(GERUND)) {
    cut(/(?:ся|сь)$/)
    if (cut(ADJECTIVE)) cut(PARTICIPLE)
    else if (!cut(VERB)) cut(NOUN)
  }
  cut(/и$/)
  if (/[аеиоуыэюя][^аеиоуыэюя]+[аеиоуыэюя]+[^аеиоуыэюя].*ость?$/.test(head + rv)) cut(/ость?$/)
  cut(/ейше?$/)
  rv = rv.replace(/нн$/, 'н')
  cut(/ь$/)
  const out = head + rv
  return out.length > 2 ? out.replace(/([бвгджзклмнпрстфхцчшщ])[ео]([кнцлр])$/, '$1$2') : out
}

/** Число правок (замена, вставка, пропуск, перестановка соседних) или limit + 1, если их больше. */
export function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let before: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      let d = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2]! + 1)
      row.push(d)
    }
    if (Math.min(...row) > limit) return limit + 1
    before = prev
    prev = row
  }
  return Math.min(prev[b.length]!, limit + 1)
}

const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`"
const RU = 'йцукенгшщзхъфывапролджэячсмитьбюё'
/** «ghj,t;rf» → «пробежка» и наоборот: забыли переключить раскладку. */
export function swapLayout(s: string): string {
  const [from, to] = /[а-яё]/i.test(s) ? [RU, EN] : [EN, RU]
  return [...s.toLowerCase()].map((c) => to[from.indexOf(c)] ?? c).join('')
}
