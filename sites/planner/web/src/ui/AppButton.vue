<script setup lang="ts">
withDefaults(defineProps<{ kind?: 'primary' | 'plain' | 'quiet' | 'danger'; small?: boolean; type?: 'button' | 'submit' }>(), {
  kind: 'plain', type: 'button',
})
</script>

<template>
  <button :type="type" class="btn" :class="[kind, { small }]"><slot name="icon" /><slot /></button>
</template>

<style scoped>
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--s2);
  min-height: var(--tap); padding: 0 18px; border-radius: var(--r-m); font-weight: 600; white-space: nowrap;
  transition: transform var(--fast), background var(--fast);
}
.btn:active { transform: scale(0.97); }
.small { min-height: 36px; padding: 0 12px; font-size: var(--text-s); border-radius: 10px; }
.primary { background: var(--action); color: var(--on-action); }
.plain { background: var(--surface-2); }
.quiet { color: var(--ink-2); }
.quiet:hover { background: var(--surface-2); }
.danger { color: var(--accent); }
.danger:hover { background: var(--accent-soft); }
@media (pointer: coarse) { .small { min-height: var(--tap); } }
</style>
