<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from '@/core/store'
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

watch(() => ready.value && !finished.value && isNew.value && route.name === 'today' && !route.query.task && !capture.open,
  (offer) => { if (offer) open.value = true }, { immediate: true })

function close(skipped: boolean) {
  open.value = false
  if (!finished.value) void finish(skipped)
}

const touch = matchMedia('(pointer: coarse)').matches
const hint = computed(() =>
  open.value || toast.value || !ready.value || !finished.value || capture.open || route.query.task
    ? null
    : pickHint(route.name, store, toKey(now.value), (name) => store.setting(hintKey(name), false)))
const seen = (name: string) => void store.setSetting(hintKey(name), true)
// Ушли с экрана, где подсказка была видна, — второй раз не показываем.
let shown: { name: string; route: unknown } | null = null
watch(hint, (h) => { if (h) shown = { name: h.name, route: route.name } }, { immediate: true })
watch(() => route.name, (name) => {
  if (shown && shown.route !== name) { seen(shown.name); shown = null }
}, { flush: 'pre' })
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
.hint { position: fixed; z-index: 30; inset: auto var(--s3) calc(var(--tabbar) + var(--s3) + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: var(--s3); padding: var(--s3) var(--s3) var(--s3) var(--s4); border-radius: var(--r-m); background: var(--surface); box-shadow: var(--shadow-pop); font-size: var(--text-s); }
p { flex: 1; }
.act { flex: none; }
/* На карте внизу кнопка «Я здесь», а справа сверху масштаб */
.hint.top { inset: calc(var(--s3) + env(safe-area-inset-top)) 64px auto var(--s3); }
.hint-enter-active, .hint-leave-active { transition: opacity var(--slow), transform var(--slow) var(--ease); }
.hint-enter-from, .hint-leave-to { opacity: 0; transform: translateY(12px); }
:global([data-app] .hint) { bottom: var(--s3); }
@media (min-width: 900px) {
  .hint, .hint.top { inset: auto auto var(--s5) calc(var(--rail) + var(--s5)); width: 400px; }
}
</style>
