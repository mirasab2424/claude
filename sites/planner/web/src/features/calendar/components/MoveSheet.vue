<script setup lang="ts">
import { computed, ref } from 'vue'
import { AppButton, AppSheet, formatDuration, plural } from '@/ui'
import { useCalendar } from '../context'
import { addDays, dayAndMonth, periodOf, toMinutes, weekdayOf } from '../logic/dates'
import { dayLoad, findSlot } from '../logic/freeTime'
import type { DropTarget } from '../logic/move'
import type { CalendarTask } from '../logic/types'

/** Перенос без перетаскивания: в два касания, с клавиатуры и с экранным диктором. */
const props = defineProps<{ tasks: CalendarTask[] }>()
const emit = defineEmits<{ move: [target: DropTarget]; close: [] }>()
const calendar = useCalendar()

const single = computed(() => (props.tasks.length === 1 ? props.tasks[0]! : null))
const title = computed(() => (single.value ? `Перенести «${single.value.title}»` : `Перенести ${props.tasks.length} ${plural(props.tasks.length, 'задачу', 'задачи', 'задач')}`))
const ids = new Set(props.tasks.map(task => task.id))
const others = computed(() => calendar.tasks.value.filter(task => !ids.has(task.id)))

const today = computed(() => calendar.now.value.date)
const own = single.value?.horizon === 'day' ? single.value.date : null
const date = ref(own && own >= today.value ? own : today.value)
const time = ref(single.value?.start_time ?? '')

const quick = computed(() => {
  const saturday = addDays(today.value, (5 - weekdayOf(today.value) + 7) % 7)
  const days = [
    { name: 'Сегодня', date: today.value },
    { name: 'Завтра', date: addDays(today.value, 1) },
    { name: 'В субботу', date: saturday },
  ].filter((day, i, all) => all.findIndex(other => other.date === day.date) === i)
  return days.map(day => {
    const { left } = dayLoad(day.date, others.value, calendar.settings.value, calendar.now.value)
    return { ...day, hint: left > 0 ? `свободно ${formatDuration(left)}` : 'места нет' }
  })
})
const slot = computed(() => (date.value && single.value
  ? findSlot(date.value, single.value.duration_min ?? 30, others.value, calendar.settings.value, calendar.now.value)
  : null))

function save() {
  if (date.value) emit('move', { period: periodOf('day', date.value), ...(single.value && { minutes: time.value ? toMinutes(time.value) : null }) })
}
</script>

<template>
  <AppSheet open :side="false" :label="title" @close="emit('close')">
    <template #header><h2>{{ title }}</h2></template>
    <div class="cal-quick">
      <button v-for="day in quick" :key="day.name" type="button" @click="emit('move', { period: periodOf('day', day.date) })">
        <b>{{ day.name }}</b><small>{{ day.hint }}</small>
      </button>
      <button type="button" @click="emit('move', { period: periodOf('week', today) })"><b>На этой неделе</b><small>без дня</small></button>
      <button type="button" @click="emit('move', { period: periodOf('week', addDays(today, 7)) })"><b>На следующей неделе</b><small>без дня</small></button>
    </div>
    <form class="cal-form" @submit.prevent="save">
      <label>День <input v-model="date" type="date" required></label>
      <label v-if="single">Время <input v-model="time" type="time" step="300"></label>
      <AppButton v-if="slot && slot !== time" small @click="time = slot">Свободно с {{ slot }}</AppButton>
      <AppButton kind="primary" type="submit">Перенести{{ date ? ` на ${dayAndMonth(date)}` : '' }}</AppButton>
    </form>
  </AppSheet>
</template>
