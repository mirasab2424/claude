import { inPeriod, localDay, type Period } from './period'
import { alive, type CommentLike, type Day, type TaskLike } from './types'

/** Идея из «Хочу попробовать». */
export interface IdeaLike {
  key: string
  title: string
  added: Day
  task_id: string | null
  answer: 'habit' | 'goal' | 'no' | 'been' | null
  /** День отметки на карте, если место посетили без запланированного шага. */
  visited: Day | null
}

export interface Tried {
  key: string
  title: string
  day: Day
  outcome: string
  rating: number | null
  taskId: string | null
}

const OUTCOME = {
  habit: 'стало привычкой',
  goal: 'стало целью',
  no: 'попробовали, хватит одного раза',
  been: 'побывали',
}

/** Что из идей попробовали за период и чем это кончилось. */
export function triedIdeas(ideas: IdeaLike[], tasks: TaskLike[], comments: CommentLike[], period: Period): Tried[] {
  const byId = new Map(alive(tasks).map((t) => [t.id, t]))
  return ideas
    .flatMap((idea): Tried[] => {
      const task = idea.task_id ? byId.get(idea.task_id) : undefined
      const day = task?.status === 'done' && task.done_at ? localDay(task.done_at) : idea.answer === 'been' ? idea.visited : null
      if (!day || !inPeriod(day, period)) return []
      const ratings = alive(comments).filter((c) => c.task_id === task?.id && c.rating !== null)
      return [{
        key: idea.key, title: idea.title, day,
        outcome: idea.answer ? OUTCOME[idea.answer] : 'попробовали, решение за вами',
        rating: ratings.at(-1)?.rating ?? null, taskId: task?.id ?? null,
      }]
    })
    .sort((a, b) => a.day.localeCompare(b.day))
}

/** Идеи, которые ждали весь период и всё ещё не попробованы. */
export const waitingIdeas = (ideas: IdeaLike[], tasks: TaskLike[], period: Period): number => {
  const byId = new Map(alive(tasks).map((t) => [t.id, t]))
  // Уже назначенный первый шаг — не ожидание.
  const busy = (i: IdeaLike) => ['open', 'done'].includes(byId.get(i.task_id ?? '')?.status ?? '')
  return ideas.filter((i) => !i.answer && i.added && i.added < period.start && !busy(i)).length
}
