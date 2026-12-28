<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { computed } from 'vue'
import { AppButton, IconButton, formatDuration } from '@/ui'
import { PlanButton } from '@/features/plan'
import { useCalendar } from '../context'
import { dayAndMonth, daysOf, periodOf, toMinutes, weekdayOf, WEEKDAYS_SHORT } from '../logic/dates'
import { continuing, weekLoad } from '../logic/freeTime'
import { tasksOf } from '../logic/goals'
import type { IsoDate } from '../logic/types'
import { useDrag } from '../useDrag'
import GoalRow from './GoalRow.vue'
import LoadBar from './LoadBar.vue'
import MoreList from './MoreList.vue'
import TaskChip from './TaskChip.vue'

const props = defineProps<{ date: IsoDate }>()
const calendar = useCalendar()
const drag = useDrag()

const week = computed(() => periodOf('week', props.date))
const today = computed(() => calendar.now.value.date)
const load = computed(() => weekLoad(props.date, calendar.tasks.value, calendar.settings.value, calendar.now.value))
const isPast = computed(() => week.value.to < today.value)
const days = computed(() => daysOf(week.value).map((date, i) => {
  const day = load.value.days[i]!
  return { date, load: day, overflow: new Set(day.overflow.map(task => task.id)), tasks: tasksOf(periodOf('day', date), calendar.tasks.value),
    // Хвост, который кончается до подъёма, на следующий день не показываем.
    tails: continuing(date, calendar.tasks.value, toMinutes(calendar.settings.value.awake.start)) }
}))
const own = computed(() => tasksOf(week.value, calendar.tasks.value))
// Задача недели с шагами ведёт себя как цель: показываем её прогресс.
const goals = computed(() => own.value.filter(task => calendar.tree.value.steps(task.id).length))
const loose = computed(() => own.value.filter(task => !calendar.tree.value.steps(task.id).length))
const stalled = computed(() => (isPast.value ? [] : calendar.tree.value.stalled(week.value).filter(task => task.horizon !== 'week')))
</script>

<template>
  <div class="cal-week">
    <div class="cal-week__side">
      <section v-if="!isPast" class="cal-panel cal-week__time">
        <h3>Время на неделе</h3>
        <LoadBar :free="load.free" :planned="load.planned" />
        <p class="cal-hint">Личных часов: {{ formatDuration(load.free) }}, занято задачами: {{ formatDuration(load.planned) }}.</p>
        <p v-if="load.unestimated.length" class="cal-hint">Без оценки времени: {{ load.unestimated.length }}. В расчёт не вошли.</p>
        <PlanButton :date="date" scope="week" />
      </section>

      <section class="cal-panel" :data-drop="`week:${week.from}`" :class="{ 'is-target': drag.state.over === `week:${week.from}` }">
        <header>
          <h3>На неделе, день не выбран</h3>
          <AppButton small @click="calendar.add({ horizon: 'week', date: week.from })">Добавить</AppButton>
        </header>
        <GoalRow v-for="task in goals" :key="task.id" :goal="task" :period="week" />
        <MoreList v-slot="{ item }" :items="loose"><TaskChip :task="item" /></MoreList>
        <p v-if="!own.length" class="cal-empty">Сюда можно складывать всё, что нужно успеть за неделю</p>
      </section>

      <section v-if="stalled.length" class="cal-panel cal-week__stalled">
        <h3>Цели без шагов на этой неделе</h3>
        <p class="cal-hint">Перетащите цель на день, и там появится шаг к ней.</p>
        <GoalRow v-for="goal in stalled" :key="goal.id" :goal="goal" :period="week" />
      </section>
    </div>

    <div class="cal-week__days">
      <section
        v-for="day in days" :key="day.date" class="cal-panel cal-weekday" :data-drop="`day:${day.date}`"
        :class="{ 'is-today': day.date === today, 'is-past': day.date < today, 'is-target': drag.state.over === `day:${day.date}` }"
      >
        <header>
          <button type="button" class="cal-weekday__name" @click="calendar.go('day', day.date)">
            <b>{{ WEEKDAYS_SHORT[weekdayOf(day.date)] }}</b> {{ dayAndMonth(day.date) }}
          </button>
          <IconButton :label="`Добавить задачу на ${dayAndMonth(day.date)}`" @click="calendar.add({ horizon: 'day', date: day.date })"><Plus :size="20" /></IconButton>
        </header>
        <LoadBar v-if="day.date >= today" :free="day.load.free" :planned="day.load.planned" />
        <TaskChip v-for="task in day.tails" :key="`tail-${task.id}`" :task="task" continued />
        <MoreList v-slot="{ item }" :items="day.tasks"><TaskChip :task="item" :warning="day.overflow.has(item.id) ? 'Не помещается' : undefined" /></MoreList>
      </section>
    </div>
  </div>
</template>
