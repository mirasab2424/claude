<script setup lang="ts">
import { ArrowRight, Check, Play, RotateCcw, Square } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from '@/core/store'
import { useFocus } from '@/features/focus/useFocus'
import { addDays, AppButton, AppSheet, areaVars, EmptyState, formatDuration, IconButton, relativeDay, TaskCheck, toKey, useNow, useToast, useUi } from '@/ui'
import TaskCard from './TaskCard.vue'

/** Стоит один раз в каркасе и показывает задачу из адреса ?task=… поверх любого экрана. */
const store = useStore()
const { closeTask } = useUi()
const { startFocus, pause } = useFocus()
const toast = useToast()
const route = useRoute()
const now = useNow()

const id = computed(() => (typeof route.query.task === 'string' ? route.query.task : null))
const task = computed(() => store.tasks.find((t) => t.id === id.value))
const area = computed(() => store.areas.find((a) => a.id === task.value?.area_id))
const running = computed(() => !!task.value && store.runningTimer?.task_id === task.value.id)
const status = computed(() => running.value ? `Идёт ${formatDuration(Math.max(0, Math.floor((now.value.getTime() - Date.parse(store.runningTimer!.started_at)) / 60000)))}` : ({ open: 'В работе', done: 'Сделано', skipped: 'Больше не нужно' })[task.value?.status ?? 'open'])

const toggle = () => task.value && void (task.value.status === 'open' ? store.finishTask(task.value.id) : store.reopenTask(task.value.id))

async function remove() {
  const t = task.value
  if (!t) return
  await closeTask()
  const undo = await store.remove('tasks', t.id)
  toast.show('Задача удалена', undo)
}
async function postpone() {
  const t = task.value
  if (!t) return
  const today = toKey(now.value)
  const to = addDays(t.date && t.date > today ? t.date : today, 1)
  await closeTask()
  const undo = await store.updateTask(t.id, { date: to })
  toast.show(`Перенесено на ${relativeDay(to, today).toLowerCase()}`, undo)
}
</script>

<template>
  <AppSheet :open="!!id" label="Задача" @close="closeTask">
    <template v-if="task" #header>
      <div class="top" :style="areaVars(area?.color)">
        <TaskCheck :importance="task.importance" :status="task.status" :title="task.title" @toggle="toggle" />
        <span>{{ status }}</span>
        <span v-if="task.is_test" class="test">Тест</span>
        <span v-if="task.number" class="no num">№ {{ task.number }}</span>
      </div>
    </template>
    <TaskCard v-if="task" :key="task.id" :task="task" @remove="remove" />
    <EmptyState v-else title="Задача не найдена" text="Возможно, её удалили на другом устройстве." />
    <template v-if="task" #footer>
      <div class="acts">
        <IconButton v-if="task.status === 'open'" class="timer" :class="{ on: running }" :label="running ? 'Остановить таймер' : 'Начать и засечь время'" @click="running ? pause() : startFocus(task.id)">
          <Square v-if="running" :size="19" /><Play v-else :size="21" />
        </IconButton>
        <AppButton v-if="task.status === 'open' && task.horizon === 'day'" @click="postpone"><template #icon><ArrowRight :size="18" /></template>На завтра</AppButton>
        <AppButton :kind="task.status === 'open' ? 'primary' : 'plain'" class="main" @click="toggle">
          <template #icon><Check v-if="task.status === 'open'" :size="18" /><RotateCcw v-else :size="18" /></template>
          {{ task.status === 'open' ? 'Сделано' : 'Вернуть в работу' }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.top { display: flex; align-items: center; gap: var(--s1); margin-left: -10px; font-weight: 600; font-size: var(--text-s); }
.no { margin-left: var(--s2); color: var(--ink-3); font-size: 1.25rem; font-weight: 600; }
.test { margin-left: var(--s2); padding: 1px 8px; border: 1px dashed var(--ink-3); border-radius: var(--r-s); font-size: var(--text-xs); color: var(--ink-2); }
.acts { display: flex; gap: var(--s2); }
.main { flex: 1; }
.timer { background: var(--surface-2); }
.timer.on { background: var(--accent); color: var(--on-accent); }
</style>
