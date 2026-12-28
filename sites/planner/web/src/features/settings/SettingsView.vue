<script setup lang="ts">
import { ref } from 'vue'
import { DEMO } from '@/core/db'
import { logout, session, testData } from '@/core/session'
import { useStore } from '@/core/store'
import { syncNow, syncState } from '@/core/sync'
import type { Area } from '@/core/types'
import { useDayHours } from '@/features/calendar/dayHours'
import { useStart, useTour } from '@/features/start'
import ExchangePanel from '@/features/exchange'
import AreaEditor from '@/features/task/AreaEditor.vue'
import { AppButton, AreaTag, ChoiceRow, usePrefs, useToast, type Theme } from '@/ui'
import DevicesPanel from './DevicesPanel.vue'
import { syncText } from './settings'

const store = useStore()
const prefs = usePrefs()
const { open: startOpen } = useStart()
const tour = useTour()
const { show } = useToast()
const { hours, save: saveHours } = useDayHours()
function setAwake(side: 'start' | 'end', e: Event) {
  const input = e.target as HTMLInputElement
  const awake = { ...hours.value.awake, [side]: input.value }
  if (input.value && awake.start < awake.end) return void saveHours({ ...hours.value, awake })
  input.value = hours.value.awake[side]
  show('День должен начинаться раньше, чем кончается')
}
const themes: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Авто' },
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
]

/** id редактируемого типа, 'new' — новый. */
const editing = ref<string | null>(null)
async function saveArea(id: string | null, area: Partial<Pick<Area, 'name' | 'color' | 'icon'>>) {
  if (id) await store.update('areas', id, area)
  else await store.create('areas', { ...area, sort: Math.max(0, ...store.areas.map((a) => a.sort)) + 1 })
  editing.value = null
}
async function removeArea(area: Area) {
  editing.value = null
  show(`Тип «${area.name}» удалён`, await store.remove('areas', area.id))
}

const busy = ref('')
async function run(name: string, job: () => Promise<unknown>, done?: string) {
  busy.value = name
  try {
    await job()
    if (done) show(done)
  } catch (e) {
    show((e as Error).message)
  } finally {
    busy.value = ''
  }
}

const unsent = ref(0)
const leave = (force: boolean) => run('logout', async () => void (unsent.value = await logout(force)))
</script>

<template>
  <div class="page">
    <h1>Настройки</h1>

    <section>
      <h2>{{ session.user?.name }}</h2>
      <p class="line">
        <span role="status">{{ syncText(syncState) }}</span>
        <AppButton v-if="!DEMO" small :disabled="syncState.status === 'syncing'" @click="syncNow()">Обновить</AppButton>
      </p>
      <RouterLink v-if="syncState.status === 'signed-out'" to="/login?again=1">Войти заново</RouterLink>
      <ul v-if="syncState.rejected.length" class="errors">
        <li v-for="r in syncState.rejected" :key="r.table + r.id">Не сохранилось на сервере. {{ r.message }}</li>
      </ul>
    </section>

    <section>
      <h2>Помощь</h2>
      <div class="buttons">
        <AppButton v-if="tour.available" @click="tour.start()">Пройти инструктаж</AppButton>
        <AppButton @click="$router.push('/help')">Как всё устроено</AppButton>
        <AppButton @click="startOpen = true">Настроить часы, типы и цель</AppButton>
      </div>
    </section>

    <section>
      <h2>Вид</h2>
      <ChoiceRow v-model="prefs.theme" :options="themes" label="Тема" segmented class="theme" />
      <div class="times">
        <label>День начинается<input :value="hours.awake.start" type="time" @change="setAwake('start', $event)" /></label>
        <label>День кончается<input :value="hours.awake.end" type="time" @change="setAwake('end', $event)" /></label>
      </div>
    </section>

    <section>
      <h2>Типы задач</h2>
      <ul class="areas">
        <li v-for="area in store.areas" :key="area.id">
          <div v-if="editing === area.id">
            <AreaEditor :area="area" @save="saveArea(area.id, $event as Partial<Area>)" @cancel="editing = null" />
            <AppButton kind="danger" small @click="removeArea(area)">Удалить тип</AppButton>
          </div>
          <button v-else type="button" class="area" :aria-label="`Изменить тип ${area.name}`" @click="editing = area.id"><AreaTag :area="area" /></button>
        </li>
      </ul>
      <AreaEditor v-if="editing === 'new'" @save="saveArea(null, $event as Partial<Area>)" @cancel="editing = null" />
      <AppButton v-else small @click="editing = 'new'">Добавить тип</AppButton>
    </section>

    <DevicesPanel v-if="!DEMO" />

    <ExchangePanel />

    <section>
      <h2>Тестовые данные</h2>
      <p class="hint">Выдуманные задачи и места, чтобы посмотреть, как всё работает. Ваши записи при стирании остаются.</p>
      <div class="buttons">
        <AppButton v-if="store.hasTestData" :disabled="!!busy" @click="run('test', () => testData('wipe'), 'Тестовые данные стёрты')">Стереть тестовые данные</AppButton>
        <AppButton v-else :disabled="!!busy" @click="run('test', () => testData('load'), 'Тестовые данные загружены')">Загрузить тестовые данные</AppButton>
      </div>
    </section>

    <section v-if="!DEMO">
      <h2>Выход</h2>
      <div class="buttons">
        <AppButton kind="danger" :disabled="!!busy" @click="leave(false)">Выйти</AppButton>
      </div>
      <div v-if="unsent" role="alert">
        <p>Не отправлено изменений: {{ unsent }}. Если выйти сейчас, они пропадут.</p>
        <AppButton kind="danger" small @click="leave(true)">Всё равно выйти</AppButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page { max-width: 640px; margin: 0 auto; padding: var(--s5) var(--s4) var(--s6); display: grid; gap: var(--s6); }
.page :deep(section) { display: grid; gap: var(--s3); justify-items: start; }
.page :deep(section > *) { max-width: 100%; }
.page :deep(.hint) { color: var(--ink-2); max-width: 52ch; }
.line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s3); }
.theme { width: min(100%, 340px); }
.times { display: flex; flex-wrap: wrap; gap: var(--s4); }
.times label { display: grid; gap: 4px; font-size: var(--text-s); color: var(--ink-2); }
.times input { min-height: var(--tap); padding: 0 12px; border: 0; border-radius: 12px; background: var(--surface-2); color: var(--ink); font-size: 1rem; }
.areas { display: flex; flex-wrap: wrap; gap: var(--s1, 4px) var(--s2); padding: 0; margin: 0; list-style: none; }
.areas li:has(form) { flex-basis: 100%; }
.area { min-height: var(--tap); display: flex; align-items: center; }
.area :deep(.tag) { padding: 8px 14px; font-size: var(--text-s); }
.buttons { display: flex; flex-wrap: wrap; gap: var(--s2); }
.errors { padding-left: 1.2em; margin: 0; }
</style>
