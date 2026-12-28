<script setup lang="ts">
import { computed } from 'vue'
import { importanceLabel } from './labels'
import type { Importance, TaskStatus } from './types'

/** Отметка выполнения. Форма кольца показывает важность, цвет — тип задачи (берётся из --area). */
const props = withDefaults(
  defineProps<{ importance: Importance; status?: TaskStatus; title?: string; size?: number; static?: boolean }>(),
  { status: 'open', size: 28 },
)
defineEmits<{ toggle: [] }>()

const ring = computed(() => ({ must: { w: 5, dash: '' }, need: { w: 2, dash: '' }, want: { w: 2, dash: '3.2 3.6' } })[props.importance])
const label = computed(() =>
  `${props.status === 'done' ? 'Вернуть в работу' : 'Выполнить'}: ${props.title ?? 'задача'} (${importanceLabel(props.importance).toLowerCase()})`)
</script>

<template>
  <component
    :is="props.static ? 'span' : 'button'"
    :type="props.static ? undefined : 'button'"
    class="check"
    :class="[status, { tap: !props.static }]"
    :role="props.static ? undefined : 'checkbox'"
    :aria-checked="props.static ? undefined : status === 'done'"
    :aria-label="props.static ? undefined : label"
    :aria-hidden="props.static || undefined"
    @click.stop="!props.static && $emit('toggle')"
  >
    <svg :width="size" :height="size" viewBox="0 0 28 28" aria-hidden="true">
      <circle v-if="status === 'done'" class="fill" cx="14" cy="14" r="12" />
      <circle v-else class="ring" cx="14" cy="14" :r="13 - ring.w / 2" :stroke-width="ring.w" :stroke-dasharray="ring.dash" />
      <path v-if="status === 'done'" class="tick" d="M8.5 14.5l3.8 3.8 7.4-8" />
      <path v-else-if="status === 'skipped'" class="skip" d="M9 14h10" />
    </svg>
  </component>
</template>

<style scoped>
.check { display: inline-grid; place-items: center; flex: none; color: var(--area, var(--ink-2)); border-radius: 50%; }
.tap { width: var(--tap); height: var(--tap); }
svg { display: block; }
.ring { fill: none; stroke: currentColor; transition: fill var(--fast); }
.tap:hover .ring { fill: var(--area-soft, var(--surface-2)); }
.fill { fill: currentColor; }
.tick, .skip { fill: none; stroke: var(--surface); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.skip { stroke: currentColor; }
.done .fill { animation: pop var(--slow) var(--ease); transform-origin: center; }
@keyframes pop { from { transform: scale(0.6); } }
</style>
