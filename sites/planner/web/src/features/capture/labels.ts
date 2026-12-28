import { formatDuration, IMPORTANCE, relativeDay } from '@/ui'
import type { Day } from './day'
import type { ParsedTask, TokenKind } from './parse'
import { describeRepeat } from './repeat'

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']

/** «Завтра», «Неделя с 4 января», «Январь 2027», «2027 год». */
export function whenLabel(t: Pick<ParsedTask, 'date' | 'horizon'>, today: Day): string {
  if (!t.date) return t.horizon === 'day' ? 'Без даты' : { week: 'На неделю', month: 'На месяц', year: 'На год' }[t.horizon]
  const [y, m] = t.date.split('-')
  if (t.horizon === 'year') return `${y} год`
  if (t.horizon === 'month') return `${MONTHS[+m! - 1]![0]!.toUpperCase()}${MONTHS[+m! - 1]!.slice(1)} ${y}`
  if (t.horizon === 'week') return `Неделя с ${relativeDay(t.date, '0000-01-01').replace(/^.*?, /, '').replace(/ \d{4}$/, '')}`
  return relativeDay(t.date, today)
}

/** Что именно понято из слов: подпись под полем. */
export function tokenLabel(kind: TokenKind, t: ParsedTask, today: Day): string {
  switch (kind) {
    case 'date': case 'horizon': return (t.deadline ? 'Срок: ' : '') + whenLabel(t, today)
    case 'time': return t.startTime ?? ''
    case 'duration': return t.durationMin ? formatDuration(t.durationMin) : ''
    case 'repeat': return describeRepeat(t.repeatRule ?? '')
    case 'importance': return IMPORTANCE.find((i) => i.value === t.importance)!.label
    case 'place': return t.place ?? ''
    default: return ''
  }
}

/** Свойства задачи одной строкой для предпросмотра списка. */
export function summary(t: ParsedTask, today: Day): string {
  return [
    whenLabel(t, today), t.startTime, t.durationMin ? formatDuration(t.durationMin) : '', describeRepeat(t.repeatRule ?? ''),
    t.importance === 'need' ? '' : tokenLabel('importance', t, today),
  ].filter(Boolean).join(' · ')
}
