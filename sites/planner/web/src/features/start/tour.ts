import type { Op, useStore } from '@/core/store'
import type { Draft } from '@/core/types'
import { uuidv5 } from '@/core/uuid'
import { DAY_HOURS_KEY, readDayHours } from '@/features/calendar/dayHours'
import { DAY_PLAN_KEY, readMemory } from '@/features/plan/apply'
import { START_KEY } from './logic'

export const TOUR_KEY = 'tour'
type Store = Pick<ReturnType<typeof useStore>, 'tasks' | 'reviews' | 'setting'>
export type TourRoute = 'today' | 'calendar' | 'reviews'
export interface TourStep { name: string; route: TourRoute; title: string; text: string; /** Что нажать: подсвечено в TourHost.vue, сюда прокрутим. */ target?: string; done: (s: Store) => boolean }

const id = (n: number) => uuidv5(`tour:${n}`)
const TASKS: Draft<'tasks'>[] = [
  { title: 'Полить цветы', duration_min: 10 },
  { title: 'Ответить на письма', duration_min: 20 },
  { title: 'Прогулка', duration_min: 40, importance: 'want' },
  { title: 'Прочитать главу книги', duration_min: 30, date: null },
]
const SEEDED = new Set(TASKS.map((_, i) => id(i)))

export function practiceOps(today: string, hours: unknown): Op[] {
  const known = readDayHours(hours)
  const setting = (key: string, value: unknown): Op => ({ table: 'settings', id: uuidv5(`setting:${key}`), patch: { key, value } })
  return [
    ...TASKS.map((t, sort): Op => ({ table: 'tasks', id: id(sort), patch: { horizon: 'day', date: today, importance: 'need', sort, ...t } })),
    // До полуночи: вечером план тоже должен найти свободное время.
    setting(DAY_HOURS_KEY, { ...known, awake: { ...known.awake, end: '23:59' } }),
    setting(START_KEY, { finished_at: new Date().toISOString(), skipped: false }),
  ]
}

/** Шаг засчитывается по самим данным, поэтому годится любой способ: кнопка, клавиша или перетаскивание. */
export const TOUR: TourStep[] = [
  {
    name: 'add', route: 'today', title: 'Запишите дело',
    text: 'Нажмите плюс, напишите «английский 30 минут» и добавьте. Длительность поймётся сама.',
    done: (s) => s.tasks.some((t) => !SEEDED.has(t.id)),
  },
  {
    name: 'check', route: 'today', title: 'Отметьте сделанное',
    target: '.list li:first-child .check',
    text: 'Нажмите кружок слева от любого дела.',
    done: (s) => s.tasks.some((t) => t.status === 'done'),
  },
  {
    name: 'move', route: 'calendar', title: 'Перенесите на завтра',
    target: 'button[aria-label^="Перенести:"]',
    text: 'Нажмите стрелку справа от дела и выберите завтра. Или перетащите его на другой день.',
    done: (s) => s.tasks.some((t) => t.moved_count > 0),
  },
  {
    name: 'plan', route: 'today', title: 'Соберите день',
    target: '.plan-button',
    text: 'Нажмите «Собрать день», посмотрите, что предложено, и примите.',
    done: (s) => Object.keys(readMemory(s.setting<unknown>(DAY_PLAN_KEY, null)).auto).length > 0,
  },
  {
    name: 'close', route: 'reviews', title: 'Закройте день',
    target: '.close-card .btn.primary',
    text: 'Так заканчивают вечер: несделанное переедет на завтра. Нажмите «Закрыть день».',
    done: (s) => s.reviews.some((r) => r.period === 'day' && r.closed_at !== null),
  },
]
export const SCREEN: Record<TourRoute, string> = { today: 'Сегодня', calendar: 'Календарь', reviews: 'Итоги' }
