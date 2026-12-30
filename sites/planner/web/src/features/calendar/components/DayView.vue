<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { AppButton, formatDuration } from '@/ui'
import { useCalendar } from '../context'
import { dayNumber, daysOf, periodOf, toClock, toMinutes, weekdayOf, WEEKDAYS_SHORT } from '../logic/dates'
import { continuing, dayLoad, overdue } from '../logic/freeTime'
import { tasksOf } from '../logic/goals'
import { layoutDay, MIN_BLOCK, resizeTo, snapMinutes, type Lane } from '../logic/move'
import type { CalendarTask, IsoDate } from '../logic/types'
import { useDrag } from '../useDrag'
import { useWide } from '../useWide'
import CrowdSheet from './CrowdSheet.vue'
import DayRow from './DayRow.vue'
import LoadBar from './LoadBar.vue'
import MoreList from './MoreList.vue'
import TaskChip from './TaskChip.vue'

const props = defineProps<{ date: IsoDate }>()
const calendar = useCalendar()
const drag = useDrag()
const PX = 1 // пикселей в минуте

const period = computed(() => periodOf('day', props.date))
const today = computed(() => calendar.now.value.date)
const isToday = computed(() => props.date === today.value)
const week = computed(() => daysOf(periodOf('week', props.date)).map(date => ({
  date,
  load: dayLoad(date, calendar.tasks.value, calendar.settings.value, calendar.now.value),
  count: tasksOf(periodOf('day', date), calendar.tasks.value).filter(task => task.status === 'open').length,
})))
const load = computed(() => dayLoad(props.date, calendar.tasks.value, calendar.settings.value, calendar.now.value))
const overflow = computed(() => new Set(load.value.overflow.map(task => task.id)))

const tasks = computed(() => tasksOf(period.value, calendar.tasks.value))
const untimed = computed(() => tasks.value.filter(task => !task.start_time))
const wide = useWide()
// Кончившееся до подъёма уже не важно, если только оно не идёт прямо сейчас.
const tails = computed(() => {
  const awake = toMinutes(calendar.settings.value.awake.start)
  return continuing(props.date, calendar.tasks.value, isToday.value ? Math.min(awake, calendar.now.value.minutes) : awake)
})
/** Больше дорожек на телефоне не прочитать: остальное собирается в «ещё 3». */
const layout = computed(() => layoutDay([...tasks.value, ...tails.value], props.date, wide.value ? 4 : 2))
// Ночную часть вчерашнего дела не растягиваем на полэкрана: шкала начинается с подъёма.
const lanes = computed(() => layout.value.items.map(item => ({ ...item, start: Math.max(item.start, from.value) })))
const opened = ref<CalendarTask[] | null>(null)
// Берём свежие записи: в открытом списке задачу могли отметить или перенести.
const crowd = computed(() => opened.value?.flatMap(task => tasks.value.find(other => other.id === task.id) ?? []) ?? [])
const late = computed(() => (isToday.value ? overdue(calendar.tasks.value, today.value, calendar.now.value.minutes) : []))

/** Шкала — часы бодрствования, но не короче, чем нужно самим задачам. */
const from = computed(() => Math.floor(Math.min(toMinutes(calendar.settings.value.awake.start), ...layout.value.items.map(item => (item.before ? Math.max(0, item.end - 60) : item.start)), ...layout.value.crowds.map(item => item.start)) / 60) * 60)
const to = computed(() => Math.min(1440, Math.ceil(Math.max(toMinutes(calendar.settings.value.awake.end), ...layout.value.items.map(item => item.end), ...layout.value.crowds.map(item => item.end)) / 60) * 60))
const hours = computed(() => Array.from({ length: (to.value - from.value) / 60 + 1 }, (_, i) => from.value + i * 60))
const work = computed(() => {
  const range = calendar.settings.value.work[weekdayOf(props.date)]
  return range && { start: toMinutes(range.start), end: toMinutes(range.end) }
})
const top = (minutes: number) => `${(minutes - from.value) * PX}px`
const preview = computed(() => (drag.state.over === `day:${props.date}:scale` ? drag.state.minutes : null))
const previewSize = computed(() => {
  const task = drag.state.task
  return task && (task.horizon === 'day' || task.horizon === 'week') ? task.duration_min ?? 30 : 30
})

function addAt(event: MouseEvent) {
  const minutes = from.value + (event.clientY - (event.currentTarget as HTMLElement).getBoundingClientRect().top) / PX
  calendar.add({ horizon: 'day', date: props.date, start_time: toClock(snapMinutes(minutes - 15, 30)) })
}

const canResize = (item: Lane) => !item.before && !item.after && !item.task.repeat_of && item.task.status === 'open'
const lengthOf = (task: CalendarTask) => task.duration_min || 30
const stretch = ref<{ id: string; minutes: number } | null>(null)
const sizeOf = (item: Lane) => (stretch.value?.id === item.task.id ? Math.max(MIN_BLOCK, stretch.value.minutes) : item.end - item.start)

/** Нижний край задачи тянут мышью или пальцем; стрелки на клавиатуре меняют длину на 15 минут. */
function startStretch(event: PointerEvent, task: CalendarTask) {
  if (event.button !== 0) return
  const handle = event.currentTarget as HTMLElement
  const start = toMinutes(task.start_time!)
  const scale = handle.closest<HTMLElement>('[data-scale-from]')!
  handle.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => {
    const minutes = resizeTo(start, from.value + (e.clientY - scale.getBoundingClientRect().top) / PX)
    if (stretch.value || Math.abs(e.clientY - event.clientY) > 4) stretch.value = { id: task.id, minutes }
  }
  const stop = (e: Event) => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', stop)
    handle.removeEventListener('pointercancel', stop)
    window.removeEventListener('keydown', escape)
    if (e.type === 'pointerup' && stretch.value) calendar.resize(task, stretch.value.minutes)
    stretch.value = null
  }
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') stop(e) }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', stop)
  handle.addEventListener('pointercancel', stop)
  window.addEventListener('keydown', escape)
}
function nudge(task: CalendarTask, step: number) {
  const start = toMinutes(task.start_time!)
  calendar.resize(task, resizeTo(start, start + lengthOf(task) + step))
}

const scroller = ref<HTMLElement>()
async function showNow() {
  await nextTick()
  if (!scroller.value) return
  const first = lanes.value.find(item => !item.before)?.start ?? from.value
  scroller.value.scrollTop = ((isToday.value ? calendar.now.value.minutes : first) - from.value) * PX - 60
}
onMounted(showNow)
watch(() => props.date, showNow)
</script>

<template>
  <div class="cal-day">
    <nav class="cal-strip" aria-label="Дни недели">
      <button
        v-for="day in week" :key="day.date" type="button" class="cal-strip__day" :data-drop="`day:${day.date}`"
        :class="{ 'is-current': day.date === date, 'is-today': day.date === today, 'is-target': drag.state.over === `day:${day.date}` }"
        :aria-current="day.date === date ? 'date' : undefined"
        @click="calendar.go('day', day.date)"
      >
        <small>{{ WEEKDAYS_SHORT[weekdayOf(day.date)] }}</small>
        <b>{{ dayNumber(day.date) }}</b>
        <LoadBar compact :free="day.load.free" :planned="day.load.planned" />
        <span class="visually-hidden">Открытых задач: {{ day.count }}</span>
      </button>
    </nav>

    <section v-if="late.length" class="cal-panel cal-late">
      <header>
        <h3>Осталось с прошлых дней: {{ late.length }}</h3>
        <AppButton small @click="calendar.moveAll(late, { period, minutes: null })">Всё на сегодня</AppButton>
      </header>
      <MoreList v-slot="{ item }" :items="late" :limit="3"><DayRow :task="item" show-date /></MoreList>
    </section>

    <div class="cal-day__columns">
      <section
        class="cal-panel" :data-drop="`day:${date}`" data-untimed
        :class="{ 'is-target': drag.state.over === `day:${date}:none` }"
      >
        <header>
          <h3>Без времени</h3>
          <AppButton small @click="calendar.add({ horizon: 'day', date })">Добавить</AppButton>
        </header>
        <LoadBar v-if="date >= today" :free="load.free" :planned="load.planned" />
        <p v-if="load.unestimated.length" class="cal-hint">Без оценки времени: {{ load.unestimated.length }}. В расчёт не вошли.</p>
        <MoreList v-slot="{ item }" :items="untimed" :limit="12">
          <component :is="item.repeat_of ? TaskChip : DayRow" :task="item" :warning="overflow.has(item.id) ? 'Не помещается в этот день' : undefined" />
        </MoreList>
        <p v-if="!untimed.length" class="cal-empty">{{ drag.state.task ? 'Отпустите здесь, чтобы убрать время' : 'Здесь задачи дня, которым не важен час' }}</p>
      </section>

      <section ref="scroller" class="cal-panel cal-timeline" aria-label="Шкала времени">
        <div
          class="cal-scale" :style="{ height: `${(to - from) * PX}px` }"
          :data-drop="`day:${date}`" :data-scale-from="from" :data-scale-px="PX" @click.self="addAt"
        >
          <div v-for="hour in hours" :key="hour" class="cal-scale__hour" :style="{ top: top(hour) }"><span>{{ toClock(hour) }}</span></div>
          <div v-if="work" class="cal-scale__work" :style="{ top: top(work.start), height: `${(work.end - work.start) * PX}px` }"><span>Работа</span></div>
          <div v-if="isToday && calendar.now.value.minutes >= from && calendar.now.value.minutes <= to" class="cal-scale__now" :style="{ top: top(calendar.now.value.minutes) }" />
          <div class="cal-scale__tasks">
            <div
              v-for="item in lanes" :key="item.task.id" data-lane class="cal-lane" :class="{ 'is-short': sizeOf(item) < 45, 'is-before': item.before, 'is-after': item.after }"
              :style="{ top: top(item.start), height: `${sizeOf(item) * PX}px`, left: `${(item.lane / item.lanes) * 100}%`, width: `${100 / item.lanes}%` }"
            >
              <TaskChip :task="item.task" :continued="item.before" />
              <span
                v-if="canResize(item)" class="cal-stretch" role="slider" tabindex="0" :aria-label="`Длина: ${item.task.title}`" aria-orientation="vertical"
                aria-valuemin="15" aria-valuemax="1440" :aria-valuenow="lengthOf(item.task)" :aria-valuetext="formatDuration(lengthOf(item.task))"
                @pointerdown.stop="startStretch($event, item.task)" @keydown.down.prevent="nudge(item.task, 15)" @keydown.up.prevent="nudge(item.task, -15)"
              />
              <b v-if="stretch?.id === item.task.id" class="cal-stretch__label num">до {{ toClock(toMinutes(item.task.start_time!) + stretch.minutes) }}, {{ formatDuration(stretch.minutes) }}</b>
            </div>
            <button
              v-for="more in layout.crowds" :key="`crowd-${more.start}`" type="button" class="cal-lane cal-crowd"
              :style="{ top: top(more.start), height: `${(more.end - more.start) * PX}px`, left: `${((more.lanes - 1) / more.lanes) * 100}%`, width: `${100 / more.lanes}%` }"
              @click="opened = more.tasks"
            ><span>Ещё {{ more.tasks.length }}</span></button>
            <div v-if="preview !== null" class="cal-scale__preview" :style="{ top: top(preview), height: `${Math.min(previewSize, 1440 - preview) * PX}px` }">
              {{ toClock(preview) }}, {{ formatDuration(previewSize) }}
            </div>
          </div>
        </div>
      </section>
    </div>
    <CrowdSheet v-if="crowd.length" :tasks="crowd" @close="opened = null" />
  </div>
</template>
