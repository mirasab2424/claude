<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from '@/core/store'
import { useNow, useToast, useUi } from '@/ui'
import { localDay } from '@/core/dates'
import { readWishes } from '@/features/wishes/logic/wishes'
import { readPlanned } from './planned'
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
  const places = new Map(store.places.map((p) => [p.id, p]))
  return {
    tasks: store.tasks.map((t) => ({ ...t, spent_min: seconds.has(t.id) ? Math.round(seconds.get(t.id)! / 60) : null })),
    comments: store.comments,
    areas: store.areas,
    reviews: store.reviews,
    logs: store.timeLogs.flatMap((l) =>
      l.duration_sec === null ? [] : [{ task_id: l.task_id, day: localDay(l.started_at), min: l.duration_sec / 60 }]),
    habits: store.settings.filter((s) => s.key.startsWith('habit:')).map((s) => s.key.slice('habit:'.length)),
    ideas: readWishes(store.settings).map((w) => ({
      ...w, visited: store.visits.filter((v) => v.place_id === w.place_id).map((v) => v.date).filter((d) => d >= w.added).sort()[0] ?? null,
    })),
    plans: readPlanned(store.settings),
    placeDays: [
      ...store.visits.map((v) => ({ id: v.place_id, day: v.date })),
      ...store.tasks.flatMap((t) => (t.place_id && t.status === 'done' && t.done_at ? [{ id: t.place_id, day: localDay(t.done_at) }] : [])),
    ].flatMap((p) => {
      const place = places.get(p.id)
      return place ? [{ ...p, name: place.name }] : []
    }),
  }
})

async function close(plan: ClosePlan, label: string) {
  const undo = await saveClose(store, plan)
  toast.show(label, () => void undo())
}
const update = (review: ReviewLike, patch: { rating: number | null }) => void store.saveReview(review.period, review.period_start, patch)
</script>

<template>
  <ReviewsScreen :data="data" :now="now" @close="close" @update="update" @open-task="openTask" />
</template>
