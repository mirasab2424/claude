<script setup lang="ts">
import { CalendarDays, ChartNoAxesColumn, MapPinned, Plus, Search, Settings, Sprout, Sun } from '@lucide/vue'
import { onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useSearch } from '@/features/search/useSearch'
import TaskCardHost from '@/features/task/TaskCardHost.vue'
import { keepHabitsCurrent } from '@/features/wishes/keepHabitsCurrent'
import AppToast from '@/ui/AppToast.vue'
import { useThemeColor } from '@/ui/useThemeColor'
import { useUi } from '@/ui/useUi'

/** Каркас: на телефоне — нижняя полоса с большим плюсом, на компьютере — колонка слева. */
const { openCapture } = useUi()
const route = useRoute()
/** На «Сегодня» можно смотреть другой день: новая задача попадает на него. */
const add = () => openCapture(route.path === '/' && typeof route.query.day === 'string' ? { date: route.query.day } : {})
useThemeColor()
keepHabitsCurrent()
const { openSearch } = useSearch()
// Внутри приложения для Android своя нижняя полоса, наша не нужна
if (navigator.userAgent.includes('LifeplanApp')) document.documentElement.dataset.app = 'android'
const tabs = [
  { to: '/', label: 'Сегодня', icon: Sun },
  { to: '/calendar', label: 'Календарь', icon: CalendarDays },
  { to: '/map', label: 'Карта', icon: MapPinned },
  { to: '/reviews', label: 'Итоги', icon: ChartNoAxesColumn },
]

function hotkey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
  if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
  // По физической клавише, чтобы работало и в русской раскладке
  if (e.code === 'KeyN') { e.preventDefault(); add() }
}
onMounted(() => addEventListener('keydown', hotkey))
onBeforeUnmount(() => removeEventListener('keydown', hotkey))
</script>

<template>
  <div class="shell">
    <nav aria-label="Разделы">
      <p class="brand">Планирование жизни</p>
      <RouterLink v-for="(t, i) in tabs" :key="t.to" :to="t.to" class="tab" :style="{ order: i < 2 ? i : i + 1 }">
        <component :is="t.icon" :size="22" aria-hidden="true" /><span>{{ t.label }}</span>
      </RouterLink>
      <button type="button" class="add" aria-keyshortcuts="N" @click="add">
        <Plus :size="26" aria-hidden="true" /><span>Новая задача</span><kbd aria-hidden="true">N</kbd>
      </button>
      <RouterLink to="/wishes" class="tab extra"><Sprout :size="22" aria-hidden="true" /><span>Привычки и идеи</span></RouterLink>
      <button type="button" class="tab search" aria-keyshortcuts="Control+K" @click="openSearch()"><Search :size="22" aria-hidden="true" /><span>Поиск</span><kbd aria-hidden="true">Ctrl K</kbd></button>
      <RouterLink to="/settings" class="tab settings"><Settings :size="22" aria-hidden="true" /><span>Настройки</span></RouterLink>
    </nav>
    <main><slot /></main>
    <TaskCardHost />
    <slot name="overlays" />
    <AppToast />
  </div>
</template>

<style scoped>
:global([data-app] .shell > nav) { display: none; }
.shell { min-height: 100dvh; padding-bottom: calc(var(--tabbar) + var(--dock) + env(safe-area-inset-bottom)); }
nav { position: fixed; z-index: 40; inset: auto 0 0; display: grid; grid-template-columns: repeat(5, 1fr); align-items: center; height: calc(var(--tabbar) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom); background: var(--surface); border-top: 1px solid var(--line); }
.brand, kbd { display: none; }
.tab { display: grid; justify-items: center; align-content: center; gap: 1px; height: 100%; font-size: var(--text-xs); font-weight: 550; color: var(--ink-2); text-decoration: none; }
.tab svg { box-sizing: content-box; padding: 3px 14px; border-radius: 14px; transition: background var(--fast), transform var(--fast); }
.tab:active svg { transform: scale(0.9); }
.tab.settings, .tab.extra, .tab.search { display: none; }
.tab.router-link-exact-active { color: var(--accent); }
.tab.router-link-exact-active svg { background: var(--accent-soft); }
.add { order: 2; justify-self: center; display: grid; place-items: center; width: 56px; height: 48px; border-radius: 18px; background: var(--action); color: var(--on-action); transition: transform var(--fast); }
.add:active { transform: scale(0.94); }
.add span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (min-width: 900px) {
  .shell { padding: 0 0 0 var(--rail); }
  nav { inset: 0 auto 0 0; width: var(--rail); height: auto; display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: var(--s5) var(--s3); border: 0; border-right: 1px solid var(--line); }
  .brand { display: block; order: -2; padding: 0 var(--s3) var(--s4); font: 700 1.75rem/0.95 var(--font-display); }
  .tab { display: flex; justify-content: flex-start; align-items: center; gap: var(--s3); height: 46px; padding: 0 var(--s3); border-radius: var(--r-m); font-size: var(--text-m); }
  .tab svg { padding: 0; }
  .tab.router-link-exact-active svg { background: none; }
  .tab:hover { background: var(--surface-2); }
  .tab.router-link-exact-active { background: var(--accent-soft); }
  .add { order: -1; display: flex; align-items: center; gap: var(--s2); width: 100%; height: 50px; margin-bottom: var(--s3); padding: 0 var(--s3); justify-self: auto; border-radius: var(--r-m); font-weight: 600; }
  .add span { position: static; width: auto; height: auto; clip-path: none; }
  kbd { display: inline; margin-left: auto; padding: 1px 7px; border-radius: 6px; background: color-mix(in srgb, currentColor 18%, transparent); font: 600 var(--text-xs) var(--font); }
  .tab.extra { order: 8; display: flex; }
  .tab.search { order: -1; display: flex; }
  .search kbd { color: var(--ink-2); }
  .tab.settings { order: 9; display: flex; margin-top: auto; }
}
</style>
