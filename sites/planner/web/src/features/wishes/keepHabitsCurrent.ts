import { computed, watch } from 'vue'
import { localDay } from '@/core/dates'
import { DEMO } from '@/core/db'
import { useStore } from '@/core/store'
import { syncState } from '@/core/sync'
import { toKey, useNow } from '@/ui'
import { rollOps } from './logic/habits'

/** Раз в день подтягивает пропущенные привычки. Только после обмена: вчерашняя отметка с часов могла ещё не дойти. */
export function keepHabitsCurrent(): void {
  const store = useStore()
  const now = useNow()
  const ready = computed(() => {
    const today = toKey(now.value)
    return DEMO || (syncState.lastSync && localDay(syncState.lastSync) === today) ? today : null
  })
  watch(ready, (today) => {
    const ops = today ? rollOps(store.tasks, store.settings, today, store.runningTimer?.task_id) : []
    if (ops.length) void store.commit(ops)
  }, { immediate: true })
}
