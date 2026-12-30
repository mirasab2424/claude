<script setup lang="ts">
import { useToast } from './useToast'

const { toast, undo } = useToast()
</script>

<template>
  <div class="wrap" role="status" aria-live="polite">
    <Transition name="t">
      <div v-if="toast" :key="toast.id" class="toast">
        <span>{{ toast.text }}</span>
        <button v-if="toast.undo" type="button" @click="undo">Отменить</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.wrap { position: fixed; z-index: 60; left: 0; right: 0; bottom: calc(var(--tabbar) + var(--dock) + 14px + env(safe-area-inset-bottom)); display: grid; place-items: center; padding: 0 var(--s4); pointer-events: none; }
.toast { display: flex; max-width: 100%; align-items: center; gap: var(--s3); min-height: 48px; padding: 0 6px 0 18px; border-radius: var(--r-m); background: var(--action); color: var(--on-action); box-shadow: var(--shadow-pop); pointer-events: auto; }
.toast span { min-width: 0; overflow-wrap: anywhere; padding: 10px 12px 10px 0; }
button { flex: none; min-height: var(--tap); padding: 0 14px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.t-enter-active, .t-leave-active { transition: transform var(--slow) var(--ease), opacity var(--fast); }
.t-enter-from, .t-leave-to { transform: translateY(16px); opacity: 0; }
@media (min-width: 900px) { .wrap { bottom: var(--s5); } }
</style>
