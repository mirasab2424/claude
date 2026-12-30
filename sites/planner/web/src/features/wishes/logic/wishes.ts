import { addDays, localDay, periodEnd, periodStart } from '@/core/dates'
import type { Op } from '@/core/store'
import type { Draft, Setting, Task } from '@/core/types'
import { uuidv4, uuidv5 } from '@/core/uuid'
import { guessArea } from '@/features/capture/areas'
import type { AreaRef } from '@/features/capture/parse'

/**
 * «Хочу попробовать». Идея — запись settings с ключом `wish:<uuid>`: у неё нет даты, и среди задач она не мешает.
 * Первый шаг — обычная задача на день, поэтому он сам попадает в календарь, на карту и в итоги.
 */
/** been — место из идеи отметили на карте без запланированного шага. */
export type Answer = 'habit' | 'goal' | 'no' | 'been'

export interface WishValue {
  title: string
  note: string
  area_id: string | null
  /** День, когда идею записали. */
  added: string
  /** Последний первый шаг. */
  task_id: string | null
  answer: Answer | null
  /** Место впереди очереди: чем меньше, тем раньше. null — по порядку записи. */
  rank: number | null
  /** Где хочется побывать; первый шаг получает это место. */
  place_id: string | null
}
export interface Wish extends WishValue {
  /** Ключ в settings. */
  key: string
  is_test: boolean
}

/** idea — ждёт; planned — первый шаг в календаре; ask — попробовано, ждём ответа; closed — ответ дан. */
export type WishState = 'idea' | 'planned' | 'ask' | 'closed'

const PREFIX = 'wish:'
const text = (v: unknown) => (typeof v === 'string' ? v : '')

/** Идеи из настроек, новые сверху. Испорченные записи пропускаем. */
export function readWishes(settings: readonly Setting[]): Wish[] {
  return settings
    .filter((s) => s.key.startsWith(PREFIX))
    .map((s) => {
      const v = (s.value ?? {}) as Partial<WishValue>
      return {
        key: s.key, is_test: s.is_test, at: s.created_at,
        title: text(v.title), note: text(v.note), area_id: text(v.area_id) || null, added: text(v.added),
        task_id: text(v.task_id) || null, place_id: text(v.place_id) || null, answer: (['habit', 'goal', 'no', 'been'] as const).find((a) => a === v.answer) ?? null,
        rank: typeof v.rank === 'number' && Number.isFinite(v.rank) ? v.rank : null,
      }
    })
    .filter((w) => w.title)
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ at: _, ...w }) => w)
}

/** Состояние не хранится, а следует из задачи: отметили её с часов — вопрос появится и здесь. */
export function wishState(wish: Wish, task: Task | undefined): WishState {
  if (wish.answer) return 'closed'
  if (!task || task.deleted_at || task.status === 'skipped') return 'idea'
  return task.status === 'done' ? 'ask' : 'planned'
}

export function wishOp({ key, is_test, ...value }: Wish, patch: Partial<WishValue> = {}): Op {
  return { table: 'settings', id: uuidv5(`setting:${key}`), patch: { key, is_test, value: { ...value, ...patch }, deleted_at: null } }
}

export const newWish = (title: string, area_id: string | null, today: string): Wish => ({
  key: PREFIX + uuidv4(), is_test: false, title: title.trim(), note: '', area_id, added: today, task_id: null, answer: null, place_id: null, rank: null,
})

/**
 * Очередь идей: сначала поставленные вперёд, дальше кто раньше записан. Новая идея встаёт в конец
 * и не отодвигает то, что ждёт давно.
 */
export function queueOf<T extends Wish>(ideas: readonly T[]): T[] {
  // readWishes отдаёт новые сверху: переворот даёт порядок записи и внутри одного дня
  return [...ideas].reverse().sort((a, b) =>
    (a.rank ?? Infinity) === (b.rank ?? Infinity) ? a.added.localeCompare(b.added) : (a.rank ?? Infinity) - (b.rank ?? Infinity))
}

/** Поставить идею первой. */
export const firstOp = (wish: Wish, ideas: readonly Wish[]): Op => wishOp(wish, { rank: Math.min(0, ...ideas.map((w) => w.rank ?? 0)) - 1 })

/**
 * С какой недели свободно место для следующей идеи (понедельник). На неделе пробуем одну: если она уже выбрана
 * или попробована, очередь идёт со следующей.
 */
export function queueStart(wishes: readonly Wish[], getTask: (id: string | null) => Task | undefined, today: string): string {
  const week = periodStart('week', today)
  const taken = wishes.flatMap((w) => {
    const task = getTask(w.task_id)
    if (!task || task.deleted_at || task.status === 'skipped') return []
    const day = task.status === 'done' ? task.done_at && localDay(task.done_at) : task.date
    if (!day) return []
    const at = periodStart('week', day)
    // Просроченный первый шаг всё ещё ждёт, значит занимает эту неделю
    return at >= week ? [at] : task.status === 'open' && !w.answer ? [week] : []
  }).sort()
  return taken.length ? addDays(taken.at(-1)!, 7) : week
}

/** Идея, до которой очередь дошла на этой неделе. Уже выбрана или попробована другая — ничего не предлагаем. */
export function ideaForNow(settings: readonly Setting[], getTask: (id: string | null) => Task | undefined, today: string): Wish | null {
  const wishes = readWishes(settings)
  if (queueStart(wishes, getTask, today) > today) return null
  return queueOf(wishes.filter((w) => wishState(w, getTask(w.task_id)) === 'idea'))[0] ?? null
}

/** «Хочу попробовать сёрфинг» → «Сёрфинг»: список и так называется «Хочу попробовать». */
export function ideaTitle(line: string): string {
  const plain = line.trim().replace(/^(?:[-*•–—]|\d+[.)])\s+/, '').replace(/^\[[ xх]?\]\s*/i, '').replace(/\s+/g, ' ').trim()
  const rest = plain.replace(/^(?:(?:я\s+)?хочу\s+|хочется\s+)?попробовать\s*:?\s+/i, '')
  return (rest[0]?.toUpperCase() ?? '') + rest.slice(1, 300)
}

/** Одна строка — одна идея, поэтому можно вставить сразу весь список. Уже записанное не повторяется. */
export function ideaOps(text: string, have: Wish[], areas: AreaRef[], today: string, extra: Partial<Pick<WishValue, 'note' | 'area_id'>> = {}): Op[] {
  const known = new Set(have.filter((w) => !w.answer).map((w) => w.title.toLowerCase()))
  return text.split('\n').flatMap((line) => {
    const title = ideaTitle(line)
    if (!title || known.has(title.toLowerCase())) return []
    known.add(title.toLowerCase())
    return [wishOp(newWish(title, extra.area_id ?? guessArea(title, areas)?.id ?? null, today), { note: extra.note ?? '' })]
  })
}

export interface Step { title: string; date: string; start_time: string | null; duration_min: number }

/**
 * Ставит первый шаг в календарь. На неделе пробуем что-то одно: другие несделанные первые шаги убираются,
 * а их идеи сами возвращаются в список.
 */
export function planOps(wish: Wish, step: Step, others: Wish[], getTask: (id: string | null) => Task | undefined): Op[] {
  const at = new Date().toISOString()
  const ops: Op[] = others
    .filter((w) => w.key !== wish.key && wishState(w, getTask(w.task_id)) === 'planned')
    .map((w) => ({ table: 'tasks', id: w.task_id!, patch: { deleted_at: at } }))
  const current = getTask(wish.task_id)
  // Перенос того же шага меняет запись, а не создаёт вторую
  const same = wishState(wish, current) === 'planned'
  const id = same ? current!.id : uuidv4()
  const patch: Draft<'tasks'> = same
    ? { ...step, ...(wish.place_id ? { place_id: wish.place_id } : {}) }
    : { ...step, importance: 'want', horizon: 'day', area_id: wish.area_id, notes: wish.note, place_id: wish.place_id, is_test: wish.is_test }
  ops.push({ table: 'tasks', id, patch }, wishOp(wish, { task_id: id }))
  return ops
}

/** Дни, куда можно поставить первый шаг: остаток недели, а если он короткий — и следующая неделя. */
export function stepDays(today: string): string[] {
  const end = periodEnd('week', today)
  const last = addDays(today, 3) > end ? addDays(end, 7) : end
  const days: string[] = []
  for (let d = today; d <= last; d = addDays(d, 1)) days.push(d)
  return days.slice(0, 7)
}

/** Цель на месяц. В последние десять дней месяца — уже на следующий, чтобы на неё было время. */
export function goalMonth(today: string): string {
  const end = periodEnd('month', today)
  return addDays(today, 10) > end ? addDays(end, 1) : periodStart('month', today)
}

export function goalOps(wish: Wish, step: Task, today: string): { ops: Op[]; id: string } {
  const id = uuidv4()
  return {
    id,
    ops: [
      { table: 'tasks', id, patch: { title: wish.title, horizon: 'month', date: goalMonth(today), importance: 'want', area_id: step.area_id, notes: wish.note, is_test: wish.is_test } },
      // Сделанная проба становится первым выполненным шагом цели
      { table: 'tasks', id: step.id, patch: { parent_id: id } },
      wishOp(wish, { answer: 'goal' }),
    ],
  }
}
