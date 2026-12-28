<script setup lang="ts">
import { Check, Ellipsis } from '@lucide/vue'
import { computed } from 'vue'
import type { Area } from '@/core/types'
import { areaVars, fromKey, IconButton, monthGenitive, plural, weekdayLong, weekdayShort } from '@/ui'
import { habitText, type Habit, type HabitDay } from './logic/habits'

/** Привычка: семь дней текущей недели (касание — отметка, в том числе за прошедший день) и прошлые недели столбиками. */
const props = defineProps<{ habit: Habit; today: string; area?: Area }>()
defineEmits<{ mark: [day: HabitDay]; open: []; more: [] }>()

const goalText = computed(() =>
  props.habit.goal === 7 ? 'каждый день' : `${props.habit.goal} ${plural(props.habit.goal, 'раз', 'раза', 'раз')} в неделю`)
const label = (d: HabitDay) =>
  `${props.habit.task.title}, ${weekdayLong(d.date)}, ${fromKey(d.date).getDate()} ${monthGenitive(d.date)}: ${d.done ? 'сделано' : 'не отмечено'}`
const reached = computed(() => props.habit.weeks.filter((w) => w.reached).length)
const history = computed(() => {
  const n = props.habit.weeks.length
  return reached.value ? `Получилось недель: ${reached.value} из ${n}` : `Всего отметок: ${props.habit.total}`
})
</script>

<template>
  <article class="habit" :style="areaVars(area?.color)">
    <div class="top">
      <button type="button" class="name" @click="$emit('open')">
        <b>{{ habit.task.title }}</b>
        <span>{{ goalText }}<template v-if="habit.is_test"> · тестовая</template></span>
      </button>
      <span class="count num" :class="{ full: habit.count >= habit.goal }" :aria-label="`На этой неделе ${habit.count} из ${habit.goal}`">{{ habit.count }}<small>/{{ habit.goal }}</small></span>
      <IconButton :label="`Ещё: ${habit.task.title}`" @click="$emit('more')"><Ellipsis :size="20" /></IconButton>
    </div>
    <div class="days">
      <button
        v-for="d in habit.days" :key="d.date" type="button" role="checkbox" :aria-checked="d.done" :aria-label="label(d)"
        :disabled="d.future" :class="{ done: d.done, planned: d.planned, now: d.date === today }" @click="$emit('mark', d)"
      >
        <span>{{ weekdayShort(d.date) }}</span>
        <i><Check v-if="d.done" :size="18" :stroke-width="3" aria-hidden="true" /></i>
      </button>
    </div>
    <div class="foot">
      <p>{{ habitText(habit) }}</p>
      <div v-if="habit.weeks.length" class="weeks" role="img" :aria-label="history" :title="history">
        <span v-for="w in habit.weeks" :key="w.start" :class="{ reached: w.reached }"><i :style="{ height: `${Math.min(1, w.count / habit.goal) * 100}%` }" /></span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.habit { display: grid; gap: var(--s2); padding: var(--s3) var(--s3) var(--s3) var(--s4); border-radius: var(--r-l); background: var(--surface); }
.top { display: flex; align-items: center; gap: var(--s1); margin-right: -6px; }
.name { flex: 1; display: grid; gap: 2px; min-height: var(--tap); align-content: center; text-align: left; border-radius: var(--r-s); }
.name b { font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.name span { color: var(--ink-2); font-size: var(--text-xs); }
.count { flex: none; font-size: 1.75rem; font-weight: 700; line-height: 1; }
.count small { color: var(--ink-2); font-size: 1.125rem; font-weight: 500; }
.count.full { color: var(--area); }
.days { display: grid; grid-template-columns: repeat(7, 1fr); margin-left: -6px; }
.days button { display: grid; justify-items: center; gap: 4px; padding: 4px 0; border-radius: var(--r-s); color: var(--ink-2); font-size: var(--text-xs); }
.days button:disabled { opacity: 1; }
.days i { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--surface-2); }
.days .planned i { background: none; box-shadow: inset 0 0 0 2px var(--area); }
.days button:disabled:not(.planned) i { background: none; box-shadow: inset 0 0 0 1px var(--line); }
.days button:not(:disabled):hover i { background: var(--area-soft); }
.days .done i, .days .done:not(:disabled):hover i { background: var(--area); box-shadow: none; color: var(--surface); }
.days .now span { color: var(--accent); font-weight: 700; }
.foot { display: flex; align-items: end; justify-content: space-between; gap: var(--s3); min-height: 24px; font-size: var(--text-s); color: var(--ink-2); }
.weeks { display: flex; gap: 4px; flex: none; }
.weeks span { display: flex; align-items: end; width: 10px; height: 24px; border-radius: 3px; background: var(--surface-2); overflow: hidden; }
.weeks i { width: 100%; background: var(--area); opacity: 0.55; }
.weeks .reached i { opacity: 1; }
</style>
