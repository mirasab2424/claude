import { reactive, readonly } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Horizon } from './types'

export interface CapturePrefill {
  date?: string | null
  start_time?: string | null
  horizon?: Horizon
  parent_id?: string | null
  area_id?: string | null
  place_id?: string | null
  /** Уже набранный текст, например из поиска. */
  text?: string
}

const capture = reactive<{ open: boolean; prefill: CapturePrefill }>({ open: false, prefill: {} })

/** Общие действия интерфейса: карточка задачи и быстрый ввод открываются с любого экрана. */
export function useUi() {
  const router = useRouter()
  const route = useRoute()
  return {
    capture: readonly(capture),
    /** Карточка живёт в адресе (?task=…), поэтому «Назад» её закрывает. */
    openTask(id: string) {
      const to = { query: { ...route.query, task: id } }
      return route.query.task ? router.replace(to) : router.push(to)
    },
    closeTask() {
      const { task: _, ...query } = route.query
      return router.replace({ query })
    },
    openCapture(prefill: CapturePrefill = {}) {
      capture.prefill = { ...prefill }
      capture.open = true
    },
    closeCapture() {
      capture.open = false
    },
  }
}
