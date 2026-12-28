<script setup lang="ts">
import { AppSheet } from '@/ui'
import type { CalendarTask } from '../logic/types'
import DayRow from './DayRow.vue'
import TaskChip from './TaskChip.vue'

/** Задачи одного времени, которым не хватило места на шкале. */
defineProps<{ tasks: CalendarTask[] }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <AppSheet open :side="false" label="Ещё в это время" @close="$emit('close')">
    <template #header><h2>Ещё в это время</h2></template>
    <component :is="task.repeat_of ? TaskChip : DayRow" v-for="task in tasks" :key="task.id" :task="task" />
  </AppSheet>
</template>
