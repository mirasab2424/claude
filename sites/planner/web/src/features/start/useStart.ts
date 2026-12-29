import { computed, ref } from 'vue'
import { DEMO } from '@/core/db'
import { testData } from '@/core/session'
import { useStore } from '@/core/store'
import { syncState } from '@/core/sync'
import { useToast } from '@/ui'
import { START_KEY } from './logic'

const open = ref(false)
const wiping = ref(false)

export function useStart() {
  const store = useStore()
  const toast = useToast()
  return {
    open,
    wiping,
    finished: computed(() => store.setting<unknown>(START_KEY, null) !== null),
    /** Своих задач ещё нет: человек здесь впервые. */
    isNew: computed(() => !store.tasks.some((t) => !t.is_test)),
    /** На втором устройстве настройки приходят с первой синхронизацией, до неё знакомство не предлагаем. */
    ready: computed(() => DEMO || syncState.lastSync !== null),
    finish: (skipped: boolean) => store.setSetting(START_KEY, { finished_at: new Date().toISOString(), skipped }),
    /** true — примеры стёрты. */
    async wipe(): Promise<boolean> {
      wiping.value = true
      try {
        await testData('wipe')
        return true
      } catch (e) {
        toast.show(`Примеры не стёрлись. ${(e as Error).message}`)
        return false
      } finally {
        wiping.value = false
      }
    },
  }
}
