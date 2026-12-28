<script setup lang="ts">
import { computed } from 'vue'
import { formatDuration } from '@/ui'

const props = defineProps<{ free: number; planned: number; compact?: boolean }>()
const over = computed(() => props.planned > props.free)
const share = computed(() => (props.free ? Math.min(100, (props.planned / props.free) * 100) : props.planned ? 100 : 0))
const text = computed(() =>
  over.value ? `Лишнее: ${formatDuration(props.planned - props.free)}` : `Свободно ${formatDuration(props.free - props.planned)}`)
</script>

<template>
  <div class="cal-load" :class="{ 'is-over': over }">
    <div class="cal-load__track" aria-hidden="true"><i :style="{ width: `${share}%` }" /></div>
    <span :class="compact ? 'visually-hidden' : 'cal-load__text'">{{ text }}</span>
  </div>
</template>
