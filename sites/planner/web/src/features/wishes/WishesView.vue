<script setup lang="ts">
import { CalendarDays, Dices, MapPin, Plus, Sprout } from '@lucide/vue'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addDays, weekday } from '@/core/dates'
import { useStore } from '@/core/store'
import type { Task } from '@/core/types'
import { uuidv5 } from '@/core/uuid'
import { useDayHours } from '@/features/calendar/dayHours'
import { findSlot } from '@/features/calendar/logic/freeTime'
import { useFocus } from '@/features/focus/useFocus'
import { AppButton, AppSheet, AreaTag, AutoText, IconButton, fromKey, monthGenitive, relativeDay, toKey, useNow, useToast, useUi } from '@/ui'
import HabitCard from './HabitCard.vue'
import HabitSheet, { type HabitSeed } from './HabitSheet.vue'
import WishSheet from './WishSheet.vue'
import { buildHabits, createHabitOps, habitCandidates, habitOp, markDay, unhabitOp, unmarkDay, type Habit, type HabitDay, type HabitDraft } from './logic/habits'
import { firstOp, goalOps, ideaOps, planOps, queueOf, queueStart, readWishes, wishOp, wishState, type Step, type Wish } from './logic/wishes'

const store = useStore()
const { openTask } = useUi()
const toast = useToast()
const { startFocus } = useFocus()
const { hours } = useDayHours()
const now = useNow()
const today = computed(() => toKey(now.value))

const areas = computed(() => new Map(store.areas.map((a) => [a.id, a])))
const place = (id: string | null) => store.places.find((p) => p.id === id)
const area = (id: string | null) => (id ? areas.value.get(id) : undefined)
const settingId = (key: string) => uuidv5(`setting:${key}`)
const taskOf = (w: Wish) => store.get('tasks', w.task_id)

// ——— Идеи ———
const wishes = computed(() => readWishes(store.settings).map((w) => ({ ...w, task: taskOf(w), state: wishState(w, taskOf(w)) })))
const by = (state: string) => computed(() => wishes.value.filter((w) => w.state === state))
const ideas = computed(() => queueOf(wishes.value.filter((w) => w.state === 'idea')))
const planned = by('planned')
const asking = by('ask')
const closed = by('closed')
/** Когда дойдёт очередь: по одной идее в неделю. */
const firstWeek = computed(() => queueStart(wishes.value, (id) => store.get('tasks', id), today.value))
const turn = (i: number) => {
  const week = addDays(firstWeek.value, i * 7)
  if (week <= today.value) return 'на этой неделе'
  return `с ${dayMonth(week)}`
}
const dayMonth = (key: string) => `${fromKey(key).getDate()} ${monthGenitive(key)}${key.slice(0, 4) === today.value.slice(0, 4) ? '' : ` ${key.slice(0, 4)}`}`
const lastTurn = computed(() => dayMonth(addDays(firstWeek.value, ideas.value.length * 7 - 1)))
const ANSWERS = { habit: 'Стало привычкой', goal: 'Стало целью', no: 'Попробовано, хватит', been: 'Побывали' }

const text = ref('')
async function add() {
  const ops = ideaOps(text.value, wishes.value, store.areas, today.value)
  if (!ops.length && text.value.trim()) toast.show('Такая идея уже записана')
  text.value = ''
  const undo = await store.commit(ops)
  if (ops.length > 1) toast.show(`Добавлено идей: ${ops.length}`, undo)
  else if (ops.length && ideas.value.length > 1) toast.show(`Идея в очереди, дойдёте ${turn(ideas.value.length - 1)}`, undo)
}

const wishSheet = reactive<{ open: boolean; key: string | null }>({ open: false, key: null })
const current = computed(() => wishes.value.find((w) => w.key === wishSheet.key) ?? null)
const replaces = computed(() => planned.value.find((w) => w.key !== wishSheet.key)?.title ?? null)
const openWish = (w: Wish) => Object.assign(wishSheet, { open: true, key: w.key })
// Из поиска: /wishes?idea=<ключ> сразу открывает идею
const route = useRoute()
const router = useRouter()
watch(() => route.query.idea, (key) => {
  if (!key) return
  const w = wishes.value.find((x) => x.key === key)
  if (w && (w.state === 'idea' || w.state === 'planned')) openWish(w)
  const { idea: _, ...query } = route.query
  void router.replace({ query })
}, { immediate: true })
const pickRandom = () => openWish(ideas.value[Math.floor(Math.random() * ideas.value.length)]!)
function freeSlot(day: string, minutes: number) {
  const others = store.tasks.filter((t) => t.id !== current.value?.task_id)
  const minute = now.value.getHours() * 60 + now.value.getMinutes()
  // Новое приятнее пробовать не в семь утра: сначала ищем вечер, в выходные — с одиннадцати
  const nice = weekday(day) > 5 ? 11 * 60 : 18 * 60
  const from = day === today.value ? Math.max(nice, minute) : nice
  return findSlot(day, minutes, others, hours.value, { date: day, minutes: from })
    ?? findSlot(day, minutes, others, hours.value, { date: today.value, minutes: minute })
}
async function plan(step: Step, edit: { title: string; note: string }) {
  const wish = { ...current.value!, ...edit }
  wishSheet.open = false
  const undo = await store.commit(planOps(wish, step, wishes.value, (id) => store.get('tasks', id)))
  toast.show(`В календаре: ${relativeDay(step.date, today.value).toLowerCase()}${step.start_time ? `, ${step.start_time}` : ''}`, undo)
}
/** Есть свободное время прямо сейчас: шаг ставится на эту минуту и сразу идёт таймер. */
async function tryNow(step: Step, edit: { title: string; note: string }) {
  const key = current.value!.key
  await store.commit(planOps({ ...current.value!, ...edit }, step, wishes.value, (id) => store.get('tasks', id)))
  wishSheet.open = false
  const id = wishes.value.find((w) => w.key === key)?.task_id
  if (id) await startFocus(id)
}
async function putFirst(edit: { title: string; note: string }) {
  const w = { ...current.value!, ...edit }
  wishSheet.open = false
  toast.show('Теперь первая в очереди', await store.commit([firstOp(w, ideas.value)]))
}
const saveWish = (edit: { title: string; note: string }) => void store.commit([wishOp(current.value!, edit)])
async function removeWish() {
  const w = current.value!
  wishSheet.open = false
  const at = new Date().toISOString()
  const undo = await store.commit([
    { table: 'settings', id: settingId(w.key), patch: { deleted_at: at } },
    ...(w.state === 'planned' ? [{ table: 'tasks' as const, id: w.task_id!, patch: { deleted_at: at } }] : []),
  ])
  toast.show('Идея удалена', undo)
}
async function toggleStep(w: Wish) {
  const undo = await store.finishTask(w.task_id!)
  toast.show('Попробовали!', undo)
}
async function makeGoal(w: Wish) {
  const { ops, id } = goalOps(w, taskOf(w)!, today.value)
  const undo = await store.commit(ops)
  toast.show('Цель добавлена на месяц', undo)
  openTask(id)
}
async function letGo(w: Wish) {
  const undo = await store.commit([wishOp(w, { answer: 'no' })])
  toast.show('Хорошо. Теперь вы это знаете', undo)
}
const reopen = async (w: Wish) => toast.show('Идея снова в списке', await store.commit([wishOp(w, { answer: null, task_id: null, rank: null, added: today.value })]))

// ——— Привычки ———
const habits = computed(() => buildHabits(store.tasks, store.settings, today.value))
const candidates = computed(() => habitCandidates(store.tasks, store.settings))
const habitSheet = reactive<{ open: boolean; seed: HabitSeed; wish: string | null }>({ open: false, seed: { title: '' }, wish: null })
const more = ref<Habit | null>(null)

const newHabit = () => Object.assign(habitSheet, { open: true, wish: null, seed: { title: '' } })
function makeHabit(w: Wish) {
  const t = taskOf(w)!
  Object.assign(habitSheet, {
    open: true, wish: w.key,
    seed: { title: w.title, area_id: t.area_id, duration_min: t.duration_min, place_id: t.place_id, notes: w.note, is_test: w.is_test, tried: t },
  })
}
async function saveHabit(draft: HabitDraft) {
  const wish = wishes.value.find((w) => w.key === habitSheet.wish)
  habitSheet.open = false
  const undo = await store.commit([...createHabitOps(draft, today.value), ...(wish ? [wishOp(wish, { answer: 'habit' })] : [])])
  toast.show('Привычка добавлена в календарь', undo)
}
async function adopt(t: Task) {
  habitSheet.open = false
  toast.show('Теперь это привычка', await store.commit([habitOp(t.series_id ?? t.id, today.value, t.is_test)]))
}

let busy = false
async function mark(h: Habit, d: HabitDay) {
  // Второе касание, пока пишется первое, создало бы лишнюю отметку
  if (busy || d.future) return
  busy = true
  try {
    if (d.done) {
      const p = unmarkDay(h.series, d.date, today.value, store.tasks)
      toast.show('Отметка снята', 'reopen' in p ? await store.reopenTask(p.reopen) : await store.commit(p.ops))
    } else {
      const p = markDay(h, d.date, today.value)
      toast.show('Отмечено', 'finish' in p ? await store.finishTask(p.finish) : await store.commit(p.ops))
    }
  } finally {
    busy = false
  }
}
async function hideHabit(h: Habit) {
  more.value = null
  toast.show('Убрано из привычек, повтор остался', await store.commit([unhabitOp(h.series)]))
}
async function stopHabit(h: Habit) {
  more.value = null
  const undo = await store.commit([unhabitOp(h.series), { table: 'tasks', id: h.task.id, patch: { deleted_at: new Date().toISOString() } }])
  toast.show('Привычка завершена, отметки сохранены', undo)
}
function editHabit(h: Habit) {
  more.value = null
  openTask(h.task.id)
}
</script>

<template>
  <div class="page">
    <h1>Привычки и идеи</h1>

    <section v-for="w in asking" :key="w.key" class="ask">
      <h2>Ну как, понравилось?</h2>
      <p>{{ w.title }}</p>
      <div class="answers">
        <AppButton kind="primary" @click="makeHabit(w)">Сделать привычкой</AppButton>
        <AppButton @click="makeGoal(w)">Сделать целью</AppButton>
        <AppButton @click="openWish(w)">Ещё разок</AppButton>
        <AppButton kind="quiet" @click="letGo(w)">Не моё</AppButton>
      </div>
    </section>

    <div class="cols">
      <section>
        <div class="head"><h2>Привычки</h2><AppButton v-if="habits.length" small @click="newHabit"><template #icon><Plus :size="18" /></template>Привычка</AppButton></div>
        <ul v-if="habits.length">
          <li v-for="h in habits" :key="h.series"><HabitCard :habit="h" :today="today" :area="area(h.task.area_id)" @mark="mark(h, $event)" @open="openTask(h.task.id)" @more="more = h" /></li>
        </ul>
        <div v-else class="blank">
          <p>Выберите, сколько раз в неделю, и отмечайте одним касанием. Пропуски ничего не обнуляют.</p>
          <AppButton kind="primary" @click="newHabit"><template #icon><Sprout :size="18" /></template>Начать привычку</AppButton>
        </div>
      </section>

      <section>
        <div class="head"><h2>Хочу попробовать</h2><AppButton v-if="ideas.length > 1 && !planned.length" small @click="pickRandom"><template #icon><Dices :size="18" /></template>Выбрать за меня</AppButton></div>
        <div v-for="w in planned" :key="w.key" class="chosen">
          <span class="when"><CalendarDays :size="16" aria-hidden="true" />{{ relativeDay(w.task!.date!, today) }}<template v-if="w.task!.start_time">, {{ w.task!.start_time.slice(0, 5) }}</template></span>
          <b>{{ w.title }}</b>
          <span v-if="w.task!.title !== w.title">Первый шаг: {{ w.task!.title }}</span>
          <RouterLink v-if="place(w.place_id)" :to="{ path: '/map', query: { place: w.place_id } }" class="place"><MapPin :size="16" aria-hidden="true" />{{ place(w.place_id)!.name }}</RouterLink>
          <div class="answers"><AppButton kind="primary" @click="toggleStep(w)">Попробовано</AppButton><AppButton @click="openWish(w)">Другой день</AppButton></div>
        </div>
        <form class="new" @submit.prevent="add">
          <AutoText v-model="text" single-line label="Новая идея" placeholder="Идея или список идей" @enter="add" />
          <IconButton label="Добавить идею" class="plus" :disabled="!text.trim()" @click="add"><Plus :size="22" /></IconButton>
        </form>
        <ul v-if="ideas.length" class="ideas">
          <li v-for="(w, i) in ideas" :key="w.key">
            <button type="button" @click="openWish(w)"><span>{{ w.title }}<small>{{ turn(i) }}<template v-if="place(w.place_id)"><MapPin :size="14" aria-hidden="true" />{{ place(w.place_id)!.name }}</template></small></span><AreaTag v-if="area(w.area_id)" :area="area(w.area_id)!" icon-only /></button>
          </li>
        </ul>
        <p v-if="ideas.length > 2" class="hint">По одной в неделю дойдёте до всех к {{ lastTurn }}. Не хочется ждать? Откройте идею и поставьте её первой.</p>
        <p v-if="!ideas.length && !planned.length" class="hint">Сюда можно складывать всё, что стало интересно. Без даты и без обязательств.</p>
        <details v-if="closed.length">
          <summary>Уже попробовано <span class="num">{{ closed.length }}</span></summary>
          <ul class="closed">
            <li v-for="w in closed" :key="w.key"><span><b>{{ w.title }}</b>{{ ANSWERS[w.answer!] }}</span><AppButton kind="quiet" small @click="reopen(w)">Вернуть</AppButton></li>
          </ul>
        </details>
      </section>
    </div>

    <WishSheet :place="place(current?.place_id ?? null)" :open="wishSheet.open && !!current" :wish="current" :task="current?.state === 'planned' ? current.task : undefined" :today="today" :replaces="replaces" :slot="freeSlot"
      @close="wishSheet.open = false" @plan="plan" :can-first="current?.state === 'idea' && ideas[0]?.key !== current.key" @now="tryNow" @first="putFirst" @save="saveWish" @remove="removeWish" />
    <HabitSheet :open="habitSheet.open" :seed="habitSheet.seed" :areas="store.areas" :candidates="candidates" @close="habitSheet.open = false" @save="saveHabit" @adopt="adopt" />
    <AppSheet :open="!!more" label="Привычка" :side="false" @close="more = null">
      <template #header><h2>{{ more?.task.title }}</h2></template>
      <div v-if="more" class="menu">
        <AppButton @click="editHabit(more)">Изменить дни, время и место</AppButton>
        <AppButton @click="hideHabit(more)">Убрать из привычек, оставить повтор</AppButton>
        <AppButton kind="danger" @click="stopHabit(more)">Завершить привычку</AppButton>
      </div>
    </AppSheet>
  </div>
</template>

<style scoped>
.page { display: grid; gap: var(--s5); max-width: calc(1120px + 2 * var(--gutter)); margin: 0 auto; padding: calc(var(--s5) + env(safe-area-inset-top)) var(--gutter) var(--s7); }
.cols { display: grid; gap: var(--s6); }
section { display: grid; align-content: start; gap: var(--s3); }
.head { display: flex; align-items: center; justify-content: space-between; min-height: var(--tap); }
ul { display: grid; gap: var(--s2); }
.blank { display: grid; justify-items: start; gap: var(--s3); padding: var(--s4); border-radius: var(--r-l); background: var(--surface); }
.blank p, .hint { color: var(--ink-2); }
.ask, .chosen { padding: var(--s4); border-radius: var(--r-l); background: var(--accent-soft); }
.ask p { font-weight: 600; overflow-wrap: anywhere; }
.chosen { display: grid; gap: 6px; background: var(--surface); box-shadow: inset 0 0 0 2px var(--ink); overflow-wrap: anywhere; }
.chosen b { font: 700 1.625rem/1.05 var(--font-display); }
.chosen > span { color: var(--ink-2); font-size: var(--text-s); }
.place { display: flex; align-items: center; gap: 6px; min-height: var(--tap); font-size: var(--text-s); }
.ideas small { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; color: var(--ink-2); font-size: var(--text-xs); }
.when { display: flex; align-items: center; gap: 6px; }
.answers { display: flex; flex-wrap: wrap; gap: var(--s2); margin-top: var(--s1); }
.new { display: flex; align-items: center; gap: var(--s1); padding-right: 4px; border-radius: var(--r-m); background: var(--surface); }
.new :deep(.text) { min-height: 52px; padding-top: 14px; background: none; }
.plus:disabled { opacity: 0.35; }
.ideas { gap: 2px; border-radius: var(--r-m); overflow: hidden; }
.ideas button { display: flex; align-items: center; gap: var(--s3); width: 100%; min-height: 52px; padding: 10px 14px; background: var(--surface); text-align: left; }
.ideas button > span:first-child { flex: 1; overflow-wrap: anywhere; }
.ideas button:hover { background: var(--surface-2); }
.ideas button:focus-visible { outline-offset: -3px; }
summary { min-height: var(--tap); display: flex; align-items: center; gap: var(--s2); cursor: pointer; font-weight: 600; color: var(--ink-2); }
.closed li { display: flex; align-items: center; justify-content: space-between; gap: var(--s2); }
.closed li > span { display: grid; color: var(--ink-2); font-size: var(--text-s); overflow-wrap: anywhere; }
.closed b { color: var(--ink); font-weight: 550; font-size: var(--text-m); }
.menu { display: grid; gap: var(--s2); padding-top: var(--s2); }
@media (min-width: 1000px) { .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
</style>
