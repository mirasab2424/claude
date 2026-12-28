import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, localDay } from '@/core/dates'
import { clearLocal, registerRepeat, useStore } from '@/core/store'
import { closePlan, leftovers } from './logic/close'
import { periodOf } from './logic/period'
import { saveClose } from './save'

const store = useStore()
const today = localDay()
const day = periodOf('day', today)
const plan = () => {
  const tasks = store.tasks.map((t) => ({ ...t, spent_min: null }))
  const data = { tasks, comments: [], areas: [], reviews: store.reviews, logs: [], habits: [], ideas: [], plans: [], placeDays: [] }
  return closePlan([day], leftovers(data, [day], today), new Date(), { rating: 4, note: 'Тест' })
}

describe('сохранение итогов', () => {
  beforeEach(async () => {
    await clearLocal()
    registerRepeat((_rule, _date, after) => addDays(after, 1))
  })

  it('переносит дела, пропускает повтор с новым днём и всё отменяет одним действием', async () => {
    const plainTask = await store.createTask({ title: 'Тест', date: today, start_time: '10:00' })
    const daily = await store.createTask({ title: 'Тест повтора', date: today, repeat_rule: 'FREQ=DAILY' })
    const undo = await saveClose(store, plan())

    expect(store.get('tasks', plainTask.id)).toMatchObject({ date: addDays(today, 1), start_time: null, moved_count: 1 })
    expect(store.get('tasks', daily.id)?.status).toBe('skipped')
    expect(store.tasks.filter((t) => t.repeat_rule && t.status === 'open').map((t) => t.date)).toEqual([addDays(today, 1)])
    expect(store.reviews).toMatchObject([{ period: 'day', period_start: today, rating: 4, note: 'Тест', moved_task_ids: [plainTask.id], is_test: false }])

    await undo()
    expect(store.get('tasks', plainTask.id)).toMatchObject({ date: today, start_time: '10:00', moved_count: 0 })
    expect(store.tasks).toHaveLength(2)
    expect(store.reviews).toHaveLength(0)

    await saveClose(store, plan())
    expect(store.reviews).toHaveLength(1)
  })

  it('итог по тестовым задачам сам помечен тестовым', async () => {
    await store.createTask({ title: 'Тест', date: today, is_test: true })
    await saveClose(store, plan())
    expect(store.reviews[0]?.is_test).toBe(true)
  })
})
