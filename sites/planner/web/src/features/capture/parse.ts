import {
  addDays, addMonths, isRealDay, daysInMonth, localDay, makeDay, splitDay, startOfMonth, startOfWeek, startOfYear, weekday,
  type Day,
} from './day'
import { firstOccurrence, formatRule, type Repeat } from './repeat'
import { guessArea, matchArea } from './areas'

/**
 * Разбор одной строки на русском в задачу: «завтра в 18:30 зал на час !! #спорт».
 * Всё локально, без сервисов. Что распознано, возвращается в `tokens`, чтобы показать это
 * подсказками под полем: любую можно снять (`ignore`), и слова вернутся в название.
 */
export type Importance = 'must' | 'need' | 'want'
export type Horizon = 'year' | 'month' | 'week' | 'day'
export interface AreaRef { id: string; name: string }

export type TokenKind =
  | 'date' | 'time' | 'duration' | 'repeat' | 'importance' | 'area' | 'horizon' | 'place' | 'command' | 'notes'

export interface Token { kind: TokenKind; start: number; end: number; text: string }

export interface ParsedTask {
  title: string
  importance: Importance
  areaId: string | null
  /** Тип из текста, которого ещё нет в списке. */
  newArea: string | null
  /** Тип угадан по словам, а не назван прямо. */
  areaGuessed: boolean
  horizon: Horizon
  /** Для недели, месяца и года — первый день периода. */
  date: Day | null
  startTime: string | null
  durationMin: number | null
  repeatRule: string | null
  notes: string
  place: string | null
  /** «до пятницы»: дата — это срок. */
  deadline: boolean
  tokens: Token[]
}

export interface ParseContext {
  now: Date
  areas?: AreaRef[]
  /** Что подставить, если в тексте этого нет: например, день, открытый в календаре. */
  defaults?: Partial<Pick<ParsedTask, 'importance' | 'areaId' | 'newArea' | 'date' | 'horizon' | 'startTime' | 'durationMin'>>
  /** Тексты подсказок, которые человек снял. */
  ignore?: string[]
}

// ---------- словари ----------

const A = '(?<![\\p{L}\\p{N}])'
const Z = '(?![\\p{L}\\p{N}])'
const cache = new Map<string, RegExp>()
/** Выражение по целым словам. Собранное хранится: разбор идёт на каждую нажатую клавишу. */
const rx = (body: string): RegExp => {
  let re = cache.get(body)
  if (!re) cache.set(body, (re = new RegExp(`${A}(?:${body})${Z}`, 'gu')))
  return re
}

const NUMBERS: Record<string, number> = {
  один: 1, одну: 1, одного: 1, два: 2, две: 2, двух: 2, пару: 2, три: 3, трех: 3, четыре: 4, четырех: 4, пять: 5, пяти: 5,
  шесть: 6, шести: 6, семь: 7, семи: 7, восемь: 8, восьми: 8, девять: 9, девяти: 9, десять: 10, десяти: 10,
  одиннадцать: 11, одиннадцати: 11, двенадцать: 12, двенадцати: 12, пятнадцать: 15, пятнадцати: 15, двадцать: 20,
  двадцати: 20, тридцать: 30, сорок: 40, 'сорок пять': 45, пятьдесят: 50,
}
const words = (keys: string[]) => keys.sort((a, b) => b.length - a.length).join('|')
const NUM = `\\d{1,3}|${words(Object.keys(NUMBERS))}`
const HOUR = `\\d{1,2}|${words(Object.keys(NUMBERS).filter((k) => NUMBERS[k]! >= 2 && NUMBERS[k]! <= 12 && k !== 'пару'))}`
const num = (s: string): number => NUMBERS[s] ?? Number(s.replace(',', '.'))

const ORDINALS = [
  'первого', 'второго', 'третьего', 'четвертого', 'пятого', 'шестого', 'седьмого', 'восьмого', 'девятого', 'десятого',
  'одиннадцатого', 'двенадцатого',
]

const WD =
  '(?:понедельник(?:а|у|и|ам)?|вторник(?:а|у|и|ам)?|сред(?:а|у|ы|е|ам)|четверг(?:а|у|и|ам)?|пятниц(?:а|у|ы|е|ам)' +
  '|суббот(?:а|у|ы|е|ам)|воскресень(?:е|я|ю|ям)|пн|вт|ср|чт|пт|сб|вс)'
const WD_SHORT = '(?:пн|вт|ср|чт|пт|сб|вс)'
const WD_MANY = '(?:понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям|пн|вт|ср|чт|пт|сб|вс)'
const list = (d: string) => `${d}(?:(?:\\s*,\\s*(?:и\\s+)?|\\s+и\\s+|\\s+)${d})*`
const WD_PREFIX = ['пн по', 'вт вт', 'ср ср', 'чт че', 'пт пя', 'сб су', 'вс во']
const wd = (s: string) => WD_PREFIX.findIndex((p) => p.split(' ').includes(s.slice(0, 2)))
const wds = (s: string) => [...s.matchAll(rx(WD))].map((m) => wd(m[0]))

const MONTH =
  '(?:январ[яь]|янв|феврал[яь]|фев|марта|март|мар|апрел[яь]|апр|мая|май|июн[яь]|июл[яь]|августа?|авг|сентябр[яь]|сент?' +
  '|октябр[яь]|окт|ноябр[яь]|ноя|декабр[яь]|дек)'
const MONTH_IN =
  '(?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре)'
const MONTH_NAME = '(?:январь|февраль|март|апрель|май|июнь|июль|август|сентябрь|октябрь|ноябрь|декабрь)'
const MONTH_PREFIX = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const month = (s: string) => MONTH_PREFIX.findIndex((p) => s.startsWith(p)) + 1

/** После «в 5 …» это не время: «в 5 раз», «в 3 магазина», «к 5 января». */
const NOT_HOUR =
  `(?!\\s*(?:%|-?(?:й|я|е|го|м|му|ю)${Z}|${MONTH}${Z}|раза?${Z}|км${Z}|м${Z}|кг${Z}|тг${Z}|шт|руб|тенге|тыс|класс|школ|магазин` +
  '|километр|метр|комнат|квартир|дом[аеу]?(?!\\p{L})|кабинет|офис|этаж|этап|подход|человек|людей|лет(?!\\p{L})|год|недел|месяц' +
  '|дн(?:я|ей)(?!\\p{L})|мест|част|минут|процент|страниц|палат|больниц|гимнази|город|стран|групп|\\p{L}{2,}ам(?!\\p{L})))'

const PARTS: Record<string, { at: number; end: number }> = {
  утр: { at: 9 * 60, end: 12 * 60 }, ден: { at: 14 * 60, end: 18 * 60 }, веч: { at: 19 * 60, end: 23 * 60 },
  ноч: { at: 23 * 60, end: 24 * 60 },
}

// ---------- разметка строки ----------

const MASK = '\u0001'

/** Нижний регистр и «е» вместо «ё» без изменения длины, чтобы позиции совпадали с исходной строкой. */
const normalize = (s: string) =>
  Array.from({ length: s.length }, (_, i) => {
    const c = s[i]!
    const low = c.toLowerCase()
    return low.length !== 1 ? c : low === 'ё' ? 'е' : /\s/.test(low) ? ' ' : low
  }).join('')

interface Found<T> { start: number; end: number; value: T }

class Line {
  text: string
  used: Token[] = []
  constructor(readonly src: string, private ignore: Set<string>) {
    this.text = normalize(src)
  }
  hide(start: number, end: number) {
    this.text = this.text.slice(0, start) + MASK.repeat(end - start) + this.text.slice(end)
  }
  /** Находит все совпадения и закрывает их от следующих правил. `null` — не подошло. */
  find<T>(re: RegExp, read: (m: RegExpMatchArray) => T | null): Found<T>[] {
    const out: Found<T>[] = []
    for (const m of [...this.text.matchAll(re)]) {
      const value = read(m)
      if (value === null) continue
      const start = m.index! + (/^\s*/.exec(m[0])![0].length)
      const end = m.index! + m[0].trimEnd().length
      this.hide(start, end)
      if (!this.ignore.has(normalize(this.src.slice(start, end)))) out.push({ start, end, value })
    }
    return out
  }
  /** Слова попали в поле задачи и уходят из названия. */
  use(kind: TokenKind, f: { start: number; end: number }) {
    this.used.push({ kind, start: f.start, end: f.end, text: this.src.slice(f.start, f.end) })
  }
  /** Стоит ли находка с краю фразы. Черта «|» делит строку на отдельные фразы. */
  isEdge(start: number, end: number) {
    const blank = /^[\s\u0001.,;:!?()–—-]*$/u
    const before = this.text.slice(0, start)
    return {
      first: blank.test(before.slice(before.lastIndexOf('|') + 1)),
      last: blank.test(this.text.slice(end).split('|')[0]!),
    }
  }
}

// ---------- время ----------

interface TimeValue {
  min: number
  /** Половина дня не названа: «в 8» может быть и утром, и вечером. */
  loose: boolean
  duration?: number
  deadline?: boolean
  part?: string
  /** «через 2 часа»: точный момент, дата уже известна. */
  day?: Day
}

function applyPart(h: number, part: string | undefined): number {
  if (!part) return h
  if (part.startsWith('веч')) return h < 12 ? h + 12 : h
  if (part.startsWith('ноч')) return h === 12 ? 0 : h >= 9 && h < 12 ? h + 12 : h
  if (part.startsWith('дн') || part.startsWith('ден')) return h <= 6 ? h + 12 : h
  return h === 12 ? 0 : h
}

/** «в 3» — это почти всегда 15:00, а «в 7» — утро. */
const usualHour = (h: number) => (h >= 1 && h <= 6 ? h + 12 : h)

function readClock(h: number, m: number, part: string | undefined, exact: boolean): TimeValue | null {
  if (h > 23 || m > 59) return null
  if (part) return { min: applyPart(h, part) * 60 + m, loose: false }
  return exact ? { min: h * 60 + m, loose: false } : { min: usualHour(h) * 60 + m, loose: h >= 1 && h <= 11 }
}

const PART_OF = '(утра|дня|вечера|ночи)'

function readRange(m: RegExpMatchArray): TimeValue | null {
  const [, h1, m1, p1, h2, m2, p2] = m
  const a = num(h1!)
  const b = num(h2!)
  if (a > 23 || b > 24 || Number(m1 ?? 0) > 59 || Number(m2 ?? 0) > 59) return null
  const exact = m1 !== undefined
  let end = (p2 ? applyPart(b, p2) : b) * 60 + Number(m2 ?? 0)
  let start: number
  if (p1) start = applyPart(a, p1) * 60 + Number(m1 ?? 0)
  else {
    start = a * 60 + Number(m1 ?? 0)
    // «с 7 до 9 вечера»: начало берём ближайшее к концу, «с 10 до 2 дня» остаётся с утра.
    if (p2) start = a <= 11 && start + 720 < end ? start + 720 : start
    else if (!exact) start = usualHour(a) * 60
  }
  if (!p2 && end <= start && b <= 12 && end + 720 > start) end += 720
  if (end <= start) end += 1440
  return { min: start, loose: !exact && !p1 && !p2 && a >= 7 && a <= 11 && b <= 12, duration: end - start }
}

function findTimes(line: Line, today: Day, nowMin: number): Found<TimeValue>[] {
  const out: Found<TimeValue>[] = []
  const add = (re: RegExp, read: (m: RegExpMatchArray) => TimeValue | null) => out.push(...line.find(re, read))

  add(rx(`через\\s+(?:(${NUM}|\\d+[.,]\\d+)\\s+)?(полчаса|полтора\\s+часа|минут[уы]?|мин|час(?:а|ов)?)`), (m) => {
    const unit = m[2]!
    const n = m[1] ? num(m[1]) : 1
    const delta = unit === 'полчаса' ? 30 : unit.startsWith('полтора') ? 90 : unit.startsWith('мин') ? n : n * 60
    const at = nowMin + Math.round(delta)
    return { min: at % 1440, loose: false, day: addDays(today, Math.floor(at / 1440)) }
  })

  const T = `(${HOUR})(?::(\\d{2}))?(?:\\s*(?:ч|час(?:а|ов)?)${Z})?(?:\\s+${PART_OF})?`
  add(rx(`(?:с|от)\\s+${T}\\s*(?:до|по|-|–|—)\\s*${T}${NOT_HOUR}`), readRange)
  add(rx(`(?:в\\s+)?${T}\\s*(?:-|–|—|до)\\s*${T}${NOT_HOUR}`), (m) => (m[2] || m[5] || m[6] ? readRange(m) : null))

  add(rx(`(?:(?:в|на|к|около)\\s+)?пол(?:овин[ае]\\s+|\\s*)(${ORDINALS.join('|')})(?:\\s+${PART_OF})?`), (m) =>
    readClock(ORDINALS.indexOf(m[1]!) || 12, 30, m[2], false))
  add(rx(`(?:в\\s+)?четверть\\s+(${ORDINALS.join('|')})(?:\\s+${PART_OF})?`), (m) =>
    readClock(ORDINALS.indexOf(m[1]!) || 12, 15, m[2], false))
  add(rx(`(?:в\\s+)?без\\s+(четверти|двадцати\\s+пяти|пяти|десяти|двадцати|\\d{1,2})(?:\\s+минут)?\\s+(${HOUR}|час)(?:\\s+${PART_OF})?`), (m) => {
    const before = m[1] === 'четверти' ? 15 : /\s/.test(m[1]!) ? 25 : num(m[1]!)
    const h = m[2] === 'час' ? 1 : num(m[2]!)
    if (h < 1 || h > 12 || before > 59) return null
    const at = readClock(h, 0, m[3], false)
    return at && { ...at, min: (at.min - before + 1440) % 1440 }
  })
  add(rx('(?:в|к)\\s+(?:полдень|полудню)'), () => ({ min: 720, loose: false }))
  add(rx('(?:в|к)\\s+(?:полночь|полуночи)'), () => ({ min: 0, loose: false }))
  add(rx('(?:в\\s+обед|после\\s+обеда)'), (m) => ({ min: m[0].startsWith('в') ? 780 : 840, loose: false }))

  add(rx(`(?:(ровно\\s+в|в|во|к|ко|на|с|до|около|после|не\\s+позднее)\\s+)?(?<![:.])(\\d{1,2})([:.])(\\d{2})(?![:.]\\d)(?:\\s+${PART_OF})?`), (m) => {
    if (m[3] === '.') {
      const certain = m[1] === 'в' || m[1] === 'около' || m[1] === 'ровно в'
      if (!m[1] || (!certain && isRealDay(2024, +m[4]!, +m[2]!))) return null
    }
    const t = readClock(+m[2]!, +m[4]!, m[5], true)
    return t && { ...t, deadline: m[1] === 'до' || m[1]?.startsWith('не') }
  })
  add(rx(`(ровно\\s+в|в|во|к|ко|на|с|до|около|после)\\s+(?:(${HOUR})(\\s*(?:ч|час(?:а|ов|ам)?)${Z})?(?:\\s+(\\d{1,2})\\s*мин(?:ут[аы]?)?)?|(час))(?:\\s+${PART_OF})?${NOT_HOUR}(?!\\s*пик)`), (m) => {
    const [, prep, hour, oclock, minutes, one, part] = m
    const at = prep === 'в' || prep === 'во' || prep === 'ровно в' || prep === 'к' || prep === 'ко' || prep === 'около'
    // «на 2 часа» и «на 3 дня» — длительность, а «на 7 вечера» и «до 7 утра» — время.
    if (!at && (!part || (prep === 'на' && part === 'дня'))) return null
    if (one && !part && prep !== 'в') return null
    if (minutes && !oclock) return null
    const t = readClock(one ? 1 : num(hour!), Number(minutes ?? 0), part, false)
    return t && { ...t, deadline: prep === 'до' }
  })
  return out
}

function findParts(line: Line): Found<string>[] {
  return line.find(rx('утром|днем|вечером|ночью|на\\s+(?:утро|вечер|ночь)|(?:по|под)\\s+(?:утрам|вечерам|вечер|утро)'), (m) => {
    const w = m[0].split(' ').pop()!
    return w.startsWith('утр') ? 'утр' : w.startsWith('дн') ? 'ден' : w.startsWith('веч') ? 'веч' : 'ноч'
  })
}

// ---------- повторы ----------

interface RepeatValue extends Repeat { part?: string; keep?: boolean }

const SPREAD: Record<number, number[]> = { 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] }

function findRepeats(line: Line): Found<RepeatValue>[] {
  const out: Found<RepeatValue>[] = []
  const add = (body: string, read: (m: RegExpMatchArray) => RepeatValue | null) => out.push(...line.find(rx(body), read))
  const weekly = (byDay: number[], interval = 1): RepeatValue => ({ freq: 'WEEKLY', interval, byDay })
  const EACH = 'кажд(?:ый|ая|ое|ую|ые|ого)'

  add(`(\\d{1,2})(?:-?го)?\\s+числа\\s+каждого\\s+месяца|${EACH}\\s+(\\d{1,2})(?:-?[ое]?е)?\\s+число(?:\\s+месяца)?`, (m) => {
    const d = Number(m[1] ?? m[2])
    return d >= 1 && d <= 31 ? { freq: 'MONTHLY', interval: 1, byMonthDay: d } : null
  })
  add(`${EACH}\\s+(\\d{1,2})(?:-?[ое]?е)?\\s+(${MONTH})`, (m) =>
    isRealDay(2024, month(m[2]!), +m[1]!)
      ? { freq: 'YEARLY', interval: 1, byMonth: month(m[2]!), byMonthDay: +m[1]! } : null)
  add(`${EACH}\\s+втор(?:ой|ую|ое)\\s+(${WD})`, (m) => weekly([wd(m[1]!)], 2))
  add(`(?:по\\s+${EACH.replace(')', '|ым)')}\\s+|${EACH}\\s+)(${list(WD)})`, (m) => weekly(wds(m[1]!)))
  add(`(?:по\\s+(?:будням|будним\\s+дням|рабочим\\s+дням)|в\\s+будни|${EACH}\\s+будний\\s+день|пн\\s*[-–—]\\s*пт|с\\s+понедельника\\s+по\\s+пятницу)`, () =>
    weekly([0, 1, 2, 3, 4]))
  add(`(?:по\\s+выходным|${EACH}\\s+выходны[ехй])`, () => weekly([5, 6]))
  add(`(${WD_SHORT})\\s*[-–—]\\s*(${WD_SHORT})`, (m) => {
    const [a, b] = [wd(m[1]!), wd(m[2]!)]
    return b > a ? weekly(Array.from({ length: b - a + 1 }, (_, i) => a + i)) : null
  })
  add(`по\\s+(${list(WD_MANY)})`, (m) => weekly(wds(m[1]!)))
  add(`(?:(?:в|во)\\s+)?${WD}(?:(?:\\s*,\\s*(?:и\\s+)?|\\s+и\\s+(?:в\\s+)?|\\s+)${WD})+`, (m) => {
    const days = wds(m[0])
    // «пятница субботы» словами — не список; короткие «пн ср пт» или перечисление через «и» — список.
    return new Set(days).size > 1 && (/,|\sи\s/.test(m[0]) || !new RegExp(WD.replace('|пн|вт|ср|чт|пт|сб|вс', ''), 'u').test(m[0]))
      ? weekly(days) : null
  })
  add(`${EACH}\\s+(утро|вечер)`, (m) => ({ freq: 'DAILY', interval: 1, part: m[1] === 'утро' ? 'утр' : 'веч' }))
  add('по\\s+(утрам|вечерам)', (m) => ({ freq: 'DAILY', interval: 1, part: m[1]!.slice(0, 3) }))
  add('ежедневно|еженедельно|ежемесячно|ежегодно|через\\s+день', (m) => {
    const w = m[0]
    if (w.startsWith('через')) return { freq: 'DAILY', interval: 2 }
    return { freq: w[3] === 'д' ? 'DAILY' : w[3] === 'н' ? 'WEEKLY' : w[3] === 'м' ? 'MONTHLY' : 'YEARLY', interval: 1 }
  })
  const UNIT = '(день|дня|дней|недел[юиь]|месяц(?:а|ев)?|года?|лет)'
  const freqOf = (u: string): Repeat['freq'] =>
    u[0] === 'д' ? 'DAILY' : u[0] === 'н' ? 'WEEKLY' : u[0] === 'м' ? 'MONTHLY' : 'YEARLY'
  add(`${EACH}\\s+(?:(${NUM})\\s+)?${UNIT}`, (m) => {
    const n = m[1] ? num(m[1]) : 1
    return n >= 1 ? { freq: freqOf(m[2]!), interval: n } : null
  })
  add(`(?:(${NUM})\\s+)?раза?\\s+в\\s+(?:(${NUM})\\s+)?${UNIT}`, (m) => {
    const times = m[1] ? num(m[1]) : 1
    const n = m[2] ? num(m[2]) : 1
    const freq = freqOf(m[3]!)
    if (n < 1 || times < 1) return null
    if (times === 1) return { freq, interval: n }
    // Несколько раз в день в правило не помещается: повтор ежедневный, слова остаются в названии.
    if (freq === 'DAILY' && n === 1) return { freq, interval: 1, keep: true }
    if (freq !== 'WEEKLY' || n > 1) return null
    return times >= 7 ? { freq: 'DAILY', interval: 1 } : weekly(SPREAD[times]!)
  })
  return out.sort((a, b) => a.start - b.start)
}

// ---------- даты и периоды ----------

interface DateValue { day: Day; horizon: Horizon; deadline: boolean; weak?: boolean; from?: boolean; keep?: boolean; weekday?: boolean; bare?: boolean }

const DEADLINE = 'до|к|ко|не\\s+позднее'
const isDeadline = (p: string | undefined) => !!p && /^(до|ко?|не\s+позднее)$/.test(p)

function findDates(line: Line, today: Day): Found<DateValue>[] {
  const out: Found<DateValue>[] = []
  const add = (body: string, read: (m: RegExpMatchArray) => DateValue | null) => out.push(...line.find(rx(body), read))
  const [ty, tm, td] = splitDay(today)
  const PREP = `(?:(${DEADLINE}|на|с|со|от)\\s+)?`
  const exact = (day: Day, prep?: string, extra: Partial<DateValue> = {}): DateValue => ({
    day, horizon: 'day', deadline: isDeadline(prep), weak: prep === 'на', from: prep === 'с' || prep === 'со', ...extra,
  })
  const yearOf = (s: string) => (s.length === 2 ? 2000 + +s : +s)
  /** Без года — ближайшая такая дата впереди. */
  const upcoming = (d: number, m: number, y?: string): Day | null => {
    if (y) return isRealDay(yearOf(y), m, d) ? makeDay(yearOf(y), m, d) : null
    for (let year = ty; year <= ty + 8; year++) {
      if (isRealDay(year, m, d) && makeDay(year, m, d) >= today) return makeDay(year, m, d)
    }
    return null
  }

  add(`${PREP}(\\d{4})-(\\d{2})-(\\d{2})`, (m) =>
    isRealDay(+m[2]!, +m[3]!, +m[4]!) ? exact(makeDay(+m[2]!, +m[3]!, +m[4]!), m[1]) : null)
  add(`с\\s+(\\d{1,2})\\s+по\\s+\\d{1,2}\\s+(${MONTH})`, (m) => {
    const day = upcoming(+m[1]!, month(m[2]!))
    return day ? exact(day, undefined, { keep: true }) : null
  })
  add(`${PREP}(?<![.:/])(\\d{1,2})([./])(\\d{2})(?:\\3(\\d{4}|\\d{2}))?(?![.:/]\\d)`, (m) => {
    // 12/28/2026 из таблиц с американским видом даты
    const american = m[3] === '/' && +m[4]! > 12
    const day = american ? upcoming(+m[4]!, +m[2]!, m[5]) : upcoming(+m[2]!, +m[4]!, m[5])
    return day ? exact(day, m[1]) : null
  })
  add(`${PREP}(\\d{1,2})(?:\\s*-?\\s*(?:го|е|му))?\\s+(${MONTH})(?:\\s+(\\d{4})(?:\\s*(?:года?|г))?)?`, (m) => {
    const day = upcoming(+m[2]!, month(m[3]!), m[4])
    return day ? exact(day, m[1]) : null
  })
  add(`${PREP}(\\d{1,2})(?:(?:-?(?:го|му))?\\s+числ[аоу]|-?го)`, (m) => {
    const d = +m[2]!
    if (d < 1 || d > 31) return null
    let start = d < td ? addMonths(startOfMonth(today), 1) : startOfMonth(today)
    while (d > daysInMonth(splitDay(start)[0], splitDay(start)[1])) start = addMonths(start, 1)
    return exact(addDays(start, d - 1), m[1])
  })

  const NEAR: Record<string, number> = {
    позавчера: -2, вчера: -1, сегодня: 0, завтра: 1, завтрашний: 1, сегодняшний: 0, послезавтра: 2,
  }
  add(`${PREP}(позавчера|вчера|сегодня|послезавтра|завтра|(?:сегодняшний|завтрашний)(?=\\s+день))(?:\\s+день)?`, (m) =>
    exact(addDays(today, NEAR[m[2]!]!), m[1]))
  add(`через\\s+(?:(${NUM})\\s+)?(дн(?:я|ей)|недел[юиь]|месяц(?:а|ев)?|полгода|года?|лет)`, (m) => {
    const n = m[1] ? num(m[1]) : 1
    const u = m[2]!
    if (u === 'полгода') return exact(addMonths(today, 6))
    if (u[0] === 'д') return m[1] ? exact(addDays(today, n)) : null
    return exact(u[0] === 'н' ? addDays(today, 7 * n) : addMonths(today, u[0] === 'м' ? n : 12 * n))
  })

  add(`(?:(${DEADLINE}|на|с|со|в|во)\\s+)?(?:(эт|следующ|ближайш|прошл)\\p{L}*\\s+)?(${WD})(\\s+через\\s+неделю)?`, (m) => {
    const [all, prep, which, name, later] = m
    const { first, last } = line.isEdge(m.index!, m.index! + all.length)
    // «Среда обитания» — не день недели: полное название без предлога считаем датой только с краю и рядом с другой датой или временем.
    if (!prep && !which && name!.length > 2 && !last && !(first && /^\s*[\u0001,:–—-]/u.test(line.text.slice(m.index! + all.length)))) return null
    const index = wd(name!)
    const monday = startOfWeek(today)
    let day = addDays(monday, index)
    if (which === 'прошл') day = addDays(day, -7)
    else if (which === 'следующ') day = addDays(day, 7)
    else if (which !== 'эт' && day <= today) day = addDays(day, 7)
    if (later) day = addDays(day, 7)
    return exact(day, prep, { weekday: true })
  })
  add('(?:в|на)\\s+(?:(эт|следующ|ближайш)\\p{L}*\\s+)?выходны[ехй]', (m) => {
    const saturday = addDays(startOfWeek(today), 5)
    if (m[1] === 'следующ') return exact(addDays(saturday, 7))
    return exact(saturday < today ? today : saturday)
  })

  const endOf = (unit: string): Day =>
    unit[0] === 'д' ? today
      : unit[0] === 'н' ? addDays(startOfWeek(today), 6)
        : unit[0] === 'м' ? addDays(addMonths(startOfMonth(today), 1), -1) : makeDay(ty, 12, 31)
  add('(до|к|в)\\s+кон(?:ца|цу|це)\\s+(?:эт(?:ого|ой)\\s+)?(дня|недели|месяца|года)', (m) =>
    exact(endOf(m[2]!), m[1]))

  const period = (horizon: Horizon, day: Day): DateValue => ({ day, horizon, deadline: false })
  add('(?:на|в|за|в\\s+течение)\\s+(?:(эт|следующ|текущ)\\p{L}*\\s+)(недел[юеи]|месяц[еа]?|год[уа]?)', (m) => {
    const n = m[1] === 'следующ' ? 1 : 0
    const u = m[2]![0]
    if (u === 'н') return period('week', addDays(startOfWeek(today), 7 * n))
    return u === 'м' ? period('month', addMonths(startOfMonth(today), n)) : period('year', makeDay(ty + n, 1, 1))
  })
  add(`(?:в|на)\\s+(${MONTH_IN}|${MONTH_NAME})(?:\\s+(\\d{4})(?:\\s*(?:году|год|года|г))?)?`, (m) => {
    const mm = month(m[1]!)
    return period('month', makeDay(m[2] ? +m[2] : mm < tm ? ty + 1 : ty, mm, 1))
  })
  add('(?:в|на)\\s+(20\\d{2})\\s*(?:году|год|г)', (m) => period('year', makeDay(+m[1]!, 1, 1)))
  // «на год» 28 декабря — это уже про следующий год: берём период, в котором ещё есть время.
  add('(?:на|за|в\\s+течение)\\s+(день|недел[юи]|месяца?|года?)', (m) => {
    const u = m[1]![0]
    const bare = (horizon: Horizon, day: Day) => ({ ...period(horizon, day), bare: true })
    if (u === 'д') return bare('day', today)
    if (u === 'н') return bare('week', startOfWeek(addDays(today, 1)))
    return u === 'м' ? bare('month', startOfMonth(addDays(today, 3))) : bare('year', startOfYear(addMonths(today, 1)))
  })
  return out
}

// ---------- длительность и важность ----------

function findDurations(line: Line): Found<number>[] {
  const out: Found<number>[] = []
  const PRE = '(?:(?:на|за|по|в\\s+течение|примерно|около|минимум)\\s+)?'
  const NOT_EVERY = '(?<!кажд\\p{L}{2,3}\\s+)'
  const ok = (n: number) => (n >= 1 && n <= 1440 ? Math.round(n) : null)
  const add = (body: string, read: (m: RegExpMatchArray) => number | null) => out.push(...line.find(rx(NOT_EVERY + body), read))
  add(`${PRE}(${NUM})\\s*(?:часа?|часов|ч)\\.?\\s*(?:и\\s+)?(\\d{1,2})\\s*(?:мин(?:ут[ауы]?)?|м)?`, (m) => ok(num(m[1]!) * 60 + +m[2]!))
  add(`${PRE}(\\d+[.,]\\d+|${NUM})\\s*(?:часа?|часов|ч)(?:\\s+с\\s+(половиной))?`, (m) => ok(num(m[1]!) * 60 + (m[2] ? 30 : 0)))
  add(`${PRE}(${NUM})\\s*(?:минут[ауы]?|мин)`, (m) => ok(num(m[1]!)))
  add(`${PRE}(?:полчаса|получаса)`, () => 30)
  add(`${PRE}(?:полтора|полутора)\\s+час(?:а|ов)`, () => 90)
  add('(?:на\\s+|за\\s+|в\\s+течение\\s+)?(?:час(?:ик)?|часа)', (m) =>
    m[0].includes(' ') || (m[0] === 'час' && line.isEdge(m.index!, m.index! + m[0].length).last) ? 60 : null)
  return out.sort((a, b) => a.start - b.start)
}

function findImportance(line: Line): Found<Importance>[] {
  const out: Found<Importance>[] = []
  out.push(...line.find(/(?<=^|\s|\u0001)!{1,3}(?=$|\s|\u0001)|!{2,3}/gu, (m) => (m[0].length > 1 ? 'must' : 'need')))
  const edge = (m: RegExpMatchArray) => {
    const { first, last } = line.isEdge(m.index!, m.index! + m[0].length)
    // «Узнать, что нужно» — часть фразы, а не важность.
    const asked = /(?:что|чего|сколько|как|какие|какой|кому|куда|где|когда|зачем|кто)\s*$/u.test(line.text.slice(0, m.index!))
    return first || (last && !asked)
  }
  const add = (body: string, value: Importance) => out.push(...line.find(rx(body), (m) => (edge(m) ? value : null)))
  add('не\\s?срочно|не\\s?важно|(?:мне\\s+)?(?:очень\\s+)?(?:хочется|хочу|хотелось\\s+бы)|по\\s+желанию|когда-нибудь|если\\s+успею', 'want')
  add('(?:(?:очень|это|самое)\\s+)?(?:необходимо|обязательно|срочно|важно|критично|главное)', 'must')
  add('(?<!не\\s)(?:мне\\s+)?(?:нужно|надо)', 'need')
  return out.sort((a, b) => a.start - b.start)
}

// ---------- сборка ----------

const clock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** Кусок строки без распознанных слов. */
function rest(line: Line, from: number, to: number): string {
  let s = line.src
  for (const t of line.used) s = s.slice(0, t.start) + MASK.repeat(t.end - t.start) + s.slice(t.end)
  return s
    .slice(from, to)
    .replace(/\(\s*\u0001+\s*\)/gu, ' ')
    .replace(/\u0001+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .replace(/\s+([,.;:!?)])/gu, '$1')
    .replace(/([,;:])(?:\s*[,;:])+/gu, '$1')
    .replace(/^[\s,.;:!?|–—-]+|[\s,;:|–—-]+$/gu, '')
    .replace(/(?<!\.|\p{L}\.\p{L})\.$/u, '')
}

function cleanTitle(line: Line, limit: number): string {
  const s = rest(line, 0, limit)
  return /^[а-яёәғқңөұүһі]/u.test(s) ? s[0]!.toUpperCase() + s.slice(1) : s
}

const DAY_WORDS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

export function parseTask(input: string, ctx: ParseContext): ParsedTask {
  const areas = ctx.areas ?? []
  const defaults = ctx.defaults ?? {}
  const today = localDay(ctx.now)
  const nowMin = ctx.now.getHours() * 60 + ctx.now.getMinutes()

  // «Название | когда и как // заметка»
  let src = input.trim()
  let notes = ''
  const slash = /(?:^|\s)\/\/(?:\s|$)/u.exec(src)
  if (slash) {
    notes = src.slice(slash.index + slash[0].length).trim()
    src = src.slice(0, slash.index)
  }
  const line = new Line(src, new Set((ctx.ignore ?? []).map(normalize)))
  const pipe = / \|(?: |$)/u.exec(src)
  if (pipe) line.hide(0, pipe.index)

  const place = line.find(/(?<=^|\s)@(?:«([^»]+)»|"([^"]+)"|([\p{L}\p{N}_-]+))/gu, (m) => {
    const at = m.index! + m[0].length
    const inner = src.slice(m.index! + 1, at).replace(/^[«"]|[»"]$/g, '')
    return inner.replaceAll('_', ' ')
  })[0]
  if (place) line.use('place', place)

  let areaId: string | null = null
  let newArea: string | null = null
  const tag = line.find(/(?<=^|\s)#([\p{L}][\p{L}\p{N}_-]*)/gu, (m) =>
    src.slice(m.index! + 1, m.index! + m[0].length).replaceAll('_', ' '))[0]
    ?? line.find(/^[^:\u0001]{2,30}:(?=\s)/gu, (m) => {
      const name = src.slice(0, m[0].length - 1).trim()
      return areas.some((a) => normalize(a.name) === normalize(name)) ? name : null
    })[0]
  if (tag) {
    line.use('area', tag)
    areaId = matchArea(tag.value, areas)?.id ?? null
    if (!areaId) newArea = tag.value[0]!.toUpperCase() + tag.value.slice(1)
  }

  // Кавычки и ссылки читаем дословно: «Посмотреть "Завтра"».
  line.find(/«[^»]*»|"[^"]*"|“[^”]*”|(?:https?:\/\/|www\.)\S+/gu, () => true)

  const command = line.find(
    /^\s*(?:пожалуйста,?\s+)?(?:напомни(?:\s+мне)?|(?:добавь|создай|поставь|запиши|новая)\s+задач[уа]|запланируй)(?=[\s:,])[:,]?/gu, () => true)[0]
  if (command) line.use('command', command)

  const important = findImportance(line)[0]
  if (important) line.use('importance', important)

  const repeats = findRepeats(line)
  const times = findTimes(line, today, nowMin)
  const dates = findDates(line, today)
  const parts = findParts(line)
  const durations = findDurations(line)

  // --- повтор
  let rule: Repeat | null = null
  let part: string | undefined
  if (repeats[0]) {
    const { part: p, keep, ...r } = repeats[0].value
    rule = r
    part = p
    if (!keep) line.use('repeat', repeats[0])
    const extra = repeats.slice(1).find((f) => f.value.byDay && f.value.interval === 1)
    if (extra && rule.freq === 'WEEKLY' && !rule.byDay) {
      rule.byDay = extra.value.byDay
      line.use('repeat', extra)
    }
  }

  // --- дата: «купить завтра билет на пятницу» — это завтра, а не пятница
  const ordered = [...dates].sort((a, b) =>
    Number(!!a.value.bare) - Number(!!b.value.bare) || Number(!!a.value.weak) - Number(!!b.value.weak) || Number(a.value.horizon !== 'day') - Number(b.value.horizon !== 'day') || a.start - b.start)
  let until: Found<DateValue> | undefined
  if (rule) until = ordered.find((d) => d.value.deadline)
  // «каждое воскресенье план на неделю»: период уже идёт и началом повтора быть не может
  const usable = ordered.filter((d) => d !== until && !(rule && d.value.horizon !== 'day' && d.value.day <= today))
  let picked = usable[0]
  // «в пятницу 15 января»: число точнее дня недели
  const precise = usable.find((d) => !d.value.weekday && d.value.horizon === 'day' && !d.value.weak)
  if (picked?.value.weekday && precise && weekday(precise.value.day) === weekday(picked.value.day)) picked = precise
  if (picked) {
    if (!picked.value.keep) line.use(picked.value.horizon === 'day' ? 'date' : 'horizon', picked)
    for (const d of dates) {
      if (d !== picked && d !== until && d.value.weekday && !d.value.weak && picked.value.horizon === 'day'
        && weekday(d.value.day) === weekday(picked.value.day)) line.use('date', d)
    }
  }
  // «на день | 05.01»: в таблице срок и дата стоят рядом, и дата точнее
  if (pipe) for (const d of dates) if (d !== picked && d.value.bare) line.use('horizon', d)
  let date: Day | null = picked?.value.day ?? null
  let horizon: Horizon = picked?.value.horizon ?? 'day'
  let deadline = !!picked?.value.deadline

  // --- время
  let start: number | null = null
  let durationMin: number | null = null
  const time = [...times].sort((a, b) => a.start - b.start)[0]
  const named = parts[0]
  if (named) {
    part = named.value
    line.use('time', named)
  }
  if (time) {
    line.use('time', time)
    let t = time.value
    if (t.loose && part) t = { ...t, min: applyPart(Math.floor(t.min / 60) % 12 || 12, part) * 60 + (t.min % 60), loose: false }
    start = t.min
    durationMin = t.duration ?? null
    deadline ||= !!t.deadline
    if (t.day) date = t.day
    // «в 8», когда утро уже прошло, — это сегодня вечером
    else if (t.loose && !rule && (date ?? defaults.date ?? today) === today && start <= nowMin && start + 720 > nowMin && start < 720) start += 720
  } else if (part) {
    start = PARTS[part]!.at
    if (!rule && (date ?? defaults.date ?? today) === today && nowMin >= start && nowMin < PARTS[part]!.end) {
      start = Math.min(Math.ceil((nowMin + 1) / 30) * 30, 1439)
    }
  }
  if (start !== null && horizon !== 'day' && !rule) {
    // Время без дня ничего не значит для задачи на месяц: оставляем период.
    start = null
  }
  if (!date && start !== null && !rule) {
    const base = defaults.date && defaults.date !== today && (defaults.horizon ?? 'day') === 'day' ? defaults.date : null
    date = base ?? (start >= nowMin ? today : addDays(today, 1))
  }

  if (durations[0]) {
    if (durationMin === null) durationMin = durations[0].value
    line.use('duration', durations[0])
  }

  // --- первая дата повтора
  if (rule) {
    let from = date ?? defaults.date ?? today
    if (!date && from === today && start !== null && start < nowMin) from = addDays(today, 1)
    if (from < today && !picked) from = today
    if (rule.freq === 'WEEKLY') rule.byDay ??= [weekday(from)]
    if (rule.freq === 'MONTHLY') rule.byMonthDay ??= splitDay(from)[2]
    if (rule.freq === 'YEARLY') {
      rule.byMonth ??= splitDay(from)[1]
      rule.byMonthDay ??= splitDay(from)[2]
    }
    // Шаг «раз в 2 недели» отсчитываем от первого подходящего дня, а не от недели, где он уже прошёл.
    const once = firstOccurrence({ ...rule, interval: rule.freq === 'WEEKLY' ? 1 : rule.interval, until: undefined }, from, from) ?? from
    if (until && until.value.day >= once) {
      rule.until = until.value.day
      line.use('repeat', until)
    }
    date = once
    horizon = 'day'
    deadline = false
  }

  // --- значения по умолчанию
  if (!date && defaults.date) {
    date = defaults.date
    horizon = defaults.horizon ?? 'day'
  } else if (!date && defaults.horizon) horizon = defaults.horizon
  if (start === null && !time && !part && defaults.startTime && horizon === 'day') {
    const [h, m] = defaults.startTime.split(':').map(Number)
    start = h! * 60 + m!
  }

  const title = cleanTitle(line, pipe ? pipe.index : src.length)
  // После черты непонятое не теряем: оно уходит в заметки.
  const unread = pipe ? rest(line, pipe.index, src.length).replace(/(?:\s*\|\s*)+/g, ' · ').trim() : ''
  if (unread) notes = notes ? `${notes}\n${unread}` : unread
  if (deadline && date) {
    const [, m, d] = splitDay(date)
    const due = `Срок: до ${d} ${DAY_WORDS[m - 1]}${start === null ? '' : `, ${clock(start)}`}`
    notes = notes ? `${due}\n${notes}` : due
  }

  let areaGuessed = false
  if (!areaId && !newArea) {
    areaId = defaults.areaId ?? null
    newArea = defaults.newArea ?? null
    if (!areaId && !newArea) {
      areaId = guessArea(title, areas)?.id ?? null
      areaGuessed = areaId !== null
    }
  }

  return {
    title,
    importance: important?.value ?? defaults.importance ?? 'need',
    areaId, newArea, areaGuessed, horizon, date,
    startTime: start === null ? null : clock(start),
    durationMin: durationMin ?? defaults.durationMin ?? null,
    repeatRule: rule ? formatRule(rule) : null,
    notes,
    place: place?.value ?? null,
    deadline,
    tokens: line.used.sort((a, b) => a.start - b.start),
  }
}
