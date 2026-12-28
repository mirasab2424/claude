/**
 * Черновое чтение строки перед разбором: опечатки, числа словами и сокращения приводятся к одному виду.
 * «в восемнадцать тридцать» → «в 18 30», «в суботу» → «в субботу», «пятого января» → «5° января».
 * Для каждого знака помним место в исходной строке, поэтому название всегда берётся из того, что написал человек.
 */
export interface Canon { text: string; from: number[]; to: number[] }

const UNITS: Record<string, number> = {
  два: 2, две: 2, двух: 2, двум: 2, три: 3, трех: 3, трем: 3, четыре: 4, четырех: 4, четырем: 4, пять: 5, пяти: 5, шесть: 6,
  шести: 6, семь: 7, семи: 7, восемь: 8, восьми: 8, девять: 9, девяти: 9,
}
const ONE = new Set(['один', 'одна', 'одну', 'одного', 'одной', 'одно'])
const TEENS: Record<string, number> = {
  десять: 10, десяти: 10, одиннадцать: 11, одиннадцати: 11, двенадцать: 12, двенадцати: 12, тринадцать: 13, тринадцати: 13,
  четырнадцать: 14, четырнадцати: 14, пятнадцать: 15, пятнадцати: 15, шестнадцать: 16, шестнадцати: 16, семнадцать: 17,
  семнадцати: 17, восемнадцать: 18, восемнадцати: 18, девятнадцать: 19, девятнадцати: 19,
}
const TENS: Record<string, number> = {
  двадцать: 20, двадцати: 20, тридцать: 30, тридцати: 30, сорок: 40, сорока: 40, пятьдесят: 50, пятидесяти: 50,
  шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90,
}
/** Порядковые: «пятого», «пятое». Число получает знак °, чтобы не спутать с количеством. */
const ORDINAL_STEMS = [
  'перв', 'втор', 'трет', 'четверт', 'пят', 'шест', 'седьм', 'восьм', 'девят', 'десят', 'одиннадцат', 'двенадцат',
  'тринадцат', 'четырнадцат', 'пятнадцат', 'шестнадцат', 'семнадцат', 'восемнадцат', 'девятнадцат', 'двадцат',
]
const ordinal = (w: string): number | null => {
  const m = /^(.+?)(?:ого|его|ое|ье|ому|ьего|ьему)$/.exec(w)
  if (!m) return null
  if (m[1] === 'тридцат') return 30
  const i = ORDINAL_STEMS.indexOf(m[1]!.replace(/ь$/, ''))
  return i < 0 ? null : i + 1
}
const UNIT_WORD = /^(?:час|мин|дн|ден|недел|месяц|раз|год|лет)/

/** Точные замены: разговорное и сокращения. */
const SLANG: Record<string, string> = {
  седня: 'сегодня', сення: 'сегодня', сегодна: 'сегодня', щас: 'сейчас', срду: 'среду', часик: 'час', часок: 'час', часика: 'часа', часиков: 'часов', минутка: 'минута',
  минутку: 'минуту', минутки: 'минуты', минуток: 'минут', полчасика: 'полчаса', получасик: 'полчаса', понед: 'пн', вторн: 'вт', четв: 'чт',
  пятн: 'пт', субб: 'сб', суб: 'сб', воскр: 'вс', вовторник: 'во вторник', всреду: 'в среду', впятницу: 'в пятницу', всубботу: 'в субботу', вчетверг: 'в четверг',
  впонедельник: 'в понедельник', ввоскресенье: 'в воскресенье', обязат: 'обязательно',
}
const WORDS = [
  'сегодня', 'завтра', 'послезавтра', 'понедельник', 'понедельника', 'понедельнику', 'понедельникам', 'вторник', 'вторника',
  'вторнику', 'вторникам', 'четверг', 'четверга', 'четвергу', 'четвергам', 'пятница', 'пятницу', 'пятницы', 'пятнице', 'пятницам',
  'суббота', 'субботу', 'субботы', 'субботе', 'субботам', 'воскресенье', 'воскресенья', 'воскресенью', 'воскресеньям',
  'каждый', 'каждую', 'каждое', 'ежедневно', 'обязательно',
]
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
/** Настоящие слова, которые от словарных отличаются одной буквой. */
const REAL = new Set(['завтрак', 'четверо', 'четверка', 'четверги', 'вторники', 'пятницей', 'субботой', 'каждой', 'каждым', 'каждые', 'каждого', 'обязательна', 'обязательны', 'марка', 'марту', 'марте', 'марты', 'август', 'августе', 'августу'])

/** Одна ошибка: лишняя, пропущенная, другая буква или две переставленные. */
export function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return x.slice(1) === y || y.slice(1) === x || x.slice(1) === y.slice(1)
    || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}
const mend = (w: string, vocabulary: string[]): string | null =>
  w.length < 5 || REAL.has(w) || vocabulary.includes(w) ? null : (vocabulary.find((v) => v[0] === w[0] && oneSlip(w, v)) ?? null)

export function canonize(src: string): Canon {
  const low = Array.from({ length: src.length }, (_, i) => {
    const c = src[i]!.toLowerCase()
    return c.length !== 1 ? src[i]! : c === 'ё' ? 'е' : /\s/.test(c) ? ' ' : c
  }).join('')
  const parts = [...low.matchAll(/\p{L}+|\d+|[^\p{L}\d]+/gu)].map((m) => ({ w: m[0], s: m.index!, e: m.index! + m[0].length }))
  const text: string[] = []
  const from: number[] = []
  const to: number[] = []
  const emit = (value: string, s: number, e: number, exact = false) => {
    for (let i = 0; i < value.length; i++) {
      text.push(value[i]!)
      from.push(exact ? s + i : s)
      to.push(exact ? s + i + 1 : e)
    }
  }
  const isWord = (w: string | undefined) => !!w && /^\p{L}/u.test(w)
  /** Слово через один пробел; через запятую числа не складываем. */
  const next = (i: number) => (parts[i + 1]?.w.trim() === '' && isWord(parts[i + 2]?.w) ? parts[i + 2]!.w : undefined)

  for (let i = 0; i < parts.length; i++) {
    const { w, s, e } = parts[i]!
    const prev = parts[i - 1]?.w ?? ''
    // «14;30» — промах мимо двоеточия
    if (w === ';' && /^\d+$/.test(prev) && /^\d\d$/.test(parts[i + 1]?.w ?? '')) { emit(':', s, e); continue }
    if (!isWord(w)) {
      emit(w, s, e, true)
      continue
    }
    // «в9», «9:00планерка», «5января»
    if (/^\d/.test(prev) && w.length >= 4 && !/^(?:час|мин)/.test(w)) emit(' ', s, s)
    const after = next(i)
    const join = (value: string, count: number) => {
      const last = parts[i + 2 * count]!
      emit(value, s, last.e)
      i += 2 * count
    }

    if (w === 'после' && after && (after === 'завтра' || mend(after, ['завтра']))) { join('послезавтра', 1); continue }
    if (w === 'ноль' && after && (after === 'ноль' || after in UNITS)) { join(`0${UNITS[after] ?? 0}`, 1); continue }
    if (w === 'ноль') { emit('0', s, e); continue }
    const tens = TENS[w] ?? (w === 'сто' ? 100 : undefined)
    if (tens !== undefined) {
      const unit = after && (UNITS[after] ?? (ONE.has(after) ? 1 : undefined) ?? (tens === 100 ? (TENS[after] ?? TEENS[after]) : undefined))
      const ord = after && tens < 40 ? ordinal(after) : null
      if (unit) join(String(tens + unit), 1)
      else if (ord && ord < 10) join(`${tens + ord}°`, 1)
      else emit(String(tens), s, e)
      continue
    }
    const count = UNITS[w] ?? TEENS[w]
    if (count !== undefined) { emit(String(count), s, e); continue }
    // «с десяти до часу»
    if ((w === 'часу' || w === 'часа') && parts[i - 2]?.w === 'до') { emit('1', s, e); continue }
    if (ONE.has(w) && after && UNIT_WORD.test(after)) { emit('1', s, e); continue }
    if ((w === 'пару' || w === 'пара') && after && UNIT_WORD.test(after)) { emit('2', s, e); continue }
    const nth = ordinal(w)
    if (nth) { emit(`${nth}°`, s, e); continue }
    if (w === 'след' && /^\.?\s+$/.test(parts[i + 1]?.w ?? '')) {
      emit('следующ', s, e)
      // точка сокращения не должна мешать
      parts[i + 1]!.w = parts[i + 1]!.w.replace('.', ' ')
      continue
    }
    const fixed = SLANG[w] ?? mend(w, WORDS) ?? (/^[\d°]/.test(parts[i - 2]?.w ?? prev) || text.at(-2) === '°' ? mend(w, MONTHS) : null)
    if (fixed) emit(fixed, s, e)
    else emit(w, s, e, true)
    if (/^(?:в|к|до|с|на|ч)$/.test(w) && /^\d/.test(parts[i + 1]?.w ?? '')) emit(' ', e, e)
  }
  return { text: text.join(''), from, to }
}
