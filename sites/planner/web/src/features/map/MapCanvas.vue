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
  /** Готовые CSS-переменные типа: --area и --area-soft */
  vars: Record<string, string>
}

const props = withDefaults(
  defineProps<{
    markers: MapMarker[]
    selectedId?: string | null
    draft?: LatLng | null
    tileUrl?: string
    attribution?: string
  }>(),
  {
    selectedId: null,
    draft: null,
    tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
)
const emit = defineEmits<{
  select: [id: string]
  /** Долгое нажатие или правый клик */
  hold: [at: LatLng]
  tap: [at: LatLng]
  tiles: [ok: boolean]
}>()

const MAX_ZOOM = 19
const root = ref<HTMLElement>()
let map: L.Map | undefined
let layer: L.LayerGroup | undefined
let draftMarker: L.Marker | undefined
let resize: ResizeObserver | undefined

/** Текст попадает только в атрибуты и textContent, без разбора HTML. */
function icon(label: string, vars: Record<string, string>, size: number, selected: boolean): L.DivIcon {
  const pin = document.createElement('span')
  pin.className = selected ? 'map-pin map-pin--selected' : 'map-pin'
  for (const [key, value] of Object.entries(vars)) pin.style.setProperty(key, value)
  pin.textContent = label
  return L.divIcon({ html: pin, className: 'map-pin-box', iconSize: [size, size] })
}

function draw() {
  if (!map || !layer) return
  layer.clearLayers()
  const zoom = map.getZoom()
  const points = props.markers.map((item) => ({ ...pick(map!.project([item.lat, item.lng], zoom)), item }))
  // На самом крупном масштабе не склеиваем: иначе соседние точки не открыть.
  for (const { items } of clusterPoints(points, zoom >= MAX_ZOOM - 1 ? 0 : 44)) {
    const single = items.length === 1 ? items[0] : null
    const bounds = L.latLngBounds(items.map((m) => [m.lat, m.lng] as [number, number]))
    const name = single ? single.name : t.cluster(items.length)
    const marker = L.marker(single ? [single.lat, single.lng] : bounds.getCenter(), {
      icon: single
        ? icon(single.count ? String(single.count) : '', single.vars, 44, single.id === props.selectedId)
        : icon(String(items.length), { '--area': 'var(--action)', '--pin-radius': '10px' }, 48, items.some((m) => m.id === props.selectedId)),
      title: name,
      zIndexOffset: single?.id === props.selectedId ? 1000 : 0,
    })
    marker.on('click', () => {
      if (single) emit('select', single.id)
      else map!.fitBounds(bounds, { padding: [70, 70], maxZoom: MAX_ZOOM })
    })
    marker.addTo(layer)
    marker.getElement()?.setAttribute('aria-label', name)
  }
}

const pick = ({ x, y }: L.Point) => ({ x, y })

function drawDraft() {
  draftMarker?.remove()
  draftMarker = undefined
  if (!map || !props.draft) return
  draftMarker = L.marker([props.draft.lat, props.draft.lng], {
    icon: icon('', { '--area': 'var(--accent)' }, 44, true), interactive: false, keyboard: false, zIndexOffset: 2000,
  }).addTo(map)
}

function fit() {
  if (!map || !props.markers.length) return
  map.fitBounds(L.latLngBounds(props.markers.map((m) => [m.lat, m.lng] as [number, number])), {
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
  map.on('zoomend', draw)
  map.on('contextmenu', (e) => emit('hold', wrap(e.latlng)))
  map.on('click', (e) => emit('tap', wrap(e.latlng)))
  resize = new ResizeObserver(() => map?.invalidateSize())
  resize.observe(root.value!)
  fit()
  draw()
  drawDraft()
})

const wrap = (at: L.LatLng): LatLng => {
  const w = at.wrap()
  return { lat: w.lat, lng: w.lng }
}

onBeforeUnmount(() => {
  resize?.disconnect()
  map?.remove()
  map = undefined
})

watch(() => [props.markers, props.selectedId], draw)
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
.map-pin--selected { width: 44px; height: 44px; font-size: 1.5rem; outline: 3px solid var(--area); }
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
