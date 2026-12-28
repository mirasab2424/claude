<script setup lang="ts">
import { ArrowLeftRight, Check, Plus, X } from '@lucide/vue'
import { computed, ref, toRef, watch } from 'vue'
import { useStore } from '@/core/store'
import '@/features/calendar/calendar.css'
import HoursSheet from '@/features/calendar/components/HoursSheet.vue'
import {
  AppButton, AppSheet, AppToast, areaVars, ChoiceRow, EmptyState, formatDuration, IconButton, plural, relativeDay, toMinutes, toTime, useToast, useUi,
} from '@/ui'
import { swapsFor, type Candidate, type GiveUp, type PlanItem, type Scope } from './logic'
import { usePlan } from './usePlan'

/** Предложение на день или неделю. Ничего не меняется, пока его не приняли. */
const props = defineProps<{ date: string; start?: Scope }>()
const emit = defineEmits<{ close: [] }>()

const store = useStore()
const toast = useToast()
const { openTask, openCapture } = useUi()
const scope = ref<Scope>(props.start ?? 'day')
const { plan, now, hours, isSet, saveHours, accept, drop, restore, keep, swap, retime } = usePlan(scope, toRef(props, 'date'))

const editingHours = ref(false)
const swapping = ref<string | null>(null)
watch(scope, () => { swapping.value = null })

const today = computed(() => now.value.date)
const dayName = computed(() => relativeDay(props.date, today.value))
const areas = computed(() => new Map(store.areas.map(area => [area.id, area])))
const areaOf = (id: string | null) => (id ? areas.value.get(id) : undefined)

const groups = computed(() => plan.value.days
  .map(day => ({ ...day, items: plan.value.items.filter(item => item.date === day.date) }))
  .filter(day => day.items.length))
const swaps = computed(() => {
  const item = plan.value.items.find(one => one.key === swapping.value)
  return item ? swapsFor(plan.value, item) : []
})
const planned = computed(() => plan.value.days.reduce((sum, day) => sum + day.planned, 0))
const free = computed(() => plan.value.days.reduce((sum, day) => sum + day.free, 0))
/** Точность до минуты здесь только мешает. */
const about5 = (minutes: number) => formatDuration(Math.floor(minutes / 5) * 5)
const summary = computed(() => {
  if (free.value < 5) return scope.value === 'day' ? 'Личного времени на этот день не осталось.' : 'Личного времени на этой неделе не осталось.'
  const left = free.value - planned.value
  const base = `Свободно ${about5(free.value)}, займёт ${about5(planned.value)}.`
  return left < 0 ? `${base} Не хватает ${formatDuration(-left)}.` : base
})
/** Ответы, которые применятся вместе с планом. */
const answered = computed(() => plan.value.giveUp.filter(item => item.action.kind !== 'none'))
const count = computed(() => plan.value.items.length + answered.value.length)

const about = (item: PlanItem) => {
  const guess = { fact: 'обычно столько и занимает', plan: '', similar: 'по похожим делам', guess: 'примерно' }[item.source]
  const planMin = item.step ? null : item.task.duration_min
  const note = item.source === 'fact' && planMin && planMin !== item.duration ? `в плане было ${formatDuration(planMin)}` : guess
  return `${formatDuration(item.duration)}${note ? `, ${note}` : ''}`
}
const answer = ({ action }: GiveUp) => {
  if (action.kind === 'move') return action.horizon === 'week' ? 'На следующую неделю' : `Перенести: ${relativeDay(action.date, today.value).toLowerCase()}`
  return { skip: 'Пропустить в этот раз', cancel: 'Отпустить, откладывалось много раз', none: 'Разбейте на части или освободите день' }[action.kind]
}

/** Поле лежит поверх времени: касание сразу открывает выбор часа. */
function openPicker(event: Event) {
  try { (event.target as HTMLInputElement).showPicker() } catch { /* браузер откроет выбор сам */ }
}
function setTime(item: PlanItem, event: Event) {
  const field = event.target as HTMLInputElement
  const time = field.value
  if (!time || time === item.start) return
  retime(item, time)
  // Поле показывает то, что получилось, а не то, что ввели.
  field.value = plan.value.items.find(one => one.key === item.key)?.start ?? ''
}
function replace(item: PlanItem, other: Candidate) {
  swap(item, other)
  swapping.value = null
}
async function take(items: PlanItem[], giveUps: GiveUp[]) {
  const all = items.length + giveUps.length === count.value
  const undo = await accept(items, giveUps)
  const n = items.length + giveUps.length
  toast.show(n === 1 ? 'Записано в план' : `Записано в план: ${n} ${plural(n, 'дело', 'дела', 'дел')}`, undo)
  if (all) emit('close')
}
</script>

<template>
  <AppSheet open :label="scope === 'day' ? 'План дня' : 'План недели'" @close="emit('close')">
    <template #header>
      <ChoiceRow v-model="scope" segmented label="Что собрать" :options="[{ value: 'day', label: dayName }, { value: 'week', label: 'Вся неделя' }]" />
    </template>

    <div class="plan">
      <p class="sum">{{ summary }}</p>
      <p v-if="!isSet" class="setup">Работа пока не учтена. <AppButton small @click="editingHours = true">Указать мои часы</AppButton></p>

      <section v-for="day in groups" :key="day.date">
        <h3 v-if="scope === 'week'">{{ relativeDay(day.date, today) }}</h3>
        <TransitionGroup tag="ul" name="plan">
          <li v-for="item in day.items" :key="item.key" :style="areaVars(areaOf(item.task.area_id)?.color)">
            <div class="item">
              <label v-if="item.start" class="time num">
                <span><u>{{ item.start }}</u><small>{{ toTime(toMinutes(item.start) + item.duration) }}</small></span>
                <input type="time" step="300" :value="item.start" :aria-label="`Другое время: ${item.task.title}`" @click="openPicker" @change="setTime(item, $event)">
              </label>
              <button type="button" class="main" @click="openTask(item.task.id)">
                <span class="title" :class="item.task.importance">{{ item.task.title }}</span>
                <span class="why">{{ item.reason }}</span>
                <span class="about">{{ about(item) }}</span>
              </button>
              <div class="acts">
                <IconButton :label="`Принять: ${item.task.title}`" @click="take([item], [])"><Check :size="20" /></IconButton>
                <IconButton v-if="swapsFor(plan, item).length" :label="`Заменить: ${item.task.title}`" :aria-expanded="swapping === item.key" @click="swapping = swapping === item.key ? null : item.key"><ArrowLeftRight :size="18" /></IconButton>
                <IconButton :label="`Убрать: ${item.task.title}`" @click="drop(item.key)"><X :size="20" /></IconButton>
              </div>
            </div>
            <div v-if="swapping === item.key" class="swaps" role="group" aria-label="Поставить вместо">
              <p>Поставить вместо:</p>
              <button v-for="other in swaps" :key="other.key" type="button" @click="replace(item, other)">
                <span>{{ other.task.title }}</span><small>{{ formatDuration(other.duration) }}</small>
              </button>
            </div>
          </li>
        </TransitionGroup>
      </section>

      <section v-if="plan.giveUp.length" class="give">
        <h3>Чем пожертвовать</h3>
        <ul>
          <li v-for="item in plan.giveUp" :key="item.key">
            <div class="item">
              <div class="main">
                <span class="title">{{ item.task.title }}</span>
                <span class="why">{{ item.reason }}</span>
                <span class="answer">{{ answer(item) }}</span>
              </div>
              <AppButton v-if="item.byHand" small @click="restore(item.key)">Вернуть</AppButton>
              <AppButton v-else-if="scope === 'day' || item.action.kind !== 'none'" small @click="keep(item.key)">Оставить</AppButton>
            </div>
          </li>
        </ul>
      </section>

      <EmptyState v-if="!count && !plan.giveUp.length" :title="plan.standing.length ? 'Всё уже на своих местах' : 'Предложить пока нечего'"
        :text="plan.standing.length ? 'Если день пойдёт иначе, откройте план ещё раз.' : 'Запишите дела или цели, и здесь появится план.'">
        <AppButton v-if="!plan.standing.length" kind="primary" @click="emit('close'); openCapture()"><template #icon><Plus :size="18" /></template>Добавить дело</AppButton>
      </EmptyState>

      <details v-if="scope === 'day' && plan.standing.length && count">
        <summary>Остаётся как есть: {{ plan.standing.length }}</summary>
        <ul>
          <li v-for="one in plan.standing" :key="one.task.id" class="still"><b class="num">{{ one.start ?? 'без времени' }}</b> {{ one.task.title }}</li>
        </ul>
      </details>
    </div>
    <!-- Общее сообщение лежит под открытой панелью, а отмена нужна и после одного принятого дела. -->
    <AppToast />

    <template v-if="count" #footer>
      <AppButton kind="primary" class="all" @click="take(plan.items, answered)"><template #icon><Check :size="18" /></template>Принять всё</AppButton>
    </template>
  </AppSheet>
  <HoursSheet v-if="editingHours" :settings="hours" @close="editingHours = false" @save="value => { saveHours(value); editingHours = false }" />
</template>

<style scoped>
.plan { display: grid; gap: var(--s4); }
.sum { font-weight: 550; }
.setup { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s2); color: var(--ink-2); font-size: var(--text-s); }
h3 { margin-bottom: var(--s2); font: 700 var(--title-s)/1 var(--font-display); }
ul { position: relative; display: grid; gap: 6px; }
li { border-radius: var(--r-m); background: var(--surface-2); }
.item { display: flex; align-items: center; gap: var(--s2); padding: 8px 6px 8px 12px; }
.time { position: relative; flex: none; display: grid; width: 50px; color: var(--area); font-size: 1.5rem; font-weight: 700; line-height: 1; }
.time span { display: grid; }
.time u { text-decoration: underline dotted 1px; text-underline-offset: 3px; }
.time small { margin-top: 2px; color: var(--ink-3); font-size: 1rem; font-weight: 500; }
.time input { position: absolute; inset: -8px -4px; width: calc(100% + 8px); opacity: 0; cursor: pointer; }
.time:focus-within { outline: 2px solid var(--focus); outline-offset: 3px; border-radius: var(--r-s); }
.main { flex: 1; min-width: 0; display: grid; gap: 2px; padding: 4px 0; text-align: left; }
.title { font-weight: 550; line-height: 1.3; overflow-wrap: anywhere; }
.title.must { font-weight: 700; }
.why, .about { color: var(--ink-2); font-size: var(--text-xs); overflow-wrap: anywhere; }
.answer { font-size: var(--text-s); font-weight: 550; }
.acts { flex: none; display: flex; }
.swaps { display: grid; gap: 4px; padding: 0 12px 12px; }
.swaps p { color: var(--ink-2); font-size: var(--text-xs); }
.swaps button { display: flex; justify-content: space-between; align-items: center; gap: var(--s3); min-height: var(--tap); padding: 6px 12px; border-radius: 10px; background: var(--surface); text-align: left; overflow-wrap: anywhere; }
.swaps small { flex: none; color: var(--ink-2); font-size: var(--text-xs); }
.give li { background: none; border: 1.5px dashed var(--line); }
.still { padding: 10px 12px; }
summary { min-height: var(--tap); display: flex; align-items: center; cursor: pointer; color: var(--ink-2); font-weight: 550; }
.all { width: 100%; }
.plan-enter-active, .plan-leave-active, .plan-move { transition: opacity var(--slow) var(--ease), transform var(--slow) var(--ease); }
.plan-enter-from { opacity: 0; transform: translateY(8px); }
.plan-leave-to { opacity: 0; transform: translateX(24px); }
.plan-leave-active { position: absolute; width: 100%; }
@media (max-width: 480px) {
  /* Кнопки — на строке с длительностью: название получает всю ширину, а карточка не растёт. */
  .item:has(.acts) { flex-wrap: wrap; align-items: start; row-gap: 0; }
  .item:has(.acts) .main { flex-basis: calc(100% - 60px); }
  .item:has(.acts) .main:first-child { flex-basis: 100%; }
  .item:has(.acts) .about { display: flex; align-items: center; min-height: var(--tap); padding-right: 140px; }
  .time { padding-top: 6px; }
  .acts { margin: -48px 0 0 auto; }
}
</style>
