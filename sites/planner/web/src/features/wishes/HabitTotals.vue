<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from '@/core/store'
import type { Horizon } from '@/core/types'
import MeterRow from '@/features/reviews/MeterRow.vue'
import { areaVars, plural, useUi } from '@/ui'
import { habitTotals } from './logic/habits'

/** Привычки в «Итогах»: за неделю — против цели, за месяц и год — просто сколько раз. */
const props = defineProps<{ period: { kind: Horizon; start: string; end: string }; today: string }>()
const store = useStore()
const { openTask } = useUi()
const rows = computed(() => {
  if (props.period.kind === 'day') return []
  const all = habitTotals(store.tasks, store.settings, props.today, props.period.start, props.period.end)
  // В прошлом периоде привычки могло ещё не быть: ноль отметок там ни о чём не говорит
  return props.period.end >= props.today ? all : all.filter((h) => h.count)
})
const color = (id: string | null) => areaVars(store.areas.find((a) => a.id === id)?.color)
</script>

<template>
  <div v-if="rows.length" class="block">
    <h2>Привычки</h2>
    <MeterRow
      v-for="h in rows" :key="h.id" :label="h.title" :style="color(h.area_id)" clickable
      :value="period.kind === 'week' ? `${h.count} из ${h.goal}` : `${h.count} ${plural(h.count, 'раз', 'раза', 'раз')}`"
      :part="period.kind === 'week' ? Math.min(1, h.count / h.goal) : null" @open="openTask(h.id)"
    />
  </div>
</template>

<style scoped>
.block { padding: var(--s4); border-radius: var(--r-l); background: var(--surface); display: grid; gap: var(--s3); }
</style>
