<script setup lang="ts">
import { ChevronLeft, ChevronRight, Clock } from '@lucide/vue'
import { computed, provide, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { localDay } from '@/core/dates'
import { useStore, type Undo } from '@/core/store'
import { occurrences } from '@/features/capture/repeat'
import { AppButton, IconButton, useNow, useToast, useUi } from '@/ui'
import './calendar.css'
import DayView from './components/DayView.vue'
import DragDock from './components/DragDock.vue'
import HoursSheet from './components/HoursSheet.vue'
import MonthView from './components/MonthView.vue'
import MoveSheet from './components/MoveSheet.vue'
import WeekView from './components/WeekView.vue'
import YearView from './components/YearView.vue'
import { CALENDAR } from './context'
import { useDayHours } from './dayHours'
import { addDays, contains, dayAndMonth, minutesOf, monthGrid, monthName, periodOf, periodTitle, shiftPeriod, type Period } from './logic/dates'
import { GoalTree } from './logic/goals'
import { moveTask, type DropTarget } from './logic/move'
import type { CalendarTask, Horizon, IsoDate, TaskPatch } from './logic/types'
import { withRepeats } from './logic/repeats'
import { createDrag, DRAG } from './useDrag'

const store = useStore()
const ui = useUi()
const toast = useToast()
const route = useRoute()
const router = useRouter()

const clock = useNow()
const now = computed(() => ({ date: localDay(clock.value), minutes: minutesOf(clock.value) }))

const VIEWS: { id: Horizon; name: string }[] = [
  { id: 'day', name: 'День' }, { id: 'week', name: 'Неделя' }, { id: 'month', name: 'Месяц' }, { id: 'year', name: 'Год' },
]
const SCREENS = { day: DayView, week: WeekView, month: MonthView, year: YearView }
const LAST_VIEW = 'planner.calendar.view'
const isView = (value: unknown): value is Horizon => VIEWS.some(item => item.id === value)
const isDate = (value: unknown): value is IsoDate =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

/** Место в календаре живёт в адресе: /calendar?view=week&date=2027-01-04. Ссылка с одной датой открывает день. */
const date = computed(() => (isDate(route.query.date) ? route.query.date : now.value.date))
const view = computed<Horizon>(() => {
  if (isView(route.query.view)) return route.query.view
  const last = localStorage.getItem(LAST_VIEW)
  return !route.query.date && isView(last) ? last : 'day'
})
function go(nextView: Horizon, nextDate: IsoDate) {
  localStorage.setItem(LAST_VIEW, nextView)
  void router.replace({ query: { ...route.query, view: nextView, date: nextDate === now.value.date ? undefined : nextDate } })
}

const period = computed(() => periodOf(view.value, date.value))
const flip = (step: number) => go(view.value, shiftPeriod(period.value, step).from)

const { hours, isSet, save: saveHours } = useDayHours()
const areas = computed(() => new Map(store.areas.map(area => [area.id, area])))
/** Будущие повторы достраиваем только для того, что на экране. День запаса — для дел, которые идут через полночь. */
const visible = computed<Period>(() => {
  if (view.value === 'year') return periodOf('year', date.value)
  if (view.value !== 'month') {
    const week = periodOf('week', date.value)
    return { ...week, from: addDays(week.from, -1) }
  }
  const weeks = monthGrid(date.value)
  return { horizon: 'month', from: weeks[0]![0]!, to: weeks.at(-1)![6]! }
})
const tasks = computed<CalendarTask[]>(() => withRepeats(store.tasks, visible.value, now.value.date, occurrences, true))
const tree = computed(() => new GoalTree(store.tasks))

const moving = ref<CalendarTask | null>(null)
const editingHours = ref(false)

function whenText({ horizon, from }: Period, start?: string | null): string {
  if (horizon === 'day') return `${from === now.value.date ? 'сегодня' : dayAndMonth(from)}${start ? `, ${start}` : ''}`
  if (horizon === 'week') return `неделю ${periodTitle(periodOf('week', from))}`
  return horizon === 'month' ? monthName(from) : `${from.slice(0, 4)} год`
}

/** Выбрать день задаче недели — это планирование, а не откладывание: счётчик переносов не растёт. */
const save = (task: CalendarTask, patch: TaskPatch): Promise<Undo> =>
  store.updateTask(task.id, patch.horizon ? { ...patch, moved_count: task.moved_count } : patch)

async function drop(task: CalendarTask, target: DropTarget) {
  const result = moveTask(task, target, tree.value.steps(task.id).length > 0)
  if (result.kind === 'patch') {
    const start = result.patch.start_time === undefined ? task.start_time : result.patch.start_time
    const untimed = Object.keys(result.patch).join() === 'start_time' && !start
    toast.show(untimed ? 'Время убрано' : `Перенесено на ${whenText(target.period, start)}`, await save(task, result.patch))
  } else if (result.kind === 'step') {
    toast.show(`Добавлен шаг к цели на ${whenText(target.period, result.draft.start_time)}`, await store.createTasks([result.draft]))
  }
}

async function moveAll(items: { task: CalendarTask; period: Period }[], message: string) {
  const undo = await Promise.all(items.map(item => {
    const result = moveTask(item.task, { period: item.period, minutes: null }, false)
    return result.kind === 'patch' ? save(item.task, result.patch) : null
  }))
  toast.show(message, () => undo.forEach(back => void back?.()))
}

async function toggle(task: CalendarTask) {
  if (task.status === 'open') toast.show('Сделано', await store.finishTask(task.id))
  else await store.reopenTask(task.id)
}

const drag = createDrag(drop)
provide(DRAG, drag)
provide(CALENDAR, {
  tasks,
  tree,
  settings: hours,
  now,
  areaOf: task => (task.area_id ? areas.value.get(task.area_id) : undefined),
  go,
  open: task => void ui.openTask(task.repeat_of ?? task.id),
  toggle,
  add: ui.openCapture,
  askMove: task => { moving.value = task },
  moveAll,
})
</script>

<template>
  <div class="cal">
    <header class="cal-top">
      <div class="cal-tabs" role="group" aria-label="Масштаб календаря">
        <button v-for="item in VIEWS" :key="item.id" type="button" data-spring :aria-pressed="view === item.id" @click="go(item.id, date)">{{ item.name }}</button>
      </div>
      <div class="cal-nav">
        <IconButton data-spring label="Назад" @click="flip(-1)"><ChevronLeft :size="22" /></IconButton>
        <h2 aria-live="polite">{{ periodTitle(period) }}</h2>
        <IconButton data-spring label="Вперёд" @click="flip(1)"><ChevronRight :size="22" /></IconButton>
        <AppButton v-if="!contains(period, now.date)" small @click="go(view, now.date)">Сегодня</AppButton>
        <IconButton class="cal-nav__hours" label="Мои часы" @click="editingHours = true"><Clock :size="20" /></IconButton>
      </div>
    </header>

    <p v-if="!isSet && (view === 'day' || view === 'week')" class="cal-setup">
      Свободное время пока считается без работы.
      <AppButton small @click="editingHours = true">Указать мои часы</AppButton>
    </p>

    <component :is="SCREENS[view]" :date="date" />

    <DragDock v-if="drag.state.task && (view === 'day' || view === 'week')" :date="date" @flip="step => go(view, shiftPeriod(periodOf('week', date), step).from)" />
    <div v-if="drag.state.task" class="cal-ghost" aria-hidden="true" :style="{ transform: `translate(${drag.state.x}px, ${drag.state.y}px)` }">
      {{ drag.state.task.title }}
    </div>

    <MoveSheet v-if="moving" :task="moving" @close="moving = null" @move="target => { drop(moving!, target); moving = null }" />
    <HoursSheet
      v-if="editingHours" :settings="hours" @close="editingHours = false"
      @save="value => { saveHours(value); editingHours = false }"
    />
  </div>
</template>
