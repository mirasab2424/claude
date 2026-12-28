<script setup lang="ts">
import { WandSparkles } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useStore } from '@/core/store'
import { AppButton, toKey, useNow } from '@/ui'
import { periodOf } from '@/features/calendar/logic/dates'
import { behind, type Scope } from './logic'
import PlanSheet from './PlanSheet.vue'

/** Одна кнопка для любого экрана: собрать день или, если он уже идёт не по плану, перестроить остаток. */
const props = defineProps<{ date: string; scope?: Scope }>()
const store = useStore()
const now = useNow()
const open = ref(false)
const today = computed(() => toKey(now.value))
/** Пустому списку предлагать нечего, прошлое не планируем. */
const visible = computed(() => (props.scope === 'week' ? periodOf('week', props.date).to : props.date) >= today.value && store.tasks.some(task => task.status === 'open'))
/** Внутри недели «День» — сегодня, а в будущей неделе — её начало. */
const start = computed(() => (props.scope === 'week' && props.date < today.value ? today.value : props.date))
const label = computed(() => (props.scope === 'week' ? 'Собрать неделю' : late.value ? 'Перестроить остаток дня' : 'Собрать день'))
const late = computed(() => (props.date === today.value ? behind(store.tasks, today.value, now.value.getHours() * 60 + now.value.getMinutes()) : 0))
</script>

<template>
  <AppButton v-if="visible" class="plan-button" @click="open = true">
    <template #icon><WandSparkles :size="18" aria-hidden="true" /></template>{{ label }}
  </AppButton>
  <PlanSheet v-if="open" :date="start" :start="scope" @close="open = false" />
</template>
