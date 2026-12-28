import { addDays, periodEnd, periodStart } from '@/core/dates'
import { fromKey, monthGenitive, type Horizon, type TaskView } from '@/ui'

const LEVEL: Record<Horizon, number> = { year: 0, month: 1, week: 2, day: 3 }

/** Дописывает заметку новой строкой с отметкой времени, старое не трогает. */
export function appendNote(notes: string, text: string, time: string): string {
  const line = `${time} ${text.trim()}`
  return notes.trim() ? `${notes.trimEnd()}\n${line}` : line
}

/** Цели, к которым можно привязать задачу: горизонт строго крупнее, поэтому цикл невозможен. */
export function parentOptions(tasks: readonly TaskView[], task: TaskView): TaskView[] {
  return tasks
    .filter((t) => LEVEL[t.horizon] < LEVEL[task.horizon] && (t.status === 'open' || t.id === task.parent_id))
    .sort((a, b) => LEVEL[b.horizon] - LEVEL[a.horizon] || a.title.localeCompare(b.title, 'ru'))
}

/** Подпись периода цели: «28 декабря – 3 января», «январь 2027», «2027». */
export function periodLabel(horizon: Horizon, day: string): string {
  if (horizon === 'year') return day.slice(0, 4)
  if (horizon === 'month') return fromKey(day).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '')
  const [a, b] = [periodStart(horizon, day), periodEnd(horizon, day)]
  const text = (d: string) => `${fromKey(d).getDate()} ${monthGenitive(d)}`
  return horizon === 'day' ? text(a) : `${a.slice(0, 7) === b.slice(0, 7) ? fromKey(a).getDate() : text(a)} – ${text(b)}`
}

/** Текущий и следующий период, а также уже выбранный, если он другой. */
export function periodChoices(horizon: Horizon, date: string | null, today: string): { value: string | null; label: string }[] {
  const current = periodStart(horizon, today)
  const days = [current, addDays(periodEnd(horizon, today), 1)]
  const own = date && periodStart(horizon, date)
  if (own && !days.includes(own)) days.unshift(own)
  return [...days.map((d) => ({ value: d as string | null, label: periodLabel(horizon, d) })), { value: null, label: 'Без срока' }]
}
