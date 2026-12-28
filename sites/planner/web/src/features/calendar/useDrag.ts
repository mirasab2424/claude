import { inject, onBeforeUnmount, reactive, type InjectionKey } from 'vue'
import { periodOf } from './logic/dates'
import { snapMinutes, type DropTarget } from './logic/move'
import type { CalendarTask, Horizon } from './logic/types'

const HOLD_MS = 280
const TOUCH_SLOP = 10
const MOUSE_SLOP = 5
const SPRING_MS = 650
const EDGE = 72

interface DragState {
  task: CalendarTask | null
  x: number
  y: number
  /** Ключ цели под пальцем: `${horizon}:${date}` или с `:none` для списка без времени. */
  over: string | null
  minutes: number | null
}

/**
 * Перенос мышью и пальцем на Pointer Events: встроенный в браузер drag-and-drop на телефоне не работает.
 * Мышь — потянуть, палец — подержать и потянуть, обычная прокрутка при этом не страдает.
 *
 * Цели размечаются атрибутами: data-drop="day:2027-01-04", data-untimed — список без времени,
 * data-scale-from и data-scale-px — шкала времени, data-spring — кнопка, которая нажмётся,
 * если задержать над ней задачу (соседняя неделя, другой вид).
 */
export function createDrag(onDrop: (task: CalendarTask, target: DropTarget) => void) {
  const state = reactive<DragState>({ task: null, x: 0, y: 0, over: null, minutes: null })

  let pending: { task: CalendarTask; el: HTMLElement; id: number; x: number; y: number; touch: boolean } | null = null
  let hold = 0
  let spring = 0
  let springEl: HTMLElement | null = null
  let frame = 0
  let grab = 0
  let target: DropTarget | null = null

  function start(event: PointerEvent, task: CalendarTask) {
    // Будущий повтор — ещё не запись, двигать нечего.
    if (event.button !== 0 || pending || task.repeat_of) return
    const el = event.currentTarget as HTMLElement
    pending = { task, el, id: event.pointerId, x: event.clientX, y: event.clientY, touch: event.pointerType !== 'mouse' }
    // На шкале задача едет за точку, за которую её взяли, а не прыгает верхним краем к курсору.
    grab = el.closest('[data-lane]') ? event.clientY - el.getBoundingClientRect().top : 0
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', onKey)
    // Слушаем сам элемент: при перелистывании недели он исчезнет, а касание останется за ним.
    el.addEventListener('touchmove', blockScroll, { passive: false })
    el.addEventListener('contextmenu', blockMenu)
    if (pending.touch) hold = window.setTimeout(activate, HOLD_MS)
  }

  const blockScroll = (event: TouchEvent) => { if (state.task && event.cancelable) event.preventDefault() }
  const blockMenu = (event: Event) => { if (pending?.touch) event.preventDefault() }
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel() }

  function activate() {
    if (!pending) return
    Object.assign(state, { task: pending.task, x: pending.x, y: pending.y })
    if (pending.touch) navigator.vibrate?.(12)
    document.documentElement.classList.add('cal-dragging')
    frame = requestAnimationFrame(scrollNearEdge)
    locate()
  }

  function move(event: PointerEvent) {
    if (!pending || event.pointerId !== pending.id) return
    if (!state.task) {
      const far = Math.hypot(event.clientX - pending.x, event.clientY - pending.y)
      if (pending.touch) {
        if (far > TOUCH_SLOP) cancel()
        return
      }
      if (far < MOUSE_SLOP) return
      activate()
    }
    state.x = event.clientX
    state.y = event.clientY
    locate()
  }

  function locate() {
    const under = document.elementFromPoint(state.x, state.y)
    const button = under?.closest<HTMLElement>('[data-spring]') ?? null
    if (button !== springEl) {
      clearTimeout(spring)
      springEl = button
      if (button) spring = window.setTimeout(() => { button.click(); springEl = null }, SPRING_MS)
    }

    const zone = under?.closest<HTMLElement>('[data-drop]')
    if (!zone || !state.task) {
      target = null
      state.over = state.minutes = null
      return
    }
    const [horizon, date] = zone.dataset.drop!.split(':') as [Horizon, string]
    target = { period: periodOf(horizon, date) }
    state.over = zone.dataset.drop!
    state.minutes = null
    if (zone.dataset.untimed !== undefined) {
      target.minutes = null
      state.over += ':none'
    } else if (zone.dataset.scalePx) {
      const offset = state.y - grab - zone.getBoundingClientRect().top
      const duration = state.task.horizon === 'day' || state.task.horizon === 'week' ? state.task.duration_min ?? 30 : 30
      target.minutes = state.minutes = snapMinutes(Number(zone.dataset.scaleFrom) + offset / Number(zone.dataset.scalePx), duration)
      state.over += ':scale'
    }
  }

  function scrollNearEdge() {
    const speed = state.y < EDGE ? state.y - EDGE : Math.max(0, state.y - window.innerHeight + EDGE)
    let box = document.elementFromPoint(state.x, Math.max(0, Math.min(window.innerHeight - 1, state.y)))
    // Над кнопками листания и полосой дней человек целится, а не прокручивает.
    if (speed && !box?.closest('.cal-dock, [data-spring]')) {
      while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
      ;(box ?? document.scrollingElement)?.scrollBy(0, speed / 5)
      locate()
    }
    frame = requestAnimationFrame(scrollNearEdge)
  }

  function finish(event: PointerEvent) {
    if (!pending || event.pointerId !== pending.id) return
    const { task } = state
    const drop = target
    if (task) {
      // Браузер ещё пришлёт click по задаче — он не должен открыть её карточку.
      const swallow = (click: Event) => { click.stopPropagation(); click.preventDefault() }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50)
    }
    cancel()
    if (task && drop) onDrop(task, drop)
  }

  function cancel() {
    clearTimeout(hold)
    clearTimeout(spring)
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', finish)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('keydown', onKey)
    pending?.el.removeEventListener('touchmove', blockScroll)
    pending?.el.removeEventListener('contextmenu', blockMenu)
    document.documentElement.classList.remove('cal-dragging')
    pending = springEl = target = null
    Object.assign(state, { task: null, over: null, minutes: null })
  }

  onBeforeUnmount(cancel)
  return { state, start }
}

export type Drag = ReturnType<typeof createDrag>
export const DRAG: InjectionKey<Drag> = Symbol('calendar-drag')

export function useDrag(): Drag {
  const drag = inject(DRAG)
  if (!drag) throw new Error('useDrag работает только внутри CalendarView')
  return drag
}
