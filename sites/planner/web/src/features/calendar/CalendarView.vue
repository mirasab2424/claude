<script setup lang="ts">
import { Check, ChevronLeft, ChevronRight, Clock, ListChecks, Trash2, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { localDay } from '@/core/dates'
import { useStore, type Undo } from '@/core/store'
import { occurrences } from '@/features/capture/repeat'
import { AppButton, formatDuration, IconButton, plural, useNow, useToast, useUi } from '@/ui'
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
import { addDays, contains, dayAndMonth, minutesOf, monthGrid, monthName, periodOf, periodTitle, shiftPeriod, weekdayOf, WEEKDAYS_SHORT, type Period } from './logic/dates'
import { GoalTree } from './logic/goals'
import { moveTask, type DropTarget } from './logic/move'
import type { CalendarTask, Horizon, IsoDate, TaskPatch } from './logic/types'
import { withRepeats } from './logic/repeats'
import { createDrag, DRAG } from './useDrag'
import { useWide } from './useWide'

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
const wide = useWide()
/** На телефоне рядом с кнопкой «Сегодня» полное название дня не помещается: «Чт, 7 января». */
const title = computed(() => (view.value === 'day' && !wide.value && date.value !== now.value.date
  ? `${WEEKDAYS_SHORT[weekdayOf(date.value)]}, ${dayAndMonth(date.value)}` : periodTitle(period.value)))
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

const moving = ref<CalendarTask[] | null>(null)
const editingHours = ref(false)

function whenText({ horizon, from }: Period, start?: string | null): string {
  if (horizon === 'day') return `${from === now.value.date ? 'сегодня' : dayAndMonth(from)}${start ? `, ${start}` : ''}`
  if (horizon === 'week') return `неделю ${periodTitle(periodOf('week', from))}`
  return horizon === 'month' ? monthName(from) : `${from.slice(0, 4)} год`
}

/** Выбрать день задаче недели — это планирование, а не откладывание: счётчик переносов не растёт. */
const save = (task: CalendarTask, patch: TaskPatch): Promise<Undo> =>
  store.updateTask(task.id, patch.horizon ? { ...patch, moved_count: task.moved_count } : patch)

/** Один шаг для любого переноса: повторный вызов отмены возвращает все задачи сразу. */
async function apply(tasks: CalendarTask[], target: DropTarget) {
  const results = tasks.map(task => ({ task, result: moveTask(task, target, tree.value.steps(task.id).length > 0) }))
  const undo = await Promise.all(results.map(({ task, result }) => {
    if (result.kind === 'patch') return save(task, result.patch)
    return result.kind === 'step' ? store.createTasks([result.draft]) : null
  }))
  return { results: results.map(item => item.result).filter(result => result.kind !== 'none'), undo: () => undo.forEach(back => void back?.()) }
}

async function moveAll(tasks: CalendarTask[], target: DropTarget) {
  // Общий час для нескольких задач поставил бы их друг на друга: каждая сохраняет своё время.
  const { results, undo } = await apply(tasks, target.minutes ? { period: target.period } : target)
  const count = results.length
  if (count) toast.show(`${plural(count, 'Перенесена', 'Перенесены', 'Перенесено')} ${count} ${plural(count, 'задача', 'задачи', 'задач')} на ${whenText(target.period)}`, undo)
}

async function drop(task: CalendarTask, target: DropTarget) {
  if (picked.value.length > 1 && isPicked(task)) {
    const tasks = picked.value
    stopPicking()
    return moveAll(tasks, target)
  }
  const { results: [result], undo } = await apply([task], target)
  if (result?.kind === 'patch') {
    const start = result.patch.start_time === undefined ? task.start_time : result.patch.start_time
    const untimed = Object.keys(result.patch).join() === 'start_time' && !start
    toast.show(untimed ? 'Время убрано' : `Перенесено на ${whenText(target.period, start)}`, undo)
  } else if (result?.kind === 'step') toast.show(`Добавлен шаг к цели на ${whenText(target.period, result.draft.start_time)}`, undo)
}

async function resize(task: CalendarTask, minutes: number) {
  if (minutes !== task.duration_min) toast.show(`Длина: ${formatDuration(minutes)}`, await store.updateTask(task.id, { duration_min: minutes }))
}

const picking = ref(false)
const pickedIds = ref(new Set<string>())
// Задачу могли удалить или закрыть на другом устройстве, пока шёл выбор.
const picked = computed(() => store.tasks.filter(task => pickedIds.value.has(task.id)))
const isPicked = (task: CalendarTask) => pickedIds.value.has(task.id)
const pickable = computed(() => store.tasks.filter(task => task.status === 'open' && task.date && contains(period.value, task.date)
  && (task.horizon === view.value || view.value !== 'year' && task.horizon === 'day' || view.value === 'month' && task.horizon === 'week')))
function pick(task: CalendarTask) {
  if (task.repeat_of) return
  picking.value = true
  if (!pickedIds.value.delete(task.id)) pickedIds.value.add(task.id)
}
function pickAll() {
  pickedIds.value = new Set(picked.value.length === pickable.value.length ? [] : pickable.value.map(task => task.id))
}
function stopPicking() {
  picking.value = false
  pickedIds.value = new Set()
}
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) stopPicking() }
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

async function forPicked(act: (task: CalendarTask) => Promise<Undo>, text: string) {
  const tasks = picked.value
  stopPicking()
  const undo: Undo[] = []
  for (const task of tasks) undo.push(await act(task))
  toast.show(`${text}: ${tasks.length}`, async () => { for (const back of undo.reverse()) await back() })
}
const finishPicked = () => forPicked(task => (task.status === 'open' ? store.finishTask(task.id) : Promise.resolve(async () => {})), 'Сделано')
const removePicked = () => forPicked(task => store.remove('tasks', task.id), 'Удалено')

async function toggle(task: CalendarTask) {
  if (picking.value) return pick(task)
  if (task.status === 'open') toast.show('Сделано', await store.finishTask(task.id))
  else await store.reopenTask(task.id)
}

function sheetMove(target: DropTarget) {
  const tasks = moving.value!
  moving.value = null
  if (tasks.length === 1) void drop(tasks[0]!, target)
  else void moveAll(tasks, target)
  stopPicking()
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
  open: (task, event) => {
    if (picking.value || event?.ctrlKey || event?.metaKey || event?.shiftKey) pick(task)
    else void ui.openTask(task.repeat_of ?? task.id)
  },
  isPicked,
  resize,
  toggle,
  add: ui.openCapture,
  askMove: task => { moving.value = [task] },
  moveAll,
})
</script>

<template>
  <div class="cal">
    <header class="cal-top">
      <div class="cal-tabs" role="group" aria-label="Масштаб календаря">
        <button v-for="item in VIEWS" :key="item.id" type="button" data-spring :aria-pressed="view === item.id" @click="go(item.id, date)">{{ item.name }}</button>
      </div>
      <IconButton class="cal-pick" :label="picking ? 'Закончить выбор' : 'Выбрать несколько задач'" :aria-pressed="picking" @click="picking ? stopPicking() : (picking = true)"><ListChecks :size="20" /></IconButton>
      <div class="cal-nav">
        <IconButton data-spring label="Назад" @click="flip(-1)"><ChevronLeft :size="22" /></IconButton>
        <h2 aria-live="polite">{{ title }}</h2>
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
      {{ picked.length > 1 && isPicked(drag.state.task) ? `Задач: ${picked.length}` : drag.state.task.title }}
    </div>

    <div v-if="picking && !drag.state.task" class="cal-bar" role="toolbar" aria-label="Выбранные задачи">
      <span v-if="picked.length" role="status"><span class="cal-bar__word">Выбрано: </span>{{ picked.length }}</span>
      <span v-else role="status">Отметьте задачи</span>
      <AppButton v-if="pickable.length" small kind="quiet" @click="pickAll">{{ picked.length === pickable.length ? 'Снять' : `Все ${pickable.length}` }}</AppButton>
      <template v-if="picked.length">
        <AppButton small kind="primary" @click="moving = picked">Перенести</AppButton>
        <IconButton label="Отметить сделанными" @click="finishPicked"><Check :size="20" /></IconButton>
        <IconButton label="Удалить" @click="removePicked"><Trash2 :size="20" /></IconButton>
      </template>
      <IconButton label="Закончить выбор" @click="stopPicking"><X :size="20" /></IconButton>
    </div>

    <MoveSheet v-if="moving" :tasks="moving" @close="moving = null" @move="sheetMove" />
    <HoursSheet
      v-if="editingHours" :settings="hours" @close="editingHours = false"
      @save="value => { saveHours(value); editingHours = false }"
    />
  </div>
</template>
