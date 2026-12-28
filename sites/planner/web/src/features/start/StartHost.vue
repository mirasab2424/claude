<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { inPractice, useStore } from '@/core/store'
import { AppButton, toKey, useNow, useToast, useUi } from '@/ui'
import { pickHint } from './hints'
import { hintKey } from './logic'
import StartSheet from './StartSheet.vue'
import { useStart } from './useStart'

/** Стоит один раз в каркасе: знакомство при первом входе и подсказки по одной. */
const store = useStore()
const route = useRoute()
const now = useNow()
const { capture } = useUi()
const { toast } = useToast()
const { open, finished, isNew, ready, finish } = useStart()

watch(() => !inPractice.value && ready.value && !finished.value && isNew.value && route.name === 'today' && !route.query.task && !route.query.focus && !capture.open,
  (offer) => { if (offer) open.value = true }, { immediate: true })

function close(skipped: boolean) {
  open.value = false
  if (!finished.value) void finish(skipped)
}

const touch = matchMedia('(pointer: coarse)').matches
// Внизу одно сообщение за раз: плашка таймера и отмена важнее подсказки.
const hint = computed(() =>
  inPractice.value || open.value || toast.value || store.runningTimer || !ready.value || !finished.value || capture.open || route.query.task || route.query.focus
    ? null
    : pickHint(route.name, store, toKey(now.value), (name) => store.setting(hintKey(name), false)))
const seen = (name: string) => void store.setSetting(hintKey(name), true)
// Ушли с экрана, где подсказка была видна, — второй раз не показываем.
watch([hint, () => route.name], ([, to], [old, from]) => { if (old && from !== to) seen(old.name) })
</script>

<template>
  <StartSheet v-if="open" @close="close" />
  <Transition name="hint">
    <aside v-if="hint" :key="hint.name" class="hint" :class="{ top: hint.route === 'map' }" aria-label="Подсказка">
      <p>{{ touch ? (hint.touch ?? hint.text) : hint.text }}</p>
      <AppButton small class="act" @click="seen(hint.name)">Понятно</AppButton>
    </aside>
  </Transition>
</template>

<style scoped>
.hint { position: fixed; z-index: 30; inset: auto var(--s3) calc(var(--tabbar) + var(--dock) + var(--s3) + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: var(--s3); padding: var(--s3) var(--s3) var(--s3) var(--s4); border-radius: var(--r-m); border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow-pop); font-size: var(--text-s); }
p { flex: 1; }
.act { flex: none; }
/* На карте внизу кнопка «Я здесь», а справа сверху масштаб */
.hint.top { inset: calc(var(--s3) + env(safe-area-inset-top)) 64px auto var(--s3); }
.hint-enter-active, .hint-leave-active { transition: opacity var(--slow), transform var(--slow) var(--ease); }
.hint-enter-from, .hint-leave-to { opacity: 0; transform: translateY(12px); }
:global([data-app] .hint) { bottom: calc(var(--dock) + var(--s3)); }
@media (min-width: 900px) {
  .hint, .hint.top { inset: auto auto var(--s5) calc(var(--rail) + var(--s5)); width: 400px; }
}
</style>
