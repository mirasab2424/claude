<script setup lang="ts">
import { Pause } from '@lucide/vue'
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from '@/core/store'
import { syncState } from '@/core/sync'
import { areaVars, IconButton } from '@/ui'
import FocusScreen from './FocusScreen.vue'
import ForgottenTimer from './ForgottenTimer.vue'
import { clock, isForgotten, settle, totalSec } from './timer'
import { useFocus, useSecond } from './useFocus'

/** Стоит один раз в каркасе: экран фокуса и плашка идущего таймера на остальных экранах. */
const store = useStore()
const route = useRoute()
const { openFocus, closeFocus, pause } = useFocus()

const id = computed(() => (typeof route.query.focus === 'string' ? route.query.focus : null))
const log = computed(() => store.runningTimer)
const task = computed(() => store.tasks.find((t) => t.id === log.value?.task_id))
const area = computed(() => store.areas.find((a) => a.id === task.value?.area_id))
const now = useSecond(() => !!log.value)
const forgotten = computed(() => !!log.value && isForgotten(log.value, now.value))

// Данные с другого устройства могли принести второй таймер или уже законченную задачу
// Записи приходят по одной, поэтому ждём конца обмена: иначе паузу с другого устройства перепишет наша догадка.
const extra = computed(() => settle(store.timeLogs, (tid) => store.get('tasks', tid)))
let wait: ReturnType<typeof setTimeout> | undefined
watch([extra, () => syncState.status], ([ops, status]) => {
  clearTimeout(wait)
  if (!ops.length || status === 'syncing') return
  wait = setTimeout(() => void store.commit(extra.value.map((o) => ({ table: 'time_logs', id: o.id, patch: { duration_sec: o.duration_sec } }))), 1000)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(wait))
</script>

<template>
  <ForgottenTimer v-if="log && forgotten" :key="log.id" :log="log" :task="task" />
  <div v-else-if="log && task && id !== task.id" class="pill timer-pill" :style="areaVars(area?.color)">
    <button type="button" class="open" :aria-label="`Идёт таймер: ${task.title}. Открыть`" @click="openFocus(task.id)">
      <span class="time num">{{ clock(totalSec(store.timeLogs, task.id, now)) }}</span>
      <span class="title">{{ task.title }}</span>
    </button>
    <IconButton label="Пауза" @click="pause()"><Pause :size="20" /></IconButton>
  </div>
  <FocusScreen v-if="id && !forgotten" :key="id" :id="id" @close="closeFocus" />
</template>

<style scoped>
.pill { position: fixed; z-index: 35; left: var(--s3); right: var(--s3); bottom: calc(var(--tabbar) + 10px + env(safe-area-inset-bottom)); display: flex; align-items: center; padding: 2px 4px 2px 0; border-radius: var(--r-m); background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow-pop); }
.open { flex: 1; display: flex; align-items: center; gap: var(--s3); min-height: 48px; padding: 0 var(--s2) 0 var(--s4); border-radius: inherit; text-align: left; }
.time { flex: none; color: var(--area); font-size: 1.625rem; font-weight: 700; line-height: 1; }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-s); font-weight: 600; }
@media (min-width: 900px) { .pill { left: auto; right: var(--s5); bottom: var(--s5); width: 340px; } }
</style>
