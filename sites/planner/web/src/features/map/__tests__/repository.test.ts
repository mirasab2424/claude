import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { clearLocal, useStore } from '@/core/store'
import { localDay } from '@/core/dates'
import { planOps, readWishes } from '@/features/wishes/logic/wishes'
import { buildEvents } from '../events'
import { storeRepository } from '../repository'

const store = useStore()
beforeEach(clearLocal)
const place = { id: '00000000-0000-4000-8000-000000000001', name: 'Тест: зал', lat: 50, lng: 14, area_id: null, note: '' }
const visit = { id: '00000000-0000-4000-8000-000000000002', place_id: place.id, task_id: null, date: localDay(), note: '' }

it('место и отметка сохраняются, удаляются и возвращаются', async () => {
  const repo = storeRepository()
  await repo.savePlace(place)
  await repo.saveVisit(visit)
  expect(buildEvents(repo.data)).toHaveLength(1)
  await repo.removePlace(place.id)
  expect(buildEvents(repo.data)).toHaveLength(0)
  await repo.savePlace(place)
  expect(buildEvents(repo.data)).toHaveLength(1)
})

it('выполненная задача появляется в истории места, возвращённая в работу исчезает', async () => {
  const repo = storeRepository()
  await repo.savePlace(place)
  const task = await store.createTask({ title: 'Тест', place_id: place.id, date: '2020-01-01' })
  await store.finishTask(task.id)
  expect(buildEvents(repo.data)).toMatchObject([{ date: localDay(), task: { id: task.id } }])
  await store.reopenTask(task.id)
  expect(buildEvents(repo.data)).toEqual([])
})

it('желание побывать — обычная идея: план виден на карте, побывали — закрыта', async () => {
  const repo = storeRepository()
  await repo.savePlace(place)
  const key = await repo.addWish(place)
  expect(repo.data.wishes).toMatchObject([{ key, place_id: place.id, step_id: null }])
  const wish = readWishes(store.settings)[0]!
  await store.commit(planOps(wish, { title: 'Тест', date: '2030-01-01', start_time: null, duration_min: 30 }, [], (id) => store.get('tasks', id)))
  expect(repo.data.wishes).toMatchObject([{ step_id: expect.any(String), date: '2030-01-01' }])
  const undoStep = await repo.finishStep(repo.data.wishes[0]!.step_id!)
  expect(repo.data.wishes).toEqual([])
  expect(buildEvents(repo.data)).toMatchObject([{ place: { id: place.id }, date: localDay() }])
  await undoStep()
  expect(repo.data.wishes).toHaveLength(1)
  await repo.closeWish(key, true)
  expect(repo.data.wishes).toEqual([])
  await repo.closeWish(key, false)
  await repo.removeWish(key)
  expect(repo.data.wishes).toEqual([])
  await repo.restoreWish(key)
  expect(repo.data.wishes).toHaveLength(1)
})

it('отметка тестового места тоже тестовая', async () => {
  await store.create('places', { ...place, is_test: true })
  await storeRepository().saveVisit(visit)
  expect(store.get('visits', visit.id)?.is_test).toBe(true)
})
