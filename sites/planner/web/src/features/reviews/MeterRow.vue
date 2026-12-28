<script setup lang="ts">
defineProps<{
  label: string
  value: string
  /** Доля 0..1; null — полосы нет, потому что сравнивать не с чем. */
  part: number | null
  clickable?: boolean
}>()
defineEmits<{ open: [] }>()
</script>

<template>
  <component :is="clickable ? 'button' : 'div'" class="meter" :type="clickable ? 'button' : undefined" @click="clickable && $emit('open')">
    <span class="meter-label">{{ label }}</span>
    <span class="meter-value">{{ value }}</span>
    <span v-if="part !== null" class="track" aria-hidden="true"><span :style="{ width: `${part * 100}%` }" /></span>
  </component>
</template>

<style scoped>
.meter { display: grid; grid-template-columns: 1fr auto; gap: 6px var(--s3); align-items: baseline; width: 100%; text-align: left; }
button.meter { min-height: var(--tap); }
.meter-label { overflow-wrap: anywhere; font-weight: 550; }
.meter-value { color: var(--ink-2); font-size: var(--text-s); font-variant-numeric: tabular-nums; }
.track { grid-column: 1 / -1; height: 8px; border-radius: 4px; background: var(--surface-2); overflow: hidden; }
.track > span { display: block; height: 100%; border-radius: 4px; background: var(--area, var(--ink-2)); }
</style>
