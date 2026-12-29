<script setup lang="ts" generic="T extends string | number | null">
import { computed } from 'vue'

/**
 * Выбор одного значения в одно касание. segmented — равные части в одной полосе,
 * иначе — чипы с прокруткой. Слот #option получает { option, active }.
 */
const props = defineProps<{ options: { value: T; label: string }[]; label: string; segmented?: boolean }>()
const model = defineModel<T>()
const at = computed(() => props.options.findIndex((o) => o.value === model.value))

function onKey(e: KeyboardEvent) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!step) return
  e.preventDefault()
  const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')]
  const next = items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]
  next?.focus()
  next?.click()
}
</script>

<template>
  <div class="row" :class="segmented ? ['segmented', { picked: at >= 0 }] : 'fade-x'" :style="segmented ? { '--n': options.length, '--at': at } : undefined" role="radiogroup" :aria-label="label" @keydown="onKey">
    <button
      v-for="(option, i) in options"
      :key="String(option.value)"
      type="button"
      role="radio"
      class="choice"
      :aria-checked="model === option.value"
      :tabindex="model === option.value || (i === 0 && !options.some((o) => o.value === model)) ? 0 : -1"
      @click="model = option.value"
    >
      <slot name="option" :option="option" :active="model === option.value">{{ option.label }}</slot>
    </button>
    <slot name="after" />
  </div>
</template>

<style scoped>
.row { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 3px; margin: -3px; }
.row::-webkit-scrollbar { display: none; }
.choice {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; flex: none;
  min-height: 40px; padding: 0 14px; border-radius: 12px; background: var(--surface-2);
  font-size: var(--text-s); font-weight: 550; white-space: nowrap; transition: background var(--fast), color var(--fast), transform var(--fast);
}
.choice[aria-checked='true'] { background: var(--action); color: var(--on-action); }
.choice:active { transform: scale(0.97); }
.segmented { position: relative; gap: 2px; margin: 0; background: var(--surface-2); border-radius: var(--r-m); }
.picked::before {
  content: ''; position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc((100% - 6px - (var(--n) - 1) * 2px) / var(--n));
  border-radius: 11px; background: var(--raised); box-shadow: 0 1px 3px #0000002e;
  transform: translateX(calc(var(--at) * (100% + 2px))); transition: transform var(--slow) var(--ease);
}
.segmented .choice { position: relative; flex: 1 1 0; padding: 0 6px; background: none; border-radius: 11px; color: var(--ink-2); }
.segmented .choice[aria-checked='true'] { background: none; color: var(--ink); }
@media (max-width: 400px) { .segmented .choice { gap: 4px; padding: 0 2px; font-size: var(--text-xs); } }
@media (pointer: coarse) { .choice { min-height: var(--tap); } }
</style>
