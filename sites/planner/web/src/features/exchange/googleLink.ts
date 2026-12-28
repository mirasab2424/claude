import type { Task } from '@/core/types'
import { addDays } from '@/features/capture/day'
import { ruleText } from './toIcs'
import { deviceZone } from './zones'

type Source = Pick<Task, 'title' | 'date' | 'start_time' | 'duration_min' | 'repeat_rule' | 'status'>

/** Ссылка, по которой Google Календарь открывает готовое событие. Работает и на телефоне, где файл загрузить нельзя. Заметки не передаём. */
export function googleLink(task: Source, place = '', zone = deviceZone()): string | null {
  if (!task.date) return null
  const compact = (s: string) => s.replace(/[-:]/g, '')
  let dates: string
  if (task.start_time) {
    const end = new Date(Date.parse(`${task.date}T${task.start_time}:00Z`) + (task.duration_min || 30) * 60_000).toISOString().slice(0, 19)
    dates = `${compact(`${task.date}T${task.start_time}:00`)}/${compact(end)}`
  } else dates = `${compact(task.date)}/${compact(addDays(task.date, 1))}`
  const q = new URLSearchParams({ action: 'TEMPLATE', text: task.title, dates, ctz: zone })
  if (place) q.set('location', place)
  const rule = task.repeat_rule && task.status === 'open' ? ruleText(task.repeat_rule, task.date, task.start_time, zone) : null
  if (rule) q.set('recur', `RRULE:${rule}`)
  return `https://calendar.google.com/calendar/render?${q}`
}
