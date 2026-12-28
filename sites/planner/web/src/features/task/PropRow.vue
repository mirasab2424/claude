<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { useId } from 'vue'

/** Свойство задачи одной строкой: видно значение, касание открывает выбор прямо под ней. */
const props = defineProps<{
  label: string
  /** Пусто — свойство не задано, показываем «Нет». */
  value?: string | null
  open: boolean
  /** Свернуть сразу после выбора пальцем или мышью. С клавиатуры остаётся открытым, чтобы не терять фокус. */
  once?: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()
const id = useId()
const picked = (e: MouseEvent) => { if (props.once && e.detail > 0 && (e.target as HTMLElement).closest('[role=radio]')) emit('toggle') }
</script>

<template>
  <div class="prop">
    <button type="button" class="line" :aria-expanded="open" :aria-controls="id" @click="emit('toggle')">
      <span>{{ label }}</span>
      <b :class="{ unset: !value }"><slot name="value">{{ value || 'Нет' }}</slot></b>
      <ChevronDown :size="18" aria-hidden="true" />
    </button>
    <div v-if="open" :id="id" class="edit" role="group" :aria-label="label" @click="picked"><slot /></div>
  </div>
</template>

<style scoped>
.prop + .prop { border-top: 1px solid var(--line); }
.line { display: flex; align-items: center; gap: var(--s2); width: 100%; min-height: 48px; text-align: left; font-size: var(--text-s); }
.line span { flex: none; color: var(--ink-2); font-weight: 550; }
b { flex: 1; overflow: hidden; text-align: right; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.unset { color: var(--ink-3); font-weight: 500; }
svg { flex: none; color: var(--ink-3); transition: transform var(--fast); }
[aria-expanded='true'] svg { transform: rotate(180deg); }
.edit { display: grid; gap: var(--s2); padding-bottom: var(--s3); }
</style>
