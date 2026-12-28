<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useStore } from '@/core/store'
import type { Task } from '@/core/types'
import { AppButton, AppSheet, ChoiceRow, plural, toKey, useNow, useToast } from '@/ui'
import type { IcsFile } from './fromIcs'
import { compare, rowsToOps, whenText, type Row, type RowState } from './plan'

/** Просмотр перед загрузкой. По умолчанию отмечено только новое и будущее. */
const props = defineProps<{ file: IcsFile | null }>()
const emit = defineEmits<{ close: [] }>()
const store = useStore()
const toast = useToast()
const now = useNow()
const today = computed(() => toKey(now.value))

const area = ref<string | null>(null)
const chosen = reactive(new Map<string, boolean>())
const limits = reactive<Record<string, number>>({})
watch(() => props.file, () => {
  chosen.clear()
  area.value = null
  for (const k of Object.keys(limits)) delete limits[k]
})

const have = () => ({ get: (id: string) => store.get('tasks', id) as Task | undefined, tasks: store.tasks, areas: store.areas, places: store.places })
const rows = computed(() => (props.file ? compare(props.file.items, have(), today.value) : []))
type Kind = Exclude<RowState, 'same'> | 'past'
const kindOf = (r: Row): Kind | 'same' => (r.state === 'new' && r.item.past ? 'past' : r.state)
const GROUPS: { kind: Kind; title: string; hint?: string }[] = [
  { kind: 'new', title: 'Новые' },
  { kind: 'changed', title: 'В файле иначе', hint: 'Отметьте, если верить нужно файлу. Заметки останутся вашими.' },
  { kind: 'twin', title: 'Похожие уже есть' },
  { kind: 'past', title: 'Прошедшие', hint: 'Если отметить, попадут в историю как сделанные.' },
  { kind: 'removed', title: 'Вы их удаляли' },
]
const groups = computed(() => GROUPS.map((g) => ({ ...g, rows: rows.value.filter((r) => kindOf(r) === g.kind) })).filter((g) => g.rows.length))
const same = computed(() => rows.value.filter((r) => r.state === 'same').length)
const isOn = (r: Row) => chosen.get(r.item.id) ?? kindOf(r) === 'new'
const picked = computed(() => rows.value.filter((r) => r.state !== 'same' && isOn(r)))
const toggleAll = (list: Row[]) => {
  const on = !list.every(isOn)
  for (const r of list) chosen.set(r.item.id, on)
}
const areas = computed(() => [{ value: null as string | null, label: 'Без типа' }, ...store.areas.map((a) => ({ value: a.id as string | null, label: a.name }))])
const tasksWord = (n: number) => `${n} ${plural(n, 'задача', 'задачи', 'задач')}`

const busy = ref(false)
async function save() {
  if (!picked.value.length || busy.value) return
  busy.value = true
  try {
    const n = picked.value.length
    const undo = await store.commit(rowsToOps(picked.value, have(), area.value))
    emit('close')
    toast.show(`Загружено из календаря: ${tasksWord(n)}`, undo)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppSheet :open="!!file" label="Загрузка из календаря" @close="emit('close')">
    <template #header><h2>{{ file?.name || 'Из календаря' }}</h2></template>
    <div v-if="file" class="import">
      <p v-if="!groups.length" role="status">{{ same ? 'Всё из этого файла уже есть, загружать нечего.' : 'В файле нет событий.' }}</p>
      <template v-else>
        <p v-if="same" class="hint">Уже есть и не изменилось: {{ same }}. Второй раз не добавим.</p>
        <div v-if="groups.some((g) => g.kind !== 'changed')" class="area">
          <span>Тип для загруженных задач</span>
          <ChoiceRow v-model="area" :options="areas" label="Тип для загруженных задач" />
        </div>
      </template>
      <p v-if="file.unknownZones.length" class="warn">Незнакомый часовой пояс: {{ file.unknownZones.join(', ') }}. Время взяли как в файле, проверьте его.</p>
      <p v-if="file.broken" class="warn">Не удалось прочитать событий: {{ file.broken }}.</p>

      <section v-for="g in groups" :key="g.kind">
        <header>
          <h3>{{ g.title }} <span class="num">{{ g.rows.length }}</span></h3>
          <AppButton kind="quiet" small @click="toggleAll(g.rows)">{{ g.rows.every(isOn) ? 'Снять все' : 'Отметить все' }}</AppButton>
        </header>
        <p v-if="g.hint" class="hint">{{ g.hint }}</p>
        <ul>
          <li v-for="r in g.rows.slice(0, limits[g.kind] ?? (g.kind === 'past' || g.kind === 'removed' ? 5 : 50))" :key="r.item.id">
            <label>
              <input type="checkbox" :checked="isOn(r)" @change="chosen.set(r.item.id, ($event.target as HTMLInputElement).checked)" />
              <span class="what">
                <strong>{{ r.item.title }}</strong>
                <small>{{ whenText(r.item, today) }}</small>
                <small v-if="r.was">Сейчас: {{ r.was }}</small>
                <small v-if="r.item.place">{{ r.item.place }}</small>
                <small v-for="m in r.item.remarks" :key="m" class="warn">{{ m }}</small>
              </span>
            </label>
          </li>
        </ul>
        <AppButton v-if="g.rows.length > (limits[g.kind] ?? (g.kind === 'past' || g.kind === 'removed' ? 5 : 50))" small @click="limits[g.kind] = (limits[g.kind] ?? 0) + 200">Показать ещё</AppButton>
      </section>
    </div>
    <template v-if="groups.length" #footer>
      <AppButton kind="primary" :disabled="!picked.length || busy" @click="save">{{ picked.length ? `Загрузить: ${tasksWord(picked.length)}` : 'Ничего не отмечено' }}</AppButton>
    </template>
  </AppSheet>
</template>

<style scoped>
h2 { overflow-wrap: anywhere; }
.import { display: grid; gap: var(--s4); }
.import > * { min-width: 0; }
.area { display: grid; gap: 6px; color: var(--ink-2); font-size: var(--text-s); }
section header { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: var(--s2); }
h3 { font-size: 1rem; }
h3 span { margin-left: 4px; color: var(--ink-2); }
ul { width: 100%; margin: 0; padding: 0; list-style: none; }
li + li { border-top: 1px solid var(--line); }
label { display: flex; gap: var(--s3); padding: 10px 0; min-height: var(--tap); cursor: pointer; }
input { flex: none; width: 22px; height: 22px; margin: 1px 0 0; accent-color: var(--action); }
.what { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
strong { font-weight: 550; }
small, .hint { color: var(--ink-2); font-size: var(--text-s); }
.warn { color: var(--accent); font-size: var(--text-s); }
</style>
