<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from '@/core/store'
import { useNow, useToast, useUi } from '@/ui'
import HabitTotals from '@/features/wishes/HabitTotals.vue'
import ReviewsScreen from './ReviewsScreen.vue'
import type { ClosePlan } from './logic/close'
import type { ReviewData, ReviewLike } from './logic/types'
import { saveClose } from './save'

const store = useStore()
const { openTask } = useUi()
const toast = useToast()
const now = useNow()

const data = computed<ReviewData>(() => {
  // Одним проходом: store.spentMin на каждую задачу перебирал бы весь журнал заново.
  const seconds = new Map<string, number>()
  for (const log of store.timeLogs) {
    if (log.duration_sec !== null) seconds.set(log.task_id, (seconds.get(log.task_id) ?? 0) + log.duration_sec)
  }
  return {
    tasks: store.tasks.map((t) => ({ ...t, spent_min: seconds.has(t.id) ? Math.round(seconds.get(t.id)! / 60) : null })),
    comments: store.comments,
    areas: store.areas,
    reviews: store.reviews,
  }
})

async function close(plan: ClosePlan, label: string) {
  const undo = await saveClose(store, plan)
  toast.show(label, () => void undo())
}
const update = (review: ReviewLike, patch: { rating: number | null }) => void store.saveReview(review.period, review.period_start, patch)
</script>

<template>
  <ReviewsScreen :data="data" :now="now" @close="close" @update="update" @open-task="openTask">
    <template #habits="{ period, today }"><HabitTotals :period="period" :today="today" /></template>
  </ReviewsScreen>
</template>
