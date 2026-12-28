<script setup lang="ts">
import { Angry, Frown, Laugh, Meh, Smile } from '@lucide/vue'
import { RATINGS } from './labels'

/** Оценка 1–5. Повторное касание снимает её. */
defineProps<{ label?: string }>()
const model = defineModel<number | null>({ default: null })
const faces = [Angry, Frown, Meh, Smile, Laugh]
</script>

<template>
  <div class="rating" role="group" :aria-label="label ?? 'Как прошло'">
    <button
      v-for="(r, i) in RATINGS"
      :key="r.value"
      type="button"
      :aria-label="r.label"
      :title="r.label"
      :aria-pressed="model === r.value"
      @click="model = model === r.value ? null : r.value"
    >
      <component :is="faces[i]" :size="26" :stroke-width="1.8" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.rating { display: flex; gap: 2px; }
button { display: grid; place-items: center; width: var(--tap); height: var(--tap); border-radius: 50%; color: var(--ink-2); transition: transform var(--fast) var(--ease); }
button:hover { color: var(--ink); background: var(--surface-2); }
button[aria-pressed='true'] { background: var(--action); color: var(--on-action); transform: scale(1.06); }
</style>
