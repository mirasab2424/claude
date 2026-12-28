import { computed, reactive } from 'vue'
import { useStore } from '@/core/store'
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
}

export function storeRepository(): MapRepository {
  const store = useStore()
  const data = reactive({
    areas: computed(() => store.areas),
    places: computed(() => store.places),
    visits: computed(() => store.visits),
    tasks: computed(() => store.tasks.map((task) => ({ ...task, done_date: store.doneDay(task) }))),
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
  }
}
