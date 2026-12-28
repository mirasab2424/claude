<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useStore } from '@/core/store'
import { AppButton, areaVars, ChoiceRow, plural, toKey, useNow, useToast, type CapturePrefill } from '@/ui'
import guide from './importGuide.txt?raw'
import { addDays } from './day'
import { parseList } from './importText'
import { summary } from './labels'
import { entriesToOps, plain } from './save'
import { enrich, openGoals, pastTitles, type Enriched } from './suggest'

/** Список задач из текста. Сначала предпросмотр, добавление — одним шагом и с отменой. */
const props = defineProps<{ prefill: Readonly<CapturePrefill> }>()
const emit = defineEmits<{ close: [] }>()
const text = defineModel<string>({ required: true })

const store = useStore()
const toast = useToast()
const now = useNow()
const today = computed(() => toKey(now.value))
const field = ref<HTMLTextAreaElement>()
onMounted(() => field.value?.focus())

const undated = ref<string | null>(props.prefill.horizon && props.prefill.horizon !== 'day' ? null : (props.prefill.date ?? null))
const undatedOptions = computed(() => {
  const list: { value: string | null; label: string }[] = [
    { value: null, label: 'Без даты' }, { value: today.value, label: 'Сегодня' }, { value: addDays(today.value, 1), label: 'Завтра' },
  ]
  if (undated.value && !list.some((o) => o.value === undated.value)) list.push({ value: undated.value, label: undated.value.split('-').reverse().slice(0, 2).join('.') })
  return list
})

const past = computed(() => pastTitles(store.tasks))
const existing = computed(() => new Set(store.tasks.map((t) => `${plain(t.title)}|${t.date ?? ''}`)))
const result = computed(() => parseList(text.value, { now: now.value, areas: store.areas, defaults: { areaId: props.prefill.area_id ?? null } }))
const known = computed(() => ({ areas: store.areas, places: store.places, goals: openGoals(store.tasks, today.value) }))
/** Найденные место и цель. Вложенная строка уже связана со строкой над ней. */
const linksOf = (t: Enriched, nested: boolean) => [
  !props.prefill.place_id && !t.place && store.places.find((p) => p.id === t.placeId)?.name,
  !props.prefill.parent_id && !nested && known.value.goals.filter((g) => g.id === t.parentId).map((g) => `к цели «${g.title}»`)[0],
].filter(Boolean).join(' · ')
const rows = computed(() => {
  const seen = new Set<string>()
  return result.value.items.map((item) => {
    const task = enrich(item.task, past.value, known.value)
    if (!task.date && undated.value && task.horizon === 'day') task.date = undated.value
    const key = `${plain(task.title)}|${task.date ?? ''}`
    const twin = existing.value.has(key) || seen.has(key)
    seen.add(key)
    return { ...item, task, twin, area: store.areas.find((a) => a.id === task.areaId), links: linksOf(task, item.parent !== null) }
  })
})
/** Что переключили руками; иначе берём всё, кроме уже существующих. */
const chosen = ref<Record<string, boolean>>({})
const keyOf = (r: { line: number; task: { title: string } }) => `${r.line}:${r.task.title}`
const isOn = (r: (typeof rows.value)[number]) => chosen.value[keyOf(r)] ?? !r.twin
const picked = computed(() => rows.value.filter(isOn))
const word = (n: number) => `${n} ${plural(n, 'задачу', 'задачи', 'задач')}`

async function save() {
  if (!picked.value.length) return
  const index = new Map(picked.value.map((r, i) => [rows.value.indexOf(r), i]))
  const { ops } = entriesToOps(picked.value.map((r) => ({
    task: r.task, done: r.done, comment: r.comment,
    parent: r.parent === null ? null : (index.get(r.parent) ?? null),
    extra: { parent_id: props.prefill.parent_id ?? r.task.parentId, place_id: props.prefill.place_id ?? r.task.placeId },
  })), store, today.value)
  const n = picked.value.length
  const undo = await store.commit(ops)
  text.value = ''
  emit('close')
  toast.show(`Добавлено: ${n} ${plural(n, 'задача', 'задачи', 'задач')}`, undo)
}

const copied = ref('')
async function copyGuide() {
  try {
    await navigator.clipboard.writeText(guide.replace('{{сегодня}}', today.value))
    copied.value = 'Скопировано. Вставьте в чат с Claude и допишите свои дела.'
  } catch {
    copied.value = 'Браузер не дал скопировать.'
  }
}
</script>

<template>
  <form class="list" @submit.prevent="save">
    <textarea ref="field" v-model="text" rows="6" aria-label="Список задач" :placeholder="'Завтра:\nзал в 19:00 на час\nкупить продукты\n\nНа этой неделе:\nпрочитать главу книги'" @keydown.ctrl.enter="save" @keydown.meta.enter="save" />

    <template v-if="rows.length">
      <div class="undated"><span>Если день не указан</span><ChoiceRow v-model="undated" :options="undatedOptions" label="Если день не указан" /></div>
      <ul>
        <li v-for="r in rows" :key="r.line" :class="{ child: r.parent !== null, off: !isOn(r) }">
          <label>
            <input type="checkbox" :checked="isOn(r)" @change="chosen[keyOf(r)] = ($event.target as HTMLInputElement).checked" />
            <span class="what">
              <strong>{{ r.task.title }}</strong>
              <small>
                <b v-if="r.area || r.task.newArea" :style="areaVars(r.area?.color)">{{ r.area?.name ?? `${r.task.newArea}, новый тип` }}</b>
                {{ summary(r.task, today) }}<template v-if="r.links"> · {{ r.links }}</template><template v-if="r.done"> · сделано</template>
              </small>
              <small v-if="r.task.notes" class="note">{{ r.task.notes }}</small>
              <small v-if="r.twin" class="twin">Такая задача уже есть</small>
            </span>
          </label>
        </li>
      </ul>
    </template>
    <p v-if="result.skipped.length" class="hint" role="status">Не вошло строк: {{ result.skipped.length }}. {{ result.skipped.slice(0, 3).join('; ') }}</p>

    <details v-if="!text.trim()">
      <summary>Как писать и как поручить это Claude</summary>
      <p>Каждая строка станет задачей. Строка с двоеточием, например «Завтра:» или «Спорт:», относится ко всем строкам под ней. Таблицу из Excel или Google Таблиц можно вставить как есть.</p>
      <AppButton small @click="copyGuide">Скопировать инструкцию для Claude</AppButton>
      <p v-if="copied" role="status">{{ copied }}</p>
    </details>

    <div class="end"><AppButton type="submit" kind="primary" :disabled="!picked.length">{{ picked.length ? `Добавить ${word(picked.length)}` : 'Добавить' }}</AppButton></div>
  </form>
</template>

<style scoped>
.list { display: grid; gap: var(--s3); }
.list > * { min-width: 0; }
textarea { width: 100%; min-height: 9rem; max-height: 34dvh; padding: 14px 16px; border: 0; border-radius: var(--r-m); background: var(--surface-2); color: var(--ink); font-size: 1rem; line-height: 1.5; resize: vertical; }
textarea::placeholder { color: var(--ink-3); opacity: 1; }
.undated { display: grid; gap: 6px; font-size: var(--text-s); color: var(--ink-2); }
ul { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
label { display: flex; gap: var(--s3); padding: 10px 0; min-height: var(--tap); cursor: pointer; }
li + li { border-top: 1px solid var(--line); }
.child { padding-left: var(--s5); }
input { flex: none; width: 22px; height: 22px; margin: 1px 0 0; accent-color: var(--action); }
.what { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
strong { font-weight: 550; }
small { color: var(--ink-2); font-size: var(--text-xs); }
small b { margin-right: 4px; color: var(--area); font-weight: 650; }
.note { white-space: pre-line; }
.twin { color: var(--accent); }
.off strong, .off small:not(.twin) { opacity: 0.55; }
.hint { color: var(--ink-2); font-size: var(--text-s); overflow-wrap: anywhere; }
details { color: var(--ink-2); font-size: var(--text-s); }
summary { min-height: 36px; font-weight: 600; cursor: pointer; }
details p { margin: 0 0 var(--s3); max-width: 60ch; }
.end { --under: calc(var(--s5) + env(safe-area-inset-bottom)); position: sticky; z-index: 1; bottom: calc(-1 * var(--under)); margin-bottom: calc(-1 * var(--under)); padding-bottom: calc(var(--under) - var(--s2)); display: grid; justify-content: end; padding-top: var(--s2); background: var(--surface); }
.end :disabled { opacity: 0.45; }
@media (pointer: coarse) { .end { justify-content: stretch; } }
</style>
