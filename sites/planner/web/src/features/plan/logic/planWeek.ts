import { addDays, daysOf, periodOf, toMinutes } from '@/features/calendar/logic/dates'
import { withRepeats } from '@/features/calendar/logic/repeats'
import type { CalendarTask, IsoDate } from '@/features/calendar/logic/types'
import { Candidates, isAuto } from './candidates'
import { History } from './estimate'
import { giveUps, nextWeek, type Refused } from './giveUp'
import { byScore } from './planDay'
import { block, largest, openSlots, roomLeft, tailsOn, type Fixed } from './room'
import type { Candidate, GiveUp, Plan, PlanInput } from './types'

/** Необязательного на неделю: не больше двух дел в день и пяти всего. */
const EXTRA_PER_DAY = 2
const EXTRA_PER_WEEK = 5
const SPARE_SHARE = 0.25
/** Во сколько минут оцениваем однообразие: второй спорт за день лучше отдать другому дню. */
const SAME_AREA_COST = 90

interface Day {
  date: IsoDate
  free: number
  left: number
  /** Самое длинное окно дня. */
  window: number
  fixed: Fixed[]
  areas: string[]
  roots: Set<string>
  extras: number
}

/** Неделя: только дни. Часы подбираются утром того дня, когда уже видно, как он складывается. */
export function planWeek(input: PlanInput): Plan {
  const { now, settings, auto, dropped = new Set(), kept = new Set(), pinned = new Map() } = input
  const history = new History(input.tasks, input.logs)
  const candidates = new Candidates(input, history)
  const week = periodOf('week', input.date)
  const plan: Plan = { days: [], items: [], giveUp: [], standing: [], spare: [] }
  const dates = daysOf(week).filter(date => date >= now.date)
  if (!dates.length) return plan

  const all: CalendarTask[] = withRepeats(input.tasks, { ...week, from: addDays(week.from, -7) }, now.date, input.occurrences)
  const days: Day[] = dates.map(date => {
    const fixed: Fixed[] = all
      .filter(task => task.horizon === 'day' && task.status === 'open' && task.date === date)
      .map(task => ({
        task,
        duration: Math.max(15, history.estimate(task).minutes - Math.floor(history.spentOn(task.id))),
        // Своё время планировщика — не обязательство, окно оно не режет.
        start: task.start_time && !isAuto(task, auto) ? toMinutes(task.start_time) : null,
      }))
    fixed.push(...tailsOn(date, all, now))
    return { date, free: 0, left: 0, window: 0, fixed, areas: fixed.flatMap(item => item.task.area_id ?? []), roots: new Set<string>(), extras: 0 }
  })
  const measure = (day: Day) => {
    Object.assign(day, roomLeft(day.date, day.fixed, settings, now))
    let slots = openSlots(day.date, settings, now)
    for (const item of day.fixed) if (item.start !== null) slots = block(slots, item.start, item.duration)
    day.window = largest(slots)
  }
  days.forEach(measure)

  // 1. Перегруженные дни отдают то, что легче отдать: без времени и менее важное.
  const moved: Candidate[] = []
  for (const day of days) {
    const movable = day.fixed
      .filter(item => !item.tail && !item.task.repeat_rule && !kept.has(item.task.id) && !dropped.has(item.task.id))
      .map(item => ({ item, made: candidates.make(item.task, 'moved', day.date, { duration: item.duration }) }))
      .sort((a, b) => Number(a.item.start !== null) - Number(b.item.start !== null) || a.made.score - b.made.score)
    for (const { item, made } of movable) {
      if (day.left >= 0) break
      // Назначенное на час и необходимое сами не трогаем.
      if (item.start !== null && item.task.importance === 'must') continue
      day.fixed = day.fixed.filter(one => one !== item)
      measure(day)
      moved.push({ ...made, reason: 'В свой день не помещается' })
    }
  }

  // 2. Остальные кандидаты.
  const first = days[0]!.date
  const late = first === now.date ? candidates.overdue(first).filter(item => !kept.has(item.key)) : []
  const known = [...moved, ...late, ...candidates.week(first), ...candidates.habits(first), ...candidates.ideas(first)]
  const queue = [...known, ...candidates.goals(first, known)]
    .filter(item => pinned.has(item.key) || !dropped.has(item.key))
    .sort((a, b) => Number(pinned.has(b.key)) - Number(pinned.has(a.key)) || byScore(a, b))

  const refused: Refused[] = []
  const weekly: GiveUp[] = []
  let extras = 0
  for (const item of queue) {
    const extra = (item.kind === 'habit' || item.kind === 'idea' || item.kind === 'goal') && !pinned.has(item.key)
    const pin = pinned.get(item.key)
    const fits = days.filter(day =>
      day.left >= item.duration && day.window >= item.duration
      // Раз ради нормы имеет смысл только раньше очередного.
      && !(item.kind === 'habit' && (day.date >= item.task.date! || (day.date === now.date && candidates.personal.habits.get(item.task.id)!.doneToday)))
      && !(item.kind === 'moved' && day.date === item.task.date)
      && !(item.step && day.roots.has(item.task.id))
      && !(extra && (extras >= EXTRA_PER_WEEK || day.extras >= EXTRA_PER_DAY || day.left - item.duration < day.free * SPARE_SHARE)))
    // Долги — в ближайший день, остальное — в самый свободный и не похожий.
    const value = (day: Day) => day.left - (item.task.area_id && day.areas.includes(item.task.area_id) ? SAME_AREA_COST : 0)
    const best = fits.find(day => day.date === pin?.date)
      ?? (item.kind === 'overdue' ? fits[0] : fits.reduce<Day | undefined>((top, day) => (!top || value(day) > value(top) ? day : top), undefined))
    if (!best) {
      if (extra) plan.spare.push(item)
      else if (item.kind === 'week' && item.step) {
        weekly.push({ key: item.key, task: item.task, duration: item.duration, reason: 'Для этой части нет времени', action: { kind: 'none' }, byHand: false })
      } else if (item.kind === 'week') {
        weekly.push({ key: item.key, task: item.task, duration: item.duration, reason: 'На этой неделе нет места', action: nextWeek(input.date), byHand: false })
      } else refused.push({ task: item.task, duration: item.duration, reason: item.kind === 'moved' ? item.reason : 'На этой неделе нет места', byHand: false })
      continue
    }
    best.left -= item.duration
    best.window = Math.min(best.window, best.left)
    if (item.task.area_id) best.areas.push(item.task.area_id)
    if (item.step) best.roots.add(item.task.id)
    if (extra) {
      extras++
      best.extras++
    }
    plan.items.push({ ...item, date: best.date, start: null })
  }

  plan.items.sort((a, b) => a.date.localeCompare(b.date) || byScore(a, b))
  plan.standing = days.flatMap(day => day.fixed.filter(item => !item.tail).map(item => ({ task: item.task, start: item.task.start_time, duration: item.duration })))
  plan.days = days.map(({ date, free, left }) => ({ date, free, planned: free - left }))
  plan.giveUp = [...giveUps(input, history, refused, week.to, plan.items), ...weekly]
  return plan
}
