<script setup lang="ts">
import { ArrowRight, Check, MapPin, Plus, Timer, Trash2, X } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  addDays, AppButton, areaIcon, areaVars, AutoText, ChoiceRow, formatDuration, fromKey, HORIZONS, IconButton, ImportancePicker, RatingPicker,
  RATINGS, relativeDay, TaskRow, toKey, toTime, useNow, useUi, weekdayShort, type AreaView,
} from '@/ui'
import { periodStart } from '@/core/dates'
import { useStore } from '@/core/store'
import type { Area, Patch, Task } from '@/core/types'
import { RouterLink } from 'vue-router'
import RepeatPicker from '@/features/capture/RepeatPicker.vue'
import { firstOccurrence } from '@/features/capture/repeat'
import GoogleLink from '@/features/exchange/GoogleLink.vue'
import PlacePicker from '@/features/map/PlacePicker.vue'
import PastComments from '@/features/reviews/PastComments.vue'
import AreaEditor from './AreaEditor.vue'
import { appendNote, parentOptions, periodChoices } from './taskCard'

/** Карточка со всеми полями задачи. Сохраняет сама, кнопки «Сохранить» нет. */
const props = defineProps<{ task: Task }>()
defineEmits<{ remove: [] }>()
const store = useStore()
const { openTask, openCapture } = useUi()
const now = useNow()
const today = computed(() => toKey(now.value))
const patch = (p: Patch<'tasks'>) => void store.updateTask(props.task.id, p)

/* Текстовые поля: черновик на экране, запись с задержкой и обязательно при уходе. */
function draft(read: () => string, write: (v: string) => void) {
  const text = ref(read())
  let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => {
    clearTimeout(timer)
    timer = undefined
    if (text.value !== read()) write(text.value)
  }
  watch(text, () => { clearTimeout(timer); timer = setTimeout(flush, 500) })
  watch(read, (v) => { if (timer === undefined) text.value = v })
  onBeforeUnmount(flush)
  return { text, flush }
}
const { text: title, flush: flushTitle } = draft(() => props.task.title, (v) => { if (v.trim()) patch({ title: v.trim() }) })
const { text: notes, flush: flushNotes } = draft(() => props.task.notes, (v) => patch({ notes: v.trim() ? v : '' }))

const quickNote = ref('')
function addNote() {
  if (!quickNote.value.trim()) return
  notes.value = appendNote(notes.value, quickNote.value, toTime(now.value.getHours() * 60 + now.value.getMinutes()))
  quickNote.value = ''
  flushNotes()
}

/* Когда */
const saturday = computed(() => addDays(today.value, ((6 - fromKey(today.value).getDay() + 7) % 7) || 7))
const dateOptions = computed(() => {
  const list: { value: string | null; label: string }[] = [
    { value: today.value, label: 'Сегодня' },
    { value: addDays(today.value, 1), label: 'Завтра' },
  ]
  if (saturday.value !== list[1]!.value) list.push({ value: saturday.value, label: `${weekdayShort(saturday.value)}, ${fromKey(saturday.value).getDate()}` })
  if (props.task.date && !list.some((o) => o.value === props.task.date)) list.unshift({ value: props.task.date, label: relativeDay(props.task.date, today.value) })
  return [...list, { value: null, label: 'Без даты' }]
})
const date = computed({ get: () => props.task.date, set: (v) => setDate(v ?? null) })
/** У цели хранится первый день её периода (CONTRACT §3). */
const setDate = (v: string | null) => patch(v ? { date: periodStart(props.task.horizon, v) } : { date: null, start_time: null, repeat_rule: null })
const durations = computed(() => {
  const list = [15, 30, 45, 60, 90, 120]
  const own = props.task.duration_min
  if (own && !list.includes(own)) list.push(own)
  const known = list.sort((a, b) => a - b).map((v) => ({ value: v as number | null, label: formatDuration(v) }))
  return own ? [{ value: null, label: 'Не знаю' }, ...known] : known
})
const duration = computed({ get: () => props.task.duration_min, set: (v) => patch({ duration_min: v ?? null }) })

/** Повтор считается от даты, поэтому без неё начинаем с сегодня, а дату ставим на первый подходящий день. */
const repeat = computed({
  get: () => props.task.repeat_rule,
  set: (rule) => {
    const from = props.task.date ?? today.value
    patch(rule ? { repeat_rule: rule, date: firstOccurrence(rule, from, from) ?? from } : { repeat_rule: null })
  },
})
const REMIND: { value: number | null; label: string }[] = [
  { value: null, label: 'Нет' }, { value: 0, label: 'В начале' }, { value: 10, label: 'За 10 мин' }, { value: 30, label: 'За 30 мин' }, { value: 60, label: 'За час' },
]
const remind = computed({ get: () => props.task.remind_min, set: (v) => patch({ remind_min: v ?? null }) })
const periodOptions = computed(() => periodChoices(props.task.horizon, props.task.date, today.value))

/* Свойства */
const importance = computed({ get: () => props.task.importance, set: (v) => patch({ importance: v }) })
const horizon = computed({
  get: () => props.task.horizon,
  set: (v) => {
    const keep = parentOptions(store.tasks, { ...props.task, horizon: v }).some((t) => t.id === props.task.parent_id)
    patch({
      horizon: v,
      date: props.task.date && periodStart(v, props.task.date),
      ...(v === 'day' ? {} : { start_time: null, remind_min: null, repeat_rule: null }),
      ...(keep ? {} : { parent_id: null }),
    })
  },
})
const areaOptions = computed(() => store.areas.map((a) => ({ value: a.id as string | null, label: a.name, area: a })))
const areaId = computed({ get: () => props.task.area_id, set: (v) => patch({ area_id: v ?? null }) })
const area = computed(() => store.areas.find((a) => a.id === props.task.area_id))
const placeId = computed({ get: () => props.task.place_id, set: (v) => patch({ place_id: v ?? null }) })
const newArea = ref(false)
async function addArea(a: Omit<AreaView, 'id'>) {
  newArea.value = false
  const last = Math.max(0, ...store.areas.map((x) => x.sort))
  areaId.value = (await store.create('areas', { ...(a as Pick<Area, 'name' | 'color' | 'icon'>), sort: last + 1 })).id
}
const parents = computed(() => parentOptions(store.tasks, props.task))
const steps = computed(() => store.tasks.filter((t) => t.parent_id === props.task.id))
const select = (e: Event) => (e.target as HTMLSelectElement).value || null

/* Комментарии */
const comments = computed(() => store.commentsOf(props.task.id).reverse())
const rating = ref<number | null>(null)
const body = ref('')
function addComment() {
  if (!body.value.trim() && !rating.value) return
  void store.addComment(props.task.id, body.value.trim(), rating.value)
  body.value = ''
  rating.value = null
}
const removeComment = (id: string) => void store.remove('task_comments', id)
/* Прошлым выводам фактическое время не нужно */
const history = computed(() => store.tasks.map((t) => ({ ...t, spent_min: null })))
const spent = computed(() => store.spentMin(props.task.id))
const ratingLabel = (v: number) => RATINGS.find((r) => r.value === v)?.label
const stamp = (iso: string) => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

onBeforeUnmount(() => { addNote(); addComment() })
</script>

<template>
  <div class="card" :style="areaVars(area?.color)">
    <AutoText v-model="title" label="Задача" single-line bare @enter="flushTitle" @blur="flushTitle" />

    <section class="talk notes">
      <h3>Заметки</h3>
      <p v-if="!notes" class="hint">Что поможет сделать. Дописывайте и во время дела.</p>
      <AutoText v-else v-model="notes" label="Все заметки" @blur="flushNotes" />
      <div class="send">
        <AutoText v-model="quickNote" label="Новая заметка" placeholder="Дописать заметку" single-line @enter="addNote" />
        <IconButton v-if="quickNote.trim()" label="Добавить заметку" class="go" @click="addNote"><ArrowRight :size="20" /></IconButton>
      </div>
    </section>

    <PastComments v-if="task.status === 'open'" :task="{ ...task, spent_min: null }" :tasks="history" :comments="store.comments" class="past" />

    <section class="talk" :class="{ first: task.status !== 'open' }">
      <h3>Комментарии после дела</h3>
      <ul v-if="comments.length" class="comments">
        <li v-for="c in comments" :key="c.id">
          <p v-if="c.body">{{ c.body }}</p>
          <small>{{ stamp(c.created_at) }}<template v-if="c.rating">, {{ ratingLabel(c.rating)?.toLowerCase() }}</template></small>
          <IconButton label="Удалить комментарий" class="del" @click="removeComment(c.id)"><X :size="16" /></IconButton>
        </li>
      </ul>
      <p v-if="task.status === 'open' && !comments.length" class="hint">Выводы для анализа. Спрошу, когда отметите задачу сделанной.</p>
      <template v-if="task.status !== 'open' || comments.length">
        <RatingPicker v-model="rating" />
        <div class="send">
          <AutoText v-model="body" label="Новый комментарий" placeholder="Какой вывод?" single-line @enter="addComment" />
          <IconButton v-if="body.trim() || rating" label="Добавить комментарий" class="go" @click="addComment"><ArrowRight :size="20" /></IconButton>
        </div>
      </template>
    </section>

    <section v-if="task.horizon !== 'day'" class="field">
      <h3>Когда</h3>
      <ChoiceRow v-model="date" :options="periodOptions" label="Период" />
    </section>
    <section v-else class="field">
      <h3>Когда</h3>
      <ChoiceRow v-model="date" :options="dateOptions" label="Дата" />
      <div class="inputs">
        <label>Дата<input type="date" :value="task.date ?? ''" @change="setDate(($event.target as HTMLInputElement).value || null)" /></label>
        <label>Начало<input type="time" :value="task.start_time?.slice(0, 5) ?? ''" @change="patch({ start_time: ($event.target as HTMLInputElement).value || null, ...(task.date ? {} : { date: today }) })" /></label>
      </div>
      <h3>Сколько займёт</h3>
      <ChoiceRow v-model="duration" :options="durations" label="Сколько займёт" />
      <template v-if="task.start_time"><h3>Напомнить</h3><ChoiceRow v-model="remind" :options="REMIND" label="Напомнить" /></template>
      <h3>Повтор</h3>
      <RepeatPicker v-model="repeat" :start="task.date" />
      <GoogleLink :task="task" />
    </section>

    <p v-if="spent !== null" class="info"><Timer :size="16" aria-hidden="true" />Потрачено {{ formatDuration(spent) }}</p>

    <section class="field"><h3>Важность</h3><ImportancePicker v-model="importance" /></section>

    <section class="field">
      <h3>Тип</h3>
      <ChoiceRow v-model="areaId" :options="areaOptions" label="Тип задачи">
        <template #option="{ option, active }">
          <component :is="areaIcon((option as any).area.icon)" :size="16" aria-hidden="true" :style="active ? undefined : { color: areaVars((option as any).area.color)['--area'] }" />{{ option.label }}
        </template>
        <template #after><IconButton label="Новый тип" @click="newArea = !newArea"><Plus :size="20" /></IconButton></template>
      </ChoiceRow>
      <AreaEditor v-if="newArea" @save="(a) => { addArea(a) }" @cancel="newArea = false" />
    </section>

    <section class="field"><h3>Горизонт</h3><ChoiceRow v-model="horizon" :options="HORIZONS" label="Горизонт" segmented><template #option="{ option }">{{ HORIZONS.find((h) => h.value === option.value)!.short }}</template></ChoiceRow></section>

    <section v-if="parents.length" class="inputs">
      <label>Ведёт к цели
        <select :value="task.parent_id ?? ''" @change="patch({ parent_id: select($event) })">
          <option value="">Не выбрано</option>
          <option v-for="p in parents" :key="p.id" :value="p.id">{{ HORIZONS.find((h) => h.value === p.horizon)!.short }}: {{ p.title }}</option>
        </select>
      </label>
    </section>

    <section v-if="store.places.length" class="field">
      <h3>Место</h3>
      <PlacePicker v-model="placeId" />
      <RouterLink v-if="task.place_id" :to="{ path: '/map', query: { place: task.place_id } }" class="link"><MapPin :size="16" aria-hidden="true" />Показать на карте</RouterLink>
    </section>

    <section v-if="task.horizon !== 'day'" class="field steps">
      <h3>Шаги</h3>
      <TaskRow v-for="s in steps" :key="s.id" :task="s" :today="today" show-date @toggle="s.status === 'open' ? store.finishTask(s.id) : store.reopenTask(s.id)" @open="openTask(s.id)" />
      <AppButton @click="openCapture({ parent_id: task.id, area_id: task.area_id, horizon: 'day', date: today })"><template #icon><Plus :size="18" /></template>Добавить шаг</AppButton>
    </section>

    <div class="rare">
      <AppButton v-if="task.status === 'open'" kind="quiet" small @click="store.finishTask(task.id, 'skipped')"><template #icon><Check :size="16" /></template>Больше не нужно</AppButton>
      <AppButton kind="danger" small @click="$emit('remove')"><template #icon><Trash2 :size="16" /></template>Удалить</AppButton>
    </div>
  </div>
</template>

<style scoped>
.card { display: flex; flex-direction: column; gap: var(--s5); }
h3 { margin-bottom: var(--s2); font: 600 var(--text-s)/1.3 var(--font); color: var(--ink-2); }
.talk { display: grid; gap: var(--s2); }
.talk h3 { margin: 0; }
.first { order: -1; }
.card > .text { order: -2; }
.hint { color: var(--ink-3); font-size: var(--text-s); }
.send { position: relative; }
.send:has(.go) :deep(.text) { padding-right: 52px; }
.go { position: absolute; right: 2px; bottom: 1px; }
.notes { padding: var(--s3) var(--s4) var(--s4); border-radius: var(--r-m); background: var(--area-soft); }
.notes h3 { color: var(--area); }
.notes .hint { color: var(--ink-2); }
.notes :deep(.text) { background: var(--surface); }
.field { display: grid; gap: var(--s2); }
.field h3 { margin: 0; }
.inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--s2); }
label { display: grid; gap: 4px; color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }
input, select { width: 100%; height: 46px; padding: 0 12px; border: 0; border-radius: 12px; background: var(--surface-2); color: var(--ink); font-size: 1rem; font-weight: 500; }
.past :deep(h3) { font: 600 var(--text-s)/1.3 var(--font); color: var(--ink-2); }
.link { display: inline-flex; align-items: center; gap: 6px; justify-self: start; min-height: var(--tap); color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }
.info { display: flex; align-items: center; gap: 6px; color: var(--ink-2); font-size: var(--text-s); }
.comments { display: grid; gap: 6px; }
.comments li { position: relative; padding: 10px 48px 10px 14px; border-radius: var(--r-m); background: var(--surface-2); overflow-wrap: anywhere; }
.comments small { color: var(--ink-2); font-size: var(--text-xs); }
.del { position: absolute; top: 0; right: 0; color: var(--ink-3); }
.steps :deep(.task) { background: var(--surface-2); }
.rare { display: flex; justify-content: space-between; padding-top: var(--s3); border-top: 1px solid var(--line); }
</style>
