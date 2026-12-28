<script setup lang="ts">
import { WandSparkles } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useStore } from '@/core/store'
import { AppButton, toKey, useNow } from '@/ui'
import { behind } from './logic'
import PlanSheet from './PlanSheet.vue'

/** Одна кнопка для любого экрана: собрать день или, если он уже идёт не по плану, перестроить остаток. */
const props = defineProps<{ date: string }>()
const store = useStore()
const now = useNow()
const open = ref(false)
const today = computed(() => toKey(now.value))
const late = computed(() => (props.date === today.value ? behind(store.tasks, today.value, now.value.getHours() * 60 + now.value.getMinutes()) : 0))
</script>

<template>
  <AppButton v-if="date >= today" class="plan-button" @click="open = true">
    <template #icon><WandSparkles :size="18" aria-hidden="true" /></template>{{ late ? 'Перестроить остаток дня' : 'Собрать день' }}
  </AppButton>
  <PlanSheet v-if="open" :date="date" @close="open = false" />
</template>
