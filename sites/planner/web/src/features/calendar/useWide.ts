import { onScopeDispose, ref } from 'vue'

/** Компьютерная раскладка: та же граница 900px, что и в стилях. */
export function useWide() {
  const query = window.matchMedia('(min-width: 900px)')
  const wide = ref(query.matches)
  const update = () => { wide.value = query.matches }
  query.addEventListener('change', update)
  onScopeDispose(() => query.removeEventListener('change', update))
  return wide
}
