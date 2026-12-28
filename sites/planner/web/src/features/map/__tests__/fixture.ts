import { reactive } from 'vue'
import { addDays, localDay } from '@/core/dates'
import type { MapRepository } from '../repository'
import type { MapData, MapTask, Place, PlaceWish, Visit } from '../types'

/**
 * Данные для тестов. Места выдуманы и стоят в Праге, чтобы их нельзя было
 * спутать с настоящими местами пользователя.
 */
export function demoData(today: string): MapData {
  const place = (id: string, name: string, lat: number, lng: number, area_id: string | null): Place => ({
    id: `demo-place-${id}`, name: `Тест: ${name}`, lat, lng, area_id, note: '',
  })
  const visit = (id: number, placeId: string, daysAgo: number, note = ''): Visit => ({
    id: `demo-visit-${id}`, place_id: `demo-place-${placeId}`, task_id: null, date: addDays(today, -daysAgo), note,
  })
  const task = (id: number, title: string, area_id: string, placeId: string, daysAgo: number, done = true): MapTask => ({
    id: `demo-task-${id}`,
    horizon: 'day',
    title: `Тест: ${title}`,
    area_id,
    place_id: `demo-place-${placeId}`,
    date: addDays(today, -daysAgo),
    status: done ? 'done' : 'open',
    done_date: done ? addDays(today, -daysAgo) : null,
  })
  return {
    areas: [
      { id: 'demo-sport', name: 'Спорт', color: 'coral', icon: 'dumbbell' },
      { id: 'demo-knowledge', name: 'Знание', color: 'blue', icon: 'book-open' },
      { id: 'demo-skill', name: 'Навык', color: 'green', icon: 'wrench' },
    ],
    places: [
      place('gym', 'спортзал', 50.0797, 14.4297, 'demo-sport'),
      place('park', 'парк для бега', 50.1055, 14.4205, 'demo-sport'),
      place('library', 'библиотека', 50.0865, 14.4166, 'demo-knowledge'),
      place('studio', 'мастерская', 50.0755, 14.4508, 'demo-skill'),
      place('cafe', 'кафе', 50.0878, 14.4243, null),
    ],
    visits: [
      visit(1, 'park', 1, 'Тестовая заметка: 5 км'),
      visit(2, 'cafe', 3),
      visit(3, 'park', 12),
      visit(4, 'library', 40),
      visit(5, 'studio', 200),
    ],
    wishes: [],
    tasks: [
      task(1, 'тренировка на ноги', 'demo-sport', 'gym', 2),
      task(2, 'тренировка на спину', 'demo-sport', 'gym', 5),
      task(3, 'глава учебника', 'demo-knowledge', 'library', 4),
      task(4, 'урок керамики', 'demo-skill', 'studio', 20),
      task(5, 'силовая тренировка', 'demo-sport', 'gym', 0, false),
    ],
  }
}

export function memoryRepository(initial: MapData): MapRepository {
  const data = reactive(structuredClone(initial)) as MapData
  const closed = new Map<string, PlaceWish>()
  const put = <T extends { id: string }>(list: T[], item: T) => {
    const i = list.findIndex((x) => x.id === item.id)
    if (i < 0) list.push({ ...item })
    else list[i] = { ...item }
  }
  const drop = (list: { id: string }[], id: string) => {
    const i = list.findIndex((x) => x.id === id)
    if (i >= 0) list.splice(i, 1)
  }
  return {
    data,
    savePlace: async (place) => put(data.places, place),
    removePlace: async (id) => drop(data.places, id),
    saveVisit: async (visit) => put(data.visits, visit),
    removeVisit: async (id) => drop(data.visits, id),
    addWish: async ({ id }) => {
      data.wishes.push({ key: `wish:${id}`, place_id: id, added: localDay(), step_id: null, date: null })
      return `wish:${id}`
    },
    finishStep: async (id) => {
      const task = data.tasks.find((t) => t.id === id)!
      Object.assign(task, { status: 'done', done_date: localDay() })
      return async () => void Object.assign(task, { status: 'open', done_date: null })
    },
    closeWish: async (key, been) => {
      if (been) closed.set(key, data.wishes.splice(data.wishes.findIndex((w) => w.key === key), 1)[0]!)
      else data.wishes.push(closed.get(key)!)
    },
    removeWish: async (key) => void closed.set(key, data.wishes.splice(data.wishes.findIndex((w) => w.key === key), 1)[0]!),
    restoreWish: async (key) => void data.wishes.push(closed.get(key)!),
  }
}
