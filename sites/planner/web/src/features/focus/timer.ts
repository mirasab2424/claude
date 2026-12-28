import type { Task, TimeLog } from '@/core/types'

/**
 * Правила таймера, общие для сайта, телефона и часов. Прошедшее время нигде не накапливается:
 * это всегда «сейчас минус started_at», поэтому перезагрузка и закрытая вкладка ничего не меняют.
 * Пауза закрывает строку time_logs, продолжение открывает новую; отдельного состояния «на паузе» нет.
 */
export const FORGOTTEN_SEC = 12 * 3600
/** Отрезок короче — случайное касание, в учёт не идёт (так же на часах). */
export const MIN_SEC = 5
const MAX_SEC = 604_800

const between = (from: string, to: string | number) =>
  Math.min(MAX_SEC, Math.max(0, Math.round(((typeof to === 'number' ? to : Date.parse(to)) - Date.parse(from)) / 1000)))

export const elapsedSec = (log: Pick<TimeLog, 'started_at'>, now: number) => between(log.started_at, now)

/** Всего по задаче: закрытые отрезки и тот, что идёт сейчас. */
export const totalSec = (logs: readonly TimeLog[], taskId: string, now: number) =>
  logs.reduce((sum, l) => (l.task_id === taskId ? sum + (l.duration_sec ?? elapsedSec(l, now)) : sum), 0)

export const isForgotten = (log: Pick<TimeLog, 'started_at'>, now: number) => elapsedSec(log, now) > FORGOTTEN_SEC

/**
 * Что закрыть после обмена данными. Два таймера сразу бывают, если оба устройства были без сети: остаётся запущенный
 * последним, прежний кончается там, где начался следующий, чтобы время не посчиталось дважды.
 * Задачу закончили на другом устройстве — таймер кончается вместе с ней. Итог одинаков на любом устройстве.
 * Больше 12 часов сами не пишем: строка остаётся открытой, сайт спросит.
 */
export function settle(logs: readonly TimeLog[], taskOf: (id: string) => Task | undefined): { id: string; duration_sec: number }[] {
  const open = logs
    .filter((l) => l.duration_sec === null && !l.deleted_at)
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at) || a.id.localeCompare(b.id))
  return open.flatMap((log, i) => {
    const task = taskOf(log.task_id)
    const ends: string[] = []
    if (open[i + 1]) ends.push(open[i + 1]!.started_at)
    if (task?.deleted_at) ends.push(task.deleted_at)
    else if (task && task.status !== 'open') ends.push(task.done_at ?? task.updated_at)
    if (!ends.length) return []
    const duration_sec = Math.min(...ends.map((e) => between(log.started_at, e)))
    return duration_sec > FORGOTTEN_SEC ? [] : [{ id: log.id, duration_sec }]
  })
}

/** Открытые строки: забытая (о ней спросим) и та, что идёт на самом деле. */
export function openRows(logs: readonly TimeLog[], now: number) {
  const open = logs.filter((l) => l.duration_sec === null && !l.deleted_at).sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
  return { forgotten: open.find((l) => isForgotten(l, now)) ?? null, running: open.find((l) => !isForgotten(l, now)) ?? null }
}

/** «4:05», от часа — «1:04:05». */
export function clock(sec: number): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const h = Math.floor(sec / 3600)
  const m = Math.floor(sec / 60) % 60
  return h ? `${h}:${pad(m)}:${pad(sec % 60)}` : `${m}:${pad(sec % 60)}`
}
