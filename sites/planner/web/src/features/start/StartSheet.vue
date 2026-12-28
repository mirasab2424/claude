<script setup lang="ts">
import { Check, Plus } from '@lucide/vue'
import { computed, nextTick, reactive, ref } from 'vue'
import { useStore } from '@/core/store'
import { useDayHours } from '@/features/calendar/dayHours'
import { AppButton, AppSheet, areaIcon, areaVars, AutoText, ChoiceRow, IconButton, toKey, useNow, useToast } from '@/ui'
import { areaOps, formFromHours, goalOps, goalPeriodLabel, goalStart, hoursError, hoursFromForm, type GoalForm, type GoalHorizon, type WorkDays } from './logic'
import { useStart } from './useStart'

/** Знакомство: три коротких шага. Каждый сохраняется сразу, любой можно пропустить. */
const emit = defineEmits<{ close: [skipped: boolean] }>()
const store = useStore()
const toast = useToast()
const now = useNow()
const today = computed(() => toKey(now.value))
const { wipe, wiping } = useStart()

const STEPS = ['Когда вы заняты?', 'Чем хотите заниматься?', 'К чему идёте?']
const step = ref(0)
const heading = ref<HTMLElement>()
async function next() {
  step.value++
  await nextTick()
  heading.value?.focus()
}

/* 1. Часы */
const { hours, isSet, save } = useDayHours()
const form = reactive(formFromHours(hours.value, isSet.value))
const custom = form.days === 'own'
const dayOptions: { value: WorkDays; label: string }[] = [
  { value: 5, label: 'Пн–Пт' }, { value: 6, label: 'Пн–Сб' }, { value: 0, label: 'Не работаю' },
  ...(custom ? [{ value: 'own' as const, label: 'Как сейчас' }] : []),
]
const hoursProblem = computed(() => hoursError(form))
function setEnd(e: Event) {
  const value = (e.target as HTMLInputElement).value
  // Суббота повторяет будни, пока её не поменяли отдельно
  if (form.saturdayEnd === form.end) form.saturdayEnd = value
  form.end = value
}

/* 2. Типы */
const off = reactive(new Set<string>())
const added = ref<string[]>([])
const newArea = ref('')
const toggleArea = (id: string) => { if (!off.delete(id)) off.add(id) }
function addArea() {
  const name = newArea.value.trim().slice(0, 40)
  if (!name) return
  const same = (s: string) => s.toLowerCase() === name.toLowerCase()
  const known = store.areas.find((a) => same(a.name))
  if (known) off.delete(known.id)
  else if (!added.value.some(same)) added.value.push(name)
  newArea.value = ''
}

/* 3. Цель */
const goal = reactive<GoalForm>({ title: '', horizon: 'month', area_id: null, step: '' })
const horizons: { value: GoalHorizon; label: string }[] = [{ value: 'week', label: 'На неделю' }, { value: 'month', label: 'На месяц' }, { value: 'year', label: 'На год' }]
const ENDING = { week: 'эта неделя почти закончилась', month: 'этот месяц почти закончился', year: 'этот год почти закончился' }
const period = computed(() => {
  const start = goalStart(goal.horizon, today.value)
  const label = goalPeriodLabel(goal.horizon, start)
  return start > today.value ? `${label}: ${ENDING[goal.horizon]}` : label
})
const areaOptions = computed(() => store.areas.map((a) => ({ value: a.id as string | null, label: a.name, icon: a.icon, color: a.color })))
const clean = ref(true)
const hadTests = store.hasTestData

const busy = ref(false)
async function submit() {
  if (busy.value) return
  if (step.value === 0) {
    if (hoursProblem.value) return
    await save(hoursFromForm(form, hours.value))
    return next()
  }
  if (step.value === 1) {
    addArea()
    await store.commit(areaOps(store.areas, off, added.value))
    off.clear()
    added.value = []
    return next()
  }
  busy.value = true
  await store.commit(goalOps(goal, today.value, Math.max(0, ...store.tasks.map((t) => t.sort))))
  const wiped = hadTests && clean.value ? await wipe() : true
  busy.value = false
  emit('close', false)
  if (wiped) toast.show(goal.title.trim() || goal.step.trim() ? 'Готово, начало положено' : 'Готово. Дела добавляет кнопка с плюсом')
}
</script>

<template>
  <AppSheet open :side="false" label="Настройка перед началом" @close="emit('close', true)">
    <template #header><p class="count">Шаг {{ step + 1 }} из {{ STEPS.length }}</p></template>
    <form id="start-form" class="start" @submit.prevent="submit">
      <h2 ref="heading" tabindex="-1">{{ STEPS[step] }}</h2>

      <template v-if="step === 0">
        <p class="why">Чтобы план не обещал больше, чем помещается в день.</p>
        <ChoiceRow v-model="form.days" :options="dayOptions" label="Рабочие дни" segmented />
        <div v-if="form.days === 5 || form.days === 6" class="times">
          <label>Работа с<input v-model="form.start" type="time" required /></label>
          <label>до<input :value="form.end" type="time" required @input="setEnd" /></label>
          <label v-if="form.days === 6">в субботу до<input v-model="form.saturdayEnd" type="time" required /></label>
        </div>
        <div class="times">
          <label>Встаю в<input v-model="form.wake" type="time" required /></label>
          <label>Ложусь в<input v-model="form.sleep" type="time" required /></label>
        </div>
        <p v-if="hoursProblem" class="error" role="alert">{{ hoursProblem }}</p>
      </template>

      <template v-else-if="step === 1">
        <p class="why">Это типы задач, у каждого свой цвет. Нажмите на лишние, чтобы убрать.</p>
        <div class="chips" role="group" aria-label="Типы задач">
          <button v-for="a in store.areas" :key="a.id" type="button" class="chip" :style="areaVars(a.color)" :aria-pressed="!off.has(a.id)" @click="toggleArea(a.id)">
            <component :is="off.has(a.id) ? Plus : areaIcon(a.icon)" :size="18" aria-hidden="true" />{{ a.name }}
          </button>
          <button v-for="name in added" :key="name" type="button" class="chip mine" aria-pressed="true" @click="added = added.filter((n) => n !== name)"><Check :size="18" aria-hidden="true" />{{ name }}</button>
        </div>
        <div class="own">
          <input v-model="newArea" maxlength="40" aria-label="Свой тип" placeholder="Свой тип, например «Музыка»" @keydown.enter.prevent="addArea" />
          <IconButton v-if="newArea.trim()" label="Добавить тип" @click="addArea"><Plus :size="22" /></IconButton>
        </div>
      </template>

      <template v-else>
        <p class="why">Одной цели хватит. Дела на каждый день будут шагами к ней.</p>
        <AutoText v-model="goal.title" label="Цель" placeholder="Например, пробежать 10 км" single-line />
        <template v-if="goal.title.trim()">
          <div>
            <ChoiceRow v-model="goal.horizon" :options="horizons" label="Срок цели" segmented />
            <p class="period">{{ period }}</p>
          </div>
          <ChoiceRow v-model="goal.area_id" :options="areaOptions" label="Тип цели" />
        </template>
        <label class="field">Первый шаг на сегодня<AutoText v-model="goal.step" label="Первый шаг на сегодня" placeholder="Например, найти кроссовки" single-line /></label>
        <label v-if="hadTests" class="clean"><input v-model="clean" type="checkbox" /><span>Убрать примеры с пометкой «Тест»<small>Вернуть их можно в настройках</small></span></label>
      </template>
    </form>
    <template #footer>
      <div class="foot">
        <AppButton v-if="step < 2" kind="quiet" @click="next">Пропустить шаг</AppButton>
        <AppButton type="submit" form="start-form" kind="primary" :disabled="busy || wiping || (step === 0 && !!hoursProblem)">{{ step < 2 ? 'Дальше' : 'Начать' }}</AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.count { color: var(--ink-2); font-size: var(--text-s); }
.start { display: grid; gap: var(--s4); min-height: 300px; align-content: start; }
h2 { font-size: var(--title-m); outline: none; }
.why { margin-top: calc(-1 * var(--s2)); color: var(--ink-2); }
.times { display: flex; flex-wrap: wrap; gap: var(--s3); }
.times label { flex: 1 1 120px; display: grid; gap: 4px; color: var(--ink-2); font-size: var(--text-s); }
input:not([type='checkbox']) { width: 100%; min-width: 0; min-height: 48px; padding: 0 12px; border: 0; border-radius: 12px; background: var(--surface-2); color: var(--ink); font-size: 1rem; }
.chips { display: flex; flex-wrap: wrap; gap: var(--s2); }
.chip { display: inline-flex; align-items: center; gap: var(--s2); min-height: var(--tap); padding: 0 14px; border-radius: var(--r-m); background: var(--area-soft); color: var(--area); font-weight: 550; }
.chip[aria-pressed='false'] { background: none; color: var(--ink-3); box-shadow: inset 0 0 0 1.5px var(--line); }
.mine { background: var(--action); color: var(--on-action); }
.own { display: flex; align-items: center; gap: var(--s1); }
.period { margin-top: var(--s2); color: var(--ink-2); font-size: var(--text-s); }
.period::first-letter { text-transform: uppercase; }
.field { display: grid; gap: 6px; font-weight: 550; font-size: var(--text-s); }
.clean { display: flex; align-items: center; gap: var(--s3); min-height: var(--tap); }
.clean input { width: 22px; height: 22px; accent-color: var(--action); }
small { display: block; color: var(--ink-2); font-size: var(--text-xs); }
.error { color: var(--accent); }
.foot { display: flex; justify-content: flex-end; gap: var(--s2); }
</style>
