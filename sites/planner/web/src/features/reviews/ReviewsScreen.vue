<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { areaVars, ChoiceRow, EmptyState, IconButton, RatingPicker } from '@/ui'
import CloseCard from './CloseCard.vue'
import YearStory from './YearStory.vue'
import MeterRow from './MeterRow.vue'
import { closePlan, duePeriods, leftovers, type ClosePlan, type Leftover } from './logic/close'
import { conclusions, enoughData, LIMITS } from './logic/conclusions'
import { inPeriod, localDay, nextPeriod, periodLabel, periodOf, prevPeriod, type Period } from './logic/period'
import { periodStats, type Share } from './logic/stats'
import type { HabitStats } from './logic/habits'
import { count, minutes } from './logic/text'
import { yearStory } from './logic/year'
import type { Horizon, ReviewData, ReviewLike } from './logic/types'

const props = defineProps<{ data: ReviewData; now: Date }>()
const emit = defineEmits<{
  close: [plan: ClosePlan, label: string]
  update: [review: ReviewLike, patch: { rating: number | null }]
  openTask: [id: string]
}>()

const TABS: { value: Horizon; label: string }[] = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
]

const today = computed(() => localDay(props.now))
const due = computed(() => duePeriods(props.data, props.now))
const period = ref<Period>(due.value[0] ?? periodOf('day', today.value))
const isCurrent = computed(() => inPeriod(today.value, period.value))

const stats = computed(() => periodStats(props.data, period.value, today.value))
const previous = computed(() => periodStats(props.data, prevPeriod(period.value), today.value))
const areas = computed(() => props.data.areas.filter((a) => !a.deleted_at))
const found = computed(() => conclusions(stats.value, previous.value, areas.value))

/** Что закроется по кнопке. Сегодняшний день можно закрыть и раньше вечера. */
const closing = computed<Period[]>(() => {
  const same = (p: Period) => p.kind === period.value.kind && p.start === period.value.start
  if (due.value.some(same)) return due.value
  return period.value.kind === 'day' && isCurrent.value && !stats.value.closed && stats.value.planned.length + stats.value.done.length
    ? [period.value]
    : []
})
const rest = computed(() => leftovers(props.data, closing.value, today.value))

function pickKind(kind: Horizon) {
  period.value = due.value.find((p) => p.kind === kind) ?? periodOf(kind, isCurrent.value ? today.value : period.value.end)
}

function submit(items: Leftover[], extra: { rating: number | null; note: string }, label: string) {
  emit('close', closePlan(closing.value, items, props.now, extra), label)
}

// Пара дел — ещё не история года: до порога показываем обычные итоги.
const story = computed(() => (period.value.kind === 'year' && stats.value.done.length >= LIMITS.judged ? yearStory(props.data, stats.value) : null))
// За день показываем только цели, которые сегодня сдвинулись: остальные видны в неделе и дальше.
const goals = computed(() => stats.value.goals.filter((g) => {
  if (story.value && g.goal.status === 'done') return false // уже в «Чего вы добились»
  return period.value.kind !== 'day' || g.doneInPeriod > 0
}))

const showAllComments = ref(false)
type Breakdown = 'area' | 'importance'
const BREAKDOWNS: { value: Breakdown; label: string }[] = [
  { value: 'area', label: 'Типы' },
  { value: 'importance', label: 'Важность' },
]
const breakdown = ref<Breakdown | undefined>('area')
// Цвет в интерфейсе означает только тип задачи, поэтому у важности полосы нейтральные.
const colorOf = (areaId: string | null) => areaVars(areas.value.find((a) => a.id === areaId)?.color)
watch(period, () => (showAllComments.value = false))
const shares = computed(() => (breakdown.value === 'area' ? stats.value.byArea : stats.value.byImportance))
// Оценка без текста идёт в выводы, но читать в ней нечего.
const written = computed(() => stats.value.comments.filter((c) => c.comment.body.trim()))
const comments = computed(() => (showAllComments.value ? written.value : written.value.slice(0, 3)))

const headline = computed(() => {
  const s = stats.value
  if (!s.planned.length) return s.done.length ? count(s.done.length, 'дело сделано', 'дела сделано', 'дел сделано') : null
  return `${s.plannedDone.length} из ${s.planned.length}`
})
const details = computed(() => {
  const s = stats.value
  if (!s.planned.length) return 'без плана'
  const extra = s.extra.length
  const ahead = s.planned.length - s.due.length
  return [
    'сделано по плану',
    s.moved.length ? `перенесено ${s.moved.length}` : '',
    s.skipped.length ? `пропущено ${s.skipped.length}` : '',
    ahead ? `впереди ${ahead}` : '',
    extra ? `сверх плана ${extra}` : '',
  ].filter(Boolean).join(', ')
})
const timeLine = computed(() => {
  const { time: t, focus } = stats.value
  return [
    focus.min >= 1 ? `Записано времени: ${minutes(Math.round(focus.min))}.` : '',
    t.tasks.length ? `Где есть и план, и замер (${count(t.tasks.length, 'дело', 'дела', 'дел')}): план ${minutes(t.planMin)}, на деле ${minutes(t.factMin)}.` : '',
  ].filter(Boolean).join(' ')
})
const matchLine = computed(() => {
  const m = stats.value.match
  return m.planned ? `Из принятого плана дня сделано в свой день: ${m.done} из ${m.planned}.` : null
})
// За неделю — против цели; дольше — сколько раз и сколько недель с целью. Пропуски не показываем.
const habitValue = (h: HabitStats) =>
  period.value.kind === 'week'
    ? `${h.count} из ${h.goal}`
    : `${count(h.count, 'раз', 'раза', 'раз')}${h.weeksReached ? `, ${count(h.weeksReached, 'неделя', 'недели', 'недель')} с целью` : ''}`
// Полоса — сделанное против запланированного; без плана полосы нет, только число.
const shareValue = (s: Share) => {
  const main = s.planned ? `${s.plannedDone} из ${s.planned}` : String(s.done)
  return s.spentMin >= 1 ? `${main} · ${minutes(Math.round(s.spentMin))}` : main
}
</script>

<template>
  <section class="reviews">
    <header>
      <ChoiceRow :model-value="period.kind" :options="TABS" label="Период итогов" segmented @update:model-value="pickKind($event!)" />
      <div class="switcher">
        <IconButton label="Предыдущий период" @click="period = prevPeriod(period)"><ChevronLeft /></IconButton>
        <h1>{{ periodLabel(period) }}</h1>
        <IconButton label="Следующий период" :disabled="isCurrent" @click="period = nextPeriod(period)"><ChevronRight /></IconButton>
      </div>
    </header>

    <CloseCard
      v-if="closing.length"
      :key="closing.map((p) => p.kind + p.start).join()"
      :periods="closing"
      :items="rest"
      :today="today"
      @submit="submit"
      @open-task="emit('openTask', $event)"
    />

    <div v-if="stats.closed" class="block closed">
      <p>Закрыто. Как прошло?</p>
      <RatingPicker :model-value="stats.closed.rating" @update:model-value="emit('update', stats.closed!, { rating: $event ?? null })" />
      <p v-if="stats.closed.note" class="note">{{ stats.closed.note }}</p>
    </div>

    <YearStory
      v-if="story" :story="story" :areas="areas" :minutes="stats.focus.min" :today="today"
      @open-task="emit('openTask', $event)" @open-month="period = periodOf('month', $event)"
    />

    <div v-if="headline" class="block">
      <h2 v-if="story">План и результат: {{ headline }}</h2>
      <p v-else class="hero num">{{ headline }}</p>
      <p class="muted">{{ details }}</p>
      <p v-if="timeLine" class="muted">{{ timeLine }}</p>
      <p v-if="matchLine" class="muted">{{ matchLine }}</p>
    </div>
    <EmptyState v-else title="Здесь пока пусто" text="Итоги считаются сами. Отметьте на «Сегодня» первое сделанное дело, и здесь появятся цифры." />

    <div v-if="found.length" class="block">
      <h2>Выводы</h2>
      <ul class="plain">
        <li v-for="c in found" :key="c.id" class="conclusion">
          <p>{{ c.fact }}</p>
          <p v-if="c.advice" class="muted">{{ c.advice }}</p>
          <button v-if="c.taskId" type="button" class="link" @click="emit('openTask', c.taskId)">Открыть</button>
        </li>
      </ul>
    </div>
    <p v-else-if="headline && period.kind !== 'day' && !enoughData(stats)" class="muted hint">
      Для выводов мало данных: нужно хотя бы {{ LIMITS.judged }} завершённых по сроку дел, сейчас {{ stats.due.length }}.
    </p>

    <div v-if="goals.length" class="block">
      <h2>Цели</h2>
      <MeterRow
        v-for="g in goals"
        :key="g.goal.id"
        :label="g.goal.title"
        :value="g.goal.status === 'done' ? 'выполнена' : g.stepsTotal ? `${g.stepsDone} из ${count(g.stepsTotal, 'шага', 'шагов', 'шагов')}` : 'шагов пока нет'"
        :part="g.percent === null ? null : g.percent / 100"
        :style="colorOf(g.goal.area_id)"
        clickable
        @open="emit('openTask', g.goal.id)"
      />
    </div>

    <div v-if="period.kind !== 'day' && stats.habits.length" class="block">
      <h2>Привычки</h2>
      <MeterRow
        v-for="h in stats.habits"
        :key="h.series"
        :label="h.task.title"
        :value="habitValue(h)"
        :part="period.kind === 'week' ? Math.min(1, h.count / h.goal) : null"
        :style="colorOf(h.task.area_id)"
        clickable
        @open="emit('openTask', h.task.id)"
      />
    </div>

    <div v-if="stats.tried.length" class="block">
      <h2>Попробовали новое</h2>
      <ul class="plain">
        <li v-for="t in stats.tried" :key="t.key">
          <component :is="t.taskId ? 'button' : 'div'" class="comment" @click="t.taskId && emit('openTask', t.taskId)">
            <span>{{ t.title }}</span>
            <span class="muted">{{ t.outcome }}<template v-if="t.rating"> · {{ t.rating }} из 5</template></span>
          </component>
        </li>
      </ul>
    </div>

    <div v-if="shares.length && stats.due.length + stats.done.length >= LIMITS.group" class="block">
      <div class="row">
        <h2>Баланс</h2>
        <ChoiceRow v-model="breakdown" :options="BREAKDOWNS" label="Разбивка" segmented class="breakdown" />
      </div>
      <MeterRow
        v-for="s in shares"
        :key="s.key ?? 'none'"
        :label="s.label"
        :value="shareValue(s)"
        :part="s.planned ? s.plannedDone / s.planned : null"
        :style="colorOf(s.key)"
      />
    </div>

    <div v-if="written.length && !story?.moments.length" class="block">
      <h2>Что вы писали</h2>
      <ul class="plain">
        <li v-for="{ comment, task } in comments" :key="comment.id">
          <button type="button" class="comment" @click="emit('openTask', task.id)">
            <span class="muted">{{ task.title }}<template v-if="comment.rating"> · {{ comment.rating }} из 5</template></span>
            <span>{{ comment.body }}</span>
          </button>
        </li>
      </ul>
      <button v-if="written.length > comments.length" type="button" class="link" @click="showAllComments = true">
        Показать все ({{ written.length }})
      </button>
    </div>
  </section>
</template>

<style scoped>
.reviews { max-width: 720px; margin: 0 auto; padding: var(--s4) var(--gutter) var(--s6); display: grid; gap: var(--s4); }
.switcher, .row { display: flex; align-items: center; justify-content: space-between; gap: var(--s3); }
.switcher { margin-top: var(--s3); }
h1 { font-size: var(--title-m); text-align: center; }
@media (max-width: 480px) { h1 { font-size: 1.75rem; } .switcher { gap: 0; } }
h1::first-letter { text-transform: uppercase; }
.block { padding: var(--s4); border-radius: var(--r-l); background: var(--surface); display: grid; gap: var(--s3); }
.breakdown { width: 200px; }
.hero { font-weight: 700; font-size: var(--title-l); line-height: 1; }
.muted { color: var(--ink-2); font-size: var(--text-s); }
.hint { padding: 0 var(--s4); }
.note { overflow-wrap: anywhere; }
.plain { display: grid; gap: var(--s3); }
.conclusion { display: grid; gap: 2px; justify-items: start; }
.conclusion + .conclusion { padding-top: var(--s3); border-top: 1px solid var(--line); }
.conclusion p:first-child { font-weight: 550; overflow-wrap: anywhere; }
.link { min-height: var(--tap); justify-self: start; font-weight: 600; font-size: var(--text-s); text-decoration: underline; text-underline-offset: 3px; }
.comment { display: grid; gap: 2px; width: 100%; min-height: var(--tap); text-align: left; overflow-wrap: anywhere; }
</style>
