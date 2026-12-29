export type Action = 'search' | 'help' | 'new' | 'focus' | 'today' | 'calendar' | 'map' | 'reviews'

export const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: 'Ctrl K', label: 'Поиск и команды' },
  { keys: '/', label: 'Поиск' },
  { keys: 'Ctrl Enter', label: 'Начать найденное дело с таймером' },
  { keys: 'N', label: 'Новая задача' },
  { keys: 'F', label: 'Начать следующее дело' },
  { keys: '1 2 3 4', label: 'Сегодня, календарь, карта, итоги' },
  { keys: '?', label: 'Эта подсказка' },
  { keys: 'Пробел', label: 'Пауза в режиме фокуса' },
  { keys: 'Esc', label: 'Закрыть окно' },
]

const PLAIN: Record<string, Action> = { Slash: 'search', KeyF: 'focus', Digit1: 'today', Digit2: 'calendar', Digit3: 'map', Digit4: 'reviews' }

/** Клавиши узнаём по месту на клавиатуре, поэтому русская раскладка не мешает. N обрабатывает каркас. */
export function actionFor(e: Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>, typing: boolean): Action | null {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyK') return 'search'
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return null
  if (e.shiftKey) return e.code === 'Slash' ? 'help' : null
  return PLAIN[e.code] ?? null
}
