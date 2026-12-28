<script setup lang="ts">
import { ArrowRight, Plus } from '@lucide/vue'
import { computed } from 'vue'
import { IconButton, TaskCheck, areaVars } from '@/ui'
import { useCalendar } from '../context'
import { dayAndMonth, monthName, periodOf, periodTitle, type Period } from '../logic/dates'
import { nextHorizon } from '../logic/goals'
import type { CalendarTask } from '../logic/types'
import { useDrag } from '../useDrag'

const props = defineProps<{
  goal: CalendarTask
  /** Период на экране: новый шаг попадёт в него. */
  period: Period
}>()
const calendar = useCalendar()
const drag = useDrag()

const steps = computed(() => calendar.tree.value.steps(props.goal.id))
const percent = computed(() => Math.round(calendar.tree.value.progress(props.goal) * 100))

function when(step: CalendarTask): string {
  if (!step.date) return 'без даты'
  if (step.horizon === 'day') return dayAndMonth(step.date)
  return step.horizon === 'month' ? monthName(step.date) : periodTitle(periodOf(step.horizon, step.date))
}

function addStep() {
  const { period, goal } = props
  const today = calendar.now.value.date
  // В периоде того же размера шаг мельче на ступень, и по умолчанию он ближайший, а не первый в году.
  const horizon = period.horizon === goal.horizon ? nextHorizon(goal.horizon)! : period.horizon
  const date = today >= period.from && today <= period.to ? today : period.from
  calendar.add({ horizon, date: periodOf(horizon, date).from, parent_id: goal.id })
}
</script>

<template>
  <div
    class="cal-goal" :class="{ 'is-done': goal.status === 'done', 'is-dragged': drag.state.task?.id === goal.id, 'is-picked': calendar.isPicked(goal) }"
    :style="areaVars(calendar.areaOf(goal)?.color)"
  >
    <div class="cal-goal__head" @pointerdown="drag.start($event, goal)">
      <TaskCheck :importance="goal.importance" :status="goal.status" :title="goal.title" :size="24" @toggle="calendar.toggle(goal)" />
      <button type="button" class="cal-chip__body" @click="calendar.open(goal, $event)">
        <span class="cal-chip__title">{{ goal.title }}</span>
      </button>
      <span class="cal-goal__percent">{{ percent }}%</span>
      <IconButton :label="`Добавить шаг к цели: ${goal.title}`" @click="addStep"><Plus :size="20" /></IconButton>
      <IconButton :label="`Перенести: ${goal.title}`" @click="calendar.askMove(goal)"><ArrowRight :size="20" /></IconButton>
    </div>
    <div class="cal-goal__bar" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" :aria-label="`Прогресс: ${goal.title}`">
      <i :style="{ width: `${percent}%` }" />
    </div>
    <details v-if="steps.length" class="cal-goal__steps">
      <summary>Шаги: {{ steps.length }}</summary>
      <button v-for="step in steps" :key="step.id" type="button" class="cal-goal__step" :class="{ 'is-done': step.status === 'done' }" @click="calendar.open(step)">
        <span>{{ step.title }}</span><small>{{ when(step) }}</small>
      </button>
    </details>
  </div>
</template>
