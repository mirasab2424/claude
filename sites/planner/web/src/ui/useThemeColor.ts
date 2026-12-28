import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useNow } from './useNow'
import { usePrefs } from './usePrefs'

/** Полоса состояния телефона красится в цвет верха экрана: неба на «Сегодня», фона в остальных разделах. */
export function useThemeColor() {
  const route = useRoute()
  const paint = () => {
    const top = document.querySelector('main .sky') ?? document.body
    const color = getComputedStyle(top).backgroundColor
    // Один тег на все случаи: стартовые два (светлый и тёмный) нужны только до запуска
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')]
    metas.slice(1).forEach((m) => m.remove())
    metas[0]?.removeAttribute('media')
    metas[0]?.setAttribute('content', color)
  }
  // Пока идёт смена раздела, в DOM ещё старый экран
  let timer = 0
  const later = () => { clearTimeout(timer); timer = window.setTimeout(paint, 350) }
  const system = matchMedia('(prefers-color-scheme: dark)')
  watch([() => route.fullPath, usePrefs(), useNow()], () => void nextTick(later))
  onMounted(() => { later(); system.addEventListener('change', later) })
  onBeforeUnmount(() => { clearTimeout(timer); system.removeEventListener('change', later) })
}
