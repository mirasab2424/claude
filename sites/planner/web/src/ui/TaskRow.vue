<script setup lang="ts">
import { ArrowRight, CalendarDays, FlaskConical, MapPin, MessageSquareText, Repeat } from '@lucide/vue'
import { computed, ref } from 'vue'
import AreaTag from './AreaTag.vue'
import IconButton from './IconButton.vue'
import TaskCheck from './TaskCheck.vue'
import { addDays, formatDuration, relativeDay, toMinutes, toTime } from './dates'
import { areaVars } from './labels'
import type { AreaView, TaskView } from './types'

/**
 * Строка задачи для любого списка. Кружок — выполнить, касание — открыть карточку,
 * смахивание влево (или стрелка при наведении) — перенести на завтра.
 */
const props = defineProps<{
  task: TaskView
  today: string
  area?: AreaView | null
  place?: string | null
  /** Показать дату: для просроченных и смешанных списков. */
  showDate?: boolean
  /** Время начала прошло, а задача открыта: время выделяется. */
  late?: boolean
  /** Разрешить перенос на завтра. */
  canMove?: boolean
}>()
const emit = defineEmits<{ toggle: []; open: []; move: [] }>()

const end = computed(() =>
  props.task.start_time && props.task.duration_min ? toTime(toMinutes(props.task.start_time) + props.task.duration_min) : null)
const moveLabel = computed(() => `Перенести на завтра, ${relativeDay(addDays(props.today, 1), '')}`)

const THRESHOLD = 88
const dx = ref(0)
let start: { x: number; y: number } | null = null
let swiped = false

function down(e: PointerEvent) {
  swiped = false
  if (props.canMove && e.pointerType === 'touch') start = { x: e.clientX, y: e.clientY }
}
function move(e: PointerEvent) {
  if (!start) return
  const x = e.clientX - start.x
  if (!dx.value && Math.abs(e.clientY - start.y) > Math.abs(x)) { start = null; return }
  if (x < -8) {
    if (!swiped) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    swiped = true
    dx.value = Math.max(-132, x)
  } else dx.value = 0
}
function up(e: PointerEvent) {
  if (start && e.type === 'pointerup' && dx.value < -THRESHOLD) emit('move')
  start = null
  dx.value = 0
}
const open = () => { if (!swiped) emit('open') }
</script>

<template>
  <div class="outer" :class="{ swiping: dx }">
    <span v-if="canMove && dx" class="behind" :class="{ ready: dx < -THRESHOLD }" aria-hidden="true">Завтра <ArrowRight :size="18" /></span>
    <div
      class="task"
      :class="[task.importance, task.status]"
      :style="{ ...areaVars(area?.color), transform: dx ? `translateX(${dx}px)` : undefined }"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
    >
      <TaskCheck :importance="task.importance" :status="task.status" :title="task.title" @toggle="emit('toggle')" />
      <button type="button" class="main" @click="open">
        <span class="title">{{ task.title }}</span>
        <span class="meta">
          <AreaTag v-if="area" :area="area" />
          <span v-if="showDate && task.date"><CalendarDays :size="14" aria-hidden="true" />{{ relativeDay(task.date, today) }}</span>
          <span v-if="!task.start_time && task.duration_min">{{ formatDuration(task.duration_min) }}</span>
          <span v-if="place"><MapPin :size="14" aria-hidden="true" />{{ place }}</span>
          <Repeat v-if="task.repeat_rule" :size="14" aria-label="Повторяется" />
          <MessageSquareText v-if="task.notes" :size="14" aria-label="Есть заметки" />
          <FlaskConical v-if="task.is_test" :size="14" aria-label="Тестовая запись" />
        </span>
      </button>
      <IconButton v-if="canMove && task.status === 'open'" class="tomorrow" :label="moveLabel" @click="emit('move')"><ArrowRight :size="20" /></IconButton>
      <span v-if="task.start_time" class="time num" :class="{ late }" :title="late ? 'Время прошло' : undefined">{{ task.start_time.slice(0, 5) }}<small v-if="end">{{ end }}</small></span>
      <slot name="after" />
    </div>
  </div>
</template>

<style scoped>
.outer { position: relative; overflow: hidden; border-radius: var(--r-m); }
.behind { position: absolute; inset: 0; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding-right: var(--s4); background: var(--surface-2); color: var(--ink-2); font-weight: 600; }
.behind.ready { background: var(--action); color: var(--on-action); }
.task { position: relative; display: flex; align-items: center; gap: var(--s1); min-height: 64px; padding: 6px 14px 6px 6px; background: var(--surface); touch-action: pan-y; transition: transform var(--slow) var(--ease); }
.swiping .task { transition: none; }
.main { flex: 1; align-self: stretch; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 4px; text-align: left; border-radius: var(--r-s); }
.title { overflow-wrap: anywhere; line-height: 1.3; font-weight: 500; }
.main:active { background: var(--surface-2); }
.main { transition: background var(--fast); }
.must .title { font-weight: 650; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; color: var(--ink-2); font-size: var(--text-xs); }
.meta:empty { display: none; }
.meta > span { display: inline-flex; align-items: center; gap: 4px; }
.done .title, .skipped .title { color: var(--ink-3); text-decoration: line-through; text-decoration-thickness: 1px; }
.time { display: grid; justify-items: end; font-size: 1.5rem; font-weight: 700; line-height: 1; }
.time small { margin-top: 2px; font-size: 1rem; font-weight: 500; color: var(--ink-3); }
.time.late { color: var(--accent); }
.done .time, .skipped .time { color: var(--ink-3); }
.tomorrow { display: none; color: var(--ink-2); }
@media (hover: hover) {
  .tomorrow { display: inline-grid; opacity: 0; }
  .task:hover .tomorrow, .tomorrow:focus-visible { opacity: 1; }
}
</style>
