<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'
import { computed } from 'vue'
import { IconButton, TaskRow } from '@/ui'
import { useCalendar } from '../context'
import type { CalendarTask } from '../logic/types'
import { useDrag } from '../useDrag'

/** Общая строка задачи плюс то, что есть только в календаре: перенос, цель и «не помещается». */
const props = defineProps<{ task: CalendarTask; warning?: string; showDate?: boolean }>()
const calendar = useCalendar()
const drag = useDrag()
const goal = computed(() => calendar.tree.value.path(props.task).at(-1))

/** Общая строка не передаёт событие, поэтому Ctrl и Shift ловим раньше неё. */
function modified(event: MouseEvent) {
  if (!event.ctrlKey && !event.metaKey && !event.shiftKey) return
  event.stopPropagation()
  calendar.open(props.task, event)
}
</script>

<template>
  <div class="cal-row" :class="{ 'is-dragged': drag.state.task?.id === task.id, 'is-picked': calendar.isPicked(task) }" @pointerdown="drag.start($event, task)">
    <TaskRow
      :task="task" :today="calendar.now.value.date" :area="calendar.areaOf(task)" :show-date="showDate"
      @toggle="calendar.toggle(task)" @open="calendar.open(task)" @click.capture="modified"
    >
      <template #after>
        <IconButton :label="`Перенести: ${task.title}`" @click="calendar.askMove(task)"><ArrowRight :size="20" /></IconButton>
      </template>
    </TaskRow>
    <p v-if="goal || warning" class="cal-row__more">
      <span v-if="goal">к цели «{{ goal.title }}»</span>
      <strong v-if="warning">{{ warning }}</strong>
    </p>
  </div>
</template>
