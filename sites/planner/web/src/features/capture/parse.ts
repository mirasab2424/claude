import {
  addDays, addMonths, isRealDay, daysInMonth, localDay, makeDay, splitDay, startOfMonth, startOfWeek, startOfYear, weekday,
  type Day,
} from './day'
import { firstOccurrence, formatRule, type Repeat } from './repeat'
import { guessArea, matchArea } from './areas'
import { canonize } from './canon'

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
const Z = '(?![\\p{L}\\p{N}°])'
const cache = new Map<string, RegExp>()
/** Выражение по целым словам. Собранное хранится: разбор идёт на каждую нажатую клавишу. */
const rx = (body: string): RegExp => {
  let re = cache.get(body)
  if (!re) cache.set(body, (re = new RegExp(`${A}(?:${body})${Z}`, 'gu')))
  return re
}

// Числа словами к этому месту уже цифры, порядковые — цифры со знаком ° (см. canon.ts)
const NUM = '\\d{1,3}'
const HOUR = '\\d{1,2}'
const ORD = '(\\d{1,2})(?:°|-?го)'
const num = (s: string): number => Number(s.replace(',', '.'))

const WD =
  '(?:понедельник(?:а|у|и|ам)?|вторник(?:а|у|и|ам)?|сред(?:а|у|ы|е|ам)|четверг(?:а|у|и|ам)?|пятниц(?:а|у|ы|е|ам)' +
  '|суббот(?:а|у|ы|е|ам)|воскресень(?:е|я|ю|ям)|пн|вт|ср|чт|пт|сб|вс)'
const WD_SHORT = '(?:пн|вт|ср|чт|пт|сб|вс)'
const WD_MANY = '(?:понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям|пн|вт|ср|чт|пт|сб|вс)'
const list = (d: string) => `${d}(?:(?:\\s*[,/]\\s*(?:и\\s+)?|\\s+и\\s+|\\s+)${d})*`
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
const GLUED = ['первого', 'второго', 'третьего', 'четвертого', 'пятого', 'шестого', 'седьмого', 'восьмого', 'девятого', 'десятого', 'одиннадцатого', 'двенадцатого']

const NOT_HOUR =
  `(?!\\s*(?:%|-?(?:й|я|е|го|м|му|ю)${Z}|${MONTH}${Z}|раза?${Z}|км${Z}|м${Z}|кг${Z}|тг${Z}|шт|руб|тенге|тыс|класс|школ|магазин` +
  '|километр|метр|комнат|квартир|дом[аеу]?(?!\\p{L})|кабинет|офис|этаж|этап|подход|человек|людей|лет(?!\\p{L})|год|недел|месяц' +
  '|дн(?:я|ей)(?!\\p{L})|мест|част|минут|процент|страниц|палат|больниц|гимнази|город|стран|групп|подъезд|континент|аудитори|поликлиник|вагон|автобус|маршрут|лице[йея]|корпус|микрорайон|мкр|отдел|секци|верси|строк|пункт|экземпляр|штук|пакет|литр|\\p{L}{2,}ам(?!\\p{L})))'

/** Утренние дела: «встать в 6» — это не вечер. */
const WAKE = /(?<!\p{L})(?:встать|вставать|проснуться|просыпаться|подъем|завтрак|разбудить|будильник|рассвет)/u

const PARTS: Record<string, { at: number; end: number }> = {
  утр: { at: 9 * 60, end: 12 * 60 }, ден: { at: 14 * 60, end: 18 * 60 }, веч: { at: 19 * 60, end: 23 * 60 },
  ноч: { at: 23 * 60, end: 24 * 60 }, рано: { at: 7 * 60, end: 9 * 60 }, поздно: { at: 22 * 60, end: 24 * 60 },
}

// ---------- разметка строки ----------

const MASK = '\u0001'

const fold = (s: string) => canonize(s).text

interface Found<T> { start: number; end: number; value: T }

class Line {
  /** Приведённый текст: в нём ищут правила. Позиции в исходной строке знает `raw`. */
  text: string
  used: Token[] = []
  private from: number[]
  private to: number[]
  constructor(readonly src: string, private ignore: Set<string>) {
    const c = canonize(src)
    this.text = c.text
    this.from = c.from
    this.to = c.to
  }
  raw(start: number, end: number) {
    return { start: this.from[start] ?? this.src.length, end: end > start ? this.to[end - 1]! : (this.from[start] ?? this.src.length) }
  }
  slice(start: number, end: number) {
    const at = this.raw(start, end)
    return this.src.slice(at.start, at.end)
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
      const at = this.raw(start, end)
      if (!this.ignore.has(fold(this.src.slice(at.start, at.end)))) out.push({ ...at, value })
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
  /** «в 5» прочитано как 17:00 только по привычке. */
  guessed?: boolean
  duration?: number
  deadline?: boolean
  part?: string
  /** «в 24:00»: полночь уже следующего дня. */
  nextDay?: boolean
  /** «с 15:00 на 16:00»: новое время важнее старого. */
  strong?: boolean
  /** «через 2 часа»: точный момент, дата уже известна. */
  day?: Day
}

/** «примерно в 6», «часов в 8», «где-то в 7» */
const ABOUT = '(?:(?:примерно|приблизительно|где-?то|часов|часа|ближе|прямо|ровно|строго|ориентировочно)\\s+)?'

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
  return exact ? { min: h * 60 + m, loose: false } : { min: usualHour(h) * 60 + m, loose: h >= 1 && h <= 11, guessed: h >= 4 && h <= 6 }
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
  const later = (minutes: number): TimeValue => {
    const at = nowMin + Math.round(minutes)
    return { min: at % 1440, loose: false, day: addDays(today, Math.floor(at / 1440)) }
  }

  add(rx('через\\s+(\\d{1,2})\\s+с\\s+половиной\\s+час(?:а|ов)'), (m) => later(+m[1]! * 60 + 30))
  add(rx(`(минут|часа|часов)\\s+через\\s+(${NUM})`), (m) => later(num(m[2]!) * (m[1] === 'минут' ? 1 : 60)))
  add(rx(`через\\s+(?:(${NUM}|\\d+[.,]\\d+)\\s+)?(полчаса|полтора\\s+часа|минут[уы]?|мин|час(?:а|ов)?)`), (m) => {
    const unit = m[2]!
    const n = m[1] ? num(m[1]) : 1
    return later(unit === 'полчаса' ? 30 : unit.startsWith('полтора') ? 90 : unit.startsWith('мин') ? n : n * 60)
  })
  // «перенести с 15:00 на 16:00»
  add(rx('(?<=с\\s+\\d{1,2}(?::\\d{2})?\\s+)на\\s+(\\d{1,2})(?::(\\d{2}))?'), (m) => {
    const t = readClock(+m[1]!, Number(m[2] ?? 0), undefined, !!m[2])
    return t && { ...t, strong: true }
  })

  const T = `(${HOUR})(?:(?::|\\s(?=00|15|30|45)|\\.(?=00|1[3-9]|[2-5]\\d))(\\d{2}))?(?:\\s*(?:ч|час(?:а|ов)?)${Z})?(?:\\s+${PART_OF})?`
  add(rx(`(?:с|от)\\s+${T}\\s*(?:до|по|-|–|—)\\s*${T}${NOT_HOUR}`), readRange)
  add(rx(`${ABOUT}(?:в\\s+)?${T}\\s*(?:-|–|—|до)\\s*${T}${NOT_HOUR}`), (m) => (m[2] || m[5] || m[6] ? readRange(m) : null))

  const TO = '(?:(?:в|на|к|около)\\s+)?'
  const nth = (m: RegExpMatchArray, minutes: number) => (+m[1]! >= 1 && +m[1]! <= 12 ? readClock(+m[1]! - 1 || 12, minutes, m[2], false) : null)
  add(rx(`${ABOUT}${TO}пол(?:овин[аеу]\\s+|\\s*)${ORD}(?:\\s+${PART_OF})?`), (m) => nth(m, 30))
  add(rx(`${ABOUT}(?:в|на|к)\\s+пол\\s+(\\d{1,2})(?:\\s+${PART_OF})?`), (m) => nth(m, 30))
  add(rx(`${ABOUT}${TO}пол(${GLUED.join('|')})(?:\\s+${PART_OF})?`), (m) => readClock(GLUED.indexOf(m[1]!) || 12, 30, m[2], false))
  add(rx(`${ABOUT}(?:в\\s+)?четверть\\s+${ORD}(?:\\s+${PART_OF})?`), (m) => nth(m, 15))
  add(rx(`${ABOUT}(?:в\\s+)?(\\d{1,2})\\s+минут\\s+${ORD}(?:\\s+${PART_OF})?`), (m) =>
    +m[2]! >= 1 && +m[2]! <= 12 ? readClock(+m[2]! - 1 || 12, +m[1]!, m[3], false) : null)
  add(rx(`${ABOUT}(?:в\\s+)?без\\s+(четверти|\\d{1,2})(?:\\s+минут)?\\s+(${HOUR}|час)(?:\\s+${PART_OF})?`), (m) => {
    const before = m[1] === 'четверти' ? 15 : num(m[1]!)
    const h = m[2] === 'час' ? 1 : num(m[2]!)
    if (h < 1 || h > 12 || before > 59) return null
    const at = readClock(h, 0, m[3], false)
    return at && { ...at, min: (at.min - before + 1440) % 1440 }
  })
  add(rx('(?:в|к)\\s+(?:полдень|полудню)'), () => ({ min: 720, loose: false }))
  add(rx('(?:в|к)\\s+(?:полночь|полуночи)'), () => ({ min: 0, loose: false }))
  add(rx('в\\s+обед(?:енный\\s+перерыв)?|после\\s+(?:обеда|работы|учебы)'), (m) => ({ min: m[0].startsWith('в') ? 780 : m[0].endsWith('обеда') ? 840 : 1140, loose: false }))
  add(rx('(?:до|к)\\s+обед[ау]'), () => ({ min: 780, loose: false, deadline: true }))
  add(rx('(?:(?:в|к|до)\\s+)?24[:.]?00'), (m) => (/[:.]/.test(m[0]) ? { min: 0, loose: false, nextDay: true } : null))

  add(rx(`${ABOUT}(?:(ровно\\s+в|в|во|к|ко|на|с|до|около|после|не\\s+позднее|не\\s+позже)\\s+)?(?<![:.])(\\d{1,2})([:.])(\\d{2})(?![:.]\\d)(?:\\s+${PART_OF})?`), (m) => {
    if (m[3] === '.') {
      const certain = m[1] === 'в' || m[1] === 'около' || m[1] === 'ровно в'
      if (!m[1] || (!certain && isRealDay(2024, +m[4]!, +m[2]!))) return null
    }
    const t = readClock(+m[2]!, +m[4]!, m[5], true)
    return t && { ...t, deadline: m[1] === 'до' || m[1]?.startsWith('не') }
  })
  // «в 18 30», «в 18-30»: так пишут без двоеточия и так записывает голос
  add(rx(`${ABOUT}(в|к|до|с|на)\\s+(\\d{1,2})\\s*(?:ч\\s*|[\\s-])([0-5]\\d)(?:\\s+${PART_OF})?(?!\\s*(?:мин|час|%|\\d{3}|-|${MONTH}${Z}))`), (m) => {
    // «на 20 15 человек», «до 10 20» без нулей слишком похожи на обычные числа
    if ((m[1] === 'на' || m[1] === 'до' || m[1] === 'с') && !m[4] && m[3] !== '00' && m[3] !== '30') return null
    const t = readClock(+m[2]!, +m[3]!, m[4], true)
    return t && { ...t, deadline: m[1] === 'до' }
  })
  add(rx(`${ABOUT}(ровно\\s+в|в|во|к|ко|на|с|до|около|после)\\s+(?:(${HOUR})(?:(\\s*(?:ч|час(?:а|ов|ам)?)${Z})(?:\\s+(\\d{1,2})\\s*мин(?:ут[аы]?)?)?)?|(час))(?:\\s+${PART_OF})?${NOT_HOUR}(?!\\s*пик)`), (m) => {
    const [, prep, hour, , minutes, one, part] = m
    const at = prep === 'в' || prep === 'во' || prep === 'ровно в' || prep === 'к' || prep === 'ко' || prep === 'около'
    // «на 2 часа» и «на 3 дня» — длительность, а «на 7 вечера» и «до 7 утра» — время.
    if (!at && (!part || (prep === 'на' && part === 'дня'))) return null
    if (one && !part && (prep !== 'в' || /(?:км|раза?|тенге|тг|руб\p{L}*|метров)\s*$/u.test(line.text.slice(0, m.index!)))) return null
    const t = readClock(one ? 1 : num(hour!), Number(minutes ?? 0), part, false)
    return t && { ...t, deadline: prep === 'до' }
  })
  // «зал 7 вечера», «встреча 19 часов»
  add(rx(`${ABOUT}(\\d{1,2})(?:\\s*(?:ч|час(?:а|ов)?))?\\s+(утра|вечера)`), (m) => (+m[1]! >= 1 && +m[1]! <= 12 ? readClock(+m[1]!, 0, m[2], false) : null))
  add(rx(`${ABOUT}(\\d{1,2})\\s*(?:ч|час(?:а|ов)?)\\s+(дня|ночи)`), (m) => (+m[1]! >= 1 && +m[1]! <= 12 ? readClock(+m[1]!, 0, m[2], false) : null))
  add(rx('(1[3-9]|2[0-3])\\s*(?:ч|часов|часа|час)'), (m) => (/(?:на|за|через|до|с|в|к|каждые)\s+$/.test(line.text.slice(0, m.index!)) ? null : readClock(+m[1]!, 0, undefined, true)))
  return out
}

/** Короткая запись сразу после дня: «завтра до 15», «завтра 18-20», «сб 11». */
function findTimesAfterDay(line: Line): Found<TimeValue>[] {
  return [
    ...line.find(/(?<=\u0001,?\s+)(\d{1,2})\s(15|30|45)(?=$|[\s,;])|(?<=^|\s)(\d{1,2})\s(00|15|30|45)(?=,?\s+\u0001)/gu, (m) => readClock(+(m[1] ?? m[3]!), +(m[2] ?? m[4]!), undefined, true)),
    ...line.find(/(?<=\u0001,?\s+)(\d{1,2})(?:\s(00)|\.(00|1[3-9]|[2-5]\d))(?=$|[\s,;])/gu, (m) => readClock(+m[1]!, +(m[2] ?? m[3]!), undefined, true)),
    ...line.find(/(?<=\u0001,?\s+)до\s+(\d{1,2})(?=\s*(?:$|[,.;\u0001]))/gu, (m) => {
      const t = readClock(+m[1]!, 0, undefined, false)
      return t && { ...t, deadline: true }
    }),
    ...line.find(/(?<=\u0001,?\s+)(\d{1,2})\s?[-–—]\s?(\d{1,2})(?=$|[\s,.;])/gu, (m) => {
      const [a, b] = [+m[1]!, +m[2]!]
      return a >= 6 && b <= 23 && b > a ? { min: a * 60, loose: false, duration: (b - a) * 60 } : null
    }),
  ]
}

function findParts(line: Line): Found<string>[] {
  const PART: [string, string][] = [
    ['с\\s+утра\\s+пораньше|рано\\s+утром|(?:утром\\s+)?пораньше', 'рано'], ['поздно\\s+(?:вечером|ночью)|(?:вечером\\s+)?попозже', 'поздно'],
    ['(?:к|до)\\s+(?:утру|утра)', 'срок утр'], ['ближе\\s+к\\s+(?:вечеру|ночи)|под\\s+вечер', 'веч'], ['(?:к|до)\\s+(?:вечеру|вечера)', 'срок веч'],
    ['(?<=\\u0001\\s*)утро', 'утр'], ['(?<=\\u0001\\s*)вечер', 'веч'],
    ['утром|утречком|(?:с|под)\\s+(?:самого\\s+)?утр[ао]|на\\s+утро|по\\s+утрам', 'утр'], ['днем(?!\\s+рождени)', 'ден'],
    ['вечером|вечерком|на\\s+вечер|по\\s+вечерам', 'веч'], ['ночью|на\\s+ночь', 'ноч'],
  ]
  return PART.flatMap(([body, value]) => line.find(rx(body), () => value))
}

// ---------- повторы ----------

interface RepeatValue extends Repeat { part?: string; keep?: boolean; except?: boolean }

const SPREAD: Record<number, number[]> = { 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] }

function findRepeats(line: Line): Found<RepeatValue>[] {
  const out: Found<RepeatValue>[] = []
  const add = (body: string, read: (m: RegExpMatchArray) => RepeatValue | null) => out.push(...line.find(rx(body), read))
  const weekly = (byDay: number[], interval = 1): RepeatValue => ({ freq: 'WEEKLY', interval, byDay })
  const EACH = 'кажд(?:ый|ая|ое|ую|ые|ого)'

  add(`(?:до\\s+)?(\\d{1,2})(?:°|-?го)?\\s+числа\\s+каждого\\s+месяца|${EACH}\\s+(\\d{1,2})(?:°|-?[ое]?е)?\\s+числ[оа](?:\\s+месяца)?`, (m) => {
    const d = Number(m[1] ?? m[2])
    return d >= 1 && d <= 31 ? { freq: 'MONTHLY', interval: 1, byMonthDay: d } : null
  })
  const lastDay: RepeatValue = { freq: 'MONTHLY', interval: 1, byMonthDay: 31 }
  add(`в\\s+конце\\s+каждого\\s+месяца|${EACH}\\s+последний\\s+день\\s+месяца|(?:в\\s+)?последний\\s+день\\s+каждого\\s+месяца`, () => lastDay)
  add(`${EACH}\\s+(\\d{1,2})(?:°|-?[ое]?е)?\\s+(${MONTH})`, (m) =>
    isRealDay(2024, month(m[2]!), +m[1]!)
      ? { freq: 'YEARLY', interval: 1, byMonth: month(m[2]!), byMonthDay: +m[1]! } : null)
  add(`кроме\\s+(${list(WD)}|выходных)`, (m) => ({ ...weekly(m[1] === 'выходных' ? [5, 6] : wds(m[1]!)), except: true }))
  add(`${EACH}\\s+(?:втор(?:ой|ую|ое)|2°)\\s+(${WD})`, (m) => weekly([wd(m[1]!)], 2))
  add(`(?:по\\s+${EACH.replace(')', '|ым)')}\\s+|${EACH}\\s+)(${list(WD)})`, (m) => weekly(wds(m[1]!)))
  add(`(?:по\\s+(?:будням|будним\\s+дням|рабочим\\s+дням)|в\\s+будни(?:е\\s+дни)?|${EACH}\\s+будний\\s+день|пн\\s*[-–—]\\s*пт|с\\s+понедельника\\s+по\\s+пятницу)`, () =>
    weekly([0, 1, 2, 3, 4]))
  add(`(?:по\\s+выходным|${EACH}\\s+выходны[ехй])`, () => weekly([5, 6]))
  add(`(${WD_SHORT})\\s*[-–—]\\s*(${WD_SHORT})`, (m) => {
    const [a, b] = [wd(m[1]!), wd(m[2]!)]
    return b > a ? weekly(Array.from({ length: b - a + 1 }, (_, i) => a + i)) : null
  })
  add(`по\\s+(${list(WD_MANY)})`, (m) => weekly(wds(m[1]!)))
  add(`(?:(?:в|во)\\s+)?${WD}(?:(?:\\s*[,/]\\s*(?:и\\s+)?|\\s+и\\s+(?:в\\s+)?|\\s+)${WD})+`, (m) => {
    const days = wds(m[0])
    // «пятница субботы» словами — не список; короткие «пн ср пт» или перечисление через «и» — список.
    return new Set(days).size > 1 && (new Set(days).size > 2 || /[,/]|\sи\s/.test(m[0]) || !new RegExp(WD.replace('|пн|вт|ср|чт|пт|сб|вс', ''), 'u').test(m[0]))
      ? weekly(days) : null
  })
  add(`${EACH}\\s+(утро|вечер)`, (m) => ({ freq: 'DAILY', interval: 1, part: m[1] === 'утро' ? 'утр' : 'веч' }))
  add('по\\s+(утрам|вечерам)', (m) => ({ freq: 'DAILY', interval: 1, part: m[1]!.slice(0, 3) }))
  add('ежедневно|еженедельно|ежемесячно|ежегодно|ежеквартально|через\\s+день|раз\\s+в\\s+(?:полгода|квартал)|каждые\\s+полгода|каждый\\s+квартал', (m) => {
    const w = m[0]
    if (/квартал/.test(w)) return { freq: 'MONTHLY', interval: 3 }
    if (w.endsWith('полгода')) return { freq: 'MONTHLY', interval: 6 }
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

interface DateValue { day: Day; horizon: Horizon; deadline: boolean; weak?: boolean; from?: boolean; keep?: boolean; weekday?: boolean; bare?: boolean; strong?: boolean }

const DEADLINE = 'до|к|ко|не\\s+поздн?ее|не\\s+позже'
const isDeadline = (p: string | undefined) => !!p && /^(?:до|ко?|не\s.*)$/.test(p)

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
  add(`(?:с\\s+)?(\\d{1,2})\\s*(?:(${MONTH})\\s*)?(?:-|–|—|по|до)\\s*\\d{1,2}\\s+(${MONTH})`, (m) => {
    const day = upcoming(+m[1]!, month(m[2] ?? m[3]!))
    return day ? exact(day, undefined, { keep: true }) : null
  })
  add('с\\s+(завтрашнего|сегодняшнего)\\s+дня', (m) => exact(addDays(today, m[1]![0] === 'з' ? 1 : 0)))
  add(`${PREP}(?<![.:/])(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4}|\\d{2})(?![.:/]?\\d)`, (m) => {
    const day = upcoming(+m[2]!, +m[3]!, m[4])
    return day ? exact(day, m[1]) : null
  })
  add(`${PREP}(?<![.:/])(\\d{1,2})([./])(\\d{2})(?:\\3(\\d{4}|\\d{2}))?(?![.:/]\\d)`, (m) => {
    // 12/28/2026 из таблиц с американским видом даты
    const american = m[3] === '/' && +m[4]! > 12
    const day = american ? upcoming(+m[4]!, +m[2]!, m[5]) : upcoming(+m[2]!, +m[4]!, m[5])
    return day ? exact(day, m[1]) : null
  })
  add(`${PREP}(\\d{1,2})(?:°|\\s*-?\\s*(?:го|е|му))?\\s+(${MONTH})(?:\\s+(\\d{4})(?:\\s*(?:года?|г))?)?`, (m) => {
    const day = upcoming(+m[2]!, month(m[3]!), m[4])
    return day ? exact(day, m[1]) : null
  })
  add(`${PREP}(\\d{1,2})(?:(?:°|-?(?:го|му))?\\s+числ[аоу]|-?го)`, (m) => {
    const d = +m[2]!
    if (d < 1 || d > 31) return null
    let start = d < td ? addMonths(startOfMonth(today), 1) : startOfMonth(today)
    while (d > daysInMonth(splitDay(start)[0], splitDay(start)[1])) start = addMonths(start, 1)
    return exact(addDays(start, d - 1), m[1])
  })

  const NEAR: Record<string, number> = {
    позавчера: -2, вчера: -1, сегодня: 0, сейчас: 0, завтра: 1, завтрашний: 1, сегодняшний: 0, послезавтра: 2,
  }
  add(`${PREP}(позавчера|вчера|сегодня|сейчас|послезавтра|завтра|(?:сегодняшний|завтрашний)\\s+день)`, (m) =>
    exact(addDays(today, NEAR[m[2]!.split(' ')[0]!]!), m[1]))
  // «на следующей неделе в среду», «в среду на этой неделе», «через неделю в среду»
  const WEEK = '(?:(?:на|в)\\s+(эт|следующ|ближайш|текущ)\\p{L}*\\s+недел[юе]|(через\\s+неделю))'
  const inWeek = (name: string, which: string | undefined, later: string | undefined) =>
    exact(addDays(startOfWeek(today), wd(name) + (later || which === 'следующ' ? 7 : 0)), undefined)
  add(`${WEEK}\\s*,?\\s*(?:(?:в|во)\\s+)?(${WD})`, (m) => inWeek(m[3]!, m[1], m[2]))
  add(`(?:(?:в|во)\\s+)?(${WD})\\s*,?\\s*${WEEK}`, (m) => inWeek(m[1]!, m[2], m[3]))
  add(`через\\s+(?:(${NUM})\\s+)?(дн(?:я|ей)|недел[юиь]|месяц(?:а|ев)?|полгода|года?|лет)`, (m) => {
    const n = m[1] ? num(m[1]) : 1
    const u = m[2]!
    if (u === 'полгода') return exact(addMonths(today, 6))
    if (u[0] === 'д') return m[1] ? exact(addDays(today, n)) : null
    return exact(u[0] === 'н' ? addDays(today, 7 * n) : addMonths(today, u[0] === 'м' ? n : 12 * n))
  })

  // «перенести с пятницы на понедельник»: важен новый день
  add(`(?<=с\\s+${WD}\\s+)на\\s+(${WD})`, (m) => {
    const day = addDays(startOfWeek(today), wd(m[1]!))
    return exact(day <= today ? addDays(day, 7) : day, undefined, { strong: true })
  })
  add(`(?:(${DEADLINE}|на|с|со|в|во)\\s+)?(?:(эт|следующ|ближайш|прошл)\\p{L}*\\s+)?(${WD})(\\s+через\\s+неделю)?`, (m) => {
    const [all, prep, which, name, later] = m
    const { first, last } = line.isEdge(m.index!, m.index! + all.length)
    const before = line.text.slice(0, m.index!)
    const after = line.text.slice(m.index! + all.length)
    if (!prep && !which) {
      // Без предлога день недели стоит с краю или рядом с другой датой: «суббота баня», «баня сб 11:00», но не «купить вс для машины»
      const near = /\u0001[\s,]*$/u.test(before) || /^[\s,(–—-]*\u0001/u.test(after)
      if (!first && !last && !near && !/^\s+\d/.test(after)) return null
      if (/\d\s*$/.test(before) || /^\s+(?:обитани|разработк|программир|выполнени)/.test(after)) return null
    }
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
  add('(до|к|в)\\s+кон(?:ца|цу|це)\\s+(?:(эт|следующ)(?:его|ого|ей|ой)\\s+)?(дня|недели|месяца|года)', (m) => {
    const [unit, next] = [m[3]!, m[2] === 'следующ']
    if (!next) return exact(endOf(unit), m[1])
    if (unit[0] === 'н') return exact(addDays(endOf(unit), 7), m[1])
    if (unit[0] === 'м') return exact(addDays(addMonths(startOfMonth(today), 2), -1), m[1])
    return unit[0] === 'г' ? exact(makeDay(ty + 1, 12, 31), m[1]) : null
  })
  const monthStart = (m: number, y?: string) => makeDay(y ? +y : m < tm ? ty + 1 : ty, m, 1)
  add(`(до|к|в)\\s+кон(?:ца|цу|це)\\s+(${MONTH})(?:\\s+(\\d{4}))?`, (m) => exact(addDays(addMonths(monthStart(month(m[2]!), m[3]), 1), -1), m[1]))
  add('в\\s+последний\\s+день\\s+(?:этого\\s+)?(недели|месяца|года)', (m) => exact(endOf(m[1]!)))
  add('(?:в\\s+|под\\s+)новый\\s+год', () => exact(makeDay(ty, 12, 31)))

  const period = (horizon: Horizon, day: Day): DateValue => ({ day, horizon, deadline: false })
  add('(?:на|в|за|в\\s+течение)\\s+(?:(эт|следующ|текущ)\\p{L}*\\s+)(недел[юеи]|месяц[еа]?|год[уа]?)', (m) => {
    const n = m[1] === 'следующ' ? 1 : 0
    const u = m[2]![0]
    if (u === 'н') return period('week', addDays(startOfWeek(today), 7 * n))
    return u === 'м' ? period('month', addMonths(startOfMonth(today), n)) : period('year', makeDay(ty + n, 1, 1))
  })
  // «до февраля» — последний день января
  add(`до\\s+(${MONTH})`, (m) => {
    const { first, last } = line.isEdge(m.index!, m.index! + m[0].length)
    return first || last ? exact(addDays(monthStart(month(m[1]!)), -1), 'до') : null
  })
  add(`в\\s+(?:начале|середине)\\s+(${MONTH})(?:\\s+(\\d{4}))?`, (m) => period('month', monthStart(month(m[1]!), m[2])))
  add('в\\s+(?:начале|середине)\\s+(?:(эт|следующ)(?:его|ого|ей|ой)\\s+)?(недели|месяца|года)', (m) => {
    // Начало текущего периода обычно уже прошло, значит речь о следующем
    const [u, n] = [m[2]![0], m[1] === 'эт' || (!m[1] && m[0].includes('середине')) ? 0 : 1]
    if (u === 'н') return period('week', addDays(startOfWeek(today), 7 * n))
    return u === 'м' ? period('month', addMonths(startOfMonth(today), n)) : period('year', makeDay(ty + n, 1, 1))
  })
  add('на\\s+неделе', () => period('week', startOfWeek(addDays(today, 1))))
  add('со\\s+следующ\\p{L}*\\s+(недели|месяца|года)', (m) => {
    const u = m[1]![0]
    if (u === 'н') return period('week', addDays(startOfWeek(today), 7))
    return u === 'м' ? period('month', addMonths(startOfMonth(today), 1)) : period('year', makeDay(ty + 1, 1, 1))
  })
  add(`в\\s+течение\\s+(${MONTH})`, (m) => period('month', monthStart(month(m[1]!))))
  add(`(?:в|на|за)\\s+(${MONTH_IN}|${MONTH_NAME})(?:\\s+(\\d{4})(?:\\s*(?:году|год|года|г))?)?`, (m) => {
    const mm = month(m[1]!)
    return period('month', makeDay(m[2] ? +m[2] : mm < tm ? ty + 1 : ty, mm, 1))
  })
  add('(?:в|на)\\s+(20\\d{2})(\\s*(?:году|год|г))?', (m) => (m[2] || (+m[1]! >= ty && +m[1]! <= ty + 15) ? period('year', makeDay(+m[1]!, 1, 1)) : null))
  // «на год» 28 декабря — это уже про следующий год: берём период, в котором ещё есть время.
  add('(?:на|за|в\\s+течение)\\s+(день|дня|недел[юи]|месяца?|года?)', (m) => {
    // «обсудить план на год с Ерланом», «поехать на неделю в Алматы» — это не срок задачи
    const { first, last } = line.isEdge(m.index!, m.index! + m[0].length)
    if (!first && !last && !/^\s*:/.test(line.text.slice(m.index! + m[0].length))) return null
    if (/(?:еха|езди|лете|отпуск|аренд|снять|абонемент|подписк|уйти|купить|взять)/.test(line.text.slice(0, m.index!))) return null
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
  const alone = (m: RegExpMatchArray) => line.isEdge(m.index!, m.index! + m[0].length).last
  add(`${PRE}(минут|часа|часов)\\s+(\\d{1,3})`, (m) => (alone(m) || /^[а-я]+ (?:минут|часа)/.test(m[0]) ? ok(+m[2]! * (m[1] === 'минут' ? 1 : 60)) : null))
  add(`(минут|часа|часов)\\s+на\\s+(\\d{1,3})`, (m) => ok(+m[2]! * (m[1] === 'минут' ? 1 : 60)))
  add(`${PRE}(\\d{1,2})\\s+с\\s+половиной\\s+час(?:а|ов)`, (m) => ok(+m[1]! * 60 + 30))
  add(`${PRE}(?:(3)\\s+)?четверт[ьи]\\s+часа`, (m) => (m[1] ? 45 : 15))
  add(`(?<!\\d\\s*)${PRE}час\\s+(?:и\\s+)?(\\d{1,2})(\\s+минут[ауы]?|\\s+мин)?`, (m) => (+m[1]! >= 5 && +m[1]! < 60 && (m[2] || alone(m)) ? 60 + +m[1]! : null))
  add(`${PRE}(${NUM})\\s*(?:часа?|часов|ч)\\.?\\s*(?:и\\s+)?(\\d{1,2})\\s*(?:мин(?:ут[ауы]?)?|м)?`, (m) => ok(num(m[1]!) * 60 + +m[2]!))
  add(`${PRE}(\\d+[.,]\\d+|${NUM})\\s*(?:часа?|часов|ч)(?:\\s+с\\s+(половиной))?`, (m) => ok(num(m[1]!) * 60 + (m[2] ? 30 : 0)))
  add(`${PRE}(${NUM})\\s*(?:минут[ауы]?|мин)`, (m) => ok(num(m[1]!)))
  add(`${PRE}(?:полчаса|получаса)`, () => 30)
  add(`${PRE}(?:полтора|полутора)\\s+час(?:а|ов)`, () => 90)
  add('по\\s+часу', () => 60)
  add('(?:на\\s+|за\\s+|в\\s+течение\\s+)?(?:час(?:ик)?|часа)', (m) =>
    m[0].includes(' ') || (m[0] === 'час' && !/(?<!\p{L})в\s*$/u.test(line.text.slice(0, m.index!)) && line.isEdge(m.index!, m.index! + m[0].length).last) ? 60 : null)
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
  add('не\\s?срочно|не\\s?важно|(?:было\\s+бы\\s+|хорошо\\s+бы\\s+)?неплохо(?:\\s+бы)?|(?:было\\s+бы\\s+хорошо|хорошо\\s+бы)|(?:если|когда)\\s+будет\\s+(?:время|желание)|если\\s+получится|как-нибудь|(?:мне\\s+)?(?:очень\\s+)?(?:хочется|хочу|хотелось\\s+бы)|по\\s+желанию|когда-нибудь|если\\s+успею', 'want')
  add('(?:(?:это|очень|самое|мне)\\s+){0,2}(?:необходимо|обязательно|срочно|важно|критично|главное(?=\\s*[:,–—]))', 'must')
  add('(?<!не\\s)(?:мне\\s+)?(?:нужно|надо)(?:\\s+(?:бы|будет))?', 'need')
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
    .replace(/\([\s\u0001,;]*\u0001[\s\u0001,;]*\)/gu, ' ')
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
  const line = new Line(src, new Set((ctx.ignore ?? []).map(fold)))
  const pipe = / \|(?: |$)/u.exec(src)
  if (pipe) line.hide(0, / \|(?: |$)/u.exec(line.text)!.index)

  const place = line.find(/(?<=^|\s)@(?:«([^»]+)»|"([^"]+)"|([\p{L}\p{N}_-]+))/gu, (m) => {
    const inner = line.slice(m.index!, m.index! + m[0].length).slice(1).replace(/^[«"]|[»"]$/g, '')
    return inner.replaceAll('_', ' ')
  })[0]
  if (place) line.use('place', place)

  let areaId: string | null = null
  let newArea: string | null = null
  const tag = line.find(/(?<=^|\s)#([\p{L}][\p{L}\p{N}_-]*)/gu, (m) =>
    line.slice(m.index!, m.index! + m[0].length).slice(1).replaceAll('_', ' '))[0]
    ?? line.find(/^[^:\u0001]{2,30}:(?=\s)/gu, (m) => {
      const name = line.slice(0, m[0].length - 1).trim()
      return areas.some((a) => fold(a.name) === fold(name)) ? name : null
    })[0]
  if (tag) {
    line.use('area', tag)
    areaId = matchArea(tag.value, areas)?.id ?? null
    if (!areaId) newArea = tag.value[0]!.toUpperCase() + tag.value.slice(1)
  }

  // Кавычки и ссылки читаем дословно: «Посмотреть "Завтра"».
  line.find(/«[^»]*»|"[^"]*"|“[^”]*”|(?:https?:\/\/|www\.)\S+/gu, () => true)

  const repeats = findRepeats(line)
  const times = findTimes(line, today, nowMin)
  const dates = findDates(line, today)
  times.push(...findTimesAfterDay(line))
  const parts = findParts(line)
  const durations = findDurations(line)

  // Просьбы и важность ищем последними: «завтра обязательно купить», «завтра напомни купить»
  const command = line.find(rx(
    '(?:пожалуйста,?\\s+)?(?:напомни(?:\\s+мне)?|не\\s+забыть|не\\s+забудь(?:те)?|(?:добавь|создай|поставь|запиши|новая)\\s+(?:задач[уа]|напоминание)|запланируй|запиши|добавь)[:,]?'), (m) =>
    (line.isEdge(m.index!, m.index! + m[0].length).first ? true : null))[0]
  if (command) line.use('command', command)
  const until0 = line.find(/(?<=\u0001\s+)включительно(?=\s|$)/gu, () => true)[0]
  if (until0) line.use('command', until0)
  const important = findImportance(line)[0]
  if (important) line.use('importance', important)

  // --- повтор
  let rule: Repeat | null = null
  let part: string | undefined
  const except = repeats.find((f) => f.value.except)
  const main = repeats.find((f) => f !== except)
  if (main) {
    const { part: p, keep, except: _, ...r } = main.value
    rule = r
    part = p
    if (!keep) line.use('repeat', main)
    const extra = repeats.find((f) => f !== main && f !== except && f.value.byDay && f.value.interval === 1)
    if (extra && rule.freq === 'WEEKLY' && !rule.byDay) {
      rule.byDay = extra.value.byDay
      line.use('repeat', extra)
    }
    // «каждый день кроме воскресенья»
    if (except && rule.interval === 1 && (rule.freq === 'DAILY' || rule.byDay)) {
      rule = { freq: 'WEEKLY', interval: 1, byDay: (rule.byDay ?? [0, 1, 2, 3, 4, 5, 6]).filter((d) => !except.value.byDay!.includes(d)) }
      line.use('repeat', except)
    }
  }

  // --- дата: «купить завтра билет на пятницу» — это завтра, а не пятница
  const ordered = [...dates].sort((a, b) =>
    Number(!!b.value.strong) - Number(!!a.value.strong) ||     Number(!!a.value.bare) - Number(!!b.value.bare) || Number(!!a.value.weak) - Number(!!b.value.weak) || Number(a.value.horizon !== 'day') - Number(b.value.horizon !== 'day') || a.start - b.start)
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
  for (const d of dates) if (d !== picked && d.value.bare && (pipe || d.value.horizon === 'day')) line.use('horizon', d)
  let date: Day | null = picked?.value.day ?? null
  let horizon: Horizon = picked?.value.horizon ?? 'day'
  let deadline = !!picked?.value.deadline

  // --- время
  let start: number | null = null
  let durationMin: number | null = null
  const time = [...times].sort((a, b) => Number(!!b.value.strong) - Number(!!a.value.strong) || a.start - b.start)[0]
  const named = parts[0]
  let partDue = false
  if (named) {
    part = named.value.replace('срок ', '')
    partDue = named.value !== part
    deadline ||= partDue
    line.use('time', named)
  }
  if (time) {
    line.use('time', time)
    let t = time.value
    if (t.loose && part) t = { ...t, min: applyPart(Math.floor(t.min / 60) % 12 || 12, part) * 60 + (t.min % 60), loose: false }
    if (t.guessed && WAKE.test(line.text)) t = { ...t, min: t.min - 720, loose: false }
    start = t.min
    durationMin = t.duration ?? null
    deadline ||= !!t.deadline
    if (t.day) date = t.day
    else if (t.nextDay) date = addDays(date ?? today, 1)
    // «в 8», когда утро уже прошло, — это сегодня вечером
    else if (t.loose && !rule && (date ?? defaults.date ?? today) === today && start <= nowMin && start + 720 > nowMin && start < 720) start += 720
  } else if (part) {
    start = PARTS[part]!.at
    if (!rule && !partDue && (date ?? defaults.date ?? today) === today && nowMin >= start && nowMin < PARTS[part]!.end) {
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
