import type { Setting, Task } from '@/core/types'
import { periodEnd } from '@/core/dates'
import { buildHabits } from '@/features/wishes/logic/habits'
import { readWishes, wishState } from '@/features/wishes/logic/wishes'
import type { IsoDate } from '@/features/calendar/logic/types'

/** Что осталось привычке до нормы недели. */
export interface HabitNeed {
  /** Открытая запись повтора. */
  task: Task
  /** Сколько раз ещё нужно; 0 — норма уже есть. */
  left: number
  /** Сколько дней недели, считая сегодня, ещё подходят. */
  days: number
  /** Сколько раз не хватит, даже если выполнить все дни по правилу. */
  short: number
  doneToday: boolean
}

export interface Personal {
  /** Ключ — id открытой записи привычки. */
  habits: Map<string, HabitNeed>
  /** Первые шаги идей, выбранных попробовать. */
  wishSteps: Set<string>
}

/** Привычки и идеи хранятся в settings: без них план считал бы их обычным «хочется» и отдавал первыми. */
export function readPersonal(tasks: Task[], settings: readonly Setting[], today: IsoDate): Personal {
  const habits = new Map<string, HabitNeed>()
  for (const habit of buildHabits(tasks, settings, today)) {
    const doneToday = habit.days.some(day => day.date === today && day.done)
    const left = Math.max(0, habit.goal - habit.count)
    const free = habit.days.filter(day => day.date >= today && !day.done)
    const byRule = free.filter(day => day.planned || day.date === habit.task.date).length
    habits.set(habit.task.id, { task: habit.task, left, days: free.length, short: Math.max(0, Math.min(left, free.length) - byRule), doneToday })
  }
  const byId = new Map(tasks.map(task => [task.id, task]))
  const steps = readWishes(settings).filter(wish => wish.task_id && wishState(wish, byId.get(wish.task_id)) === 'planned')
  return { habits, wishSteps: new Set(steps.map(wish => wish.task_id!)) }
}

/** Норма считается по неделям, поэтому подсказка действует только внутри текущей. */
export const inThisWeek = (date: IsoDate, today: IsoDate) => date >= today && date <= periodEnd('week', today)
