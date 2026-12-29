<script setup lang="ts">
import { CalendarDays, ChartNoAxesColumn, Keyboard, Lightbulb, MapPin, MapPinned, Play, Plus, Settings, Sun, CircleHelp, Sprout } from '@lucide/vue'
import { computed, nextTick, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { today } from '@/core/dates'
import { useStore } from '@/core/store'
import type { Task } from '@/core/types'
import { useFocus } from '@/features/focus/useFocus'
import { periodLabel } from '@/features/task/taskCard'
import { readWishes } from '@/features/wishes/logic/wishes'
import { AppSheet, areaVars, HORIZONS, IconButton, IMPORTANCE, plural, relativeDay, TaskCheck, useUi } from '@/ui'
import { buildIndex, noFilters, pieces, search, type Hit } from './engine'
import { stem, swapLayout, words } from './russian'
import type { Action } from './shortcuts'

/** Одно поле для всего: задачи, заметки, комментарии, места и команды. */
const query = defineModel<string>('query', { required: true })
const emit = defineEmits<{ close: []; act: [action: Action] }>()
const store = useStore()
const router = useRouter()
const { openTask, openCapture } = useUi()
const { startFocus } = useFocus()
const day = today()

const filters = ref(noFilters())
const filtered = computed(() => Object.values(filters.value).some(Boolean))
const ideas = computed(() => readWishes(store.settings).map((w) => ({ key: w.key, title: w.title, note: w.note ?? '', closed: w.answer !== null, area_id: w.area_id })))
const index = computed(() => buildIndex({ tasks: store.tasks, comments: store.comments, places: store.places, areas: store.areas, ideas: ideas.value }))
const result = computed(() => search(index.value, query.value, filters.value, day))
const LIMIT = 50
const hits = computed(() => result.value.hits.slice(0, LIMIT))

const keyboard = matchMedia('(hover: hover)').matches
/** Экраны без своей клавиши. */
const PAGES = { wishes: '/wishes', settings: '/settings', guide: '/help' }
type Page = keyof typeof PAGES
const ALL: { label: string; hint: string; also: string; icon: Component; action: Action | Page }[] = [
  { label: 'Новая задача', hint: 'N', also: 'добавить создать дело', icon: Plus, action: 'new' },
  { label: 'Начать следующее дело', hint: 'F', also: 'фокус таймер', icon: Play, action: 'focus' },
  { label: 'Сегодня', hint: '1', also: 'день открыть', icon: Sun, action: 'today' },
  { label: 'Календарь', hint: '2', also: 'неделя месяц открыть', icon: CalendarDays, action: 'calendar' },
  { label: 'Карта', hint: '3', also: 'места открыть', icon: MapPinned, action: 'map' },
  { label: 'Итоги', hint: '4', also: 'обзор выводы открыть', icon: ChartNoAxesColumn, action: 'reviews' },
  { label: 'Привычки и идеи', hint: '', also: 'попробовать привычка идея желания открыть', icon: Sprout, action: 'wishes' },
  { label: 'Настройки', hint: '', also: 'тема устройства выход открыть', icon: Settings, action: 'settings' },
  { label: 'Как всё устроено', hint: '', also: 'помощь справка подсказка', icon: CircleHelp, action: 'guide' },
  { label: 'Горячие клавиши', hint: '?', also: 'помощь подсказка', icon: Keyboard, action: 'help' },
]
const COMMANDS = ALL.filter((c) => keyboard || c.action !== 'help')
const commands = computed(() => {
  if (filtered.value) return []
  const has = (text: string) => {
    const asked = words(text)
    return asked.length ? COMMANDS.filter((c) => asked.every((w) => words(`${c.label} ${c.also}`).some((t) => t.startsWith(w) || stem(t) === stem(w)))) : []
  }
  if (!words(query.value).length) return COMMANDS
  const found = has(query.value)
  return found.length ? found : has(swapLayout(query.value))
})
const nothing = computed(() => !!query.value.trim() && !hits.value.length && !commands.value.length)

/* Строки списка по порядку: стрелки ходят по ним, фокус остаётся в поле */
type Row = { key: string; run: () => void; hit?: Hit; command?: (typeof ALL)[number] }
const rows = computed<Row[]>(() => [
  ...hits.value.map((hit) => ({ key: hit.id, hit, run: () => open(hit) })),
  ...commands.value.map((command) => ({ key: command.action, command, run: () => run(command.action) })),
])
const at = ref(0)
watch([query, filters], () => { at.value = 0 }, { deep: true })
const list = ref<HTMLElement>()
async function step(by: number) {
  if (!rows.value.length) return
  at.value = (at.value + by + rows.value.length) % rows.value.length
  await nextTick()
  list.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
}
function key(e: KeyboardEvent) {
  if (e.isComposing) return
  if (e.key === 'ArrowDown') step(1)
  else if (e.key === 'ArrowUp') step(-1)
  else if (e.key === 'Enter') {
    const row = rows.value[at.value]
    if ((e.ctrlKey || e.metaKey) && row?.hit?.task?.status === 'open') start(row.hit.task)
    else if (row) row.run()
    else if (nothing.value) create()
  } else return
  e.preventDefault()
}

async function open(hit: Hit) {
  emit('close')
  await nextTick()
  if (hit.task) void openTask(hit.task.id)
  else if (hit.idea) void router.push({ path: '/wishes', query: { idea: hit.id } })
  else void router.push({ path: '/map', query: { place: hit.id } })
}
async function start(task: Task) {
  emit('close')
  await nextTick()
  void startFocus(task.id)
}
function run(action: Action | Page) {
  if (action in PAGES) { emit('close'); void router.push(PAGES[action as Page]) } else emit('act', action as Action)
}
function create() {
  emit('close')
  openCapture({ text: query.value.trim() })
}

const area = (id: string | null | undefined) => store.areas.find((a) => a.id === id)
const when = (t: Task) => !t.date ? 'Без даты' : t.horizon === 'day' ? relativeDay(t.date, day) : periodLabel(t.horizon, t.date)
const state = ({ task: t, times }: Hit) =>
  times > (t!.status === 'done' ? 1 : 0) ? `сделано ${times} ${plural(times, 'раз', 'раза', 'раз')}` : { open: '', done: 'сделано', skipped: 'не нужно' }[t!.status]

const WHERE = [{ value: 'title', label: 'Названия' }, { value: 'notes', label: 'Заметки' }, { value: 'comments', label: 'Комментарии' }, { value: 'places', label: 'Места' }, { value: 'ideas', label: 'Идеи' }]
const PERIODS = [{ value: 'today', label: 'Сегодня' }, { value: 'week', label: 'Эта неделя' }, { value: 'month', label: 'Этот месяц' }, { value: 'year', label: 'Этот год' }, { value: 'past', label: 'Раньше' }, { value: 'none', label: 'Без даты' }]
const selects = computed(() => [
  { key: 'where' as const, all: 'Везде', label: 'Где искать', options: WHERE },
  { key: 'area' as const, all: 'Любой тип', label: 'Тип', options: store.areas.map((a) => ({ value: a.id, label: a.name })) },
  { key: 'importance' as const, all: 'Любая важность', label: 'Важность', options: IMPORTANCE },
  { key: 'period' as const, all: 'За всё время', label: 'Период', options: PERIODS },
])
const pick = (k: keyof ReturnType<typeof noFilters>, e: Event) => { filters.value = { ...filters.value, [k]: (e.target as HTMLSelectElement).value || null } }

const input = ref<HTMLInputElement>()
onMounted(async () => {
  await nextTick()
  input.value?.focus()
  input.value?.select()
})
</script>

<template>
  <AppSheet open :side="false" label="Поиск" @close="emit('close')">
    <template #header>
      <input ref="input" v-model="query" type="search" class="q" placeholder="Поиск и команды" aria-label="Поиск и команды" autocomplete="off" enterkeyhint="search"
        role="combobox" aria-expanded="true" aria-controls="search-list" :aria-activedescendant="rows[at] ? `found-${rows[at].key}` : undefined" @keydown="key" />
    </template>
    <div class="panel">
      <div class="filters fade-x" role="group" aria-label="Уточнить">
        <select v-for="s in selects" :key="s.key" :aria-label="s.label" :class="{ on: filters[s.key] }" :value="filters[s.key] ?? ''" @change="pick(s.key, $event)">
          <option value="">{{ s.all }}</option>
          <option v-for="o in s.options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <button v-if="filtered" type="button" class="reset" @click="filters = noFilters()">Сбросить</button>
      </div>

      <p v-if="result.fixed" class="note">Показано по запросу «{{ result.fixed }}»</p>
      <p class="visually-hidden" role="status">{{ query || filtered ? `Найдено: ${result.hits.length}` : '' }}</p>

      <ul id="search-list" ref="list" role="listbox" aria-label="Результаты">
        <li v-for="(r, i) in rows" :id="`found-${r.key}`" :key="r.key" role="option" :aria-selected="i === at" :style="areaVars(area(r.hit?.task?.area_id ?? r.hit?.place?.area_id ?? r.hit?.idea?.area_id)?.color)" @click="r.run()" @pointermove="at = i">
          <template v-if="r.hit?.task">
            <TaskCheck static :importance="r.hit.task.importance" :status="r.hit.task.status" :size="22" />
            <span class="text">
              <span class="title" :class="r.hit.task.status"><component :is="p.hit ? 'mark' : 'span'" v-for="(p, k) in pieces(r.hit.task.title, r.hit.terms)" :key="k">{{ p.text }}</component></span>
              <span v-if="r.hit.found" class="snip">{{ r.hit.found.kind === 'notes' ? 'Заметка' : 'Комментарий' }}: <component :is="p.hit ? 'mark' : 'span'" v-for="(p, k) in pieces(r.hit.found.text, r.hit.terms, 110)" :key="k">{{ p.text }}</component></span>
              <small>{{ [r.hit.task.horizon === 'day' ? '' : HORIZONS.find((h) => h.value === r.hit!.task!.horizon)!.short, when(r.hit.task), area(r.hit.task.area_id)?.name, state(r.hit)].filter(Boolean).join(', ') }}</small>
            </span>
            <IconButton v-if="r.hit.task.status === 'open'" label="Начать и засечь время" tabindex="-1" class="go" @click.stop="start(r.hit.task)"><Play :size="18" /></IconButton>
          </template>
          <template v-else-if="r.hit?.place">
            <MapPin :size="22" class="pin" aria-hidden="true" />
            <span class="text"><span class="title"><component :is="p.hit ? 'mark' : 'span'" v-for="(p, k) in pieces(r.hit.place.name, r.hit.terms)" :key="k">{{ p.text }}</component></span><small>Место на карте</small></span>
          </template>
          <template v-else-if="r.hit?.idea">
            <Lightbulb :size="22" class="pin" aria-hidden="true" />
            <span class="text"><span class="title"><component :is="p.hit ? 'mark' : 'span'" v-for="(p, k) in pieces(r.hit.idea.title, r.hit.terms)" :key="k">{{ p.text }}</component></span><small>{{ r.hit.idea.closed ? 'Идея, уже решено' : 'Идея' }}</small></span>
          </template>
          <template v-else-if="r.command">
            <component :is="r.command.icon" :size="20" class="pin" aria-hidden="true" />
            <span class="text">{{ r.command.label }}</span><kbd v-if="r.command.hint" aria-hidden="true">{{ r.command.hint }}</kbd>
          </template>
        </li>
      </ul>
      <p v-if="result.hits.length > LIMIT" class="note">И ещё {{ result.hits.length - LIMIT }} {{ plural(result.hits.length - LIMIT, 'запись', 'записи', 'записей') }}. Уточните запрос.</p>

      <div v-if="nothing" class="empty">
        <p>Ничего не нашлось{{ filtered ? ' с такими уточнениями' : '' }}.</p>
        <button type="button" class="create" @click="create"><Plus :size="20" aria-hidden="true" /><span>Создать задачу «{{ query.trim() }}»</span></button>
      </div>
      <p v-else-if="filtered && !hits.length" class="empty">Таких записей нет.</p>
    </div>
  </AppSheet>
</template>

<style scoped>
.q { width: 100%; height: 46px; padding: 0 14px; border: 0; border-radius: var(--r-m); background: var(--surface-2); font-size: 1.0625rem; }
.q::placeholder { color: var(--ink-3); opacity: 1; }
.q::-webkit-search-cancel-button { appearance: none; }
.panel { min-height: 62dvh; }
.filters { display: flex; gap: 6px; margin: 0 calc(-1 * var(--s4)) var(--s2); padding: 2px var(--s4); overflow-x: auto; scrollbar-width: none; }
.filters > * { flex: none; min-height: var(--tap); padding: 0 12px; border: 0; border-radius: var(--r-m); background: none; color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }
select { appearance: none; field-sizing: content; border: 1px solid var(--line) !important; cursor: pointer; }
option { background: var(--surface); color: var(--ink); }
select.on { background: var(--accent-soft); color: var(--accent); }
.reset { text-decoration: underline; text-underline-offset: 3px; }
li { display: flex; align-items: center; gap: var(--s3); min-height: 48px; padding: 6px 4px 6px 12px; border-radius: var(--r-m); cursor: pointer; }
li[aria-selected='true'] { background: var(--surface-2); }
.text { flex: 1; display: grid; gap: 1px; overflow-wrap: anywhere; }
.title { font-weight: 600; line-height: 1.3; }
.title.done, .title.skipped { color: var(--ink-2); }
.snip { font-size: var(--text-s); color: var(--ink-2); }
small { font-size: var(--text-xs); color: var(--ink-2); }
mark { background: var(--area-soft); color: inherit; border-radius: 3px; box-shadow: 0 0 0 1px var(--area-soft); }
li[aria-selected='true'] mark { background: color-mix(in srgb, var(--area) 28%, transparent); box-shadow: none; }
.pin { flex: none; width: 22px; color: var(--area); }
.go { color: var(--ink-2); }
kbd { margin-right: 10px; color: var(--ink-3); font: 600 var(--text-xs) var(--font); }
.note, .empty { padding: var(--s2) 12px; color: var(--ink-2); font-size: var(--text-s); }
.create { display: flex; align-items: center; gap: var(--s3); width: 100%; min-height: 52px; margin-top: var(--s2); padding: 8px 14px; border: 1.5px dashed var(--ink-3); border-radius: var(--r-m); color: var(--ink); font-weight: 550; text-align: left; overflow-wrap: anywhere; }
@media (min-width: 900px) {
  .filters { margin-inline: calc(-1 * var(--s5)); padding-inline: var(--s5); }
  .filters > * { min-height: 36px; padding: 0 10px; font-size: var(--text-xs); }
  .panel { min-height: 56dvh; }
}
@media (hover: none) { kbd { display: none; } }
</style>
