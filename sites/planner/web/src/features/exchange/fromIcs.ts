import { addDays, dayNumber, type Day } from '@/features/capture/day'
import type { Status } from '@/core/types'
import { uuidv5 } from '@/core/uuid'
import { expand, firstOccurrence, formatRule, readRule, simplify } from './expand'
import { Clock, durationMin, fileZones, readBlocks, textOf, wallOf, type Block, type Prop } from './parse'
import { deviceZone } from './zones'

/** Дело из файла, уже в местном времени этого устройства. */
export interface IcsItem {
  /** Одинаковый при каждой загрузке того же события: поэтому повторная загрузка не создаёт дублей. */
  id: string
  title: string
  date: Day | null
  start_time: string | null
  duration_min: number | null
  remind_min: number | null
  repeat_rule: string | null
  notes: string
  place: string
  category: string
  status: Status
  past: boolean
  /** Что человеку важно знать до загрузки. */
  remarks: string[]
}
export interface IcsFile { name: string; items: IcsItem[]; cancelled: number; broken: number; unknownZones: string[] }

/** На сколько дней вперёд раскладываем повтор, который нельзя записать одним правилом. */
const AHEAD = 90
const MAX_ITEMS = 5000
const OWN = /^(series-)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})@planner$/i
const shortDay = (d: Day) => d.split('-').reverse().join('.')
const showTime = (min: number | null) => (min === null ? null : `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`)

export class NotIcs extends Error {}

export function readIcs(text: string, today: Day, zone = deviceZone()): IcsFile {
  const calendars = readBlocks(text).blocks.filter((b) => b.name === 'VCALENDAR')
  if (!calendars.length) throw new NotIcs('Это не файл календаря. Нужен файл с окончанием .ics.')
  const out: IcsFile = { name: textOf(calendars[0]!.props['X-WR-CALNAME']?.[0]), items: [], cancelled: 0, broken: 0, unknownZones: [] }

  for (const cal of calendars) {
    const clock = new Clock(fileZones(cal), zone, cal.props['X-WR-TIMEZONE']?.[0]?.value ?? null)
    const groups = new Map<string, Block[]>()
    for (const b of cal.blocks) {
      if (b.name !== 'VEVENT' && b.name !== 'VTODO') continue
      const uid = b.props.UID?.[0]?.value.trim() || `${b.props.SUMMARY?.[0]?.value ?? ''}|${b.props.DTSTART?.[0]?.value ?? ''}`
      groups.set(uid, [...(groups.get(uid) ?? []), b])
    }
    for (const [uid, blocks] of groups) {
      if (out.items.length >= MAX_ITEMS) break
      readGroup(uid, blocks, clock, today, out)
    }
    out.unknownZones.push(...clock.unknown)
  }
  out.items.sort((a, b) => `${a.date ?? '9'}${a.start_time ?? ''}`.localeCompare(`${b.date ?? '9'}${b.start_time ?? ''}`))
  return out
}

const isCancelled = (b: Block) => b.props.STATUS?.[0]?.value.trim().toUpperCase() === 'CANCELLED'

function readGroup(uid: string, blocks: Block[], clock: Clock, today: Day, out: IcsFile) {
  // Одно событие в файле бывает несколько раз: берём последнюю редакцию.
  const seq = (b: Block) => Number(b.props.SEQUENCE?.[0]?.value ?? 0)
  const latest = new Map<string, Block>()
  for (const b of blocks) {
    const key = b.props['RECURRENCE-ID']?.[0]?.value ?? ''
    const old = latest.get(key)
    if (!old || seq(b) >= seq(old)) latest.set(key, b)
  }
  const own = OWN.exec(uid)
  const id = own ? own[2]!.toLowerCase() : uuidv5(`ics:${uid}`)
  const idOf = (day: Day) => uuidv5(`ics:${uid}:${day}`)
  const master = latest.get('')
  latest.delete('')

  const add = (item: IcsItem | null) => void (item ? out.items.push(item) : out.broken++)
  const start = master && clock.read(master.props.DTSTART?.[0] ?? master.props.DUE?.[0])

  const moved: { block: Block; day: Day }[] = []
  for (const block of latest.values()) {
    const at = clock.read(block.props['RECURRENCE-ID']?.[0])
    if (!at) out.broken++
    else moved.push({ block, day: start ? clock.dayIn(at, start).day : at.day })
  }
  for (const { block, day } of moved) {
    if (isCancelled(block) || (master && isCancelled(master))) out.cancelled++
    else add(single(block, idOf(day), clock, today))
  }
  if (!master) return
  if (isCancelled(master)) return void out.cancelled++

  const base = single(master, id, clock, today)
  const ruleText = master.props.RRULE?.[0]?.value
  const extra = (master.props.RDATE ?? []).flatMap(split)
  if (!base || !start || (!ruleText && !extra.length) || base.status === 'done') return add(base)

  const rule = ruleText ? readRule(ruleText) : null
  let until: Day | null = null
  if (rule?.UNTIL) {
    const end = clock.read({ value: rule.UNTIL, params: {} })
    if (end) {
      const at = clock.dayIn(end, start)
      until = at.min !== null && start.min !== null && at.min < start.min ? addDays(at.day, -1) : at.day
    }
  }
  const skip = new Set(moved.map((m) => m.day))
  for (const p of (master.props.EXDATE ?? []).flatMap(split)) {
    const at = clock.read(p)
    if (at) skip.add(clock.dayIn(at, start).day)
  }
  // Летнее время в поясе события меняет наш час, а иногда и день: считаем от ближайшего повтора, а не от первого.
  const yesterday = addDays(today, -1)
  const next = (rule && expand(rule, start.day, addDays(today, 366 * 2), until)?.find((d) => d >= yesterday && clock.local(d, start.min, start.zone).day >= today)) || start.day
  const nextAt = clock.local(next, start.min, start.zone)
  const shift = dayNumber(nextAt.day) - dayNumber(next)
  const limit = addDays(today, AHEAD)
  const from = addDays(today, -shift)
  const simple = rule && simplify(rule, start.day, until, shift)
  /** Отдельное дело на один из дней повтора: время считаем заново, пояс события мог перейти на летнее. */
  const onDay = (day: Day, remarks: string[] = []): IcsItem => {
    const at = clock.local(day, start.min, start.zone)
    return { ...base, id: idOf(day), date: at.day, start_time: showTime(at.min), past: at.day < today, remarks }
  }
  const extraDays = extra.map((p) => clock.read(p)).filter((x) => x !== null).map((x) => clock.dayIn(x, start).day)
  for (const day of new Set(extraDays)) if (!skip.has(day) && day >= from && day !== start.day) out.items.push(onDay(day))

  if (simple) {
    const local = addDays(start.day, shift)
    // Ближайшие исключения раскладываем по дням, а сам повтор начинаем после них.
    const near = [...skip].filter((d) => d >= from && d <= limit).sort().at(-1)
    const far = [...skip].filter((d) => d > limit).sort()
    if (near) for (const day of expand(rule, start.day, near, until) ?? []) if (day >= from && !skip.has(day)) out.items.push(onDay(day))
    const begin = near ? addDays(near, shift + 1) : today
    const date = firstOccurrence(simple, local, begin > local ? begin : local)
    const remarks = far.length ? [`Повтор стоит и на пропущенные дни: ${far.slice(0, 3).map((d) => shortDay(addDays(d, shift))).join(', ')}${far.length > 3 ? ' и другие' : ''}`] : []
    if ((simple.byMonthDay ?? 0) > 28 && !rule.BYSETPOS && rule.BYMONTHDAY !== '-1') remarks.push('В коротких месяцах — в последний день')
    const turn = changeOfHour(clock, start, next, nextAt.min, until)
    if (turn) remarks.push(turn)
    if (date) add({ ...base, date, start_time: showTime(nextAt.min), repeat_rule: formatRule(simple), past: false, remarks: [...base.remarks, ...remarks] })
    else if (next < from) add({ ...base, past: true, remarks: ['Повтор уже закончился'] })
    return
  }
  const all = rule ? expand(rule, start.day, limit, until) : [start.day]
  if (!all) return add({ ...base, remarks: [...base.remarks, 'Такой повтор мы не понимаем: добавим один раз'] })
  const coming = all.filter((d) => d >= from && !skip.has(d))
  // Все ближайшие дни отменены или перенесены: переносы уже добавлены отдельно.
  if (!coming.length && all.some((d) => d >= from)) return
  if (!coming.length) return add({ ...base, past: base.past, remarks: rule ? ['Ближайших повторов нет'] : [] })
  coming.forEach((d, i) => out.items.push(onDay(d, rule && !i ? [`Сложный повтор: добавим по дням до ${shortDay(limit)}, потом загрузите файл ещё раз`] : [])))
}

/** Один повтор хранит одно время. Если пояс события переведёт часы, предупреждаем заранее. */
function changeOfHour(clock: Clock, start: Parameters<Clock['dayIn']>[1], from: Day, min: number | null, until: Day | null): string | null {
  if (min === null || !start.zone) return null
  const zone = start.zone
  const at = (n: number) => clock.local(addDays(from, n), start.min, zone)
  // Часы переводят не чаще раза в несколько недель: сначала ищем неделю, потом день в ней.
  let week = 7
  while (week <= 371 && at(week).min === min) week += 7
  for (let n = week - 6; n <= Math.min(week, 366); n++) {
    if (until && addDays(from, n) > until) return null
    const { day, min: hour } = at(n)
    if (hour !== min) return `С ${shortDay(day)} время станет ${showTime(hour)}: там переводят часы. Загрузите файл ещё раз после этого дня`
  }
  return null
}

const split = (p: Prop): Prop[] => p.value.split(',').map((value) => ({ value: value.split('/')[0]!, params: p.params }))

function single(b: Block, id: string, clock: Clock, today: Day): IcsItem | null {
  const todo = b.name === 'VTODO'
  const start = clock.read(b.props.DTSTART?.[0] ?? b.props.DUE?.[0])
  if (!start && !todo) return null
  const title = textOf(b.props.SUMMARY?.[0]).replace(/\s+/g, ' ')
  const at = start && clock.local(start.day, start.min, start.zone)
  const end = clock.read(b.props.DTEND?.[0])
  const length = durationMin(b.props.DURATION?.[0]?.value ?? '')
  const allDay = !start || start.min === null
  let minutes: number | null = null
  let lastDay = at?.day ?? null
  if (!allDay) {
    if (end?.min != null) minutes = Math.round(((end.utc !== null && start.utc !== null ? end.utc - start.utc : wallOf(end.day, end.min) - wallOf(start.day, start.min!))) / 60_000)
    else minutes = length
    if (!minutes || minutes < 0) minutes = null
    if (minutes) lastDay = addDays(at!.day, Math.floor((at!.min! + minutes - 1) / 1440))
  } else if (start) {
    // Конец события на весь день не входит в него.
    const days = end ? dayNumber(end.day) - dayNumber(start.day) : length ? Math.round(length / 1440) : 1
    if (days > 1) lastDay = addDays(start.day, days - 1)
  }
  const long = at && lastDay && lastDay > at.day && allDay
  const url = b.props.URL?.[0]?.value.trim() ?? ''
  const about = textOf(b.props.DESCRIPTION?.[0])
  const alarms = b.blocks.filter((x) => x.name === 'VALARM' && !/END/i.test(x.props.TRIGGER?.[0]?.params.RELATED ?? ''))
    .map((x) => durationMin(x.props.TRIGGER?.[0]?.value ?? '')).filter((m): m is number => m !== null && m <= 0)
  return {
    id,
    title: title || 'Без названия',
    date: at?.day ?? null,
    start_time: at ? showTime(at.min) : null,
    duration_min: minutes && Math.min(minutes, 100_000),
    remind_min: allDay || !alarms.length ? null : Math.min(-Math.max(...alarms), 100_000),
    repeat_rule: null,
    notes: [long ? `Идёт до ${shortDay(lastDay!)}` : '', about, url && !about.includes(url) ? url : ''].filter(Boolean).join('\n').slice(0, 19_000),
    place: textOf(b.props.LOCATION?.[0]).replace(/\s*\n\s*/g, ', '),
    category: textOf(b.props.CATEGORIES?.[0]).split(',')[0]!.trim(),
    status: todo && (b.props.STATUS?.[0]?.value === 'COMPLETED' || b.props.COMPLETED) ? 'done' : 'open',
    past: !!lastDay && lastDay < today,
    remarks: long ? [`Событие до ${shortDay(lastDay!)}: поставим на первый день`] : [],
  }
}

