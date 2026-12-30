import type { Task } from '@/core/types'
import { addDays, periodOf, toMinutes } from '@/features/calendar/logic/dates'
import { withRepeats } from '@/features/calendar/logic/repeats'
import type { CalendarTask } from '@/features/calendar/logic/types'
import { Candidates, isAuto, RANK } from './candidates'
import { History } from './estimate'
import { giveUps } from './giveUp'
import { block, clock, endOf, fitAt, openSlots, roomLeft, tailsOn, type Fixed } from './room'
import type { Candidate, Plan, PlanInput } from './types'

/** Дела, которых на этот день никто не обещал, — в меру: иначе план невыполним и его бросают. */
export const EXTRA_COUNT = 4
export const EXTRA_MIN = 180
/** Доля свободного времени, которую не занимаем необязательным: день редко идёт по плану. */
const SPARE_SHARE = 0.25

const isExtra = (item: Candidate) => item.kind === 'week' || item.kind === 'habit' || item.kind === 'idea' || item.kind === 'goal'
export const byScore = (a: Candidate, b: Candidate) => b.score - a.score || a.task.sort - b.task.sort || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

interface Layout { placed: Map<string, number>; out: Candidate[]; left: number }

export function planDay(input: PlanInput): Plan {
  const { date, now, settings, auto, running, dropped = new Set(), kept = new Set(), pinned = new Map() } = input
  const history = new History(input.tasks, input.logs)
  const candidates = new Candidates(input, history)
  const plan: Plan = { days: [], items: [], giveUp: [], standing: [], spare: [] }
  if (date < now.date) return plan
  const isToday = date === now.date

  const all: CalendarTask[] = withRepeats(input.tasks, { ...periodOf('day', date), from: addDays(date, -7) }, now.date, input.occurrences)
  const mine = all.filter(task => task.horizon === 'day' && task.status === 'open' && task.date === date)

  // 1. Что стоит на месте, а что планировщик вправе двигать.
  let fixed: Fixed[] = []
  const flexible: Candidate[] = []
  const active = isToday && running ? input.tasks.find(task => task.id === running.taskId && task.status === 'open') : undefined
  if (active) {
    const rest = Math.max(15, history.estimate(active).minutes - Math.floor(history.spentOn(active.id)) - running!.elapsedMin)
    fixed.push({ task: active, start: now.minutes, duration: rest })
  }
  for (const task of mine) {
    if (task.id === active?.id) continue
    const duration = Math.max(15, history.estimate(task).minutes - Math.floor(history.spentOn(task.id)))
    const start = task.start_time ? toMinutes(task.start_time) : null
    const end = start === null ? null : endOf(task, duration)
    // Будущий день повтора — ещё не запись: место занимает, но менять нечего.
    if (task.repeat_of || kept.has(task.id)) fixed.push({ task, duration, start: isToday && start !== null && start < now.minutes ? null : start })
    else if (dropped.has(task.id)) flexible.push(candidates.make(task, 'own', date))
    else if (isToday && end !== null && end <= now.minutes) flexible.push(candidates.make(task, 'late', date, { preferred: null }))
    else if (isToday && start !== null && start <= now.minutes) fixed.push({ task, start: now.minutes, duration: end! - now.minutes })
    else if (start !== null && !isAuto(task, auto)) fixed.push({ task, start, duration })
    else flexible.push(candidates.make(task, 'own', date))
  }

  fixed.push(...tailsOn(date, all, now).filter(one => one.task.id !== active?.id))

  // Два назначенных дела на одно время: менее важное ищет себе другое место.
  fixed.sort((a, b) => Number(!!b.tail) - Number(!!a.tail) || Number(!!b.task.repeat_of || b.start === now.minutes) - Number(!!a.task.repeat_of || a.start === now.minutes)
    || RANK[a.task.importance] - RANK[b.task.importance] || (a.start ?? 0) - (b.start ?? 0))
  const calm: Fixed[] = []
  for (const item of fixed) {
    const other = item.start === null || item.tail || item.task.repeat_of || kept.has(item.task.id)
      ? undefined
      : calm.find(one => one.start !== null && one.start < item.start! + item.duration && item.start! < one.start + one.duration)
    if (other) flexible.push(candidates.make(item.task, 'clash', date, { preferred: item.start, reason: `Пересекается с «${other.task.title}»` }))
    else calm.push(item)
  }
  fixed = calm

  // 2. Чем можно дополнить день.
  if (isToday) flexible.push(...candidates.overdue(date).filter(item => item.key !== active?.id && !kept.has(item.key)))
  const extras = [...candidates.week(date), ...candidates.habits(date), ...candidates.ideas(date)].filter(item => item.task.id !== active?.id)
  // День выбран другой задаче: из недели выпадает то, что человек уже отложил.
  const pool = [...flexible, ...extras, ...candidates.goals(date, [...flexible, ...extras])]
    .filter(item => !(isExtra(item) && dropped.has(item.key) && !pinned.has(item.key)))
    .sort((a, b) => Number(pinned.has(b.key)) - Number(pinned.has(a.key)) || byScore(a, b))
  const byHand = pool.filter(item => dropped.has(item.key) && !pinned.has(item.key))
  const queue = pool.filter(item => !byHand.includes(item))

  // 3. Раскладываем: сначала важное, каждое — в подходящее окно.
  const layIn = (order: Candidate[], stay: Fixed[]): Layout => {
    let { free, left } = roomLeft(date, stay, settings, now)
    let slots = openSlots(date, settings, now)
    for (const item of stay) if (item.start !== null) slots = block(slots, item.start, item.duration)
    const placed = new Map<string, number>()
    const out: Candidate[] = []
    let extraCount = 0
    let extraMin = 0
    // Две части одного дела в один день не ставим.
    const steps = new Set<string>()
    for (const item of order) {
      const pin = pinned.get(item.key)
      const extra = isExtra(item) && !pin
      const tooMuch = extra && (extraCount >= EXTRA_COUNT || extraMin + item.duration > EXTRA_MIN || left - item.duration < free * SPARE_SHARE)
      const start = tooMuch || item.duration > left || (item.step && steps.has(item.task.id))
        ? null
        : fitAt(slots, item.duration, pin?.start ? toMinutes(pin.start) : item.preferred)
      if (start === null) {
        out.push(item)
        continue
      }
      placed.set(item.key, start)
      slots = block(slots, start, item.duration)
      left -= item.duration
      if (item.step) steps.add(item.task.id)
      if (extra) {
        extraCount++
        extraMin += item.duration
      }
    }
    return { placed, out, left }
  }
  // Уже принятое держится за своё время, пока из-за этого не страдает более важное.
  const wanted = queue.filter(item => pinned.has(item.key))
  const settled = queue.filter(item => !pinned.has(item.key) && item.kind === 'own' && isAuto(item.task, auto))
  const steady = settled.length ? [...wanted, ...settled, ...queue.filter(item => !settled.includes(item) && !wanted.includes(item))] : null
  const loss = (one: Layout) => one.out.reduce((sum, item) => sum + (isExtra(item) ? 0 : item.score), 0)
  const lay = (stay: Fixed[]): Layout => {
    const fresh = layIn(queue, stay)
    const calmer = steady && layIn(steady, stay)
    return calmer && loss(calmer) <= loss(fresh) ? calmer : fresh
  }

  // 4. Важному не хватило места: смотрим, какое назначенное, но менее важное дело уступит.
  let layout = lay(fixed)
  const weight = (one: Fixed) => candidates.make(one.task, 'own', date).score
  const released: { item: Fixed; reason: string }[] = []
  const release = (blocked: (one: Layout) => boolean, below: number, reason: string) => {
    if (!blocked(layout)) return
    const weak = fixed
      .filter(one => !one.tail && !one.task.repeat_of && !kept.has(one.task.id) && one.start !== null && one.start > now.minutes * Number(isToday) && RANK[one.task.importance] > below)
      .sort((a, b) => RANK[b.task.importance] - RANK[a.task.importance] || weight(a) - weight(b) || a.duration - b.duration)
    const gone: Fixed[] = []
    for (const one of weak) {
      gone.push(one)
      if (!blocked(lay(fixed.filter(item => !gone.includes(item))))) break
    }
    // Возвращаем тех, без чьей жертвы можно обойтись.
    for (const one of [...gone]) {
      const fewer = gone.filter(item => item !== one)
      if (!blocked(lay(fixed.filter(item => !fewer.includes(item))))) gone.splice(gone.indexOf(one), 1)
    }
    const rest = fixed.filter(item => !gone.includes(item))
    if (!gone.length || blocked(lay(rest))) return
    fixed = rest
    layout = lay(fixed)
    released.push(...gone.map(item => ({ item, reason })))
  }
  release(one => one.left < 0, RANK.must, 'На день назначено больше, чем есть времени')
  for (const item of queue.filter(one => !isExtra(one) && one.task.importance !== 'want')) {
    release(one => !one.placed.has(item.key), RANK[item.task.importance], `Уступает место «${item.task.title}»`)
  }

  // 5. Итог. То, что осталось на своём времени, изменением не считаем.
  const { free } = roomLeft(date, [], settings, now)
  plan.standing = fixed.map(one => ({ task: one.task, start: one.task.start_time, duration: one.duration }))
  for (const item of queue) {
    const start = layout.placed.get(item.key)
    if (start === undefined) continue
    const time = clock(start)
    if (item.kind === 'own' && item.task.start_time === time) plan.standing.push({ task: item.task, start: time, duration: item.duration })
    else {
      const usual = item.kind !== 'late' && item.kind !== 'clash' && !isAuto(item.task, auto) && item.preferred === start
      const shifted = item.kind === 'own' && isAuto(item.task, auto)
      const back = shifted && candidates.home(item.task, date) === time
      const pin = pinned.get(item.key)
      const chosen = !!pin?.exact && pin.start === time
      plan.items.push({ ...item, date, start: time, ...(chosen ? { chosen } : {}), reason: chosen ? 'Время выбрали вы' : pin?.exact ? `В ${pin.start} не помещается, это ближайшее время` : back ? 'Возвращается на обычное время' : shifted ? `Сдвинулось с ${item.task.start_time}` : usual ? `${item.reason}, в привычное время` : item.reason })
    }
  }
  plan.standing.sort((a, b) => (a.start ?? '99').localeCompare(b.start ?? '99'))
  plan.items.sort((a, b) => a.start!.localeCompare(b.start!))
  plan.days = [{ date, free, planned: free - layout.left }]
  plan.spare = layout.out.filter(isExtra)
  plan.giveUp = giveUps(input, history, [
    ...byHand.map(item => ({ task: item.task as Task, duration: item.duration, reason: 'Не сегодня', byHand: true })),
    ...released.map(({ item, reason }) => ({ task: item.task as Task, duration: item.duration, reason, byHand: false })),
    ...layout.out.filter(item => !isExtra(item)).map(item => ({ task: item.task, duration: item.duration, reason: why(item, layout), byHand: false })),
  ], date, plan.items)
  return plan
}

function why(item: Candidate, layout: Layout): string {
  if (item.duration > layout.left) return layout.left <= 0 ? 'Свободного времени не осталось' : `Нужно ${item.duration} мин, а свободно ${layout.left}`
  return 'Нет свободного окна такой длины'
}
