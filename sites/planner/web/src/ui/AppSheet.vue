<script setup lang="ts">
import { X } from '@lucide/vue'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppToast from './AppToast.vue'
import IconButton from './IconButton.vue'

/**
 * Панель поверх экрана: на телефоне выезжает снизу и закрывается смахиванием, на компьютере стоит справа.
 * side=false — на компьютере по центру (для быстрого ввода).
 */
const props = withDefaults(defineProps<{ open: boolean; label: string; side?: boolean }>(), { side: true })
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const drag = ref(0)
let from: number | null = null

async function sync(open: boolean) {
  await nextTick()
  const el = dialog.value
  if (!el) return
  if (open && !el.open) {
    drag.value = 0
    el.showModal()
    // Браузер ставит фокус на первую кнопку и обводит её. Начинаем с самой панели; поле ввода заберёт фокус само.
    if (!(document.activeElement as HTMLElement).matches('input, textarea')) el.focus()
    document.documentElement.style.overflow = 'hidden'
  } else if (!open && el.open) {
    el.close()
    document.documentElement.style.overflow = ''
  }
}
watch(() => props.open, sync, { immediate: true })
onBeforeUnmount(() => { if (dialog.value?.open) document.documentElement.style.overflow = '' })

function down(e: PointerEvent) {
  if (e.pointerType === 'mouse' || (e.target as HTMLElement).closest('button, input, textarea')) return
  from = e.clientY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
const move = (e: PointerEvent) => { if (from !== null) drag.value = Math.max(0, e.clientY - from) }
function up() {
  if (from === null) return
  from = null
  if (drag.value > 110) emit('close')
  else drag.value = 0
}
</script>

<template>
  <dialog
    ref="dialog"
    tabindex="-1"
    class="sheet"
    :class="{ side }"
    :aria-label="label"
    :style="drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
  >
    <div class="body">
      <header @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        <div class="head"><slot name="header" /></div>
        <IconButton label="Закрыть" @click="emit('close')"><X :size="22" /></IconButton>
      </header>
      <div class="content"><slot /></div>
      <footer v-if="$slots.footer"><slot name="footer" /></footer>
    </div>
    <!-- Всё вне открытой панели браузер отключает, поэтому «Отменить» должно быть внутри неё -->
    <AppToast v-if="open" />
  </dialog>
</template>

<style scoped>
.sheet {
  position: fixed; inset: auto 0 0; width: 100%; max-width: none; height: auto; max-height: 92dvh; margin: 0; padding: 0;
  border: 0; background: var(--surface); color: var(--ink); border-radius: var(--r-l) var(--r-l) 0 0;
  overflow: hidden; transition: transform var(--slow) var(--ease);
}
.sheet:focus-visible { outline: none; }
.sheet[open] { display: flex; animation: rise var(--slow) var(--ease); }
.sheet::backdrop { background: var(--scrim); animation: fade var(--slow); }
.body { display: flex; flex-direction: column; flex: 1; max-height: 92dvh; }
header { position: relative; display: flex; align-items: center; gap: var(--s2); padding: 18px 8px 6px var(--s4); touch-action: none; }
header::before { content: ''; position: absolute; top: 8px; left: 50%; width: 40px; height: 4px; margin-left: -20px; border-radius: 2px; background: var(--line); }
.head { flex: 1; }
.content { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: var(--s2) var(--s4) calc(var(--s5) + env(safe-area-inset-bottom)); }
footer { padding: var(--s3) var(--s4) calc(var(--s3) + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); }
@keyframes rise { from { transform: translateY(40%); opacity: 0; } }
@keyframes slide { from { transform: translateX(40%); opacity: 0; } }
@keyframes fade { from { opacity: 0; } }
@media (min-width: 900px) {
  header { padding: 14px 14px 6px var(--s5); touch-action: auto; }
  header::before { display: none; }
  .content { padding-inline: var(--s5); }
  .sheet { inset: 0; margin: auto; width: 600px; height: fit-content; max-height: 84dvh; border-radius: var(--r-l); box-shadow: var(--shadow-pop); }
  .sheet.side { inset: 12px 12px 12px auto; margin: 0; width: 500px; height: auto; max-height: none; }
  .side .body { max-height: none; }
  .sheet.side[open] { animation-name: slide; }
}
</style>
