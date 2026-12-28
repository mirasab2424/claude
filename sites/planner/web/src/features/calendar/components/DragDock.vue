<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { useCalendar } from '../context'
import { dayNumber, daysOf, periodOf, weekdayOf, WEEKDAYS_SHORT } from '../logic/dates'
import type { IsoDate } from '../logic/types'
import { useDrag } from '../useDrag'

/** На телефоне, пока палец держит задачу, дни недели всегда под рукой: не нужно вести её через весь экран. */
const props = defineProps<{ date: IsoDate }>()
defineEmits<{ flip: [step: number] }>()
const calendar = useCalendar()
const drag = useDrag()
const days = computed(() => daysOf(periodOf('week', props.date)))
</script>

<template>
  <div class="cal-dock" aria-hidden="true">
    <button type="button" tabindex="-1" data-spring @click="$emit('flip', -1)"><ChevronLeft :size="22" /></button>
    <span
      v-for="day in days" :key="day" :data-drop="`day:${day}`"
      :class="{ 'is-today': day === calendar.now.value.date, 'is-target': drag.state.over === `day:${day}` }"
    ><small>{{ WEEKDAYS_SHORT[weekdayOf(day)] }}</small><b class="num">{{ dayNumber(day) }}</b></span>
    <button type="button" tabindex="-1" data-spring @click="$emit('flip', 1)"><ChevronRight :size="22" /></button>
  </div>
</template>
