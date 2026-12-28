import { onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from '@/core/store'
import { useToast } from '@/ui'
import { elapsedSec, isForgotten, MIN_SEC } from './timer'

/** Режим фокуса живёт в адресе (?focus=…): перезагрузка его сохраняет, «Назад» закрывает. */
export function useFocus() {
  const route = useRoute()
  const router = useRouter()
  const store = useStore()
  function openFocus(id: string) {
    const { task: _, ...query } = route.query
    const to = { query: { ...query, focus: id } }
    return route.query.focus || route.query.task ? router.replace(to) : router.push(to)
  }
  return {
    openFocus,
    closeFocus() {
      const { focus: _, ...query } = route.query
      return router.replace({ query })
    },
    async pause() {
      const log = store.runningTimer
      if (!log) return
      if (elapsedSec(log, Date.now()) < MIN_SEC) await store.remove('time_logs', log.id)
      else await store.stopTimer()
    },
    /** Одно касание: таймер пошёл, экран открыт. Уже идущий таймер этой задачи не прерывается. */
    async startFocus(id: string) {
      const log = store.runningTimer
      if (log && isForgotten(log, Date.now())) {
        useToast().show('Сначала ответьте про забытый таймер')
        return
      }
      if (log?.task_id !== id) await store.startTimer(id)
      await openFocus(id)
    },
  }
}

/** Время с точностью до секунды; тикает, только пока нужно. */
export function useSecond(active: () => boolean) {
  const now = ref(Date.now())
  const tick = () => { now.value = Date.now() }
  let timer: ReturnType<typeof setInterval> | undefined
  const stop = () => clearInterval(timer)
  watch(active, (on) => {
    stop()
    tick()
    if (on) timer = setInterval(tick, 1000)
  }, { immediate: true })
  document.addEventListener('visibilitychange', tick)
  onScopeDispose(() => { stop(); document.removeEventListener('visibilitychange', tick) })
  return now
}
