<script setup lang="ts">
import { areaIcon } from './icons'
import { areaVars } from './labels'
import type { AreaView } from './types'

defineProps<{ area: AreaView; iconOnly?: boolean }>()
</script>

<template>
  <span class="tag" :class="{ only: iconOnly }" :style="areaVars(area.color)" :title="iconOnly ? area.name : undefined">
    <component :is="areaIcon(area.icon)" :size="14" aria-hidden="true" />
    <span :class="{ 'visually-hidden': iconOnly }">{{ area.name }}</span>
  </span>
</template>

<style scoped>
.tag {
  display: inline-flex; align-items: center; gap: 5px; flex: none; max-width: 100%;
  padding: 2px 8px; border-radius: var(--r-s);
  background: var(--area-soft); color: var(--area); font-size: var(--text-xs); font-weight: 550;
}
.only { padding: 5px; }
</style>
