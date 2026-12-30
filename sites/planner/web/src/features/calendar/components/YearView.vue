<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, areaVars } from '@/ui'
import { useCalendar } from '../context'
import { contains, monthName, monthsOf, periodOf } from '../logic/dates'
import { tasksOf } from '../logic/goals'
import { everydayIn } from '../logic/repeats'
import type { IsoDate } from '../logic/types'
import { useDrag } from '../useDrag'
import GoalRow from './GoalRow.vue'

const props = defineProps<{ date: IsoDate }>()
const calendar = useCalendar()
const drag = useDrag()
const SHOWN = 4

const year = computed(() => periodOf('year', props.date))
const goals = computed(() => tasksOf(year.value, calendar.tasks.value))
const everyday = computed(() => everydayIn(calendar.tasks.value))
const months = computed(() => monthsOf(props.date).map(period => {
  const small = calendar.tasks.value.filter(task =>
    (task.horizon === 'day' || task.horizon === 'week') && task.status !== 'skipped' && !everyday.value(task) && task.date !== null && contains(period, task.date))
  return { period, goals: tasksOf(period, calendar.tasks.value), total: small.length, done: small.filter(task => task.status === 'done').length }
}))
</script>

<template>
  <div class="cal-year">
    <section class="cal-panel" :data-drop="`year:${year.from}`" :class="{ 'is-target': drag.state.over === `year:${year.from}` }">
      <header>
        <h3>Цели года</h3>
        <AppButton small @click="calendar.add({ horizon: 'year', date: year.from })">Добавить</AppButton>
      </header>
      <p v-if="goals.length" class="cal-hint">Перетащите цель на месяц, и там появится шаг к ней.</p>
      <GoalRow v-for="goal in goals" :key="goal.id" :goal="goal" :period="year" />
      <p v-if="!goals.length" class="cal-empty">Начните с одной-двух целей. Их можно будет разбить на месяцы, недели и дни.</p>
    </section>

    <div class="cal-year__months">
      <section
        v-for="month in months" :key="month.period.from" class="cal-panel cal-monthcard" :data-drop="`month:${month.period.from}`"
        :class="{ 'is-today': contains(month.period, calendar.now.value.date), 'is-target': drag.state.over === `month:${month.period.from}` }"
      >
        <button type="button" class="cal-monthcard__name" @click="calendar.go('month', month.period.from)">{{ monthName(month.period.from) }}</button>
        <button
          v-for="goal in month.goals.slice(0, SHOWN)" :key="goal.id" type="button" class="cal-monthcard__goal"
          :class="{ 'is-done': goal.status === 'done', 'is-dragged': drag.state.task?.id === goal.id, 'is-picked': calendar.isPicked(goal) }" :style="areaVars(calendar.areaOf(goal)?.color)"
          @pointerdown="drag.start($event, goal)" @click="calendar.open(goal, $event)"
        >{{ goal.title }}</button>
        <small v-if="month.goals.length > SHOWN">ещё {{ month.goals.length - SHOWN }}</small>
        <small v-if="month.total">Сделано {{ month.done }} из {{ month.total }}</small>
      </section>
    </div>
  </div>
</template>
