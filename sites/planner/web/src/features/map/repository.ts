import { computed, reactive } from 'vue'
import { today } from '@/core/dates'
import { useStore } from '@/core/store'
import { uuidv5 } from '@/core/uuid'
import { newWish, readWishes, wishOp, wishState } from '@/features/wishes/logic/wishes'
import type { MapData, Place, Visit } from './types'

/** Всё, что карте нужно от данных. Экран не знает, откуда они: из хранилища или из теста. */
export interface MapRepository {
  /** Реактивные данные без удалённых записей */
  readonly data: MapData
  /** Создаёт, меняет или возвращает удалённое */
  savePlace(place: Place): Promise<void>
  /** Удаляет место; его отметки перестают показываться */
  removePlace(id: string): Promise<void>
  saveVisit(visit: Visit): Promise<void>
  removeVisit(id: string): Promise<void>
  /** «Хочу побывать»: создаёт идею с этим местом, возвращает её ключ */
  addWish(place: Place): Promise<string>
  /** Побывали (true) или снова хочется (false) */
  closeWish(key: string, been: boolean): Promise<void>
  /** Выполняет первый шаг: он сам становится посещением за сегодня. Возвращает отмену */
  finishStep(taskId: string): Promise<() => Promise<void>>
  removeWish(key: string): Promise<void>
  restoreWish(key: string): Promise<void>
}

export function storeRepository(): MapRepository {
  const store = useStore()
  const wishes = computed(() => readWishes(store.settings).filter((w) => w.place_id))
  const settingId = (key: string) => uuidv5(`setting:${key}`)
  const data = reactive({
    areas: computed(() => store.areas),
    places: computed(() => store.places),
    visits: computed(() => store.visits),
    tasks: computed(() => store.tasks.map((task) => ({ ...task, done_date: store.doneDay(task) }))),
    wishes: computed(() => wishes.value.flatMap((w) => {
      const task = store.get('tasks', w.task_id)
      const state = wishState(w, task)
      if (state !== 'idea' && state !== 'planned') return []
      const step = state === 'planned' ? task! : null
      return [{ key: w.key, place_id: w.place_id!, added: w.added, step_id: step?.id ?? null, date: step?.date ?? null }]
    })),
  }) as MapData
  return {
    data,
    async savePlace({ id, name, lat, lng, area_id, note }) {
      await store.commit([{ table: 'places', id, patch: { name, lat, lng, area_id, note, deleted_at: null } }])
    },
    async removePlace(id) {
      await store.remove('places', id)
    },
    async saveVisit({ id, place_id, task_id, date, note }) {
      // Отметка тестового места тоже тестовая: иначе она останется после очистки тестовых данных.
      const is_test = !!(store.get('places', place_id)?.is_test || store.get('tasks', task_id)?.is_test)
      await store.commit([{ table: 'visits', id, patch: { place_id, task_id, date, note, is_test, deleted_at: null } }])
    },
    async removeVisit(id) {
      await store.remove('visits', id)
    },
    async addWish(place) {
      const wish = { ...newWish(place.name, place.area_id, today()), place_id: place.id, is_test: !!store.get('places', place.id)?.is_test }
      await store.commit([wishOp(wish)])
      return wish.key
    },
    async closeWish(key, been) {
      const wish = wishes.value.find((w) => w.key === key)
      if (wish) await store.commit([wishOp(wish, { answer: been ? 'been' : null })])
    },
    finishStep: (taskId) => store.finishTask(taskId),
    async removeWish(key) {
      await store.remove('settings', settingId(key))
    },
    async restoreWish(key) {
      await store.update('settings', settingId(key), { deleted_at: null })
    },
  }
}
