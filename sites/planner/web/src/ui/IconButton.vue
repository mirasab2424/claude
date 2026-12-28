<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <button type="button" class="icon-btn" :aria-label="label" :title="label"><slot /></button>
</template>

<style scoped>
.icon-btn {
  display: inline-grid; place-items: center; flex: none; width: var(--tap); height: var(--tap);
  border-radius: var(--r-m); color: inherit; transition: background var(--fast);
}
.icon-btn:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
</style>
