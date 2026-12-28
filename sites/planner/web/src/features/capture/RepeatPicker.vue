<script setup lang="ts">
import { computed } from 'vue'
import { ChoiceRow } from '@/ui'
import { localDay, splitDay, weekday, type Day } from './day'
import { describeRepeat, formatRule, parseRule, type Freq, type Repeat } from './repeat'

/** Выбор повтора: частые варианты в одно касание, шаг и дни недели — когда повтор уже выбран. */
const props = defineProps<{ start?: Day | null }>()
const model = defineModel<string | null>({ required: true })

const start = computed(() => props.start ?? localDay(new Date()))
const rule = computed(() => parseRule(model.value))
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const NAMES = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']

const make = (freq: Freq): Repeat => {
  const [, month, day] = splitDay(start.value)
  return {
    freq, interval: 1,
    ...(freq === 'WEEKLY' ? { byDay: [weekday(start.value)] } : {}),
    ...(freq === 'MONTHLY' || freq === 'YEARLY' ? { byMonthDay: day } : {}),
    ...(freq === 'YEARLY' ? { byMonth: month } : {}),
  }
}
const OPTIONS: { value: Freq | null; label: string }[] = [
  { value: null, label: 'Нет' }, { value: 'DAILY', label: 'Каждый день' }, { value: 'WEEKLY', label: 'По дням недели' },
  { value: 'MONTHLY', label: 'Каждый месяц' }, { value: 'YEARLY', label: 'Каждый год' },
]
const freq = computed<Freq | null>({
  get: () => rule.value?.freq ?? null,
  set: (v) => { model.value = v ? formatRule(v === rule.value?.freq ? rule.value : { ...make(v), until: rule.value?.until }) : null },
})
const change = (part: Partial<Repeat>) => { if (rule.value) model.value = formatRule({ ...rule.value, ...part }) }

const days = computed(() => rule.value?.byDay ?? [weekday(start.value)])
function toggle(day: number) {
  const next = days.value.includes(day) ? days.value.filter((d) => d !== day) : [...days.value, day]
  // Последний день снять нельзя: повтор без дней ничего не значит
  if (next.length) change({ byDay: next })
}
const UNIT: Record<Freq, string> = { DAILY: 'дн.', WEEKLY: 'нед.', MONTHLY: 'мес.', YEARLY: 'г.' }
const setInterval = (e: Event) => {
  const n = Math.round(Number((e.target as HTMLInputElement).value))
  change({ interval: Math.min(99, Math.max(1, n || 1)) })
}
</script>

<template>
  <div class="repeat">
    <ChoiceRow v-model="freq" :options="OPTIONS" label="Повтор" />
    <template v-if="rule">
      <div v-if="rule.freq === 'WEEKLY'" class="days" role="group" aria-label="Дни недели">
        <button v-for="(d, i) in DAYS" :key="d" type="button" :aria-pressed="days.includes(i)" :aria-label="NAMES[i]" @click="toggle(i)">{{ d }}</button>
      </div>
      <div class="fine">
        <label>Раз в<input type="number" inputmode="numeric" min="1" max="99" :value="rule.interval" @change="setInterval" />{{ UNIT[rule.freq] }}</label>
        <label>до<input type="date" :min="start" :value="rule.until ?? ''" @change="change({ until: ($event.target as HTMLInputElement).value || undefined })" /></label>
      </div>
      <p>{{ describeRepeat(rule) }}</p>
    </template>
  </div>
</template>

<style scoped>
.repeat { display: grid; gap: var(--s2); }
.days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.days button { min-height: var(--tap); border-radius: 12px; background: var(--surface-2); font-size: var(--text-s); font-weight: 550; }
.days button[aria-pressed='true'] { background: var(--action); color: var(--on-action); }
.fine { display: flex; flex-wrap: wrap; gap: var(--s2) var(--s4); }
label { display: inline-flex; align-items: center; gap: var(--s2); color: var(--ink-2); font-size: var(--text-s); }
input { height: var(--tap); padding: 0 10px; border: 0; border-radius: 12px; background: var(--surface-2); color: var(--ink); font-size: 1rem; }
input[type='number'] { width: 4rem; }
p { color: var(--ink-2); font-size: var(--text-s); }
p::first-letter { text-transform: uppercase; }
</style>
