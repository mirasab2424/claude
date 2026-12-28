<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from '@/core/store'
import type { Task, TimeLog } from '@/core/types'
import { AppButton, formatDuration, relativeDay, toKey, toTime, useToast } from '@/ui'

/** Таймер, который забыли выключить: полсуток в учёт не пишем, а спрашиваем, сколько заняло на самом деле. */
const props = defineProps<{ log: TimeLog; task?: Task }>()
const store = useStore()
const toast = useToast()

const since = computed(() => {
  const d = new Date(props.log.started_at)
  return `${relativeDay(toKey(d), toKey(new Date())).toLowerCase()} в ${toTime(d.getHours() * 60 + d.getMinutes())}`
})
const options = computed(() => [...new Set([props.task?.duration_min ?? 45, 30, 60, 120])].sort((a, b) => a - b))

async function save(min: number | null) {
  const undo = min === null
    ? await store.remove('time_logs', props.log.id)
    : await store.update('time_logs', props.log.id, { duration_sec: min * 60 })
  toast.show(min === null ? 'Время не записано' : `Записано ${formatDuration(min)}`, undo)
}
</script>

<template>
  <section class="ask" aria-label="Забытый таймер">
    <p><b>{{ task?.title ?? 'Удалённая задача' }}</b></p>
    <p>Таймер включён {{ since }}. Сколько заняло на самом деле?</p>
    <div class="row">
      <AppButton v-for="m in options" :key="m" small @click="save(m)">{{ formatDuration(m) }}</AppButton>
      <AppButton small kind="quiet" @click="save(null)">Не записывать</AppButton>
    </div>
  </section>
</template>

<style scoped>
.ask { position: fixed; z-index: 35; left: var(--s3); right: var(--s3); bottom: calc(var(--tabbar) + var(--lift) + 10px + env(safe-area-inset-bottom)); display: grid; gap: var(--s2); padding: var(--s4); border: 1px solid var(--line); border-radius: var(--r-m); background: var(--surface); box-shadow: var(--shadow-pop); font-size: var(--text-s); }
p { overflow-wrap: anywhere; }
.row { display: flex; flex-wrap: wrap; gap: 6px; }
@media (min-width: 900px) { .ask { left: auto; right: var(--s5); bottom: calc(var(--s5) + var(--lift)); width: 400px; } }
</style>
