import type { useStore } from '@/core/store'

type Store = Pick<ReturnType<typeof useStore>, 'tasks' | 'places'>
export interface Hint { name: string; route: string; when: (s: Store, today: string) => boolean; text: string; touch?: string }

/** Подсказка нужна, когда на экране уже есть то, о чём она говорит. Каждая показывается один раз. */
export const HINTS: Hint[] = [
  {
    name: 'check', route: 'today',
    when: (s, today) => s.tasks.some((t) => t.horizon === 'day' && t.status === 'open' && t.date === today),
    text: 'Сделали дело? Нажмите кружок слева от него и поставьте оценку. Из оценок сложатся выводы в «Итогах».',
  },
  {
    name: 'move', route: 'calendar',
    when: (s) => s.tasks.some((t) => t.horizon === 'day' && t.status === 'open' && t.date),
    text: 'Планы поменялись? Перетащите дело мышью на другой день или час.',
    touch: 'Планы поменялись? Подержите палец на деле и перетащите его на другой день или час.',
  },
  {
    name: 'map', route: 'map',
    when: (s) => s.places.length > 0,
    text: 'Укажите место в карточке задачи. Когда сделаете её, она сама появится на карте.',
  },
  {
    name: 'reviews', route: 'reviews',
    when: (s) => s.tasks.some((t) => t.status === 'done'),
    text: 'Цифры считаются сами. Когда день или неделя закончатся, здесь можно одним касанием перенести несделанное.',
  },
]

export const pickHint = (route: unknown, s: Store, today: string, seen: (name: string) => boolean): Hint | null =>
  HINTS.find((h) => h.route === route && !seen(h.name) && h.when(s, today)) ?? null
