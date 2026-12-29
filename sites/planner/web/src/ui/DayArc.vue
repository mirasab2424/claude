<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { arcPath, arcPoint, dayShare } from './dayArc'
import { toMinutes, toTime } from './dates'
import { areaVars } from './labels'

export interface ArcItem { id: string; title: string; start_time: string; duration_min: number | null; color?: string | null; done: boolean }

/** Дуга дня: солнце — сейчас, цветные отрезки — задачи со временем. now = null для другого дня. */
const props = withDefaults(defineProps<{ items: ArcItem[]; now: number | null; dayStart?: number; dayEnd?: number; past?: boolean }>(), {
  dayStart: 7 * 60, dayEnd: 23 * 60,
})
const emit = defineEmits<{ open: [id: string] }>()

const glow = useId()
const host = ref<HTMLElement>()
const width = ref(360)
let ro: ResizeObserver | undefined
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(([e]) => { if (e!.contentRect.width) width.value = e!.contentRect.width })
  ro.observe(host.value!)
})
onBeforeUnmount(() => ro?.disconnect())

const box = computed(() => ({ width: width.value, height: Math.min(210, Math.max(150, width.value * 0.42)), pad: 20 }))
const share = (min: number) => dayShare(min, props.dayStart, props.dayEnd)
const sun = computed(() => (props.now === null ? (props.past ? 1 : 0) : share(props.now)))
const sunAt = computed(() => arcPoint(sun.value, box.value))
const MIN = 0.022
const beads = computed(() =>
  props.items.map((item) => {
    const from = toMinutes(item.start_time)
    const a = Math.min(share(from), 1 - MIN)
    return { ...item, path: arcPath(a, Math.max(a + MIN, share(from + (item.duration_min ?? 0))), box.value) }
  }))
const ticks = computed(() =>
  [0, 1].map((s) => ({ s, p: arcPoint(s, box.value), label: toTime(s ? props.dayEnd : props.dayStart) })))
</script>

<template>
  <div ref="host" class="arc" :style="{ height: `${box.height}px` }">
    <svg :width="box.width" :height="box.height" role="group" aria-label="Задачи дня по времени">
      <radialGradient :id="glow"><stop class="glow-in" offset="0" /><stop class="glow-out" offset="1" /></radialGradient>
      <circle v-if="now !== null" class="glow" r="96" :fill="`url(#${glow})`" :transform="`translate(${sunAt.x} ${sunAt.y})`" />
      <path class="track" :d="arcPath(0, 1, box)" />
      <path v-if="sun > 0" class="gone" pathLength="1" :d="arcPath(0, sun, box)" />
      <g v-for="b in beads" :key="b.id" class="bead" :class="{ done: b.done }" :style="areaVars(b.color)" role="button" tabindex="0"
        :aria-label="`${b.start_time.slice(0, 5)}, ${b.title}`" @click="emit('open', b.id)" @keydown.enter="emit('open', b.id)">
        <title>{{ b.start_time.slice(0, 5) }} {{ b.title }}</title>
        <path class="hit" :d="b.path" /><path class="edge" :d="b.path" /><path class="color" :d="b.path" />
      </g>
      <g v-if="now !== null" class="sun" :transform="`translate(${sunAt.x} ${sunAt.y})`"><circle class="halo" r="17" /><circle class="disc" r="10" /></g>
      <text v-for="t in ticks" :key="t.s" class="num" :x="t.p.x" :y="box.height - 1" :text-anchor="t.s ? 'end' : 'start'" :dx="t.s ? 14 : -14">{{ t.label }}</text>
    </svg>
    <div class="inside"><slot /></div>
  </div>
</template>

<style scoped>
.arc { position: relative; }
svg { display: block; overflow: visible; }
path { fill: none; stroke-linecap: round; }
.track { stroke: currentColor; stroke-width: 3; opacity: 0.28; }
.gone { stroke: currentColor; stroke-width: 3; opacity: 0.75; }
.edge { stroke: var(--surface); stroke-width: 15; }
.color { stroke: var(--area); stroke-width: 10; }
.hit { stroke: transparent; stroke-width: 40; }
.bead { cursor: pointer; }
.bead:focus-visible { outline: none; }
.bead:focus-visible .edge { stroke: var(--focus); stroke-width: 19; }
.done .color { stroke: var(--area-soft); }
.gone { stroke-dasharray: 1; animation: draw 700ms var(--ease); }
.sun { pointer-events: none; }
.sun circle { animation: rise 500ms 250ms var(--spring) backwards; }
.glow { pointer-events: none; }
.glow-in { stop-color: var(--sun); stop-opacity: 0.55; }
.glow-out { stop-color: var(--sun); stop-opacity: 0; }
@keyframes draw { from { stroke-dashoffset: 1; } }
@keyframes rise { from { transform: scale(0); } }
.disc { fill: var(--sun); stroke: var(--sky-ink, var(--ink)); stroke-width: 2.5; }
.halo { fill: var(--sun); opacity: 0.45; }
text { fill: currentColor; font-size: 1rem; font-weight: 600; opacity: 0.8; }
.inside { position: absolute; inset: 34% 16% 0; display: grid; align-content: center; justify-items: center; text-align: center; pointer-events: none; }
</style>
