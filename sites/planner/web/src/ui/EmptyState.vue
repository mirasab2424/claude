<script setup lang="ts">
defineProps<{ title: string; text?: string }>()
</script>

<template>
  <div class="empty">
    <svg viewBox="0 0 160 70" aria-hidden="true"><path d="M12 62A68 50 0 0 1 148 62" /><circle cx="80" cy="12" r="9" /></svg>
    <h2>{{ title }}</h2>
    <p v-if="text">{{ text }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<style scoped>
.empty { display: grid; justify-items: center; gap: var(--s2); padding: var(--s6) var(--s4); text-align: center; }
svg { width: 140px; }
path { fill: none; stroke: var(--line); stroke-width: 4; stroke-linecap: round; }
circle { fill: var(--accent); }
p { max-width: 38ch; color: var(--ink-2); }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--s2); margin-top: var(--s3); }
</style>
