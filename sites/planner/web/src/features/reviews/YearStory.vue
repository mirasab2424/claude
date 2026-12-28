<script setup lang="ts">
import { computed, ref } from 'vue'
import { areaVars, plural } from '@/ui'
import { formatDay, monthName } from './logic/period'
import type { YearStory } from './logic/year'
import type { AreaLike, Day } from './logic/types'

const props = defineProps<{ story: YearStory; areas: AreaLike[]; minutes: number; today: Day }>()
const emit = defineEmits<{ openTask: [id: string]; openMonth: [start: Day] }>()

const numbers = computed(() => {
  const s = props.story
  const hours = Math.round(props.minutes / 60)
  return [
    { value: s.done, label: plural(s.done, 'дело', 'дела', 'дел') },
    { value: s.activeDays, label: plural(s.activeDays, 'день с делами', 'дня с делами', 'дней с делами') },
    { value: hours, label: plural(hours, 'час по таймеру', 'часа по таймеру', 'часов по таймеру') },
    { value: s.newPlaces.length, label: plural(s.newPlaces.length, 'новое место', 'новых места', 'новых мест') },
  ].filter((n) => n.value).map((n) => ({ ...n, value: n.value.toLocaleString('ru-RU') }))
})
const areaOf = (id: string | null) => props.areas.find((a) => a.id === id)
const legend = computed(() => props.story.areas.map((id) => ({ id, name: areaOf(id)?.name ?? 'Без типа' })))

const PLACES = 8
const allPlaces = ref(false)
const places = computed(() => (allPlaces.value ? props.story.newPlaces : props.story.newPlaces.slice(0, PLACES)))
</script>

<template>
  <div class="block">
    <dl class="numbers">
      <div v-for="n in numbers" :key="n.label"><dt>{{ n.label }}</dt><dd class="num">{{ n.value }}</dd></div>
    </dl>
    <div class="months">
      <button
        v-for="m in story.months" :key="m.start" type="button" class="month" :disabled="m.start > today"
        :aria-label="`${monthName(m.start)}: ${m.activeDays} ${plural(m.activeDays, 'день', 'дня', 'дней')} с делами. Открыть итоги месяца`"
        @click="emit('openMonth', m.start)"
      >
        <span class="name">{{ monthName(m.start).slice(0, 3) }}</span>
        <span
          v-for="d in m.days" :key="d.date" class="day" :class="{ on: d.count, ahead: d.date > today }"
          :style="d.count ? areaVars(areaOf(d.area)?.color) : undefined"
          :title="d.count ? `${formatDay(d.date)}: ${d.count} ${plural(d.count, 'дело', 'дела', 'дел')}` : undefined"
        />
      </button>
    </div>
    <ul class="legend" aria-label="Цвет дня: чего было больше всего">
      <li v-for="a in legend" :key="a.id ?? 'none'" :style="areaVars(areaOf(a.id)?.color)"><i />{{ a.name }}</li>
    </ul>
    <p class="muted">Цвет показывает, чего в этот день было больше всего. Нажмите на месяц, чтобы открыть его.</p>
  </div>

  <div v-if="story.goalsDone.length" class="block">
    <h2>Чего вы добились</h2>
    <ul class="list">
      <li v-for="g in story.goalsDone" :key="g.id" :style="areaVars(areaOf(g.area_id)?.color)">
        <button type="button" class="goal" @click="emit('openTask', g.id)">
          <i /><span>{{ g.title }}</span><span class="muted">{{ g.horizon === 'year' ? 'цель года' : monthName(g.done_at!.slice(0, 10)) }}</span>
        </button>
      </li>
    </ul>
  </div>

  <div v-if="story.moments.length" class="block">
    <h2>Лучшие моменты</h2>
    <ul class="list">
      <li v-for="m in story.moments" :key="m.comment.id">
        <button type="button" class="moment" @click="emit('openTask', m.task.id)">
          <span class="quote">{{ m.comment.body }}</span>
          <span class="muted">{{ m.task.title }}, {{ formatDay(m.day) }}</span>
        </button>
      </li>
    </ul>
  </div>

  <div v-if="story.newPlaces.length" class="block">
    <h2>Новые места</h2>
    <p class="places">{{ places.map((p) => p.name).join(', ') }}</p>
    <button v-if="places.length < story.newPlaces.length" type="button" class="link" @click="allPlaces = true">
      Показать все ({{ story.newPlaces.length }})
    </button>
  </div>

  <div v-if="story.notes.length" class="block">
    <h2>Ваши слова о месяцах</h2>
    <ul class="list">
      <li v-for="n in story.notes" :key="n.start" class="moment">
        <span class="muted">{{ monthName(n.start) }}</span><span>{{ n.note }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.block { padding: var(--s4); border-radius: var(--r-l); background: var(--surface); display: grid; gap: var(--s3); }
.muted { color: var(--ink-2); font-size: var(--text-s); }
.numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--s3); margin: 0; }
.numbers div { display: flex; flex-direction: column-reverse; justify-content: flex-end; }
dt { color: var(--ink-2); font-size: var(--text-s); }
dd { margin: 0; font-weight: 700; font-size: var(--title-l); line-height: 1; }
.months { display: grid; }
.month { display: grid; grid-template-columns: 34px repeat(31, 1fr); gap: 2px; align-items: center; min-height: 28px; text-align: left; border-radius: 6px; }
.month:hover:enabled { background: var(--surface-2); }
.month:disabled { opacity: 1; }
.name { font-size: var(--text-xs); color: var(--ink-2); }
.day { height: 16px; border-radius: 2px; background: var(--surface-2); }
.day.on { background: var(--area); }
.day.ahead { background: none; box-shadow: inset 0 0 0 1px var(--surface-2); }
.legend { display: flex; flex-wrap: wrap; gap: 4px var(--s3); font-size: var(--text-s); }
.legend li { display: flex; align-items: center; gap: 6px; }
i { flex: none; width: 10px; height: 10px; border-radius: 3px; background: var(--area); }
.list { display: grid; gap: var(--s3); }
.goal { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--s2); width: 100%; min-height: var(--tap); text-align: left; font-weight: 550; overflow-wrap: anywhere; }
.goal .muted { font-weight: 400; }
.moment { display: grid; gap: 2px; width: 100%; min-height: var(--tap); text-align: left; overflow-wrap: anywhere; }
.quote { font-size: var(--text-l); }
.places { overflow-wrap: anywhere; }
.link { min-height: var(--tap); justify-self: start; font-weight: 600; font-size: var(--text-s); text-decoration: underline; text-underline-offset: 3px; }
</style>
