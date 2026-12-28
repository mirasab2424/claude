import { useStore, type Op, type Undo } from '@/core/store'
import type { Patch, Task } from '@/core/types'
import { uuidv4 } from '@/core/uuid'
import type { ClockTime, IsoDate } from '@/features/calendar/logic/types'
import { autoKey, type GiveUp, type PlanItem } from './logic'

/** Память планировщика, общая для всех устройств. Ключ в таблице settings. */
export const DAY_PLAN_KEY = 'day_plan'
export interface PlanMemory {
  /** Время, найденное планировщиком: его можно двигать. */
  auto: Record<string, ClockTime>
  /** Что просили сегодня не предлагать. */
  dropped: { date: IsoDate; keys: string[] } | null
}

export function readMemory(value: unknown): PlanMemory {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<PlanMemory>
  const auto = raw.auto && typeof raw.auto === 'object' && !Array.isArray(raw.auto) ? raw.auto : {}
  const dropped = raw.dropped && typeof raw.dropped.date === 'string' && Array.isArray(raw.dropped.keys) ? raw.dropped : null
  return { auto: Object.fromEntries(Object.entries(auto).filter(([, time]) => typeof time === 'string')), dropped }
}

/** Помним только то, что ещё верно: сделанное, удалённое и передвинутое рукой забываем. */
export function pruneAuto(auto: PlanMemory['auto'], tasks: readonly Task[]): PlanMemory['auto'] {
  const alive = new Set(tasks.filter(task => task.status === 'open' && task.start_time).map(task => `${autoKey(task)} ${task.start_time}`))
  return Object.fromEntries(Object.entries(auto).filter(([key, time]) => alive.has(`${key} ${time}`)))
}

const later = (task: Task, date: IsoDate) => (task.date !== null && date > task.date ? 1 : 0)

function placeOp(item: PlanItem): Op {
  const { task, date, start } = item
  if (item.step) {
    const { title, importance, area_id, is_test, place_id } = task
    return { table: 'tasks', id: uuidv4(), patch: { title, importance, area_id, is_test, place_id, parent_id: task.id, horizon: 'day', date, start_time: start, duration_min: item.duration } }
  }
  const patch: Patch<'tasks'> = { date, start_time: start }
  // Без оценки задача выпала бы из расчёта свободного времени. Свою оценку человека не меняем.
  if (task.duration_min === null) patch.duration_min = item.duration
  // Выбрать день задаче недели — планирование, а не откладывание.
  if (task.horizon !== 'day') patch.horizon = 'day'
  else patch.moved_count = task.moved_count + later(task, date)
  return { table: 'tasks', id: task.id, patch }
}

/** Принимает предложенное одним шагом. Отмена возвращает всё, включая память планировщика. */
export async function applyPlan(items: PlanItem[], giveUps: GiveUp[], remember: Partial<PlanMemory> = {}): Promise<Undo> {
  const store = useStore()
  const memory = { ...readMemory(store.setting<unknown>(DAY_PLAN_KEY, null)), ...remember }
  const ops = items.map(placeOp)
  const auto = { ...memory.auto }
  items.forEach((item, i) => {
    if (item.start) auto[item.step ? ops[i]!.id : autoKey(item.task)] = item.start
  })
  for (const { task, action } of giveUps) {
    if (action.kind !== 'move') continue
    ops.push({ table: 'tasks', id: task.id, patch: { date: action.date, start_time: null, horizon: action.horizon, moved_count: task.moved_count + later(task, action.date) } })
  }
  const undo = [await store.commit(ops)]
  // Пропуск повтора создаёт следующую запись, поэтому идёт через хранилище.
  for (const { task, action } of giveUps) {
    if (action.kind === 'skip' || action.kind === 'cancel') undo.push(await store.finishTask(task.id, 'skipped'))
  }
  undo.push(await store.setSetting(DAY_PLAN_KEY, { auto: pruneAuto(auto, store.tasks), dropped: memory.dropped }))
  return async () => {
    for (const back of undo.reverse()) await back()
  }
}
