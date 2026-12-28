<script setup lang="ts">
import { computed, reactive, ref, shallowRef } from 'vue'
import { localDay, today } from '@/core/dates'
import { DEMO } from '@/core/db'
import { useStore } from '@/core/store'
import { syncNow } from '@/core/sync'
import { AppButton, AppSheet, plural, useToast } from '@/ui'
import { LAST_BACKUP, backupAge, makeBackup, planRestore, type RestorePlan } from './backup'
import { MAX_FILE, saveFile } from './files'
import { readIcs, type IcsFile } from './fromIcs'
import ImportSheet from './ImportSheet.vue'
import RestoreSheet from './RestoreSheet.vue'
import { exportable, toIcs } from './toIcs'
import { icsFromZip, isZip } from './zip'

const store = useStore()
const { show } = useToast()
const input = ref<HTMLInputElement>()
const calendar = shallowRef<IcsFile | null>(null)
const backup = shallowRef<RestorePlan | null>(null)
const busy = ref(false)

/** Файл может быть любым из двух: что это, понимаем по содержимому. */
async function open(e: Event) {
  const field = e.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  if (file.size > MAX_FILE) return show('Файл больше 30 МБ, такой мы не откроем')
  busy.value = true
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const text = isZip(bytes) ? (await icsFromZip(bytes)).join('\n') : new TextDecoder().decode(bytes)
    // Сначала забираем свежее с сервера, чтобы сравнивать с тем, что есть на всех устройствах.
    if (!DEMO) await syncNow()
    if (text.trimStart().startsWith('{')) backup.value = planRestore(text)
    else calendar.value = readIcs(text, today())
  } catch (err) {
    show((err as Error).message)
  } finally {
    busy.value = false
  }
}

const exporting = ref(false)
const options = reactive({ done: false, notes: false, test: DEMO })
const list = computed(() => exportable(store.tasks, options))
const openCount = computed(() => `${list.value.length} ${plural(list.value.length, 'задача', 'задачи', 'задач')}`)
function saveCalendar() {
  saveFile(`plan-${localDay()}.ics`, 'text/calendar', toIcs(list.value, store.places, options))
  exporting.value = false
}

const last = computed(() => backupAge(store.setting<unknown>(LAST_BACKUP, null)))
async function saveBackup() {
  busy.value = true
  try {
    if (!DEMO) await syncNow()
    saveFile(`planner-${localDay()}.json`, 'application/json', JSON.stringify(makeBackup(), null, 2))
    await store.setSetting(LAST_BACKUP, new Date().toISOString())
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section>
    <h2>Google и Samsung Календарь</h2>
    <p class="hint">Перенос через файл. Перед загрузкой покажем список, а тот же файл второй раз дублей не создаст.</p>
    <div class="buttons">
      <AppButton :disabled="busy" @click="input?.click()">Загрузить из файла</AppButton>
      <AppButton @click="exporting = true">Выгрузить в файл</AppButton>
    </div>
    <details>
      <summary>Где взять файл</summary>
      <p>Google Календарь на компьютере: Настройки, «Импорт и экспорт», «Экспорт». Скачается архив: выберите его здесь целиком, распаковывать не нужно.</p>
      <p>Если в Samsung Календаре подключён аккаунт Google, его события есть в том же файле.</p>
    </details>
  </section>

  <section>
    <h2>Копия всех данных</h2>
    <p class="hint">Один файл со всеми задачами, местами, выводами и настройками. Храните его у себя: в нём всё личное.</p>
    <p v-if="last">{{ last.text }}</p>
    <div class="buttons">
      <AppButton :disabled="busy" @click="saveBackup">Скачать копию</AppButton>
      <AppButton :disabled="busy" @click="input?.click()">Вернуть из копии</AppButton>
    </div>
  </section>

  <input ref="input" type="file" hidden accept=".ics,.zip,.json,text/calendar,application/zip,application/json" @change="open" />
  <ImportSheet :file="calendar" @close="calendar = null" />
  <RestoreSheet :plan="backup" @close="backup = null" />

  <AppSheet :open="exporting" label="Выгрузка в календарь" :side="false" @close="exporting = false">
    <template #header><h2>В другой календарь</h2></template>
    <div class="export">
      <p>В файл войдёт {{ openCount }} с датой. Цели на неделю, месяц и год не войдут.</p>
      <label><input v-model="options.done" type="checkbox" /><span>Добавить сделанные</span></label>
      <label><input v-model="options.notes" type="checkbox" /><span>Добавить заметки. Их увидят все, кому открыт тот календарь</span></label>
      <p class="hint">Google: откройте calendar.google.com на компьютере, Настройки, «Импорт и экспорт», «Импорт». Удобнее завести для этого отдельный календарь: его легко убрать целиком.</p>
      <p class="hint">Файл не обновляется сам. Если план поменялся, выгрузите его ещё раз.</p>
    </div>
    <template #footer><AppButton kind="primary" :disabled="!list.length" @click="saveCalendar">Скачать файл</AppButton></template>
  </AppSheet>
</template>

<style scoped>
.buttons { display: flex; flex-wrap: wrap; gap: var(--s2); }
details { color: var(--ink-2); font-size: var(--text-s); max-width: 60ch; }
summary { min-height: 36px; font-weight: 600; cursor: pointer; }
details p { margin: 0 0 var(--s2); }
h2 { overflow-wrap: anywhere; }
.export { display: grid; gap: var(--s4); }
.export label { display: flex; gap: var(--s3); min-height: 32px; cursor: pointer; }
.export input { flex: none; width: 22px; height: 22px; margin: 1px 0 0; accent-color: var(--action); }
</style>
