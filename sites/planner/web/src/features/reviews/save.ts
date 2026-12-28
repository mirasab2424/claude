import type { Undo, useStore } from '@/core/store'
import type { ClosePlan } from './logic/close'
import { inPeriod, localDay, periodOf } from './logic/period'

type Store = ReturnType<typeof useStore>

/** Применяет закрытие и возвращает одну общую отмену. */
export async function saveClose(store: Store, plan: ClosePlan): Promise<Undo> {
  const undo: Undo[] = []
  // Итог по одним тестовым задачам сам тестовый: он сотрётся вместе с ними.
  const isTest = (kind: ClosePlan['reviews'][number]['period'], start: string) => {
    const period = periodOf(kind, start)
    const inside = store.tasks.filter((t) => inPeriod(t.date, period) || (t.done_at !== null && inPeriod(localDay(t.done_at), period)))
    return inside.length > 0 && inside.every((t) => t.is_test)
  }
  const reviews = plan.reviews.map((r) => ({ ...r, is_test: isTest(r.period, r.period_start) }))

  for (const { id, patch } of plan.patches) {
    if (patch.status === 'done' || patch.status === 'skipped') {
      // finishTask остановит таймер и создаст следующий повтор.
      undo.push(await store.finishTask(id, patch.status))
      if (patch.done_at) undo.push(await store.updateTask(id, { done_at: patch.done_at }))
    } else {
      undo.push(await store.updateTask(id, patch))
    }
  }
  for (const { period, period_start, ...rest } of reviews) {
    // deleted_at: null — если этот же итог раньше закрыли и отменили.
    undo.push(await store.saveReview(period, period_start, { ...rest, deleted_at: null }))
  }
  return async () => {
    for (const back of undo.reverse()) await back()
  }
}
