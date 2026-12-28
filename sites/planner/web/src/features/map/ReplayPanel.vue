<script setup lang="ts">
import { ArrowLeft, ChevronLeft, ChevronRight, Pause, Play } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ChoiceRow, EmptyState, IconButton, relativeDay } from '@/ui'
import { sameRegion } from './geo'
import { replayDays, replayRange, replaySummary, replayTitle, shiftReplay, stepDelay, trail, type ReplayKind } from './replay'
import { t } from './strings'
import type { Place, PlaceEvent } from './types'

export interface ReplayFrame {
  /** Всё, что было от начала периода до показанного дня */
  events: PlaceEvent[]
  /** Места показанного дня */
  active: string[]
  trail: Place[]
}

/** Лента времени: месяц или год по дням, когда что-то было. */
const props = defineProps<{
  events: PlaceEvent[]
  today: string
  start: ReplayKind
  /** Выбранные типы словами; пусто — все */
  filter: string
  vars: (areaId: string | null) => Record<string, string>
}>()
const emit = defineEmits<{
  close: []
  open: [placeId: string]
  frame: [frame: ReplayFrame]
  /** Показать эти места целиком: сменился период или город */
  view: [places: Place[]]
}>()

const KINDS = [{ value: 'month' as const, label: t.periods.month }, { value: 'year' as const, label: t.periods.year }]
const kind = ref<ReplayKind>(props.start)
// Открываем на последнем периоде, где что-то есть
const day = ref(props.events.find((e) => e.date <= props.today)?.date ?? props.today)
const index = ref(0)
const playing = ref(false)

const past = computed(() => props.events.filter((e) => e.date <= props.today))
const first = computed(() => past.value.at(-1)?.date ?? props.today)
const range = computed(() => replayRange(kind.value, day.value))
const days = computed(() => replayDays(past.value, range.value))
const current = computed(() => days.value[index.value] ?? null)
const summary = computed(() => replaySummary(past.value, days.value))
const atEnd = computed(() => index.value >= days.value.length - 1)
const canBack = computed(() => first.value < range.value.from!)
const canForward = computed(() => props.today > range.value.to!)

const move = (step: 1 | -1) => { day.value = shiftReplay(kind.value, day.value, step) }
function toggle() {
  if (!playing.value && atEnd.value) index.value = 0
  playing.value = !playing.value
}
function scrub(e: Event) {
  playing.value = false
  index.value = Number((e.target as HTMLInputElement).value)
}

let region: Place[] = []
/** Карта переезжает, только когда день прошёл в другом городе. */
function follow() {
  const here = current.value?.events[0]?.place
  if (!here || region.some((p) => p.id === here.id)) return
  region = sameRegion(here, days.value.flatMap((d) => d.events.map((e) => e.place)))
  emit('view', region)
}

// Новый период сначала виден целиком, с итогом; проигрывание начинает человек.
watch(range, () => {
  playing.value = false
  index.value = Math.max(0, days.value.length - 1)
  region = []
}, { immediate: true })
watch(() => days.value.length, (n) => { index.value = Math.min(index.value, Math.max(0, n - 1)) })
watch([days, index], () => {
  follow()
  emit('frame', {
    events: days.value.slice(0, index.value + 1).flatMap((d) => d.events),
    active: current.value?.events.map((e) => e.place.id) ?? [],
    trail: trail(days.value, days.value.length ? index.value : -1),
  })
}, { immediate: true })

let timer: ReturnType<typeof setTimeout> | undefined
watch([playing, index], () => {
  clearTimeout(timer)
  if (!playing.value) return
  if (atEnd.value) playing.value = false
  else timer = setTimeout(() => index.value++, stepDelay(days.value.length))
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="replay">
    <header>
      <IconButton :label="t.back" @click="emit('close')"><ArrowLeft :size="22" /></IconButton>
      <h2>{{ t.replay }}</h2>
      <ChoiceRow v-model="kind" class="kinds" :options="KINDS" :label="t.period" segmented />
    </header>
    <div class="period">
      <IconButton :label="t.earlier" :disabled="!canBack" @click="move(-1)"><ChevronLeft :size="22" /></IconButton>
      <h3>{{ replayTitle(kind, day) }}<small v-if="filter">{{ filter }}</small></h3>
      <IconButton :label="t.later" :disabled="!canForward" @click="move(1)"><ChevronRight :size="22" /></IconButton>
    </div>

    <template v-if="current">
      <div class="controls">
        <button type="button" class="play" :aria-label="playing ? t.pause : t.play" @click="toggle">
          <Pause v-if="playing" :size="24" /><Play v-else :size="24" />
        </button>
        <input
          type="range" min="0" :max="days.length - 1" :value="index" :disabled="days.length < 2"
          :aria-label="t.day" :aria-valuetext="relativeDay(current.date, today)" @input="scrub"
        >
      </div>
      <div class="body">
        <h4 class="num">{{ relativeDay(current.date, today) }}</h4>
        <ul>
          <li v-for="e in current.events" :key="e.key">
            <button type="button" class="stop" @click="emit('open', e.place.id)">
              <i class="dot" :style="vars(e.area_id)" />
              <span class="main"><b>{{ e.place.name }}</b><span v-if="e.task || e.note" class="muted">{{ e.task?.title ?? e.note }}</span></span>
            </button>
          </li>
        </ul>
        <div v-if="atEnd && !playing" class="total">
          <p><b>{{ t.summary(summary.places, summary.visits) }}</b></p>
          <p v-if="summary.fresh.length">{{ t.fresh(summary.fresh.length) }}: {{ summary.fresh.slice(0, 3).map((p) => p.name).join(', ') }}{{ summary.fresh.length > 3 ? '…' : '' }}</p>
          <p v-if="summary.top">{{ t.most }}: {{ summary.top.place.name }}, {{ t.times(summary.top.count) }}</p>
        </div>
      </div>
    </template>
    <EmptyState v-else :title="t.emptyFiltered" />
  </div>
</template>

<style scoped>
.replay { display: flex; flex-direction: column; flex: 1; min-height: 0; }
header { display: flex; align-items: center; gap: var(--s2); padding: var(--s3) var(--s4) var(--s1); }
header h2 { flex: 1; }
.kinds { flex: none; width: 168px; }
.period { display: flex; align-items: center; justify-content: space-between; padding: 0 var(--s4); }
.period h3 { font-size: 1.375rem; text-align: center; }
.period small { display: block; color: var(--ink-2); font: 400 var(--text-xs) var(--font); }
.controls { display: flex; align-items: center; gap: var(--s3); padding: var(--s2) var(--s4); }
.controls input { flex: 1; height: var(--tap); accent-color: var(--accent); }
.play { display: grid; place-items: center; flex: none; width: 52px; height: 52px; border-radius: 50%; background: var(--action); color: var(--on-action); }
.body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 var(--s4) var(--s4); }
h4 { margin: 0; font-size: 1.5rem; }
.stop { display: flex; align-items: center; gap: var(--s3); width: 100%; min-height: 52px; padding: var(--s1) 0; border-bottom: 1px solid var(--line); text-align: left; }
.stop b { font-weight: 550; }
.main { flex: 1; display: grid; overflow-wrap: anywhere; }
.dot { flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--area); }
.muted { color: var(--ink-2); font-size: var(--text-s); }
.total { display: grid; gap: var(--s1); margin-top: var(--s4); padding: var(--s3) var(--s4); border-radius: var(--r-m); background: var(--surface-2); overflow-wrap: anywhere; }
</style>
