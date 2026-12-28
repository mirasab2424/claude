import { computed, ref } from 'vue'
import { router } from '@/router'
import { enterPractice, leavePractice, useStore } from '@/core/store'
import { today } from '@/core/dates'
import { DAY_HOURS_KEY } from '@/features/calendar/dayHours'
import { useToast, useUi } from '@/ui'
import { hintKey } from './logic'
import { practiceOps, TOUR, TOUR_KEY } from './tour'
import { useStart } from './useStart'

/** Номер шага; TOUR.length — всё пройдено; null — инструктаж не идёт. */
const step = ref<number | null>(null)
let leaving = false
const VIEW = 'planner.calendar.view'
let view: string | null = null

export function useTour() {
  const store = useStore()
  const toast = useToast()
  const ui = useUi()
  const { open } = useStart()
  const remember = (skipped: boolean) => store.setSetting(TOUR_KEY, { finished_at: new Date().toISOString(), skipped })
  return {
    step,
    /** В приложении для Android «Сегодня» и плюс свои, шаги там не подходят. */
    available: !navigator.userAgent.includes('LifeplanApp'),
    offered: computed(() => store.setting<unknown>(TOUR_KEY, null) === null),
    decline: () => remember(true),
    async start() {
      if (step.value !== null) return
      open.value = false
      ui.closeCapture()
      toast.dismiss()
      view = localStorage.getItem(VIEW)
      localStorage.setItem(VIEW, 'day')
      await enterPractice(practiceOps(today(), store.setting<unknown>(DAY_HOURS_KEY, null)), (table) => table === 'areas')
      await router.push('/')
      step.value = 0
    },
    /** Настоящие дела возвращаются на экран, учебные исчезают. */
    async stop(to: string | null = '/') {
      if (step.value === null || leaving) return
      leaving = true
      try {
        const finished = step.value >= TOUR.length
        ui.closeCapture()
        toast.dismiss()
        if (to) await router.push(to)
        await leavePractice()
        step.value = null
        if (view === null) localStorage.removeItem(VIEW)
        else localStorage.setItem(VIEW, view)
        // Подсказки о том же самом после инструктажа не нужны.
        if (finished) await Promise.all([remember(false), ...['check', 'move', 'reviews'].map((name) => store.setSetting(hintKey(name), true))])
        else toast.show('Вернули ваши дела. Инструктаж можно начать снова в настройках')
      } finally {
        leaving = false
      }
    },
  }
}
