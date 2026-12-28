import type { Task, TimeLog } from '@/core/types'
import { minutesOf, toMinutes } from '@/features/calendar/logic/dates'
import { plain } from '@/features/capture/save'

/** Откуда взялась длительность: из прошлых замеров, из плана задачи, из похожих дел или наугад. */
export type EstimateSource = 'fact' | 'plan' | 'similar' | 'guess'
export interface Estimate { minutes: number; source: EstimateSource }

export const GUESS_MIN = 30
/** Поправка по типу задачи: сколько дел с планом и замером нужно, чтобы ей верить. */
const ENOUGH = 3

const nameOf = plain
const round5 = (minutes: number) => Math.max(5, Math.round(minutes / 5) * 5)
const push = <K, V>(map: Map<K, V[]>, key: K, value: V) => void map.set(key, [...(map.get(key) ?? []), value])

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/** Что известно из уже сделанного: сколько занимало и в какое время делалось. */
export class History {
  private readonly spent = new Map<string, number>()
  private readonly facts = new Map<string, number[]>()
  private readonly starts = new Map<string, number[]>()
  private readonly plans = new Map<string, number[]>()
  private readonly ratios = new Map<string, number[]>()

  constructor(tasks: readonly Task[], logs: readonly TimeLog[]) {
    const began = new Map<string, number>()
    for (const log of logs) {
      if (log.duration_sec === null) continue
      this.spent.set(log.task_id, (this.spent.get(log.task_id) ?? 0) + log.duration_sec / 60)
      if (!began.has(log.task_id)) began.set(log.task_id, minutesOf(new Date(log.started_at)))
    }
    const done = tasks
      .filter(task => task.status === 'done' && task.horizon === 'day')
      .sort((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? ''))
    for (const task of done) {
      const name = nameOf(task.title)
      const fact = this.spent.get(task.id)
      if (fact) push(this.facts, name, fact)
      const start = task.start_time ? toMinutes(task.start_time) : began.get(task.id)
      if (start !== undefined) push(this.starts, name, start)
      if (!task.area_id) continue
      if (fact || task.duration_min) push(this.plans, task.area_id, fact || task.duration_min!)
      if (fact && task.duration_min) push(this.ratios, task.area_id, fact / task.duration_min)
    }
  }

  /** Сколько времени уже записано на саму задачу. */
  spentOn = (id: string) => this.spent.get(id) ?? 0

  /** Последние замеры важнее плана: план часто оптимистичен. Одному замеру против плана не верим. */
  estimate(task: Pick<Task, 'title' | 'area_id' | 'duration_min'>): Estimate {
    const facts = (this.facts.get(nameOf(task.title)) ?? []).slice(0, 5)
    const plan = task.duration_min || null
    if (facts.length >= (plan ? 2 : 1)) return { minutes: round5(median(facts)), source: 'fact' }
    if (plan) {
      const ratios = task.area_id ? this.ratios.get(task.area_id) ?? [] : []
      const factor = ratios.length >= ENOUGH ? Math.min(1.8, Math.max(0.7, median(ratios))) : 1
      // Небольшое расхождение не повод спорить с человеком.
      return Math.abs(factor - 1) < 0.15 ? { minutes: plan, source: 'plan' } : { minutes: round5(plan * factor), source: 'similar' }
    }
    const similar = task.area_id ? this.plans.get(task.area_id) ?? [] : []
    return similar.length >= ENOUGH ? { minutes: round5(median(similar)), source: 'similar' } : { minutes: GUESS_MIN, source: 'guess' }
  }

  /** Привычное время начала; null — делалось меньше двух раз или в очень разное время. */
  usualStart(title: string): number | null {
    const starts = (this.starts.get(nameOf(title)) ?? []).slice(0, 7)
    if (starts.length < 2) return null
    const middle = median(starts)
    return median(starts.map(start => Math.abs(start - middle))) <= 90 ? Math.round(middle / 15) * 15 : null
  }
}
