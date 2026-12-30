<script setup lang="ts">
import { ArrowRight, Check, ChevronLeft, ChevronRight, Play, Plus, Search, Settings, Sprout } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useStore } from '@/core/store'
import { useDayHours } from '@/features/calendar/dayHours'
import { TestStrip, TourStrip, useStart } from '@/features/start'
import { useFocus } from '@/features/focus/useFocus'
import { useSearch } from '@/features/search/useSearch'
import { PlanButton } from '@/features/plan'
import RateStrip from '@/features/task/RateStrip.vue'
import {
  addDays, AppButton, areaVars, DayArc, EmptyState, formatDuration, fromKey, HORIZONS, IconButton, monthGenitive, plural, relativeDay,
  skyPhase, TaskRow, toKey, toMinutes, useNow, useToast, useUi, weekdayLong, weekdayShort, weekDays, type TaskView,
} from '@/ui'
import { ideaForNow } from '@/features/wishes/logic/wishes'
import { buildDay, pickNext } from './dayPlan'

const store = useStore()
const { openTask, openCapture } = useUi()
const { startFocus } = useFocus()
const { openSearch } = useSearch()
const toast = useToast()
const { hours } = useDayHours()
const { isNew } = useStart()
const now = useNow()
const route = useRoute()
const router = useRouter()

const today = computed(() => toKey(now.value))
const minute = computed(() => now.value.getHours() * 60 + now.value.getMinutes())
const day = computed(() => {
  const q = route.query.day
  return typeof q === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : today.value
})
const isToday = computed(() => day.value === today.value)
const go = (key: string) => router.replace({ query: key === today.value ? {} : { day: key } })

const justDone = ref<string | null>(null)
watch(day, () => { justDone.value = null })

const plan = computed(() => buildDay(store.tasks, day.value, today.value, justDone.value))
const next = computed(() => (isToday.value ? pickNext(plan.value, minute.value) : null))
const nextLabel = computed(() => {
  const n = next.value
  if (!n) return ''
  if (n.state === 'now') return `Сейчас, ещё ${formatDuration(n.inMin)}`
  return n.state === 'soon' ? `В ${n.task.start_time!.slice(0, 5)}, через ${formatDuration(n.inMin)}` : n.inMin ? `Можно сейчас, свободно ${formatDuration(n.inMin)}` : 'Можно взяться сейчас'
})
const phase = computed(() => (isToday.value ? skyPhase(minute.value) : 'day'))
const areas = computed(() => new Map(store.areas.map((a) => [a.id, a])))
const places = computed(() => new Map(store.places.map((p) => [p.id, p.name])))
const area = (t: TaskView) => (t.area_id ? areas.value.get(t.area_id) : undefined)

const arcItems = computed(() =>
  store.tasks
    .filter((t) => t.horizon === 'day' && t.date === day.value && t.start_time && t.status !== 'skipped')
    .map((t) => ({ id: t.id, title: t.title, start_time: t.start_time!, duration_min: t.duration_min, color: area(t)?.color, done: t.status === 'done' })))

const week = computed(() => {
  const open = new Set(store.tasks.filter((t) => t.horizon === 'day' && t.status === 'open').map((t) => t.date))
  return weekDays(day.value).map((key) => ({ key, busy: open.has(key) }))
})
const summary = computed(() => {
  const { done, total, leftMin } = plan.value
  if (!total) return 'Свободный день'
  if (done === total) return 'Всё сделано'
  return `Сделано ${done} из ${total}${leftMin ? `, осталось ${formatDuration(leftMin)}` : ''}`
})

const sections = computed(() => [
  { key: 'overdue', title: 'С прошлых дней', tasks: plan.value.overdue },
  { key: 'timed', title: 'По времени', tasks: plan.value.timed },
  { key: 'anytime', title: plan.value.timed.length ? 'В любое время' : 'Задачи', tasks: plan.value.anytime },
].filter((s) => s.tasks.length))
/** Сначала ближайшие цели, остальные — по касанию. */
const GOALS_SHOWN = 3
const allGoals = ref(false)
const goals = computed(() => (allGoals.value ? plan.value.goals : plan.value.goals.slice(0, GOALS_SHOWN)))
const empty = computed(() => !sections.value.length && !plan.value.finished.length)
/** Дел на сегодня не осталось — самое время для идеи, до которой дошла очередь. */
const idea = computed(() =>
  isToday.value && !sections.value.some((s) => s.tasks.some((t) => t.status === 'open')) ? ideaForNow(store.settings, (id) => store.get('tasks', id), today.value) : null)
/** Время прошло, а задача ещё открыта. */
const isLate = (t: TaskView) =>
  isToday.value && t.date === day.value && t.status === 'open' && !!t.start_time && toMinutes(t.start_time) + (t.duration_min ?? 30) <= minute.value
const horizon = (t: TaskView) => HORIZONS.find((h) => h.value === t.horizon)!.short

function toggle(t: TaskView) {
  const done = t.status === 'open'
  void (done ? store.finishTask(t.id) : store.reopenTask(t.id))
  justDone.value = done ? t.id : null
}
async function move(tasks: TaskView[], to: string) {
  const undo = await Promise.all(tasks.map((t) => store.updateTask(t.id, { date: to })))
  const what = tasks.length === 1 ? 'Перенесено' : `Перенесено: ${tasks.length}`
  toast.show(`${what} на ${relativeDay(to, today.value).toLowerCase()}`, () => undo.forEach((u) => void u()))
}
</script>

<template>
  <div class="page">
    <header class="sky" :class="phase">
      <div class="top">
        <button v-if="!isToday" type="button" class="back" @click="go(today)">К сегодня</button>
        <span v-else class="back">Сегодня</span>
        <RouterLink to="/wishes" class="gear seeds" aria-label="Привычки и идеи"><Sprout :size="21" /></RouterLink>
        <IconButton label="Поиск" class="find" @click="openSearch()"><Search :size="21" /></IconButton>
        <RouterLink to="/settings" class="gear" aria-label="Настройки"><Settings :size="21" /></RouterLink>
      </div>
      <div class="stage">
        <DayArc class="dayarc" :items="arcItems" :now="isToday ? minute : null" :past="day < today" :day-start="toMinutes(hours.awake.start)" :day-end="toMinutes(hours.awake.end)" @open="openTask">
          <h1><span class="day">{{ fromKey(day).getDate() }}</span><span class="month">{{ monthGenitive(day) }}, {{ weekdayLong(day) }}</span></h1>
        </DayArc>
        <div class="next">
          <template v-if="next">
            <p>{{ nextLabel }}</p>
            <button type="button" class="next-title" @click="openTask(next.task.id)">{{ next.task.title }}</button>
            <div class="next-acts">
              <AppButton class="start" @click="startFocus(next.task.id)"><template #icon><Play :size="18" /></template>{{ store.runningTimer?.task_id === next.task.id ? 'К таймеру' : 'Начать' }}</AppButton>
              <AppButton kind="primary" @click="toggle(next.task)"><template #icon><Check :size="18" /></template>Сделано</AppButton>
            </div>
          </template>
          <p class="sum">{{ summary }}</p>
        </div>
      </div>
      <nav class="week" aria-label="Дни недели">
        <button type="button" class="step" aria-label="Предыдущая неделя" @click="go(addDays(day, -7))"><ChevronLeft :size="20" /></button>
        <button v-for="d in week" :key="d.key" type="button" :class="{ now: d.key === today, busy: d.busy }" :aria-current="d.key === day ? 'date' : undefined"
          :aria-label="`${weekdayLong(d.key)}, ${fromKey(d.key).getDate()} ${monthGenitive(d.key)}`" @click="go(d.key)">
          <span>{{ weekdayShort(d.key) }}</span><b class="num">{{ fromKey(d.key).getDate() }}</b>
        </button>
        <button type="button" class="step" aria-label="Следующая неделя" @click="go(addDays(day, 7))"><ChevronRight :size="20" /></button>
      </nav>
    </header>

    <div class="cols">
      <div class="list">
        <TourStrip />
        <section v-for="s in sections" :key="s.key" :class="s.key">
          <div class="head">
            <h2>{{ s.title }}</h2>
            <AppButton v-if="s.key === 'overdue'" kind="quiet" small @click="move(s.tasks.filter((t) => t.status === 'open'), today)">Все на сегодня</AppButton>
          </div>
          <TransitionGroup tag="ul" name="row">
            <li v-for="t in s.tasks" :key="t.id" class="row">
              <TaskRow :task="t" :today="today" :area="area(t)" :place="t.place_id ? places.get(t.place_id) : null" :show-date="s.key === 'overdue'" :late="isLate(t)" can-move
                @toggle="toggle(t)" @open="openTask(t.id)" @move="move([t], addDays(today > day ? today : day, 1))" />
              <RateStrip v-if="justDone === t.id" :task-id="t.id" @close="justDone = null" />
            </li>
          </TransitionGroup>
        </section>

        <EmptyState v-if="empty" :title="isNew ? 'Начните с одного дела' : isToday ? 'На сегодня ничего нет' : 'День свободен'"
          :text="isNew ? 'Напишите, как сказали бы вслух: «завтра в 18:30 зал на час». Дата и время поймутся сами.' : 'Запишите одно дело. Дату и остальное можно добавить потом.'">
          <AppButton kind="primary" @click="openCapture({ date: day })"><template #icon><Plus :size="18" /></template>Добавить дело</AppButton>
          <AppButton v-if="isNew" @click="router.push('/help')">Как всё устроено</AppButton>
          <AppButton v-else @click="router.push('/calendar')">Открыть календарь</AppButton>
        </EmptyState>

        <PlanButton v-if="!empty" :date="day" />

        <RouterLink v-if="idea" :to="{ path: '/wishes', query: { idea: idea.key } }" class="idea">
          <span><small>Есть свободное время? Вы хотели попробовать</small><b>{{ idea.title }}</b></span><ArrowRight :size="20" aria-hidden="true" />
        </RouterLink>

        <details v-if="plan.finished.length">
          <summary>Сделано <span class="num">{{ plan.finished.length }}</span></summary>
          <ul>
            <li v-for="t in plan.finished" :key="t.id"><TaskRow :task="t" :today="today" :area="area(t)" @toggle="toggle(t)" @open="openTask(t.id)" /></li>
          </ul>
        </details>
        <TestStrip />
      </div>

      <aside v-if="plan.goals.length" class="goals">
        <div class="head"><h2>К чему иду</h2></div>
        <ul>
          <li v-for="g in goals" :key="g.task.id" :style="areaVars(area(g.task)?.color)">
            <button type="button" class="goal" @click="openTask(g.task.id)">
              <span class="hz">{{ horizon(g.task) }}</span>
              <span class="gt">{{ g.task.title }}</span>
              <template v-if="g.total">
                <span class="bar" aria-hidden="true"><i :style="{ width: `${(g.done / g.total) * 100}%` }" /></span>
                <span class="steps">{{ g.done }} из {{ g.total }} {{ plural(g.total, 'шага', 'шагов', 'шагов') }}</span>
              </template>
              <span v-else class="steps">Пока нет шагов</span>
            </button>
            <IconButton :label="`Добавить шаг: ${g.task.title}`" @click="openCapture({ parent_id: g.task.id, area_id: g.task.area_id, horizon: 'day', date: day })"><Plus :size="20" /></IconButton>
          </li>
        </ul>
        <button v-if="goals.length < plan.goals.length" type="button" class="more" @click="allGoals = true">Ещё {{ plan.goals.length - goals.length }}</button>
        <RouterLink v-else to="/reviews" class="more">Все цели и итоги <ArrowRight :size="16" aria-hidden="true" /></RouterLink>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.sky { overflow: clip; border-radius: 0 0 var(--r-l) var(--r-l); transition: background-color var(--slow); --sky-ink: light-dark(#1a181e, #fdf6f0); color: var(--sky-ink); padding: env(safe-area-inset-top) var(--gutter) var(--s3); }
.dawn { background: var(--sky-dawn) linear-gradient(var(--sky-dawn), var(--sky-dawn-2)); }
.day { background: var(--sky-day) linear-gradient(var(--sky-day), var(--sky-day-2)); }
.evening { background: var(--sky-evening) linear-gradient(var(--sky-evening), var(--sky-evening-2)); }
.night { --sky-ink: #f6f2ff; --action: #f6f2ff; --on-action: #1a181e; --sun: #ffe9b8; background: var(--stars), linear-gradient(var(--sky-night), var(--sky-night-2)); background-color: var(--sky-night);
  --stars: radial-gradient(1.5px 1.5px at 12% 22%, #fffc, #0000), radial-gradient(1px 1px at 27% 9%, #fffa, #0000), radial-gradient(1.5px 1.5px at 44% 16%, #fff9, #0000), radial-gradient(1px 1px at 63% 7%, #fffc, #0000), radial-gradient(1.5px 1.5px at 78% 19%, #fffb, #0000), radial-gradient(1px 1px at 91% 33%, #fff9, #0000), radial-gradient(1px 1px at 7% 52%, #fff8, #0000); }
.top { display: flex; align-items: center; padding-top: 6px; margin-right: -10px; }
@media (max-width: 899px) { .week { margin-inline: -12px; } }
.back { min-height: var(--tap); display: inline-flex; align-items: center; padding: 0 4px; font-weight: 600; }
button.back { text-decoration: underline; text-underline-offset: 4px; }
.gear { display: grid; place-items: center; width: var(--tap); height: var(--tap); }
.seeds { margin-left: auto; }
.dayarc { width: 100%; max-width: 560px; margin: 0 auto; }
h1 { display: grid; justify-items: center; font-size: 1.5rem; font-weight: 600; }
h1 .day { background: none; font-size: 5.5rem; font-weight: 800; line-height: 0.82; letter-spacing: -0.02em; }
h1 .month { margin-top: 6px; }
.next { display: grid; justify-items: center; gap: 6px; margin-top: var(--s4); text-align: center; }
.next p { font-size: var(--text-s); font-weight: 550; }
.next-title { font: 700 2rem/1.02 var(--font-display); text-wrap: balance; overflow-wrap: anywhere; border-radius: var(--r-s); }
.next-acts { display: flex; gap: var(--s2); margin: 6px 0; }
.start { background: color-mix(in srgb, var(--sky-ink) 12%, transparent); }
.week { display: grid; grid-template-columns: 28px repeat(7, 1fr) 28px; gap: 2px; max-width: 560px; margin: var(--s3) auto 0; }
.week .step { opacity: 0.75; }
.week button { position: relative; display: grid; justify-items: center; align-content: center; height: 56px; border-radius: var(--r-m); font-size: var(--text-xs); }
.week b { font-size: 1.375rem; line-height: 1; }
.week button:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
.week [aria-current] { background: var(--sky-ink); color: light-dark(#fff, #1a181e); }
.night .week [aria-current] { color: #1a181e; }
.week .busy::after { content: ''; position: absolute; bottom: 4px; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
.week .now:not([aria-current]) { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, currentColor 45%, transparent); }

.cols { display: grid; gap: var(--s5); padding: var(--s5) var(--gutter) var(--s7); }
.head { display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin-bottom: var(--s2); }
.overdue h2 { color: var(--accent); }
.list { display: grid; align-content: start; gap: var(--s5); }
ul { position: relative; display: grid; gap: 6px; }
.row-move, .row-enter-active, .row-leave-active { transition: transform var(--slow) var(--ease), opacity var(--fast); }
.row-enter-from, .row-leave-to { opacity: 0; transform: translateX(24px); }
.row-leave-active { position: absolute; inset-inline: 0; }
.idea { display: flex; text-decoration: none; align-items: center; gap: var(--s3); padding: 14px 17px; border-radius: var(--r-m); background: var(--surface); }
.idea:hover { background: var(--surface-2); }
.idea span { flex: 1; min-width: 0; display: grid; gap: 2px; overflow-wrap: anywhere; }
.idea small { color: var(--ink-2); font-size: var(--text-s); }
.idea b { font-weight: 600; }
summary { min-height: var(--tap); display: flex; align-items: center; gap: var(--s2); cursor: pointer; font: 700 var(--title-s)/1 var(--font-display); }
summary .num { color: var(--ink-3); }
.goals li { display: flex; align-items: center; padding-right: 6px; border-radius: var(--r-m); background: var(--surface); }
.goal { flex: 1; display: grid; gap: 5px; padding: 12px 6px 12px 14px; text-align: left; }
.hz { justify-self: start; color: var(--area); font-size: var(--text-xs); font-weight: 650; }
.gt { font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.bar { height: 6px; margin-top: 3px; border-radius: 3px; background: var(--area-soft); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 3px; background: var(--area); transition: width var(--slow) var(--ease); }
.steps { color: var(--ink-2); font-size: var(--text-xs); }
.more { display: inline-flex; align-items: center; gap: 6px; min-height: var(--tap); color: var(--ink-2); font-size: var(--text-s); font-weight: 550; }

@media (min-width: 900px) {
  .gear, .find { display: none; }
  .sky { padding-bottom: var(--s4); }
  .stage { display: grid; grid-template-columns: minmax(0, 520px) minmax(0, 1fr); gap: var(--s6); align-items: center; max-width: 1120px; margin: 0 auto; }
  .next { justify-items: start; text-align: left; margin: 0; }
  .next-title { font-size: 2.75rem; text-align: left; }
  .top, .week { width: 100%; max-width: 1120px; margin-inline: auto; }
  .cols { max-width: calc(1120px + 2 * var(--gutter)); margin: 0 auto; }
}
@media (min-width: 1100px) { .cols:has(.goals) { grid-template-columns: minmax(0, 1fr) 340px; gap: var(--s6); } }
</style>
