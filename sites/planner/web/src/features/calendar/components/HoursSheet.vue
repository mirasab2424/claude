<script setup lang="ts">
import { computed, reactive } from 'vue'
import { AppButton, AppSheet } from '@/ui'
import { toMinutes, WEEKDAYS_SHORT } from '../logic/dates'
import type { DaySettings } from '../logic/freeTime'

const props = defineProps<{ settings: DaySettings }>()
const emit = defineEmits<{ save: [settings: DaySettings]; close: [] }>()

const form = reactive({
  awake: { ...props.settings.awake },
  days: props.settings.work.map(range => ({ on: range !== null, start: range?.start ?? '09:00', end: range?.end ?? '18:00' })),
  routine: props.settings.routine_min / 60,
})
/** Чаще всего дни одинаковые: заполнили первый — остальные одним касанием. */
const first = computed(() => form.days.find(day => day.on))
function fill(count: number) {
  const sample = first.value ?? form.days[0]!
  const { start, end } = sample
  form.days.forEach((day, i) => Object.assign(day, { on: i < count, start, end }))
}

const error = computed(() => {
  const ranges = [form.awake, ...form.days.filter(day => day.on)]
  if (ranges.some(range => !range.start || !range.end)) return 'Укажите начало и конец'
  return ranges.some(range => toMinutes(range.end) <= toMinutes(range.start)) ? 'Конец должен быть позже начала' : ''
})

function save() {
  if (error.value) return
  emit('save', {
    awake: { ...form.awake },
    work: form.days.map(day => (day.on ? { start: day.start, end: day.end } : null)),
    routine_min: Math.round(Math.max(0, Math.min(16, form.routine || 0)) * 60),
  })
}
</script>

<template>
  <AppSheet open :side="false" label="Мои часы" @close="emit('close')">
    <template #header><h2>Мои часы</h2></template>
    <p class="cal-hint">По ним календарь считает, сколько задач поместится в день.</p>
    <form class="cal-form" @submit.prevent="save">
      <fieldset>
        <legend>Работа</legend>
        <div class="cal-presets">
          <AppButton small @click="fill(5)">Пн–Пт</AppButton>
          <AppButton small @click="fill(6)">Пн–Сб</AppButton>
          <AppButton small @click="fill(0)">Нет</AppButton>
        </div>
        <div v-for="(day, i) in form.days" :key="i" class="cal-hours">
          <label><input v-model="day.on" type="checkbox"> {{ WEEKDAYS_SHORT[i] }}</label>
          <template v-if="day.on">
            <input v-model="day.start" type="time" :aria-label="`${WEEKDAYS_SHORT[i]}: начало работы`">
            <input v-model="day.end" type="time" :aria-label="`${WEEKDAYS_SHORT[i]}: конец работы`">
          </template>
          <span v-else class="cal-hint">выходной</span>
        </div>
      </fieldset>
      <fieldset>
        <legend>Не сплю</legend>
        <div class="cal-hours">
          <input v-model="form.awake.start" type="time" aria-label="Подъём">
          <input v-model="form.awake.end" type="time" aria-label="Отбой">
        </div>
      </fieldset>
      <label>Еда, дорога и быт, часов в день <input v-model.number="form.routine" type="number" min="0" max="16" step="0.5"></label>
      <p v-if="error" class="cal-error" role="alert">{{ error }}</p>
      <AppButton kind="primary" type="submit" :disabled="!!error">Сохранить</AppButton>
    </form>
  </AppSheet>
</template>
