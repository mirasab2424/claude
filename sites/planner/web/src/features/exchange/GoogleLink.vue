<script setup lang="ts">
import { CalendarPlus } from '@lucide/vue'
import { computed } from 'vue'
import { useStore } from '@/core/store'
import type { Task } from '@/core/types'
import { googleLink } from './googleLink'

const props = defineProps<{ task: Task }>()
const store = useStore()
const href = computed(() => (props.task.status === 'open' ? googleLink(props.task, store.places.find((p) => p.id === props.task.place_id)?.name) : null))
</script>

<template>
  <a v-if="href" :href="href" target="_blank" rel="noopener noreferrer"><CalendarPlus :size="16" aria-hidden="true" />Добавить в Google Календарь</a>
</template>

<style scoped>
a { display: inline-flex; align-items: center; gap: 6px; justify-self: start; min-height: var(--tap); color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }
</style>
