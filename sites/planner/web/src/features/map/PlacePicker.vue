<script setup lang="ts">
import { LocateFixed } from '@lucide/vue'
import { computed, ref } from 'vue'
import { localDay } from '@/core/dates'
import { areaVars } from '@/ui'
import { buildEvents, summarizePlaces } from './events'
import { locate, nearbyPlaces, type LocateError, type Position } from './geo'
import { storeRepository, type MapRepository } from './repository'
import { t } from './strings'

/** Выбор сохранённого места для задачи: v-model — place_id или null. Недавние места первыми. */
const props = withDefaults(
  defineProps<{ repository?: MapRepository; locatePosition?: () => Promise<Position> }>(),
  { repository: () => storeRepository(), locatePosition: () => locate() },
)
const model = defineModel<string | null>({ default: null })

const SHOWN = 6
const query = ref('')
const near = ref<string[] | null>(null)
const message = ref('')
const locating = ref(false)

const places = computed(() => {
  const { data } = props.repository
  const today = localDay()
  return summarizePlaces(buildEvents(data).filter((e) => e.date <= today), data.places).map((s) => s.place)
})
const shown = computed(() => {
  const q = query.value.trim().toLocaleLowerCase('ru')
  if (q) return places.value.filter((p) => p.name.toLocaleLowerCase('ru').includes(q)).slice(0, SHOWN)
  if (near.value) return near.value.flatMap((id) => places.value.find((p) => p.id === id) ?? [])
  const top = places.value.slice(0, SHOWN)
  // Выбранное место видно всегда, даже если в нём давно не были.
  const chosen = places.value.find((p) => p.id === model.value)
  return chosen && !top.includes(chosen) ? [chosen, ...top.slice(0, SHOWN - 1)] : top
})
const vars = (areaId: string | null) => areaVars(props.repository.data.areas.find((a) => a.id === areaId)?.color)

async function here() {
  if (locating.value) return
  locating.value = true
  message.value = ''
  try {
    const found = nearbyPlaces(await props.locatePosition(), places.value)
    near.value = found.length ? found.map((n) => n.place.id) : null
    if (found.length === 1) model.value = found[0]!.place.id
    else if (!found.length) message.value = t.nothingNear
  } catch (reason) {
    message.value = t.geo[reason as LocateError] ?? t.geo.unavailable
  } finally {
    locating.value = false
  }
}
</script>

<template>
  <div class="picker" role="group" :aria-label="t.place">
    <input v-if="places.length > SHOWN" v-model="query" type="search" :placeholder="t.findPlace" :aria-label="t.findPlace">
    <div class="chips">
      <button type="button" class="chip" :aria-pressed="!model" @click="model = null">{{ t.noPlace }}</button>
      <button v-for="p in shown" :key="p.id" type="button" class="chip" :aria-pressed="model === p.id" @click="model = p.id">
        <i class="dot" :style="vars(p.area_id)" />{{ p.name }}
      </button>
      <button v-if="places.length" type="button" class="chip" :disabled="locating" @click="here">
        <LocateFixed :size="16" aria-hidden="true" />{{ locating ? t.locating : t.here }}
      </button>
    </div>
    <p v-if="query.trim() && !shown.length" class="hint">{{ t.nothingFound }}</p>
    <p v-if="message" class="hint" role="status">{{ message }}</p>
  </div>
</template>

<style scoped>
.picker { display: grid; gap: var(--s2); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 40px; padding: 4px 14px; border-radius: 12px; background: var(--surface-2); font-size: var(--text-s); font-weight: 550; text-align: left; overflow-wrap: anywhere; }
.chip[aria-pressed='true'] { background: var(--action); color: var(--on-action); }
.dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--area); }
.chip[aria-pressed='true'] .dot { box-shadow: 0 0 0 2px var(--surface); }
input { min-height: var(--tap); padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--r-s); background: var(--bg); }
.hint { color: var(--ink-2); font-size: var(--text-s); }
@media (pointer: coarse) { .chip { min-height: var(--tap); } }
</style>
