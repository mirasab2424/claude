<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { today } from '@/core/dates'
import { useStore } from '@/core/store'
import { useFocus } from '@/features/focus/useFocus'
import { buildDay, pickNext } from '@/features/today/dayPlan'
import { AppSheet, useToast, useUi } from '@/ui'
import SearchPanel from './SearchPanel.vue'
import { actionFor, SHORTCUTS, type Action } from './shortcuts'
import { useSearch } from './useSearch'

/** Стоит один раз в каркасе: окно поиска и горячие клавиши. */
const { searchState, openSearch, closeSearch } = useSearch()
const { openCapture } = useUi()
const { startFocus } = useFocus()
const store = useStore()
const router = useRouter()
const query = shallowRef('')

function focusNext() {
  const now = new Date()
  const plan = buildDay(store.tasks, today(), today())
  const id = store.runningTimer?.task_id ?? (pickNext(plan, now.getHours() * 60 + now.getMinutes())?.task ?? plan.overdue[0])?.id
  if (id) void startFocus(id)
  else useToast().show('На сегодня открытых дел нет')
}
const PATHS: Partial<Record<Action, string>> = { today: '/', calendar: '/calendar', map: '/map', reviews: '/reviews' }
function act(action: Action) {
  if (action === 'search' || action === 'help') return openSearch(action === 'help')
  closeSearch()
  if (action === 'new') openCapture()
  else if (action === 'focus') focusNext()
  else void router.push(PATHS[action]!)
}

function hotkey(e: KeyboardEvent) {
  const typing = !!(e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')
  const action = actionFor(e, typing)
  if (!action) return
  if (action === 'search' && searchState.open) { e.preventDefault(); return closeSearch() }
  if (e.defaultPrevented || document.querySelector('dialog[open]')) return
  e.preventDefault()
  act(action)
}
onMounted(() => addEventListener('keydown', hotkey))
onBeforeUnmount(() => removeEventListener('keydown', hotkey))
</script>

<template>
  <AppSheet v-if="searchState.open && searchState.help" open :side="false" label="Горячие клавиши" @close="closeSearch">
    <template #header><h2>Горячие клавиши</h2></template>
    <dl><div v-for="s in SHORTCUTS" :key="s.keys"><dt>{{ s.keys }}</dt><dd>{{ s.label }}</dd></div></dl>
  </AppSheet>
  <SearchPanel v-else-if="searchState.open" v-model:query="query" @act="act" @close="closeSearch" />
</template>

<style scoped>
dl { display: grid; gap: var(--s1); margin: 0; }
dl div { display: flex; align-items: center; gap: var(--s4); min-height: 40px; }
dt { flex: none; width: 92px; font-weight: 650; }
dd { margin: 0; color: var(--ink-2); }
</style>
