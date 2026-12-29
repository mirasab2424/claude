<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Area, Task } from '@/core/types'
import { guessArea } from '@/features/capture/areas'
import { describeRepeat } from '@/features/capture/repeat'
import { AppButton, AppSheet, AutoText, ChoiceRow } from '@/ui'
import { ruleFor, spread, type HabitDraft } from './logic/habits'

/** Новая привычка: название и сколько раз в неделю. Остальное уже заполнено. */
export interface HabitSeed { title: string; area_id?: string | null; duration_min?: number | null; place_id?: string | null; notes?: string; is_test?: boolean; tried?: Task }
const props = defineProps<{ open: boolean; seed: HabitSeed; areas: Area[]; candidates: Task[] }>()
const emit = defineEmits<{ close: []; save: [draft: HabitDraft]; adopt: [task: Task] }>()

const DAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const FULL = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье']
const TIMES = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }))
const LENGTHS = [{ value: null, label: 'Не важно' }, { value: 10, label: '10 мин' }, { value: 20, label: '20 мин' }, { value: 30, label: '30 мин' }, { value: 60, label: '1 час' }]

const title = ref('')
const days = ref<number[]>(spread(3))
const length = ref<number | null>(null)
watch(() => props.open, (open) => {
  if (!open) return
  title.value = props.seed.title
  days.value = [...spread(props.seed.tried ? 2 : 3)]
  length.value = props.seed.duration_min ?? null
}, { immediate: true })

const times = computed({ get: () => days.value.length, set: (n) => { days.value = [...spread(n)] } })
const lengths = computed(() =>
  LENGTHS.some((l) => l.value === length.value) ? LENGTHS : [...LENGTHS, { value: length.value, label: `${length.value} мин` }])
function toggle(d: number) {
  const next = days.value.includes(d) ? days.value.filter((x) => x !== d) : [...days.value, d].sort((a, b) => a - b)
  if (next.length) days.value = next
}
function save() {
  const name = title.value.trim()
  if (!name) return
  emit('save', {
    title: name.slice(0, 300), days: days.value, duration_min: length.value,
    area_id: props.seed.area_id ?? guessArea(name, props.areas)?.id ?? null,
    place_id: props.seed.place_id, notes: props.seed.notes, is_test: props.seed.is_test, tried: props.seed.tried,
  })
}
</script>

<template>
  <AppSheet :open="open" label="Новая привычка" :side="false" @close="emit('close')">
    <template #header><h2>Новая привычка</h2></template>
    <form class="form" @submit.prevent="save">
      <AutoText v-model="title" single-line label="Название привычки" placeholder="Например, растяжка" @enter="save" />
      <div>
        <h3>Сколько раз в неделю</h3>
        <ChoiceRow v-model="times" :options="TIMES" label="Сколько раз в неделю" segmented />
      </div>
      <div>
        <h3>Когда удобнее</h3>
        <div class="days">
          <button v-for="(d, i) in DAYS" :key="d" type="button" :aria-pressed="days.includes(i)" :aria-label="FULL[i]" @click="toggle(i)">{{ d }}</button>
        </div>
        <p>В календаре: {{ describeRepeat(ruleFor(days)) }}. Сделали в другой день, он тоже засчитается.</p>
      </div>
      <div>
        <h3>Сколько времени</h3>
        <ChoiceRow v-model="length" :options="lengths" label="Сколько времени" />
      </div>
      <div v-if="candidates.length && !seed.tried">
        <h3>Или из того, что уже повторяется</h3>
        <ul><li v-for="t in candidates" :key="t.id"><button type="button" class="pick" @click="emit('adopt', t)"><b>{{ t.title }}</b><span>{{ describeRepeat(t.repeat_rule!) }}</span></button></li></ul>
      </div>
    </form>
    <template #footer><AppButton kind="primary" class="wide" :disabled="!title.trim()" @click="save">Начать</AppButton></template>
  </AppSheet>
</template>

<style scoped>
.form { display: grid; gap: var(--s5); padding-top: var(--s2); }
h3 { margin-bottom: var(--s2); font: 600 var(--text-s) var(--font); color: var(--ink-2); }
p { margin-top: var(--s2); color: var(--ink-2); font-size: var(--text-s); }
.days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.days button { min-height: var(--tap); border-radius: var(--r-s); background: var(--surface-2); font-size: var(--text-s); font-weight: 550; }
.days [aria-pressed='true'] { background: var(--action); color: var(--on-action); }
ul { display: grid; gap: 6px; }
.pick { display: grid; gap: 2px; width: 100%; min-height: 52px; padding: 8px 14px; align-content: center; text-align: left; border-radius: var(--r-m); background: var(--surface-2); }
.pick b { font-weight: 550; }
.pick span { color: var(--ink-2); font-size: var(--text-xs); }
.wide { width: 100%; }
</style>
