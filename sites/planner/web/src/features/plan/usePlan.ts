import { computed, reactive, watch, type Ref } from 'vue'
import { localDay } from '@/core/dates'
import { useStore, type Undo } from '@/core/store'
import { useDayHours } from '@/features/calendar/dayHours'
import { minutesOf } from '@/features/calendar/logic/dates'
import type { ClockTime, IsoDate } from '@/features/calendar/logic/types'
import { occurrences } from '@/features/capture/repeat'
import { useNow } from '@/ui'
import { applyPlan, DAY_PLAN_KEY, readMemory } from './apply'
import { buildPlan, type Candidate, type GiveUp, type Pin, type PlanItem, type Scope } from './logic'

/** Живое предложение: пересчитывается, когда меняются задачи, время или решения человека. */
export function usePlan(scope: Ref<Scope>, date: Ref<IsoDate>) {
  const store = useStore()
  const clock = useNow()
  const { hours, isSet, save: saveHours } = useDayHours()
  const now = computed(() => ({ date: localDay(clock.value), minutes: minutesOf(clock.value) }))
  const memory = computed(() => readMemory(store.setting<unknown>(DAY_PLAN_KEY, null)))

  const edits = reactive({ dropped: new Set<string>(), kept: new Set<string>(), pinned: new Map<string, Pin>() })
  function reset() {
    edits.dropped.clear()
    edits.kept.clear()
    edits.pinned.clear()
    // Идеи, убранные раньше сегодня, не возвращаются при каждой перестройке.
    if (scope.value === 'day' && memory.value.dropped?.date === date.value) memory.value.dropped.keys.forEach(key => edits.dropped.add(key))
  }
  watch([scope, date], reset, { immediate: true })

  const plan = computed(() => {
    const timer = store.runningTimer
    return buildPlan({
      scope: scope.value, date: date.value, tasks: store.tasks, logs: store.timeLogs, prefs: store.settings, settings: hours.value, now: now.value, occurrences,
      auto: memory.value.auto, home: memory.value.home,
      running: timer && { taskId: timer.task_id, elapsedMin: Math.max(0, Math.floor((clock.value.getTime() - Date.parse(timer.started_at)) / 60_000)) },
      dropped: edits.dropped, kept: edits.kept, pinned: edits.pinned,
    })
  })

  const keyOfTask = (key: string) => key.split('#')[0]!
  /** Своё дело дня «не сегодня» переезжает целиком, поэтому помнить его незачем. */
  const remember = () => {
    if (scope.value !== 'day') return {}
    const offered = [...edits.dropped].filter(key => store.get('tasks', keyOfTask(key))?.date !== date.value)
    return { dropped: offered.length ? { date: date.value, keys: offered } : null }
  }
  const accept = (items: PlanItem[], giveUps: GiveUp[]): Promise<Undo> => applyPlan(items, giveUps, remember())

  return {
    plan, now, hours, isSet, saveHours, accept, reset,
    drop(key: string) {
      edits.pinned.delete(key)
      edits.dropped.add(key)
    },
    restore: (key: string) => void edits.dropped.delete(key),
    keep: (key: string) => void edits.kept.add(key),
    /** Поставить на свой час. Если он занят, возьмём ближайший свободный. */
    retime: (item: PlanItem, start: ClockTime) => void edits.pinned.set(item.key, { date: item.date, start, exact: true }),
    swap(item: PlanItem, other: Candidate) {
      edits.pinned.delete(item.key)
      edits.dropped.add(item.key)
      edits.dropped.delete(other.key)
      edits.pinned.set(other.key, { date: item.date, start: item.start })
    },
  }
}
