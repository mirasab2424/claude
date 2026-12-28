import type { Setting, Task, TimeLog } from '@/core/types'
import type { DaySettings, Moment } from '@/features/calendar/logic/freeTime'
import type { Occurrences } from '@/features/calendar/logic/repeats'
import type { ClockTime, IsoDate } from '@/features/calendar/logic/types'
import type { EstimateSource } from './estimate'

export type Scope = 'day' | 'week'

/** exact — человек сам указал час, а не просто заменил одно дело другим. */
export interface Pin { date: IsoDate; start: ClockTime | null; exact?: boolean }

export interface PlanInput {
  scope: Scope
  /** Для недели — любой её день. */
  date: IsoDate
  tasks: Task[]
  logs: TimeLog[]
  /** Из них берутся привычки и идеи, выбранные попробовать. */
  prefs?: readonly Setting[]
  settings: DaySettings
  now: Moment
  occurrences: Occurrences
  /** Время, которое поставил сам планировщик: ключ — autoKey(task). Такое время можно двигать, назначенное человеком — нет. */
  auto?: Record<string, ClockTime>
  /** Повторы, чьё назначенное человеком время однажды пришлось сдвинуть: в следующий раз оно возвращается. */
  home?: Record<string, { date: IsoDate; time: ClockTime }>
  /** Идущий таймер: задача уже делается. */
  running?: { taskId: string; elapsedMin: number } | null
  /** «Не сегодня»: не предлагать. */
  dropped?: ReadonlySet<string>
  /** «Оставить как есть»: не трогать и не советовать перенос. */
  kept?: ReadonlySet<string>
  /** Выбранное человеком: ключ кандидата → куда поставить. */
  pinned?: ReadonlyMap<string, Pin>
}

/** habit — лишний раз ради нормы недели; late — время прошло; own — задача этого дня; idea — без даты; goal — новый шаг к цели. */
export type Kind = 'late' | 'clash' | 'own' | 'moved' | 'overdue' | 'week' | 'habit' | 'idea' | 'goal'

export interface Candidate {
  /** id задачи; у нового шага — `id цели#номер`. */
  key: string
  task: Task
  kind: Kind
  /** Новая запись внутри цели, а не перенос самой задачи. */
  step: boolean
  duration: number
  source: EstimateSource
  score: number
  preferred: number | null
  reason: string
}

export interface PlanItem extends Candidate {
  date: IsoDate
  start: ClockTime | null
  /** Час выбрал человек: после принятия планировщик его не двигает. */
  chosen?: boolean
}

export type GiveUpAction =
  | { kind: 'move'; date: IsoDate; horizon: 'day' | 'week' }
  /** Повтор: этот раз пропустить, следующий придёт по правилу. */
  | { kind: 'skip' }
  /** Откладывали много раз: отметить, что не будем делать. */
  | { kind: 'cancel' }
  /** Готового ответа нет, решает человек. */
  | { kind: 'none' }

export interface GiveUp {
  key: string
  task: Task
  duration: number
  reason: string
  action: GiveUpAction
  /** Убрал сам человек, а не расчёт. */
  byHand: boolean
}

export interface DayRoom { date: IsoDate; free: number; planned: number }

export interface Plan {
  days: DayRoom[]
  items: PlanItem[]
  giveUp: GiveUp[]
  /** Уже стоит на своём месте и не меняется. */
  standing: { task: Task; start: ClockTime | null; duration: number }[]
  /** Кандидаты, которым сейчас нет места: из них берём замену. */
  spare: Candidate[]
}
