<script setup lang="ts">
import { ArrowRight, Check, Minimize2, Bell, BellOff, Pause, Play, RotateCcw } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useStore } from '@/core/store'
import { today } from '@/core/dates'
import { buildDay, pickNext } from '@/features/today/dayPlan'
import { AppButton, areaVars, AutoText, ChoiceRow, EmptyState, formatDuration, IconButton, RatingPicker, toMinutes, toTime } from '@/ui'
import { chime, soundOn, unlock } from './chime'
import { clock, totalSec } from './timer'
import { useFocus, useSecond } from './useFocus'

/** Одно дело на весь экран: время, заметки под рукой и завершение с выводом. */
const props = defineProps<{ id: string }>()
const emit = defineEmits<{ close: [] }>()
const store = useStore()
const { startFocus, pause } = useFocus()
const dialog = ref<HTMLDialogElement>()

const task = computed(() => store.tasks.find((t) => t.id === props.id))
const area = computed(() => store.areas.find((a) => a.id === task.value?.area_id))
const running = computed(() => store.runningTimer?.task_id === props.id)
const now = useSecond(() => running.value)
const sec = computed(() => totalSec(store.timeLogs, props.id, now.value))
const plan = computed(() => (task.value?.duration_min ?? 0) * 60)
const share = computed(() => (plan.value ? Math.min(1, sec.value / plan.value) : 0))
const under = computed(() => {
  if (!plan.value) return running.value ? 'Идёт' : sec.value ? 'Пауза' : 'Можно начинать'
  const left = Math.ceil((plan.value - sec.value) / 60)
  if (left > 0) return `${running.value || !sec.value ? '' : 'Пауза, '}${sec.value ? 'осталось' : 'план'} ${formatDuration(left)}`
  return sec.value - plan.value < 60 ? 'Плановое время вышло' : `Дольше плана на ${formatDuration(Math.floor((sec.value - plan.value) / 60))}`
})
const openTask = computed(() => task.value?.status === 'open')

const toggle = () => void (running.value ? pause() : store.startTimer(props.id))

/* Заметки: запись с задержкой и обязательно при уходе */
const notes = ref(task.value?.notes ?? '')
let saved = notes.value
let timer: ReturnType<typeof setTimeout> | undefined
function flushNotes() {
  clearTimeout(timer)
  timer = undefined
  if (!task.value || notes.value === saved) return
  saved = notes.value.trim() ? notes.value : ''
  void store.updateTask(props.id, { notes: saved })
}
watch(notes, () => { clearTimeout(timer); timer = setTimeout(flushNotes, 500) })
// Заметку дописали с часов: показываем, если здесь сейчас не печатают
watch(() => task.value?.notes, (v) => { if (timer === undefined && v !== undefined) { saved = v; notes.value = v } })

/* Завершение: сначала отмечаем, вывод по желанию */
const rating = ref<number | null>(null)
const comment = ref('')
function saveComment() {
  if (!rating.value && !comment.value.trim()) return
  void store.addComment(props.id, comment.value.trim(), rating.value)
  rating.value = null
  comment.value = ''
}
/* Таймер не включали или включили на секунды: время можно указать одним касанием, иначе факт останется неизвестным */
const manual = ref<string | null>(null)
const askTime = computed(() => !!manual.value || sec.value < 60)
const spentOptions = computed(() => [...[...new Set([task.value?.duration_min ?? 45, 15, 30, 60, 120])].sort((a, b) => a - b).map((m) => ({ value: m as number | null, label: formatDuration(m) })), ...(manual.value ? [{ value: null, label: 'Не указывать' }] : [])])
const spent = computed({
  get: () => { const s = store.get('time_logs', manual.value)?.duration_sec; return s ? s / 60 : null },
  set: async (min) => {
    const old = manual.value
    if (old && !min) { manual.value = null; await store.remove('time_logs', old); return }
    if (!min) return
    const row = { started_at: new Date(Date.parse(task.value?.done_at ?? new Date().toISOString()) - min * 60_000).toISOString(), duration_sec: min * 60 }
    if (old) await store.update('time_logs', old, row)
    else manual.value = (await store.create('time_logs', { ...row, task_id: props.id, source: 'web', is_test: task.value?.is_test })).id
  },
})
async function finish() {
  flushNotes()
  await store.finishTask(props.id)
}
const next = computed(() => {
  const d = new Date()
  const plan = buildDay(store.tasks, today(), today())
  return pickNext(plan, toMinutes(toTime(d.getHours() * 60 + d.getMinutes())))?.task ?? plan.overdue[0] ?? null
})

function key(e: KeyboardEvent) {
  if (e.code !== 'Space' || e.repeat || !openTask.value || (e.target as HTMLElement).closest('button, input, textarea')) return
  e.preventDefault()
  toggle()
}

// Плановое время вышло: звук, если его включили, короткая вибрация на телефоне и надпись во вкладке
const over = computed(() => !!plan.value && sec.value >= plan.value)
watch(over, (v) => {
  if (!v || !running.value) return
  navigator.vibrate?.([180, 120, 180])
  chime()
})
function toggleSound() {
  soundOn.value = !soundOn.value
  chime()
}

let title = ''
watch([() => clock(sec.value), running], ([time, on]) => {
  if (title) document.title = on ? `${over.value ? 'План вышел, ' : ''}${time} · ${task.value?.title}` : title
})
const leaving = () => { flushNotes(); saveComment() }
onMounted(() => {
  title = document.title
  dialog.value?.showModal()
  document.documentElement.style.overflow = 'hidden'
  addEventListener('pagehide', leaving)
})
onBeforeUnmount(() => {
  leaving()
  removeEventListener('pagehide', leaving)
  document.title = title
  title = ''
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <dialog ref="dialog" class="focus" aria-label="Фокус на задаче" :style="areaVars(area?.color)" @cancel.prevent="emit('close')" @keydown="key" @pointerdown="unlock">
    <header>
      <span v-if="task?.is_test" class="test">Тест</span>
      <button v-if="plan && openTask" type="button" class="sound" role="switch" :aria-checked="soundOn" @click="toggleSound"><component :is="soundOn ? Bell : BellOff" :size="19" aria-hidden="true" />{{ soundOn ? 'Звук в конце включён' : 'Без звука' }}</button>
      <IconButton label="Свернуть, таймер продолжит идти" class="min" @click="emit('close')"><Minimize2 :size="21" /></IconButton>
    </header>

    <EmptyState v-if="!task" title="Задача не найдена" text="Возможно, её удалили на другом устройстве.">
      <AppButton @click="emit('close')">Закрыть</AppButton>
    </EmptyState>

    <div v-else-if="openTask" class="work">
      <div class="left">
        <h1>{{ task.title }}</h1>
        <div class="dial" :class="{ paused: !running }">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="94" class="track" />
            <circle v-if="share" cx="100" cy="100" r="94" class="bar" pathLength="1" :stroke-dasharray="`${share} 1`" />
          </svg>
          <p class="time num" role="timer" aria-live="off">{{ clock(sec) }}</p>
          <p class="under">{{ under }}</p>
        </div>
        <div class="acts">
          <AppButton @click="toggle">
            <template #icon><Pause v-if="running" :size="18" /><Play v-else :size="18" /></template>
            {{ running ? 'Пауза' : sec ? 'Продолжить' : 'Начать' }}
          </AppButton>
          <AppButton kind="primary" @click="finish"><template #icon><Check :size="18" /></template>Сделано</AppButton>
        </div>
      </div>
      <section class="notes">
        <h2>Заметки</h2>
        <AutoText v-model="notes" label="Заметки к задаче" placeholder="Мысли, шаги, ссылки" @blur="flushNotes" />
      </section>
    </div>

    <div v-else class="after">
      <h1>{{ task.status === 'done' ? 'Сделано' : 'Больше не нужно' }}</h1>
      <p class="what">{{ task.title }}<template v-if="sec >= 60">, {{ formatDuration(Math.round(sec / 60)) }}</template></p>
      <div v-if="task.status === 'done' && askTime" class="spent"><h2>Сколько заняло?</h2><ChoiceRow v-model="spent" :options="spentOptions" label="Сколько заняло" /></div>
      <RatingPicker v-model="rating" />
      <AutoText v-model="comment" label="Комментарий" placeholder="Какой вывод? Можно пропустить" single-line @enter="emit('close')" />
      <div class="acts">
        <AppButton kind="primary" @click="emit('close')">Готово</AppButton>
        <AppButton kind="quiet" @click="store.reopenTask(id)"><template #icon><RotateCcw :size="18" /></template>Вернуть в работу</AppButton>
      </div>
      <button v-if="next" type="button" class="next" @click="startFocus(next.id)">
        <span><small>Начать следующее</small>{{ next.title }}</span><ArrowRight :size="20" aria-hidden="true" />
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.focus { position: fixed; inset: 0; width: 100%; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: env(safe-area-inset-top) var(--gutter) calc(var(--s5) + env(safe-area-inset-bottom)); border: 0; overflow-y: auto; background: var(--bg); color: var(--ink); }
.focus[open] { display: flex; flex-direction: column; }
header { display: flex; align-items: center; min-height: 60px; }
.sound { display: inline-flex; align-items: center; gap: 6px; min-height: var(--tap); margin-left: auto; padding: 0 var(--s3); border-radius: var(--r-m); color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }
.sound[aria-checked='true'] { color: var(--ink); }
.sound:hover { background: var(--surface-2); }
.min { margin-right: -10px; }
.min:not(.sound + *) { margin-left: auto; }
.test { padding: 1px 8px; border: 1px dashed var(--ink-3); border-radius: var(--r-s); font-size: var(--text-xs); color: var(--ink-2); }
h1 { font-size: clamp(1.75rem, 7vw, 2.75rem); overflow-wrap: anywhere; }
h2 { font: 600 var(--text-s)/1.3 var(--font); color: var(--ink-2); }
.work { flex: 1; display: grid; align-content: start; gap: var(--s6); width: 100%; max-width: 1080px; margin: 0 auto; }
.left { display: grid; justify-items: center; gap: var(--s5); text-align: center; }
.dial { position: relative; display: grid; align-content: center; justify-items: center; width: min(280px, 72vw); aspect-ratio: 1; }
.dial svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.dial circle { fill: none; stroke-width: 6; }
.track { stroke: var(--area-soft); }
.bar { stroke: var(--area); transition: stroke-dasharray 1s linear; }
.time { position: relative; font-size: 5rem; font-weight: 700; line-height: 0.9; }
.paused .time { color: var(--ink-3); }
.under { position: relative; margin-top: 6px; color: var(--ink-2); font-size: var(--text-s); }
.acts { display: flex; flex-wrap: wrap; gap: var(--s2); }
.notes { display: grid; align-content: start; gap: var(--s2); width: 100%; max-width: 560px; margin: 0 auto; }
.notes :deep(.text) { min-height: 120px; background: var(--surface); }
.after { margin: auto; display: grid; justify-items: start; gap: var(--s4); width: 100%; max-width: 480px; }
.spent { display: grid; gap: var(--s2); width: 100%; }
.what { color: var(--ink-2); overflow-wrap: anywhere; }
.after :deep(.text) { background: var(--surface); }
.next { display: flex; align-items: center; justify-content: space-between; gap: var(--s3); width: 100%; margin-top: var(--s4); padding: 12px var(--s4); border-radius: var(--r-m); background: var(--surface); text-align: left; font-weight: 600; overflow-wrap: anywhere; }
.next small { display: block; color: var(--ink-2); font-weight: 500; font-size: var(--text-xs); }
@media (min-width: 900px) {
  .work { grid-template-columns: 1fr 1fr; align-items: center; align-content: center; gap: var(--s7); }
  .dial { width: 320px; }
  .time { font-size: 6rem; }
  .notes { margin: 0; }
  .notes :deep(.text) { min-height: 260px; }
}
</style>
