<script setup lang="ts">
import { ArrowRight, Repeat } from '@lucide/vue'
import { computed } from 'vue'
import { IconButton, TaskCheck, areaVars, formatDuration } from '@/ui'
import { useCalendar } from '../context'
import { dayAndMonth } from '../logic/dates'
import type { CalendarTask } from '../logic/types'
import { useDrag } from '../useDrag'

const props = defineProps<{ task: CalendarTask; warning?: string; continued?: boolean }>()
const calendar = useCalendar()
const drag = useDrag()

const area = computed(() => calendar.areaOf(props.task))
const goal = computed(() => calendar.tree.value.path(props.task).at(-1))
const meta = computed(() => [
  props.continued ? `идёт с ${dayAndMonth(props.task.date!)}, ${props.task.start_time}` : props.task.start_time,
  props.task.duration_min !== null && formatDuration(props.task.duration_min),
  area.value?.name,
  props.task.repeat_of && 'повтор',
  props.task.is_test && 'тест',
].filter(Boolean).join(' · '))
</script>

<template>
  <div
    class="cal-chip"
    :class="[`cal-chip--${task.importance}`, { 'is-done': task.status === 'done', 'is-repeat': task.repeat_of, 'is-dragged': drag.state.task?.id === task.id, 'is-picked': calendar.isPicked(task) }]"
    :style="areaVars(area?.color)"
    @pointerdown="!continued && drag.start($event, task)"
  >
    <span v-if="task.repeat_of" class="cal-chip__repeat"><Repeat :size="18" aria-label="Повтор" /></span>
    <TaskCheck v-else :importance="task.importance" :status="task.status" :title="task.title" :size="24" @toggle="calendar.toggle(task)" />
    <button type="button" class="cal-chip__body" @click="calendar.open(task, $event)">
      <span class="cal-chip__title">{{ task.title }}</span>
      <span v-if="meta" class="cal-chip__meta">{{ meta }}</span>
      <span v-if="goal" class="cal-chip__meta cal-chip__goal">к цели «{{ goal.title }}»</span>
      <span v-if="warning" class="cal-chip__warning">{{ warning }}</span>
    </button>
    <IconButton v-if="!task.repeat_of" :label="`Перенести: ${task.title}`" @click="calendar.askMove(task)"><ArrowRight :size="20" /></IconButton>
  </div>
</template>
