import { onScopeDispose, ref } from 'vue'

/** Текущее время, обновляется раз в 30 секунд и сразу при возврате на вкладку. */
export function useNow() {
  const now = ref(new Date())
  const tick = () => { if (!document.hidden) now.value = new Date() }
  const timer = setInterval(tick, 30_000)
  document.addEventListener('visibilitychange', tick)
  onScopeDispose(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', tick)
  })
  return now
}
