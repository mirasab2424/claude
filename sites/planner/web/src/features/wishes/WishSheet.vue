<script setup lang="ts">
import { ArrowUpToLine, MapPin, Play, Trash2 } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import type { Place, Task } from '@/core/types'
import { AppButton, AppSheet, AutoText, ChoiceRow, relativeDay, toKey, toTime } from '@/ui'
import { stepDays, type Step, type Wish } from './logic/wishes'

/** Идея: поправить и поставить маленький первый шаг. День и время уже подобраны, достаточно одного касания. */
const props = defineProps<{
  open: boolean; wish: Wish | null; task?: Task; place?: Place; today: string
  /** Другая идея, выбранная на эту неделю: она вернётся в список. */
  replaces?: string | null
  /** Идея в очереди, но не первая. */
  canFirst?: boolean
  /** Свободное время дня; null — свободного окна нет. */
  slot: (day: string, minutes: number) => string | null
}>()
const emit = defineEmits<{ close: []; plan: [step: Step, edit: { title: string; note: string }]; now: [step: Step, edit: { title: string; note: string }]; first: [edit: { title: string; note: string }]; save: [edit: { title: string; note: string }]; remove: [] }>()

const LENGTHS = [15, 30, 60, 120].map((n) => ({ value: n, label: n < 60 ? `${n} мин` : `${n / 60} ч` }))
const title = ref('')
const note = ref('')
const step = ref('')
const minutes = ref(30)
const date = ref('')
const time = ref('')
/** Человек сам выбрал время: больше не подбираем. */
const ownTime = ref(false)

const days = computed(() => {
  const list = stepDays(props.today)
  if (props.task?.date && props.task.date >= props.today && !list.includes(props.task.date)) list.push(props.task.date)
  return list.map((d) => ({ value: d, label: relativeDay(d, props.today) }))
})
const lengths = computed(() =>
  LENGTHS.some((l) => l.value === minutes.value) ? LENGTHS : [...LENGTHS, { value: minutes.value, label: `${minutes.value} мин` }])

watch(() => props.open, (open) => {
  const w = props.wish
  if (!open || !w) return
  title.value = w.title
  note.value = w.note
  step.value = props.task?.title ?? ''
  minutes.value = props.task?.duration_min ?? 30
  const upcoming = props.task?.date && props.task.date >= props.today ? props.task : null
  // Первый день, где есть свободное окно
  date.value = upcoming?.date ?? days.value.find((d) => props.slot(d.value, minutes.value))?.value ?? days.value[0]!.value
  ownTime.value = !!upcoming
  time.value = upcoming ? (upcoming.start_time ?? '') : (props.slot(date.value, minutes.value) ?? '')
}, { immediate: true })
watch([date, minutes], () => { if (!ownTime.value) time.value = props.slot(date.value, minutes.value) ?? '' })

const edit = () => ({ title: title.value.trim().slice(0, 300) || props.wish!.title, note: note.value.trim() })
const changed = computed(() => !!props.wish && (edit().title !== props.wish.title || edit().note !== props.wish.note))
function close() {
  // Правки не теряются, кнопки «Сохранить» нет
  if (changed.value) emit('save', edit())
  emit('close')
}
const stepAt = (date: string, start_time: string | null): Step => ({ title: step.value.trim().slice(0, 300) || edit().title, date, start_time, duration_min: minutes.value })
const plan = () => emit('plan', stepAt(date.value, time.value || null), edit())
const now = () => {
  const d = new Date()
  emit('now', stepAt(toKey(d), toTime(d.getHours() * 60 + d.getMinutes())), edit())
}
</script>

<template>
  <AppSheet :open="open" label="Идея" :side="false" @close="close">
    <template #header><h2>Попробовать</h2></template>
    <!-- Название не в шапке: иначе на телефоне сразу открывалась бы клавиатура -->
    <div v-if="wish" class="form">
      <AutoText v-model="title" bare single-line label="Идея" />
      <RouterLink v-if="place" :to="{ path: '/map', query: { place: place.id } }" class="place" @click="close"><MapPin :size="16" aria-hidden="true" />{{ place.name }}</RouterLink>
      <AutoText v-model="note" label="Заметка" placeholder="Заметка или ссылка, если нужна" />
      <div>
        <h3>Маленький первый шаг</h3>
        <AutoText v-model="step" single-line label="Первый шаг" placeholder="С чего начать? Можно оставить пустым" @enter="plan" />
      </div>
      <div><h3>Сколько времени</h3><ChoiceRow v-model="minutes" :options="lengths" label="Сколько времени" /></div>
      <div class="quick">
        <AppButton small @click="now"><template #icon><Play :size="18" /></template>Начать сейчас</AppButton>
        <AppButton v-if="canFirst" small @click="emit('first', edit())"><template #icon><ArrowUpToLine :size="18" /></template>Первой в очередь</AppButton>
      </div>
      <div><h3>День</h3><ChoiceRow v-model="date" :options="days" label="День" /></div>
      <label class="time"><h3>Время</h3><input v-model="time" type="time" @input="ownTime = true" /></label>
      <p v-if="!time">Время не выбрано: дело встанет в список дня.</p>
      <p v-else-if="!ownTime">Время подобрано по свободным часам дня.</p>
      <p v-if="replaces">На неделе пробуем что-то одно. «{{ replaces }}» вернётся в список.</p>
    </div>
    <template #footer>
      <div class="foot">
        <AppButton kind="quiet" @click="emit('remove')"><template #icon><Trash2 :size="18" /></template>Удалить</AppButton>
        <AppButton kind="primary" class="go" @click="plan">{{ task ? 'Перенести' : 'Попробовать' }}</AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.form { display: grid; gap: var(--s4); padding-top: var(--s2); }
h3 { margin-bottom: var(--s2); font: 600 var(--text-s) var(--font); color: var(--ink-2); }
p { color: var(--ink-2); font-size: var(--text-s); }
.place { display: flex; align-items: center; gap: 6px; min-height: var(--tap); }
.time { display: flex; align-items: center; gap: var(--s3); }
.time h3 { margin: 0; }
.time input { min-height: var(--tap); padding: 0 14px; border: 0; border-radius: var(--r-m); background: var(--surface-2); font: 600 1.25rem var(--font-display); }
.quick { display: flex; flex-wrap: wrap; gap: var(--s2); }
.foot { display: flex; gap: var(--s2); }
.go { flex: 1; }
</style>
