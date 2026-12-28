<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** Поле, которое растёт вместе с текстом. singleLine — Enter не переносит строку, а отправляет @enter. */
const props = defineProps<{ label: string; placeholder?: string; singleLine?: boolean; bare?: boolean }>()
const emit = defineEmits<{ enter: [] }>()
const model = defineModel<string>({ required: true })
const el = ref<HTMLTextAreaElement>()

function fit() {
  const t = el.value
  if (!t) return
  t.style.height = 'auto'
  t.style.height = `${t.scrollHeight + t.offsetHeight - t.clientHeight}px`
}
watch(model, () => nextTick(fit))
// Панель может открыться позже, чем создано поле: пока она скрыта, высота равна нулю
let width = 0
let ro: ResizeObserver | undefined
onBeforeUnmount(() => ro?.disconnect())
onMounted(() => {
  fit()
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(([e]) => {
      if (e!.contentRect.width === width) return
      width = e!.contentRect.width
      fit()
    })
    ro.observe(el.value!)
  }
  void document.fonts?.ready.then(fit)
})
function onEnter(e: KeyboardEvent) {
  if (e.isComposing || (!props.singleLine && !e.ctrlKey && !e.metaKey)) return
  e.preventDefault()
  emit('enter')
}
defineExpose({ focus: () => el.value?.focus() })
</script>

<template>
  <textarea ref="el" v-model="model" rows="1" class="text" :class="{ bare }" :aria-label="label" :placeholder="placeholder" @keydown.enter="onEnter" />
</template>

<style scoped>
.text { display: block; width: 100%; padding: 10px 14px; border: 1px solid transparent; border-radius: var(--r-m); background: var(--surface-2); resize: none; overflow: hidden; }
.text::placeholder { color: var(--ink-3); opacity: 1; }
.bare { padding: 4px 6px; margin-left: -6px; width: calc(100% + 6px); background: none; border-radius: var(--r-s); font-weight: 650; font-size: 1.375rem; line-height: 1.25; }
.bare:hover { background: var(--surface-2); }
</style>
