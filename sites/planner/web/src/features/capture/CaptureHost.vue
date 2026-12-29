<script setup lang="ts">
import { ref, watch } from 'vue'
import { AppSheet, ChoiceRow, useUi } from '@/ui'
import ListImport from './ListImport.vue'
import QuickEntry from './QuickEntry.vue'

/** Стоит один раз в каркасе. Набранное не пропадает, если панель случайно закрыли. */
const { capture, closeCapture } = useUi()
const mode = ref<'one' | 'list'>('one')
const text = ref('')
const list = ref('')
const session = ref(0)

watch(() => capture.open, (open) => { if (!open) return
  session.value++
  if (capture.prefill.text) { text.value = capture.prefill.text; mode.value = 'one' }
})

function toList(pasted: string) {
  list.value = [list.value.trim(), pasted].filter(Boolean).join('\n')
  mode.value = 'list'
}
</script>

<template>
  <AppSheet :open="capture.open" :side="false" label="Новая задача" @close="closeCapture">
    <template #header>
      <ChoiceRow v-model="mode" segmented label="Как добавить" class="mode" :options="[{ value: 'one', label: 'Одна задача' }, { value: 'list', label: 'Списком' }]" />
    </template>
    <template v-if="capture.open">
      <QuickEntry v-if="mode === 'one'" :key="session" v-model="text" :prefill="capture.prefill" @list="toList" @close="closeCapture" />
      <ListImport v-else v-model="list" :prefill="capture.prefill" @close="closeCapture(); mode = 'one'" />
    </template>
  </AppSheet>
</template>

<style scoped>
.mode { max-width: 300px; }
</style>
