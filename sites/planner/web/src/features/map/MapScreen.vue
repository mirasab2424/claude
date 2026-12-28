<script setup lang="ts">
import { ArrowLeft, CalendarDays, Heart, History, LocateFixed, Pencil, Plus, Trash2, X } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { AppButton, AreaTag, areaVars, ChoiceRow, EmptyState, IconButton, relativeDay, useToast } from '@/ui'
import { localDay } from '@/core/dates'
import { uuidv4 } from '@/core/uuid'
import { periodRange, type PeriodKey, type Range } from './dates'
import { buildEvents, filterEvents, groupByMonth, summarizePlaces } from './events'
import { locate, roundCoord, sameRegion, type LocateError, type Position } from './geo'
import MapCanvas, { type MapMarker } from './MapCanvas.vue'
import { linkableTasks, quickAction, sameVisit, taskForVisit } from './quick'
import type { MapRepository } from './repository'
import ReplayPanel, { type ReplayFrame } from './ReplayPanel.vue'
import { t } from './strings'
import type { LatLng, MapTask, Place, PlaceWish, Visit } from './types'
import { fulfills, wantedPlaces } from './wanted'

const props = withDefaults(
  defineProps<{
    repository: MapRepository
    /** Сразу открыть место, например по ссылке из задачи */
    placeId?: string | null
    locatePosition?: () => Promise<Position>
  }>(),
  { placeId: null, locatePosition: () => locate() },
)
const emit = defineEmits<{ 'open-task': [id: string]; 'open-date': [date: string]; 'open-wish': [key: string] }>()

type Panel =
  | { kind: 'list' }
  | { kind: 'place'; id: string }
  | { kind: 'choose'; places: Place[]; at: Position | null; reason: LocateError | null }
  | { kind: 'group'; places: Place[] }
  | { kind: 'replay' }
  | { kind: 'form'; place: Place; isNew: boolean; want: boolean }

/** Длинные списки показываем частями */
const PAGE = 40
const PERIODS: PeriodKey[] = ['week', 'month', 'year', 'all', 'custom']

const VIEWS = [{ value: 'been' as const, label: t.views.been }, { value: 'wanted' as const, label: t.views.wanted }]

const view = ref<'been' | 'wanted'>('been')
const canvas = ref<InstanceType<typeof MapCanvas>>()
const today = ref(localDay())
const period = ref<PeriodKey>('all')
const custom = ref<Range>({ from: null, to: null })
const areaIds = ref<string[]>([])
const panel = ref<Panel>(props.placeId ? { kind: 'place', id: props.placeId } : { kind: 'list' })
const visitDate = ref(today.value)
const locating = ref(false)
const tilesOk = ref(true)
/** Только что сделанная отметка и задачи этого дня, с которыми её можно связать */
const suggestion = ref<{ visit: Visit; tasks: MapTask[] } | null>(null)
const toast = useToast()
const frame = ref<ReplayFrame | null>(null)
const limit = ref(PAGE)
const query = ref('')
/** Вернуться из места туда, откуда его открыли */
const backTo = ref<Panel>({ kind: 'list' })

const data = computed(() => props.repository.data)
const areas = computed(() => new Map(data.value.areas.map((a) => [a.id, a])))
const events = computed(() => buildEvents(data.value))
const filtered = computed(() =>
  filterEvents(events.value, {
    areaIds: areaIds.value,
    range: periodRange(period.value, today.value, custom.value),
  }),
)
const isFiltered = computed(() => areaIds.value.length > 0 || period.value !== 'all')
/** Места без отметок видны, только пока ничего не отфильтровано. */
const summaries = computed(() => summarizePlaces(filtered.value, isFiltered.value ? [] : data.value.places))

const wanted = computed(() => wantedPlaces(data.value.wishes, data.value.places))
const wishOf = (id: string) => wanted.value.find((w) => w.place.id === id)?.wish
const wishText = (wish: PlaceWish) =>
  wish.date ? `${t.inCalendar}: ${relativeDay(wish.date, today.value).toLowerCase()}` : t.noDay

/** Для ленты времени: типы учитываем, период она выбирает сама. */
const replayEvents = computed(() => filterEvents(events.value, { areaIds: areaIds.value, range: { from: null, to: null } }))
const areaNames = computed(() => areaIds.value.map((id) => areaOf(id)?.name ?? '').filter(Boolean).join(', '))

/** Выбор вручную: недавние сверху, длинный список сужает поиск. */
const choices = computed(() => {
  if (panel.value.kind !== 'choose') return []
  const q = query.value.trim().toLocaleLowerCase('ru')
  return panel.value.places.filter((p) => p.name.toLocaleLowerCase('ru').includes(q)).slice(0, PAGE)
})

const selected = computed(() => {
  const p = panel.value
  return p.kind === 'place' ? (data.value.places.find((x) => x.id === p.id) ?? null) : null
})
const history = computed(() => events.value.filter((e) => e.place.id === selected.value?.id))
const months = computed(() => groupByMonth(history.value))

const markers = computed<MapMarker[]>(() => {
  const list = panel.value.kind === 'replay' ? summarizePlaces(frame.value?.events ?? []) : view.value === 'wanted' ? summarizePlaces([], wanted.value.map((w) => w.place)) : [...summaries.value]
  // Открытое место остаётся на карте, даже если фильтр его скрыл.
  if (selected.value && !list.some((s) => s.place.id === selected.value!.id)) {
    list.push(...summarizePlaces(history.value, [selected.value]))
  }
  return list.map((s) => ({
    id: s.place.id,
    name: s.place.name,
    lat: s.place.lat,
    lng: s.place.lng,
    count: s.count,
    vars: varsOf(s.area_id),
    wanted: !s.count && !!wishOf(s.place.id),
  }))
})
const draft = computed(() => (panel.value.kind === 'form' ? panel.value.place : null))

const areaOf = (id: string | null) => (id && areas.value.get(id)) || null
const varsOf = (id: string | null) => areaVars(areaOf(id)?.color)

function openPlace(id: string) {
  if (panel.value.kind === 'replay' || panel.value.kind === 'group') backTo.value = panel.value
  else if (panel.value.kind !== 'place') backTo.value = { kind: 'list' }
  visitDate.value = today.value
  suggestion.value = null
  panel.value = { kind: 'place', id }
  const place = data.value.places.find((p) => p.id === id)
  if (place) canvas.value?.focus(place)
}

function openForm(at: LatLng, want = view.value === 'wanted') {
  panel.value = {
    kind: 'form',
    isNew: true,
    want,
    place: {
      id: uuidv4(),
      name: '',
      lat: roundCoord(at.lat),
      lng: roundCoord(at.lng),
      area_id: (areaIds.value.length === 1 && areaIds.value[0]) || null,
      note: '',
    },
  }
  canvas.value?.focus(at)
}

function moveDraft(at: LatLng) {
  if (panel.value.kind !== 'form') return
  panel.value.place = { ...panel.value.place, lat: roundCoord(at.lat), lng: roundCoord(at.lng) }
}

function openGroup(ids: string[]) {
  panel.value = { kind: 'group', places: data.value.places.filter((p) => ids.includes(p.id)) }
}

function toggleArea(id: string) {
  areaIds.value = areaIds.value.includes(id) ? areaIds.value.filter((x) => x !== id) : [...areaIds.value, id]
}

function resetFilters() {
  areaIds.value = []
  period.value = 'all'
}

async function here() {
  if (locating.value) return
  locating.value = true
  query.value = ''
  try {
    const action = quickAction(await props.locatePosition(), data.value.places)
    if (action.kind === 'mark') await mark(action.place, today.value)
    else if (action.kind === 'create') openForm(action.position)
    else panel.value = { kind: 'choose', places: action.nearby.map((n) => n.place), at: action.position, reason: null }
  } catch (reason) {
    panel.value = {
      kind: 'choose',
      places: summarizePlaces(events.value, data.value.places).map((s) => s.place),
      at: null,
      reason: typeof reason === 'string' ? (reason as LocateError) : 'unavailable',
    }
  } finally {
    locating.value = false
  }
}

/** Сохраняет и показывает ошибку, а не теряет её молча. */
async function attempt(action: () => Promise<void>): Promise<boolean> {
  try {
    await action()
    return true
  } catch {
    toast.show(t.saveFailed)
    return false
  }
}

/** Сообщение с кнопкой «Отменить». */
function done(text: string, undo: () => Promise<void>) {
  toast.show(text, () => {
    suggestion.value = null
    void attempt(undo)
  })
}

async function mark(place: Place, date: string) {
  if (!date || date > today.value) return
  const wish = wishOf(place.id)
  // Шаг стоял в календаре, а человек уже здесь: закрываем шаг, иначе он останется висеть.
  if (wish?.step_id && date === today.value) {
    let undoStep = async () => {}
    if (!(await attempt(async () => { undoStep = await props.repository.finishStep(wish.step_id!) }))) return
    openPlace(place.id)
    done(t.marked(place.name), () => undoStep())
    return
  }
  const task = taskForVisit(place, date, data.value.tasks)
  const existing = sameVisit(data.value.visits, place.id, date, task?.id ?? null)
  if (existing) {
    openPlace(place.id)
    toast.show(t.already(place.name))
    return
  }
  const visit: Visit = { id: uuidv4(), place_id: place.id, task_id: task?.id ?? null, date, note: '' }
  if (!(await attempt(() => props.repository.saveVisit(visit)))) return
  const came = fulfills(wish, date) && (await attempt(() => props.repository.closeWish(wish!.key, true)))
  openPlace(place.id)
  const tasks = task ? [] : linkableTasks(date, data.value.tasks).slice(0, 4)
  if (tasks.length) suggestion.value = { visit, tasks }
  done(t.marked(place.name), async () => {
    await props.repository.removeVisit(visit.id)
    if (came) await props.repository.closeWish(wish!.key, false)
  })
}

async function want(place: Place) {
  let key = ''
  if (!(await attempt(async () => { key = await props.repository.addWish(place) }))) return
  view.value = 'wanted'
  openPlace(place.id)
  done(t.wantAdded(place.name), () => props.repository.removeWish(key))
}

async function dropWish(key: string) {
  if (await attempt(() => props.repository.removeWish(key))) done(t.wantRemoved, () => props.repository.restoreWish(key))
}

async function link(visit: Visit, task: MapTask) {
  if (!(await attempt(() => props.repository.saveVisit({ ...visit, task_id: task.id })))) return
  suggestion.value = null
  done(t.linked(task.title), () => props.repository.saveVisit(visit))
}

async function submitForm() {
  if (panel.value.kind !== 'form') return
  const { place, isNew, want: wants } = panel.value
  const name = place.name.trim()
  if (!name) return
  const saved: Place = { ...place, name, note: place.note.trim() }
  if (!(await attempt(() => props.repository.savePlace(saved)))) return
  if (isNew && wants) await want(saved)
  else if (isNew) await mark(saved, today.value)
  else openPlace(saved.id)
}

function closeForm() {
  if (panel.value.kind !== 'form') return
  if (panel.value.isNew) panel.value = { kind: 'list' }
  else openPlace(panel.value.place.id)
}

async function removePlace(place: Place) {
  const copy = { ...place }
  if (!(await attempt(() => props.repository.removePlace(place.id)))) return
  panel.value = { kind: 'list' }
  done(t.removed(copy.name), () => props.repository.savePlace(copy))
}

async function removeVisit(visit: Visit) {
  const copy = { ...visit }
  if (!(await attempt(() => props.repository.removeVisit(visit.id)))) return
  if (suggestion.value?.visit.id === visit.id) suggestion.value = null
  done(t.visitRemoved, () => props.repository.saveVisit(copy))
}

/** Город, где были недавно; остальные видны, если отдалить карту. */
function showRecent() {
  const places = view.value === 'wanted' ? wanted.value.map((w) => w.place) : summaries.value.map((s) => s.place)
  if (places[0]) canvas.value?.fit(sameRegion(places[0], places))
}
watch([period, areaIds, custom, view], async () => {
  limit.value = PAGE
  await nextTick()
  if (panel.value.kind === 'list') showRecent()
}, { deep: true })
watch(() => props.placeId, (id) => id && openPlace(id))

function refreshToday() {
  const now = localDay()
  if (now === today.value) return
  if (visitDate.value === today.value) visitDate.value = now
  today.value = now
}
onMounted(() => {
  document.addEventListener('visibilitychange', refreshToday)
  if (props.placeId) openPlace(props.placeId)
  else showRecent()
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', refreshToday))
</script>

<template>
  <section class="map-screen" :aria-label="t.title">
    <div class="canvas">
      <MapCanvas
        ref="canvas"
        :markers="markers"
        :selected-id="selected?.id"
        :draft="draft"
        :active-ids="panel.kind === 'replay' ? frame?.active : undefined"
        :trail="panel.kind === 'replay' ? frame?.trail : undefined"
        @select="openPlace"
        @group="openGroup"
        @hold="openForm"
        @tap="moveDraft"
        @tiles="tilesOk = $event"
      />
      <p v-if="!tilesOk" class="offline" role="status">{{ t.tilesFailed }}</p>
    </div>

    <div class="panel">
      <template v-if="panel.kind === 'list'">
        <div class="views"><ChoiceRow v-model="view" :options="VIEWS" :label="t.title" segmented /></div>
        <div v-if="view === 'been'" class="filters">
          <div class="chips fade-x" role="group" :aria-label="t.period">
            <button
              v-for="p in PERIODS" :key="p" type="button" class="chip"
              :aria-pressed="period === p" @click="period = p"
            >{{ t.periods[p] }}</button>
          </div>
          <div v-if="period === 'custom'" class="dates">
            <label>{{ t.from }} <input v-model="custom.from" type="date"></label>
            <label>{{ t.to }} <input v-model="custom.to" type="date"></label>
          </div>
          <div v-if="data.areas.length" class="chips fade-x" role="group" :aria-label="t.type">
            <button type="button" class="chip" :aria-pressed="!areaIds.length" @click="areaIds = []">{{ t.allTypes }}</button>
            <button
              v-for="a in data.areas" :key="a.id" type="button" class="chip"
              :aria-pressed="areaIds.includes(a.id)" @click="toggleArea(a.id)"
            ><i class="dot" :style="areaVars(a.color)" />{{ a.name }}</button>
          </div>
        </div>

        <div v-if="view === 'wanted'" class="body">
          <template v-if="wanted.length">
            <p class="muted">{{ t.wantedCount(wanted.length) }}</p>
            <ul>
              <li v-for="w in wanted.slice(0, limit)" :key="w.place.id">
                <button type="button" class="item" @click="openPlace(w.place.id)">
                  <i class="dot big ring" :style="varsOf(w.place.area_id)" />
                  <span class="main"><b>{{ w.place.name }}</b><span class="muted">{{ wishText(w.wish) }}</span></span>
                </button>
              </li>
            </ul>
            <AppButton v-if="wanted.length > limit" class="more" @click="limit += PAGE">{{ t.more(Math.min(PAGE, wanted.length - limit)) }}</AppButton>
          </template>
          <EmptyState v-else :title="t.wantedEmpty" :text="t.wantedEmptyText" />
        </div>
        <div v-else class="body">
          <template v-if="summaries.length">
            <div class="top">
              <p class="muted">{{ t.summary(summaries.length, filtered.length) }}</p>
              <AppButton v-if="replayEvents.length > 1" small @click="panel = { kind: 'replay' }">
                <template #icon><History :size="16" aria-hidden="true" /></template>{{ t.replay }}
              </AppButton>
            </div>
            <ul>
              <li v-for="s in summaries.slice(0, limit)" :key="s.place.id">
                <button type="button" class="item" @click="openPlace(s.place.id)">
                  <i class="dot big" :style="varsOf(s.area_id)" />
                  <span class="main">
                    <b>{{ s.place.name }}</b>
                    <span class="muted">{{ s.last ? `${t.last}: ${relativeDay(s.last, today).toLowerCase()}` : wishOf(s.place.id) ? t.want.toLowerCase() : t.never }}</span>
                  </span>
                  <span v-if="s.count" class="count num">{{ t.times(s.count) }}</span>
                </button>
              </li>
            </ul>
            <AppButton v-if="summaries.length > limit" class="more" @click="limit += PAGE">{{ t.more(Math.min(PAGE, summaries.length - limit)) }}</AppButton>
          </template>
          <EmptyState v-else-if="isFiltered" :title="t.emptyFiltered">
            <AppButton @click="resetFilters">{{ t.emptyReset }}</AppButton>
          </EmptyState>
          <EmptyState v-else :title="t.emptyTitle" :text="t.emptyText" />
        </div>

        <footer>
          <AppButton v-if="view === 'wanted'" kind="primary" class="here" @click="openForm(canvas!.center())">
            <template #icon><Plus :size="20" aria-hidden="true" /></template>{{ t.addWanted }}
          </AppButton>
          <AppButton v-else kind="primary" class="here" :disabled="locating" @click="here">
            <template #icon><LocateFixed :size="20" aria-hidden="true" /></template>
            {{ locating ? t.locating : t.here }}
          </AppButton>
        </footer>
      </template>

      <ReplayPanel
        v-else-if="panel.kind === 'replay'"
        :events="replayEvents" :today="today" :start="period === 'year' ? 'year' : 'month'" :filter="areaNames" :vars="varsOf"
        @frame="frame = $event" @view="canvas?.fit($event)" @open="openPlace" @close="panel = { kind: 'list' }"
      />

      <template v-else-if="panel.kind === 'group'">
        <header>
          <IconButton :label="t.back" @click="panel = { kind: 'list' }"><ArrowLeft :size="22" /></IconButton>
          <h2>{{ t.cluster(panel.places.length) }}</h2>
        </header>
        <ul class="body">
          <li v-for="p in panel.places" :key="p.id">
            <button type="button" class="item" @click="openPlace(p.id)">
              <i class="dot big" :style="varsOf(p.area_id)" /><b class="main">{{ p.name }}</b>
            </button>
          </li>
        </ul>
      </template>

      <template v-else-if="panel.kind === 'choose'">
        <header>
          <IconButton :label="t.back" @click="panel = { kind: 'list' }"><ArrowLeft :size="22" /></IconButton>
          <h2>{{ panel.reason ? (panel.places.length ? t.chooseManual : t.showOnMap) : t.chooseNear }}</h2>
        </header>
        <div class="body">
          <p v-if="panel.reason" class="muted" role="status">{{ t.geo[panel.reason] }}</p>
          <p v-if="!panel.at" class="muted">{{ t.centerHint }}</p>
          <input v-if="panel.places.length > 8" v-model="query" class="find" type="search" :placeholder="t.findPlace" :aria-label="t.findPlace">
          <p v-if="query.trim() && !choices.length" class="muted">{{ t.nothingFound }}</p>
          <ul>
            <li v-for="p in choices" :key="p.id">
              <button type="button" class="item" @click="mark(p, today)">
                <i class="dot big" :style="varsOf(p.area_id)" /><b class="main">{{ p.name }}</b>
              </button>
            </li>
          </ul>
          <div class="actions">
            <AppButton @click="openForm(panel.at ?? canvas!.center(), false)">
              <template #icon><Plus :size="18" aria-hidden="true" /></template>
              {{ panel.at ? t.newHere : t.newCenter }}
            </AppButton>
          </div>
        </div>
      </template>

      <form v-else-if="panel.kind === 'form'" @submit.prevent="submitForm">
        <header><h2>{{ panel.isNew ? t.newPlace : t.editPlace }}</h2></header>
        <div class="body">
          <label class="field">{{ t.name }}
            <input v-model="panel.place.name" type="text" required maxlength="120" autocomplete="off" :placeholder="t.namePlaceholder">
          </label>
          <div v-if="data.areas.length" class="chips wrap" role="group" :aria-label="t.type">
            <button type="button" class="chip" :aria-pressed="!panel.place.area_id" @click="panel.place.area_id = null">{{ t.noType }}</button>
            <button
              v-for="a in data.areas" :key="a.id" type="button" class="chip"
              :aria-pressed="panel.place.area_id === a.id" @click="panel.place.area_id = a.id"
            ><i class="dot" :style="areaVars(a.color)" />{{ a.name }}</button>
          </div>
          <label v-if="!panel.isNew" class="field">{{ t.note }}
            <textarea v-model="panel.place.note" rows="2" maxlength="2000" />
          </label>
          <p class="muted">{{ t.moveHint }}</p>
        </div>
        <footer class="actions">
          <AppButton kind="primary" type="submit">{{ !panel.isNew ? t.save : panel.want ? t.want : t.saveAndMark }}</AppButton>
          <AppButton kind="quiet" @click="closeForm">{{ t.cancel }}</AppButton>
        </footer>
      </form>

      <template v-else-if="selected">
        <header>
          <IconButton :label="t.back" @click="panel = backTo"><ArrowLeft :size="22" /></IconButton>
          <h2>{{ selected.name }}</h2>
          <span v-if="history.length" class="count num">{{ t.times(history.length) }}</span>
        </header>
        <div class="body">
          <AreaTag v-if="areaOf(selected.area_id)" :area="areaOf(selected.area_id)!" />
          <p v-if="selected.note" class="note">{{ selected.note }}</p>
          <div v-if="wishOf(selected.id)" class="wish">
            <p><b>{{ t.want }}</b><span class="muted">{{ wishText(wishOf(selected.id)!) }}</span></p>
            <AppButton small @click="emit('open-wish', wishOf(selected.id)!.key)">
              <template #icon><CalendarDays :size="16" aria-hidden="true" /></template>{{ wishOf(selected.id)!.date ? t.changeDay : t.pickDay }}
            </AppButton>
            <IconButton :label="t.dropWish" @click="dropWish(wishOf(selected.id)!.key)"><X :size="18" /></IconButton>
          </div>
          <form class="mark" @submit.prevent="mark(selected, visitDate)">
            <input v-model="visitDate" type="date" required :max="today" :aria-label="t.date">
            <AppButton kind="primary" type="submit">{{ t.mark }}</AppButton>
          </form>

          <div v-if="suggestion" class="suggestion">
            <p>{{ t.linkTask }}</p>
            <button v-for="task in suggestion.tasks" :key="task.id" type="button" class="chip" @click="link(suggestion.visit, task)">{{ task.title }}</button>
          </div>

          <section v-for="m in months" :key="m.title" class="month">
            <h3>{{ m.title }}</h3>
            <ul>
              <li v-for="e in m.events" :key="e.key" class="event">
                <i class="dot" :style="varsOf(e.area_id)" />
                <div class="main">
                  <button type="button" class="link day" :title="t.openDate" @click="emit('open-date', e.date)">{{ relativeDay(e.date, today) }}</button>
                  <button v-if="e.task" type="button" class="link task" :title="t.openTask" @click="emit('open-task', e.task.id)">{{ e.task.title }}</button>
                  <span v-if="e.note">{{ e.note }}</span>
                </div>
                <IconButton v-if="e.visit" :label="t.removeVisit" @click="removeVisit(e.visit)"><X :size="18" /></IconButton>
              </li>
            </ul>
          </section>

          <div class="actions">
            <AppButton v-if="!wishOf(selected.id)" @click="want(selected)">
              <template #icon><Heart :size="16" aria-hidden="true" /></template>{{ history.length ? t.wantAgain : t.want }}
            </AppButton>
            <AppButton @click="panel = { kind: 'form', isNew: false, want: false, place: { ...selected } }">
              <template #icon><Pencil :size="16" aria-hidden="true" /></template>{{ t.edit }}
            </AppButton>
            <AppButton kind="danger" @click="removePlace(selected)">
              <template #icon><Trash2 :size="16" aria-hidden="true" /></template>{{ t.remove }}
            </AppButton>
          </div>
        </div>
      </template>

      <EmptyState v-else :title="t.gone">
        <AppButton @click="panel = { kind: 'list' }">{{ t.back }}</AppButton>
      </EmptyState>
    </div>
  </section>
</template>

<style scoped>
.map-screen {
  display: grid; grid-template-rows: minmax(160px, 40%) minmax(0, 1fr);
  height: calc(100dvh - var(--tabbar) - var(--dock) - env(safe-area-inset-bottom)); background: var(--surface);
}
.canvas { position: relative; isolation: isolate; }
.offline {
  position: absolute; z-index: 500; inset: var(--s3) 72px auto var(--s3); padding: 10px 14px;
  border-radius: var(--r-m); background: var(--surface); box-shadow: var(--shadow-pop); font-size: var(--text-s);
}
.panel, .panel > form { display: flex; flex-direction: column; min-height: 0; flex: 1; }
header { display: flex; align-items: center; gap: var(--s2); padding: var(--s3) var(--s4) var(--s1); }
header h2 { flex: 1; overflow-wrap: anywhere; }
.body { flex: 1; min-height: 0; overflow-y: auto; padding: var(--s2) var(--s4) var(--s4); }
footer { padding: var(--s2) var(--s4); border-top: 1px solid var(--line); }
.here { width: 100%; min-height: 52px; font-size: var(--text-l); }
.top { display: flex; align-items: center; justify-content: space-between; gap: var(--s2); }
.find { width: 100%; margin-top: var(--s2); }
.more { width: 100%; margin-top: var(--s3); }
.views { padding: var(--s3) var(--s4) 0; }
.dot.ring { background: none; border: 3px dashed var(--area); }
.wish { display: flex; align-items: center; gap: var(--s2); margin-top: var(--s2); padding: var(--s2) 0 var(--s2) var(--s3); border-radius: var(--r-m); background: var(--surface-2); }
.wish p { flex: 1; display: grid; }
.wish :deep(.btn) { background: var(--surface); }
.filters { display: grid; gap: var(--s2); padding: var(--s3) 0 var(--s2); border-bottom: 1px solid var(--line); }
.chips { display: flex; gap: 6px; padding: 3px var(--s4); margin: -3px 0; overflow-x: auto; scrollbar-width: none; }
.chips::-webkit-scrollbar { display: none; }
.chips.wrap { flex-wrap: wrap; margin: var(--s3) 0; padding: 0; }
.chip {
  display: inline-flex; flex: none; align-items: center; gap: 6px; max-width: 100%; min-height: 40px; padding: 0 14px;
  border-radius: 12px; background: var(--surface-2); font-size: var(--text-s); font-weight: 550; text-align: left;
}
.chip[aria-pressed='true'] { background: var(--action); color: var(--on-action); }
.chip[aria-pressed='true'] .dot { box-shadow: 0 0 0 2px var(--surface); }
.dates { display: flex; flex-wrap: wrap; gap: var(--s2) var(--s4); padding: 0 var(--s4); }
input, textarea { min-height: var(--tap); padding: 8px 12px; border: 1px solid var(--line); border-radius: var(--r-s); background: var(--bg); }
.dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--area); }
.dot.big { width: 16px; height: 16px; }
.muted { color: var(--ink-2); font-size: var(--text-s); font-weight: 400; }
.item { display: flex; align-items: center; gap: var(--s3); width: 100%; min-height: 60px; padding: var(--s2) 0; border-bottom: 1px solid var(--line); text-align: left; }
.main { flex: 1; display: grid; justify-items: start; overflow-wrap: anywhere; }
.item b { font-weight: 550; }
.count { font-size: 1.375rem; font-weight: 600; white-space: nowrap; }
.month { margin-top: var(--s4); }
.month h3 { font-size: 1.25rem; }
.event { display: flex; align-items: center; gap: var(--s3); min-height: 56px; padding: var(--s1) 0; border-bottom: 1px solid var(--line); }
.link { min-height: 28px; text-align: left; }
.link:hover { text-decoration: underline; text-underline-offset: 3px; }
.day { color: var(--ink-2); font-size: var(--text-s); }
.task { font-weight: 550; }
.actions { display: flex; flex-wrap: wrap; gap: var(--s2); }
.body .actions { margin-top: var(--s4); }
.mark { display: flex; gap: var(--s2); margin-top: var(--s2); }
.mark input { flex: 1; }
.suggestion { display: flex; flex-wrap: wrap; gap: 6px; margin-top: var(--s3); }
.suggestion p { width: 100%; font-size: var(--text-s); }
.field { display: grid; gap: var(--s1); font-size: var(--text-s); }
.field :is(input, textarea) { font-size: var(--text-m); }
.note { margin-top: var(--s2); white-space: pre-wrap; overflow-wrap: anywhere; }
@media (pointer: coarse) { .chip, .link { min-height: var(--tap); } }
@media (min-width: 900px) {
  .map-screen { grid-template: minmax(0, 1fr) / minmax(0, 1fr) 400px; height: 100dvh; }
}
</style>
