<script setup lang="ts">
import { useStore } from '@/core/store'
import { testData } from '@/core/session'
import { AppButton, useToast } from '@/ui'
import { useStart } from './useStart'

/** Пока на сайте есть выдуманные примеры, об этом сказано прямо, и убрать их можно здесь же. */
const store = useStore()
const toast = useToast()
const { wipe, wiping } = useStart()
async function clean() {
  if (await wipe()) toast.show('Примеры убраны, ваши записи на месте', () => testData('load').catch((e: Error) => toast.show(e.message)))
}
</script>

<template>
  <p v-if="store.hasTestData" class="strip">
    <span>Дела «Тест» выдуманы для примера.</span>
    <AppButton small class="act" :disabled="wiping" @click="clean">Убрать примеры</AppButton>
  </p>
</template>

<style scoped>
.act { flex: none; }
.strip { display: flex; align-items: center; justify-content: space-between; gap: var(--s3); padding: var(--s2) var(--s3) var(--s2) var(--s4); border-radius: var(--r-m); background: var(--surface); font-size: var(--text-s); }
</style>
