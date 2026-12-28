<script setup lang="ts">
import { Bookmark, ChevronDown, Mic, Sprout, Square, X } from '@lucide/vue'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { periodStart } from '@/core/dates'
import { useStore, type Undo } from '@/core/store'
import type { Template } from '@/core/types'
import { uuidv4 } from '@/core/uuid'
import {
  AppButton, areaIcon, areaVars, AutoText, ChoiceRow, formatDuration, IconButton, ImportancePicker, toKey, useNow, useToast, weekdayShort,
  type CapturePrefill,
} from '@/ui'
import { ideaOps, readWishes } from '@/features/wishes/logic/wishes'
import { addDays, splitDay, startOfWeek } from './day'
import { tokenLabel, whenLabel } from './labels'
import { parseTask, type TokenKind } from './parse'
import RepeatPicker from './RepeatPicker.vue'
import { firstOccurrence } from './repeat'
import { entriesToOps } from './save'
import { goalByName, goalsFor } from './link'
import { enrich, frequent, matchPast, openGoals, pastTitles, type Enriched, type Suggestion } from './suggest'
import { useVoice } from './useVoice'

/** Одна строка вместо формы. Всё, что распознано, видно сразу и правится одним касанием. */
const props = defineProps<{ prefill: Readonly<CapturePrefill> }>()
const emit = defineEmits<{ list: [text: string]; close: [] }>()
const text = defineModel<string>({ required: true })

const store = useStore()
const toast = useToast()
const now = useNow()
const today = computed(() => toKey(now.value))
const input = ref<InstanceType<typeof AutoText>>()
const more = ref(false)
const ignore = ref<string[]>([])
/** Выбранное руками важнее распознанного. */
type Manual = Partial<Pick<Enriched, 'date' | 'horizon' | 'startTime' | 'durationMin' | 'importance' | 'areaId' | 'newArea' | 'repeatRule' | 'placeId' | 'parentId'>>
const manual = reactive<Manual>({})
const notes = ref('')

const focus = () => nextTick(() => input.value?.focus())
onMounted(focus)

const past = computed(() => pastTitles(store.tasks))
const known = computed(() => ({ areas: store.areas, places: store.places, goals: openGoals(store.tasks, today.value) }))
const defaults = computed(() => {
  const p = props.prefill
  const horizon = p.horizon ?? 'day'
  return {
    horizon,
    // Без указаний задача ложится на сегодня: так она не потеряется
    date: p.date === undefined ? periodStart(horizon, today.value) : p.date,
    startTime: p.start_time ?? null,
    areaId: p.area_id ?? null,
  }
})
const parsed = computed(() => parseTask(text.value, { now: now.value, areas: store.areas, defaults: defaults.value, ignore: ignore.value }))
const task = computed<Enriched>(() => {
  const t = { ...enrich(parsed.value, past.value, known.value), ...manual }
  if (t.repeatRule && t.horizon !== 'day') t.horizon = 'day'
  if (manual.repeatRule) t.date = firstOccurrence(manual.repeatRule, t.date ?? today.value, t.date ?? today.value) ?? t.date
  if (notes.value.trim()) t.notes = [t.notes, notes.value.trim()].filter(Boolean).join('\n')
  return t
})

const HIDDEN: TokenKind[] = ['command', 'area', 'notes']
const chips = computed(() => {
  const seen = new Set<string>()
  return parsed.value.tokens.flatMap((t) => {
    const label = HIDDEN.includes(t.kind) ? '' : tokenLabel(t.kind, parsed.value, today.value)
    if (!label || seen.has(label)) return []
    seen.add(label)
    return [{ label, text: t.text }]
  })
})
/** Место и цель, найденные по названию или по прошлым задачам. Снятое запоминается вместе с задачей. */
const links = computed(() => {
  const t = task.value
  const place = !props.prefill.place_id && !t.place && store.places.find((p) => p.id === t.placeId)
  const goal = !props.prefill.parent_id && known.value.goals.find((g) => g.id === t.parentId)
  return [
    ...(place ? [{ label: place.name, name: `место ${place.name}`, drop: () => { manual.placeId = null } }] : []),
    ...(goal ? [{ label: `К цели: ${goal.title}`, name: `цель ${goal.title}`, drop: () => { manual.parentId = null } }] : []),
  ]
})
const goalOffers = computed(() =>
  props.prefill.parent_id || task.value.parentId || manual.parentId === null ? [] : goalByName(parsed.value.title, goalsFor(task.value.horizon, known.value.goals)).maybe)
const drop = (words: string) => { ignore.value.push(words); void focus() }

/* --- ряды выбора --- */
const saturday = computed(() => {
  const s = addDays(startOfWeek(today.value), 5)
  return s <= addDays(today.value, 1) ? addDays(s, 7) : s
})
const dayOptions = computed(() => {
  const list: { value: string | null; label: string }[] = [
    { value: today.value, label: 'Сегодня' }, { value: addDays(today.value, 1), label: 'Завтра' },
    { value: saturday.value, label: `${weekdayShort(saturday.value)}, ${splitDay(saturday.value)[2]}` }, { value: null, label: 'Без даты' },
  ]
  const t = task.value
  const own = t.horizon === 'day' ? t.date : `${t.horizon}:${t.date}`
  if (own && !list.some((o) => o.value === own)) list.unshift({ value: own, label: whenLabel(t, today.value) })
  return list
})
const day = computed({
  get: () => (task.value.horizon === 'day' ? task.value.date : `${task.value.horizon}:${task.value.date}`),
  set: (v) => { if (!v?.includes(':')) Object.assign(manual, { date: v ?? null, horizon: 'day' }) },
})
const pickDate = (e: Event) => { day.value = (e.target as HTMLInputElement).value || null }
const importance = computed({ get: () => task.value.importance, set: (v) => { manual.importance = v } })
const areaOptions = computed(() => [
  ...(task.value.newArea ? [{ value: 'new', label: `${task.value.newArea}, новый`, icon: 'sparkles', color: '' }] : []),
  ...store.areas.map((a) => ({ value: a.id, label: a.name, icon: a.icon, color: a.color as string })),
])
const area = computed({
  get: () => (task.value.newArea ? 'new' : task.value.areaId),
  set: (v) => { if (v !== 'new') Object.assign(manual, { areaId: v ?? null, newArea: null }) },
})
const lengths = [15, 30, 45, 60, 90, 120].map((value) => ({ value: value as number | null, label: formatDuration(value) }))
const durations = computed(() => (duration.value ? [{ value: null, label: 'Не знаю' }, ...lengths] : lengths))
const duration = computed({ get: () => task.value.durationMin, set: (v) => { manual.durationMin = v ?? null } })
const repeat = computed({ get: () => task.value.repeatRule, set: (v) => { manual.repeatRule = v } })

const placeOptions = computed(() => {
  const uses = new Map<string, number>()
  for (const t of store.tasks) if (t.place_id) uses.set(t.place_id, (uses.get(t.place_id) ?? 0) + 1)
  const list = [...store.places].sort((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0) || a.name.localeCompare(b.name, 'ru'))
  const top = list.filter((p, i) => i < 8 || p.id === task.value.placeId)
  return [{ value: null as string | null, label: 'Не указано' }, ...top.map((p) => ({ value: p.id as string | null, label: p.name }))]
})
const place = computed({ get: () => task.value.placeId, set: (v) => { manual.placeId = v ?? null } })

/* --- сохранение --- */
const lastAdded = ref<{ text: string; undo: Undo } | null>(null)

function reset() {
  text.value = ''
  notes.value = ''
  more.value = false
  ignore.value = []
  for (const k of Object.keys(manual) as (keyof Manual)[]) delete manual[k]
}

const extra = (t?: Enriched) => ({ parent_id: props.prefill.parent_id ?? t?.parentId ?? null, place_id: props.prefill.place_id ?? t?.placeId ?? null })

async function add(stay: boolean) {
  const t = task.value
  if (!t.title) return void focus()
  const { ops } = entriesToOps([{ task: t, extra: extra(t) }], store, today.value)
  reset()
  await done(`${t.title}: ${whenLabel(t, today.value).toLowerCase()}${t.startTime && t.date ? `, ${t.startTime}` : ''}`, await store.commit(ops), stay)
}
/** Просто интересно, без даты и обязательств: в список «Хочу попробовать». */
async function addIdea() {
  const t = task.value
  if (!t.title) return
  const ops = ideaOps(t.title, readWishes(store.settings), store.areas, today.value, { note: t.notes, area_id: t.areaId })
  reset()
  emit('close')
  toast.show(ops.length ? 'Записано в «Хочу попробовать»' : 'Такая идея уже записана', ops.length ? await store.commit(ops) : undefined)
}
async function done(label: string, undo: Undo, stay: boolean) {
  if (stay) {
    lastAdded.value = { text: label, undo }
    void focus()
  } else {
    emit('close')
    toast.show(`Добавлено. ${label}`, undo)
  }
}
async function undoLast() {
  await lastAdded.value?.undo()
  lastAdded.value = null
}

/* --- заготовки и частые дела --- */
const templates = computed(() => [...store.templates].sort((a, b) => b.use_count - a.use_count || a.sort - b.sort))
const often = computed(() => frequent(past.value, templates.value.map((t) => t.name)))
const matches = computed(() => matchPast(parsed.value.title, past.value))
const editing = ref(false)

async function useTemplate(t: Template) {
  const p = t.payload
  const horizon = p.horizon ?? 'day'
  const base = defaults.value.horizon === horizon ? defaults.value.date : periodStart(horizon, today.value)
  const date = p.repeat_rule ? firstOccurrence(p.repeat_rule, base ?? today.value, base ?? today.value) : base
  const undo = await store.commit([
    { table: 'tasks', id: uuidv4(), patch: { ...p, title: p.title ?? t.name, horizon, date, ...(props.prefill.parent_id ? { parent_id: props.prefill.parent_id } : {}) } },
    { table: 'templates', id: t.id, patch: { use_count: t.use_count + 1 } },
  ])
  await done(`${t.name}: ${whenLabel({ date, horizon }, today.value).toLowerCase()}`, undo, true)
}
async function removeTemplate(t: Template) {
  lastAdded.value = { text: `Заготовка «${t.name}» удалена`, undo: await store.remove('templates', t.id) }
}
async function saveTemplate() {
  const t = task.value
  if (!t.title) return
  const { ops } = entriesToOps([{ task: t, extra: { place_id: t.placeId } }], store, today.value)
  const { title, importance, area_id, horizon, start_time, duration_min, repeat_rule, notes: text, place_id } = ops.at(-1)!.patch as Template['payload']
  const id = uuidv4()
  const undo = await store.commit([
    ...ops.slice(0, -1),
    { table: 'templates', id, patch: { name: t.title.slice(0, 120), payload: { title, importance, area_id, horizon, start_time, duration_min, repeat_rule, notes: text, place_id }, sort: store.templates.length } },
  ])
  lastAdded.value = { text: `Заготовка «${t.title}» сохранена`, undo }
}
function takePast(s: Suggestion) {
  // Меняем только название: дата и время, которые уже набраны, остаются
  const said = parsed.value.tokens.filter((t) => t.kind !== 'command').map((t) => t.text)
  text.value = [s.title, ...said].join(' ')
  void focus()
}
async function addOften(s: Suggestion) {
  const date = defaults.value.horizon === 'day' ? defaults.value.date : today.value
  const undo = await store.commit([{
    table: 'tasks', id: uuidv4(),
    patch: { title: s.title, area_id: s.area_id, duration_min: s.duration_min, importance: s.importance, horizon: 'day', date, ...extra() },
  }])
  await done(`${s.title}: ${whenLabel({ date, horizon: 'day' }, today.value).toLowerCase()}`, undo, true)
}

/* --- голос и вставка --- */
let before = ''
const voice = useVoice((said) => { text.value = [before, said].filter(Boolean).join(' ') })
function talk() {
  if (voice.listening.value) return voice.stop()
  before = text.value.trim()
  voice.start()
}
function paste(e: ClipboardEvent) {
  const pasted = e.clipboardData?.getData('text/plain') ?? ''
  if (pasted.split('\n').filter((l) => l.trim()).length < 2) return
  e.preventDefault()
  emit('list', pasted)
}
watch(text, (v) => { if (v) lastAdded.value = null })
</script>

<template>
  <form class="quick" @submit.prevent="add(false)">
    <div class="line" @paste="paste">
      <AutoText ref="input" v-model="text" label="Что сделать" placeholder="Завтра в 18:30 зал на час" single-line enterkeyhint="done" autofocus @enter="add(true)" />
      <IconButton v-if="voice.supported" class="mic" :class="{ on: voice.listening.value }" :label="voice.listening.value ? 'Остановить запись' : 'Сказать голосом'" @click="talk">
        <Square v-if="voice.listening.value" :size="18" /><Mic v-else :size="21" />
      </IconButton>
    </div>
    <p v-if="voice.listening.value" class="hint" role="status">Слушаю. Речь распознаёт браузер: Chrome отправляет её в Google.</p>
    <p v-else-if="voice.error.value" class="hint" role="alert">{{ voice.error.value }}</p>

    <p v-if="lastAdded" class="added" role="status"><span>{{ lastAdded.text }}</span><button type="button" @click="undoLast">Отменить</button></p>

    <template v-if="text.trim()">
      <div v-if="chips.length || links.length" class="understood">
        <p class="title">{{ parsed.title || 'Что именно сделать?' }}</p>
        <button v-for="c in chips" :key="c.label" type="button" class="chip" :aria-label="`Не распознавать: ${c.label}`" @click="drop(c.text)">{{ c.label }}<X :size="14" aria-hidden="true" /></button>
        <button v-for="l in links" :key="l.name" type="button" class="chip link-chip" :aria-label="`Убрать: ${l.name}`" @click="l.drop"><span>{{ l.label }}</span><X :size="14" aria-hidden="true" /></button>
      </div>
      <div v-if="goalOffers.length" class="offers fade-x" role="group" aria-label="Связать с целью">
        <button v-for="g in goalOffers" :key="g.id" type="button" class="pill" @click="manual.parentId = g.id">К цели «{{ g.title }}»?</button>
      </div>
      <div v-if="matches.length" class="wrap" role="group" aria-label="Из прошлых задач">
        <button v-for="m in matches" :key="m.title" type="button" class="pill" @click="takePast(m)">{{ m.title }}</button>
      </div>
    </template>
    <section v-else-if="templates.length || often.length" class="ready">
      <h3>Одним касанием<button v-if="templates.length" type="button" class="link" @click="editing = !editing">{{ editing ? 'Готово' : 'Изменить' }}</button></h3>
      <div class="wrap">
        <button v-for="t in templates" :key="t.id" type="button" class="pill" :aria-label="editing ? `Удалить заготовку ${t.name}` : `Добавить: ${t.name}`" @click="editing ? removeTemplate(t) : useTemplate(t)">
          <Bookmark v-if="!editing" :size="15" aria-hidden="true" />{{ t.name }}<X v-if="editing" :size="15" aria-hidden="true" />
        </button>
        <template v-if="!editing"><button v-for="s in often" :key="s.title" type="button" class="pill" @click="addOften(s)">{{ s.title }}</button></template>
      </div>
    </section>

    <div class="days">
      <ChoiceRow v-model="day" :options="dayOptions" label="Когда">
        <template #after><input class="date" type="date" aria-label="Другая дата" :value="task.horizon === 'day' ? (task.date ?? '') : ''" @change="pickDate" /></template>
      </ChoiceRow>
    </div>
    <ImportancePicker v-model="importance" />
    <ChoiceRow v-if="areaOptions.length" v-model="area" :options="areaOptions" label="Тип задачи">
      <template #option="{ option, active }">
        <component :is="areaIcon((option as any).icon)" :size="16" aria-hidden="true" :style="active ? undefined : { color: areaVars((option as any).color)['--area'] }" />{{ option.label }}
      </template>
    </ChoiceRow>

    <button type="button" class="link more" :aria-expanded="more" @click="more = !more">Время, место, повтор, заметка<ChevronDown :size="17" aria-hidden="true" /></button>
    <div v-if="more" class="details">
      <div class="when">
        <label>Начало<input type="time" :value="task.startTime ?? ''" @change="manual.startTime = ($event.target as HTMLInputElement).value || null" /></label>
        <ChoiceRow v-model="duration" :options="durations" label="Сколько займёт" />
      </div>
      <template v-if="store.places.length && !prefill.place_id && !task.place">
        <h3>Место</h3>
        <ChoiceRow v-model="place" :options="placeOptions" label="Место" />
      </template>
      <h3>Повтор</h3>
      <RepeatPicker v-model="repeat" :start="task.date" />
      <AutoText v-model="notes" label="Заметка" placeholder="Заметка: что поможет сделать" />
      <AppButton v-if="task.title" small kind="quiet" class="save" @click="saveTemplate"><template #icon><Bookmark :size="16" /></template>Сохранить как заготовку</AppButton>
    </div>

    <div class="end">
      <p class="hint keys">Enter добавит и оставит поле открытым</p>
      <AppButton v-if="task.title && !prefill.parent_id" @click="addIdea"><template #icon><Sprout :size="18" /></template>В идеи</AppButton>
      <AppButton type="submit" kind="primary" :disabled="!task.title">Добавить</AppButton>
    </div>
  </form>
</template>

<style scoped>
.quick { display: grid; gap: var(--s3); }
.quick > * { min-width: 0; }
.line { position: relative; }
.line :deep(.text) { padding: 14px 56px 14px 16px; font-size: 1.125rem; line-height: 1.4; }
.mic { position: absolute; right: 5px; bottom: 5px; }
.mic.on { background: var(--accent); color: var(--on-accent); }
.hint { color: var(--ink-2); font-size: var(--text-s); }
.understood, .wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.title { flex-basis: 100%; font-weight: 600; overflow-wrap: anywhere; }
.chip, .pill { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px; border-radius: 12px; font-size: var(--text-s); font-weight: 550; }
.chip { background: var(--accent-soft); color: var(--accent); }
/* Предложения не должны сдвигать остальное: одна строка с прокруткой */
.offers { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
.offers .pill { flex: none; max-width: 86%; }
.link-chip { max-width: 100%; }
.link-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.link-chip svg { flex: none; }
.pill { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 1px solid var(--line); }
.ready { display: grid; gap: var(--s2); }
h3 { display: flex; align-items: center; justify-content: space-between; margin: 0; font: 600 var(--text-s)/1.3 var(--font); color: var(--ink-2); }
.link { display: inline-flex; align-items: center; gap: 4px; min-height: 36px; font-size: var(--text-s); font-weight: 600; color: var(--ink-2); }
.more { justify-self: start; }
.more svg { transition: transform var(--fast); }
.more[aria-expanded='true'] svg { transform: rotate(180deg); }
.added { display: flex; align-items: center; justify-content: space-between; gap: var(--s2); padding-left: 14px; border-radius: 12px; background: var(--surface-2); font-size: var(--text-s); }
.added span { padding: 10px 0; overflow-wrap: anywhere; }
.added button { min-height: var(--tap); padding: 0 14px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.details { display: grid; gap: var(--s3); }
.details > * { min-width: 0; }
.when { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: end; gap: var(--s3); }
label { display: grid; gap: 4px; color: var(--ink-2); font-size: var(--text-s); }
input { height: var(--tap); padding: 0 10px; border: 0; border-radius: 12px; background: var(--surface-2); color: var(--ink); font-size: 1rem; }
.date { flex: none; width: 9.5rem; }
.save { justify-self: start; }
.end { --under: calc(var(--s5) + env(safe-area-inset-bottom)); position: sticky; z-index: 1; bottom: calc(-1 * var(--under)); margin-bottom: calc(-1 * var(--under)); padding-bottom: calc(var(--under) - var(--s2)); display: flex; align-items: center; justify-content: flex-end; gap: var(--s3); padding-top: var(--s2); background: var(--surface); }
.keys { display: none; margin-right: auto; }
.end :disabled { opacity: 0.45; }
@media (pointer: coarse) { .chip, .pill, .link { min-height: var(--tap); } .end .btn { flex: 1; } }
@media (hover: hover) and (min-width: 900px) { .keys { display: block; } }
</style>
