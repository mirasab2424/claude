<script setup lang="ts">
import { computed } from 'vue'
import { Repeat } from '@lucide/vue'
import { AppButton, areaVars } from '@/ui'
import { useCalendar } from '../context'
import { contains, dayAndMonth, dayNumber, monthGrid, periodOf, toMinutes, weekNumber, WEEKDAYS_SHORT } from '../logic/dates'
import { continuing, dayLoad } from '../logic/freeTime'
import { tasksOf } from '../logic/goals'
import { everydayIn } from '../logic/repeats'
import type { IsoDate } from '../logic/types'
import { useDrag } from '../useDrag'
import GoalRow from './GoalRow.vue'

const props = defineProps<{ date: IsoDate }>()
const calendar = useCalendar()
const drag = useDrag()
const SHOWN = 3

const month = computed(() => periodOf('month', props.date))
const goals = computed(() => tasksOf(month.value, calendar.tasks.value))
const today = computed(() => calendar.now.value.date)
const everyday = computed(() => everydayIn(calendar.tasks.value))
function cellOf(date: IsoDate) {
  const own = tasksOf(periodOf('day', date), calendar.tasks.value)
  const tails = continuing(date, calendar.tasks.value, toMinutes(calendar.settings.value.awake.start))
  const tasks = [...tails, ...own.filter(task => !everyday.value(task))]
  return { total: own.length + tails.length, everyday: own.length + tails.length - tasks.length, shown: tasks.slice(0, SHOWN), more: Math.max(0, tasks.length - SHOWN) }
}
const weeks = computed(() => monthGrid(props.date).map(days => ({
  from: days[0]!,
  number: weekNumber(days[0]!),
  count: tasksOf(periodOf('week', days[0]!), calendar.tasks.value).length,
  days: days.map(date => ({
    date,
    ...cellOf(date),
    over: dayLoad(date, calendar.tasks.value, calendar.settings.value, calendar.now.value).left < 0,
  })),
})))
</script>

<template>
  <div class="cal-month">
    <section class="cal-panel cal-month__goals" :data-drop="`month:${month.from}`" :class="{ 'is-target': drag.state.over === `month:${month.from}` }">
      <header>
        <h3>Цели месяца</h3>
        <AppButton small @click="calendar.add({ horizon: 'month', date: month.from })">Добавить</AppButton>
      </header>
      <GoalRow v-for="goal in goals" :key="goal.id" :goal="goal" :period="month" />
      <p v-if="!goals.length" class="cal-empty">Добавьте, к чему хотите прийти за месяц. Дела недели станут шагами к этому.</p>
    </section>

    <div class="cal-grid">
      <span aria-hidden="true" />
      <span v-for="name in WEEKDAYS_SHORT" :key="name" class="cal-grid__name">{{ name }}</span>
      <template v-for="week in weeks" :key="week.from">
        <button
          type="button" class="cal-grid__week" :data-drop="`week:${week.from}`" :class="{ 'is-target': drag.state.over === `week:${week.from}` }"
          :aria-label="`Открыть неделю ${week.number}, задач недели: ${week.count}`" @click="calendar.go('week', week.from)"
        >
          {{ week.number }}<i v-if="week.count" />
        </button>
        <div
          v-for="day in week.days" :key="day.date" class="cal-cell" :data-drop="`day:${day.date}`"
          :class="{ 'is-outside': !contains(month, day.date), 'is-today': day.date === today, 'is-target': drag.state.over === `day:${day.date}` }"
        >
          <button
            type="button" class="cal-cell__open" :aria-label="`${dayAndMonth(day.date)}, задач: ${day.total}${day.over ? ', не всё помещается' : ''}`"
            @click="calendar.go('day', day.date)"
          >
            <b>{{ dayNumber(day.date) }}</b><i v-if="day.over" class="cal-cell__over" />
          </button>
          <button
            v-for="task in day.shown" :key="task.id" type="button" class="cal-cell__task"
            :class="[`cal-chip--${task.importance}`, { 'is-done': task.status === 'done', 'is-dragged': drag.state.task?.id === task.id, 'is-picked': calendar.isPicked(task) }]"
            :style="areaVars(calendar.areaOf(task)?.color)" :aria-label="task.title"
            @pointerdown="drag.start($event, task)" @click="calendar.open(task, $event)"
          ><span>{{ task.title }}</span></button>
          <small v-if="day.more">ещё {{ day.more }}</small>
          <small v-if="day.everyday" class="cal-cell__everyday"><Repeat :size="12" aria-hidden="true" />{{ day.everyday }}</small>
        </div>
      </template>
    </div>
  </div>
</template>
