<script setup lang="ts">
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { clusterPoints } from './cluster'
import { t } from './strings'
import type { LatLng } from './types'

export interface MapMarker extends LatLng {
  id: string
  name: string
  count: number
  /** Хотим побывать, но ещё не были: пустой кружок */
  wanted?: boolean
  /** Готовые CSS-переменные типа: --area и --area-soft */
  vars: Record<string, string>
}

const props = withDefaults(
  defineProps<{
    markers: MapMarker[]
    selectedId?: string | null
    /** Места, которые сейчас выделены в ленте времени */
    activeIds?: string[]
    /** Линия пути */
    trail?: LatLng[]
    draft?: LatLng | null
    tileUrl?: string
    attribution?: string
  }>(),
  {
    selectedId: null,
    activeIds: () => [],
    trail: () => [],
    draft: null,
    tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
)
const emit = defineEmits<{
  select: [id: string]
  /** Места стоят так близко, что приближение их не разделит */
  group: [ids: string[]]
  /** Долгое нажатие или правый клик */
  hold: [at: LatLng]
  tap: [at: LatLng]
  tiles: [ok: boolean]
}>()

const MAX_ZOOM = 19
const RADIUS = 44
const root = ref<HTMLElement>()
let map: L.Map | undefined
let layer: L.LayerGroup | undefined
let line: L.Polyline | undefined
let draftMarker: L.Marker | undefined
let resize: ResizeObserver | undefined

/** Текст попадает только в атрибуты и textContent, без разбора HTML. */
function icon(label: string, vars: Record<string, string>, size: number, selected: boolean, wanted = false): L.DivIcon {
  const pin = document.createElement('span')
  pin.className = selected ? 'map-pin map-pin--selected' : 'map-pin'
  if (wanted) pin.classList.add('map-pin--wanted')
  for (const [key, value] of Object.entries(vars)) pin.style.setProperty(key, value)
  pin.textContent = label
  return L.divIcon({ html: pin, className: 'map-pin-box', iconSize: [size, size] })
}

/** Что уже стоит на карте. Не изменившиеся точки не пересоздаём: в ленте времени кадры идут часто. */
const shown = new Map<string, { look: string; marker: L.Marker }>()

const boundsOf = (items: LatLng[]) => L.latLngBounds(items.map((m) => [m.lat, m.lng] as [number, number]))

function draw() {
  if (!map || !layer) return
  const at = (item: LatLng, zoom: number) => map!.project([item.lat, item.lng], zoom)
  const zoom = map.getZoom()
  const active = new Set(props.activeIds)
  if (props.selectedId) active.add(props.selectedId)
  // Порядок постоянный, чтобы группы не прыгали, когда добавляется место.
  const sorted = [...props.markers].sort((a, b) => (a.id < b.id ? -1 : 1))
  const points = sorted.map((item) => {
    const { x, y } = at(item, zoom)
    return { x, y, item }
  })
  // За краем экрана точки не рисуем: их дорисует сдвиг карты.
  const view = map.getBounds().pad(0.3)
  const seen = new Set<string>()

  for (const { items } of clusterPoints(points, RADIUS)) {
    const single = items.length === 1 ? items[0]! : null
    const bounds = boundsOf(items)
    const center = bounds.getCenter()
    if (!view.contains(center)) continue
    const lit = items.some((m) => active.has(m.id))
    const name = single ? single.name : t.cluster(items.length)
    const label = single ? (single.count ? String(single.count) : '') : String(items.length)
    const key = items.map((m) => m.id).join()
    const look = [center.lat, center.lng, label, name, lit, single?.vars['--area'], single?.wanted].join('|')
    seen.add(key)
    const old = shown.get(key)
    if (old?.look === look) continue
    old?.marker.remove()

    const marker = L.marker(center, {
      icon: single
        ? icon(label, single.vars, 44, lit, single.wanted)
        : icon(label, { '--area': 'var(--action)', '--pin-radius': '10px' }, 48, lit),
      title: name,
      zIndexOffset: lit ? 1000 : 0,
    })
    marker.on('click', () => {
      if (single) return emit('select', single.id)
      const corner = at(bounds.getSouthWest(), MAX_ZOOM)
      if (corner.distanceTo(at(bounds.getNorthEast(), MAX_ZOOM)) < RADIUS) emit('group', items.map((m) => m.id))
      else map!.fitBounds(bounds, { padding: [70, 70], maxZoom: MAX_ZOOM })
    })
    marker.addTo(layer)
    marker.getElement()?.setAttribute('aria-label', name)
    shown.set(key, { look, marker })
  }
  for (const [key, { marker }] of shown) {
    if (seen.has(key)) continue
    marker.remove()
    shown.delete(key)
  }
}

function drawTrail() {
  line?.remove()
  line = undefined
  if (!map || props.trail.length < 2) return
  line = L.polyline(props.trail.map((p) => [p.lat, p.lng] as [number, number]), { className: 'map-trail', interactive: false }).addTo(map)
}

function drawDraft() {
  draftMarker?.remove()
  draftMarker = undefined
  if (!map || !props.draft) return
  draftMarker = L.marker([props.draft.lat, props.draft.lng], {
    icon: icon('', { '--area': 'var(--accent)' }, 44, true), interactive: false, keyboard: false, zIndexOffset: 2000,
  }).addTo(map)
}

function fit(points: LatLng[] = props.markers) {
  if (!map || !points.length) return
  map.fitBounds(boundsOf(points), {
    padding: [60, 60], maxZoom: 15,
  })
}

function focus(at: LatLng) {
  map?.setView([at.lat, at.lng], Math.max(map.getZoom(), 15))
}

function center(): LatLng {
  const c = map!.getCenter().wrap()
  return { lat: c.lat, lng: c.lng }
}

onMounted(() => {
  map = L.map(root.value!, { zoomControl: false, maxZoom: MAX_ZOOM }).setView([48, 40], 3)
  L.control.zoom({ position: 'topright', zoomInTitle: t.zoomIn, zoomOutTitle: t.zoomOut }).addTo(map)
  map.attributionControl.setPrefix(false)
  const tiles = L.tileLayer(props.tileUrl, { attribution: props.attribution, maxZoom: MAX_ZOOM }).addTo(map)
  tiles.on('tileerror', () => emit('tiles', false))
  tiles.on('tileload', () => emit('tiles', true))
  layer = L.layerGroup().addTo(map)
  map.on('moveend', draw)
  map.on('contextmenu', (e) => emit('hold', wrap(e.latlng)))
  map.on('click', (e) => emit('tap', wrap(e.latlng)))
  resize = new ResizeObserver(() => map?.invalidateSize())
  resize.observe(root.value!)
  draw()
  drawDraft()
  drawTrail()
})

const wrap = (at: L.LatLng): LatLng => {
  const w = at.wrap()
  return { lat: w.lat, lng: w.lng }
}

onBeforeUnmount(() => {
  resize?.disconnect()
  map?.remove()
  map = undefined
  shown.clear()
})

watch(() => [props.markers, props.selectedId, props.activeIds], draw)
watch(() => props.trail, drawTrail)
watch(() => props.draft, drawDraft)

defineExpose({ fit, focus, center })
</script>

<template>
  <div ref="root" class="map-canvas" role="region" :aria-label="t.region" />
</template>

<style>
/* Без scoped: точки и кнопки создаёт Leaflet. Круг — место и сколько раз там были, квадрат — сколько мест рядом. */
.map-canvas { width: 100%; height: 100%; background: var(--surface-2); font: inherit; }
.map-pin-box { display: grid; place-items: center; }
.map-pin {
  display: grid; place-items: center; width: 34px; height: 34px;
  border: 3px solid var(--surface); border-radius: var(--pin-radius, 50%); background: var(--area); color: var(--surface);
  font: 700 1.125rem/1 var(--font-display); box-shadow: var(--shadow-pop);
}
.map-pin--wanted { background: var(--surface); border: 4px dashed var(--area); }
.map-pin--selected { width: 44px; height: 44px; font-size: 1.5rem; outline: 3px solid var(--area); }
.map-trail { stroke: var(--accent); stroke-width: 4; stroke-dasharray: 2 9; stroke-linecap: round; }
.map-canvas .leaflet-bar { border: 0; border-radius: var(--r-m); overflow: hidden; box-shadow: var(--shadow-pop); }
.map-canvas .leaflet-bar a { width: var(--tap); height: var(--tap); line-height: var(--tap); background: var(--surface); color: var(--ink); border-color: var(--line); }
.map-canvas .leaflet-control-attribution { font-size: var(--text-xs); background: var(--surface); color: var(--ink-2); }
.map-canvas .leaflet-control-attribution a { color: inherit; }
/* Отдельной тёмной карты у OpenStreetMap нет, поэтому перекрашиваем светлую. */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) .map-canvas .leaflet-tile-pane { filter: invert(1) hue-rotate(180deg) brightness(.9) contrast(.85); }
}
:root[data-theme='dark'] .map-canvas .leaflet-tile-pane { filter: invert(1) hue-rotate(180deg) brightness(.9) contrast(.85); }
</style>
