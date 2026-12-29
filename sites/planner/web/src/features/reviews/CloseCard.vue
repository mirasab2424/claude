<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { AppButton, ChoiceRow, RatingPicker } from '@/ui'
import type { Leftover, LeftoverAction } from './logic/close'
import { addDays, type Period } from './logic/period'
import type { Day, Horizon } from './logic/types'

const props = defineProps<{ periods: Period[]; items: Leftover[]; today: Day }>()
const emit = defineEmits<{
  submit: [items: Leftover[], extra: { rating: number | null; note: string }, label: string]
  openTask: [id: string]
}>()

const NAMES: Record<Horizon, string> = { day: 'день', week: 'неделю', month: 'месяц', year: 'год' }
const names = computed(() => {
  const list = props.periods.map((p) => NAMES[p.kind])
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} и ${list.at(-1)}` : list[0]!
})

// Храним только то, что человек поменял: список может обновиться после синхронизации.
const changed = reactive<Record<string, LeftoverAction>>({})
const actionOf = (i: Leftover) => changed[i.task.id] ?? i.action

const rating = ref<number | null>(null)
const note = ref('')
const noteOpen = ref(false)

const intl = (day: Day, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ru-RU', { ...options, timeZone: 'UTC' }).format(new Date(day))
function moveLabel({ task, moveTo }: Leftover) {
  if (task.horizon === 'week') return moveTo > props.today ? 'На новую неделю' : 'На эту неделю'
  if (task.horizon === 'month') return `На ${intl(moveTo, { month: 'long' })}`
  if (task.horizon === 'year') return `На ${moveTo.slice(0, 4)} год`
  return dayLabel(moveTo)
}
const dayLabel = (day: Day) =>
  day === props.today
    ? 'На сегодня'
    : day === addDays(props.today, 1)
      ? 'На завтра'
      : `На ${intl(day, { day: 'numeric', month: 'short' })}`

const optionsOf = (i: Leftover): { value: LeftoverAction; label: string }[] => [
  // Повтор переносить не нужно: следующий появится сам.
  ...(i.task.repeat_rule ? [] : [{ value: 'move' as const, label: moveLabel(i) }]),
  { value: 'done', label: 'Сделано' },
  { value: 'skip', label: 'Пропустить' },
]
const labelOf = (i: Leftover) => optionsOf(i).find((o) => o.value === actionOf(i))!.label
const editing = ref<string | null>(null)
function choose(id: string, action: LeftoverAction) {
  changed[id] = action
  editing.value = null
}

function submit() {
  emit(
    'submit',
    props.items.map((i) => ({ ...i, action: actionOf(i) })),
    { rating: rating.value, note: note.value },
    `Закрыли ${names.value}`,
  )
}
</script>

<template>
  <div class="close-card">
    <template v-if="items.length">
      <div>
        <h2>Не сделано: {{ items.length }}</h2>
        <p class="hint">Кнопка справа показывает, что с этим будет. Нажмите её, чтобы выбрать другое.</p>
      </div>
      <ul>
        <li v-for="i in items" :key="i.task.id" class="leftover">
          <div class="row">
            <button type="button" class="title" @click="emit('openTask', i.task.id)">{{ i.task.title }}</button>
            <AppButton
              small
              :aria-expanded="editing === i.task.id"
              :aria-label="`${i.task.title}: ${labelOf(i)}. Изменить`"
              @click="editing = editing === i.task.id ? null : i.task.id"
            >
              {{ labelOf(i) }}
            </AppButton>
          </div>
          <ChoiceRow
            v-if="editing === i.task.id"
            :model-value="actionOf(i)"
            :options="optionsOf(i)"
            :label="`Что сделать: ${i.task.title}`"
            segmented
            @update:model-value="choose(i.task.id, $event!)"
          />
        </li>
      </ul>
    </template>
    <p v-else>Всё разобрано.</p>

    <div class="row">
      <RatingPicker v-model="rating" />
      <AppButton v-if="!noteOpen" kind="quiet" small @click="noteOpen = true">Заметка</AppButton>
    </div>
    <textarea v-if="noteOpen" v-model="note" rows="2" aria-label="Заметка к итогам" placeholder="Что запомнить на будущее?" />
    <AppButton kind="primary" @click="submit">Закрыть {{ names }}</AppButton>
  </div>
</template>

<style scoped>
.close-card { padding: var(--s4); border-radius: var(--r-l); background: var(--surface); display: grid; gap: var(--s4); }
ul { display: grid; gap: var(--s2); }
.hint { margin-top: 4px; color: var(--ink-2); font-size: var(--text-s); }
.leftover { display: grid; gap: var(--s2); }
.title { flex: 1; min-height: var(--tap); text-align: left; font-weight: 550; overflow-wrap: anywhere; }
.row { display: flex; align-items: center; justify-content: space-between; gap: var(--s3); }
textarea { width: 100%; padding: var(--s3); border: 1px solid var(--line); border-radius: var(--r-m); background: var(--bg); resize: vertical; }
</style>
