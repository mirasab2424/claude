<script setup lang="ts">
import { WandSparkles } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useStore } from '@/core/store'
import { addDays, AppButton, toKey, toMinutes, useNow } from '@/ui'
import { useDayHours } from '@/features/calendar/dayHours'
import { periodOf } from '@/features/calendar/logic/dates'
import { behind, type Scope } from './logic'
import PlanSheet from './PlanSheet.vue'

/** Одна кнопка для любого экрана: собрать день или, если он уже идёт не по плану, перестроить остаток. */
const props = defineProps<{ date: string; scope?: Scope }>()
const store = useStore()
const now = useNow()
/** День запоминаем при открытии: в полночь открытый план не должен перескочить. */
const open = ref<string | null>(null)
const { hours } = useDayHours()
const today = computed(() => toKey(now.value))
/** Пустому списку предлагать нечего, прошлое не планируем. */
const visible = computed(() => (props.scope === 'week' ? periodOf('week', props.date).to : props.date) >= today.value && store.tasks.some(task => task.status === 'open'))
/** Внутри недели «День» — сегодня, а в будущей неделе — её начало. */
const start = computed(() => {
  if (props.scope === 'week') return props.date < today.value ? today.value : props.date
  return tomorrow.value ? addDays(today.value, 1) : props.date
})
const label = computed(() => (props.scope === 'week' ? 'Собрать неделю' : tomorrow.value ? 'Собрать завтра' : late.value ? 'Перестроить остаток дня' : 'Собрать день'))
const minutes = computed(() => now.value.getHours() * 60 + now.value.getMinutes())
const late = computed(() => (props.date === today.value ? behind(store.tasks, today.value, minutes.value) : 0))
/** За два часа до сна и без хвостов сегодня уже не собирают — полезнее завтра. */
const tomorrow = computed(() => props.scope !== 'week' && props.date === today.value && minutes.value >= toMinutes(hours.value.awake.end) - 120
  && !store.tasks.some(task => task.horizon === 'day' && task.status === 'open' && task.date === today.value))
</script>

<template>
  <AppButton v-if="visible" class="plan-button" @click="open = start">
    <template #icon><WandSparkles :size="18" aria-hidden="true" /></template>{{ label }}
  </AppButton>
  <PlanSheet v-if="open" :date="open" :start="scope" @close="open = null" />
</template>
