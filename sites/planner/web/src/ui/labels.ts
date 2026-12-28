import type { AreaColor, Horizon, Importance } from './types'

/** Все общие подписи в одном месте — готовы к переводу. */
export const IMPORTANCE: { value: Importance; label: string }[] = [
  { value: 'must', label: 'Необходимо' },
  { value: 'need', label: 'Нужно' },
  { value: 'want', label: 'Хочется' },
]

export const HORIZONS: { value: Horizon; label: string; short: string }[] = [
  { value: 'year', label: 'На год', short: 'Год' },
  { value: 'month', label: 'На месяц', short: 'Месяц' },
  { value: 'week', label: 'На неделю', short: 'Неделя' },
  { value: 'day', label: 'На день', short: 'День' },
]

export const RATINGS = [
  { value: 1, label: 'Плохо' },
  { value: 2, label: 'Так себе' },
  { value: 3, label: 'Нормально' },
  { value: 4, label: 'Хорошо' },
  { value: 5, label: 'Отлично' },
]

export const AREA_COLORS: AreaColor[] = ['coral', 'amber', 'lime', 'green', 'teal', 'blue', 'violet', 'pink']

export const importanceLabel = (v: Importance) => IMPORTANCE.find((i) => i.value === v)!.label

/** CSS-переменные типа задачи. Незнакомый ключ получает нейтральный цвет, а не ломает экран. */
export function areaVars(color: string | null | undefined): Record<string, string> {
  if (!color || !AREA_COLORS.includes(color as AreaColor)) {
    return { '--area': 'var(--ink-2)', '--area-soft': 'var(--surface-2)' }
  }
  return { '--area': `var(--area-${color})`, '--area-soft': `var(--area-${color}-soft)` }
}
