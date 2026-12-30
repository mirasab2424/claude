import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { addDays, today } from '@/core/dates'
import { db } from '@/core/db'
import { applyRemote, clearLocal, enterPractice, leavePractice, useStore } from '@/core/store'
import { DAY_PLAN_KEY } from '@/features/plan/apply'
import { practiceOps, TOUR } from './tour'

const store = useStore()
const titles = () => store.tasks.map((t) => t.title).sort()
const enter = () => enterPractice(practiceOps(today(), null), (table) => table === 'areas')
beforeEach(async () => { await leavePractice(); await clearLocal() })

it('учебные дела не попадают в базу и очередь отправки, настоящие возвращаются', async () => {
  const mine = await store.createTask({ title: 'моё' })
  await enter()
  expect(titles()).not.toContain('моё')
  await store.createTask({ title: 'учебное' })
  await store.finishTask(store.tasks[0]!.id)
  expect(await db.records.count()).toBe(1)
  expect((await db.dirty.toArray()).map((d) => d.id)).toEqual([mine.id])
  await leavePractice()
  expect(titles()).toEqual(['моё'])
})

it('пришедшее с сервера во время учёбы видно после неё, а не вместо учебных дел', async () => {
  const mine = await store.createTask({ title: 'моё' })
  await enter()
  await applyRemote({ tasks: [{ ...mine, id: 'b0000000-0000-4000-8000-000000000001', title: 'с часов' }] })
  expect(titles()).not.toContain('с часов')
  await leavePractice()
  expect(titles()).toEqual(['моё', 'с часов'])
})

it('отмена не срабатывает через границу режимов', async () => {
  const mine = await store.createTask({ title: 'моё' })
  const undoReal = await store.updateTask(mine.id, { title: 'новое' })
  await enter()
  const undoPractice = await store.updateTask(store.tasks[0]!.id, { title: 'x' })
  await undoReal()
  await leavePractice()
  await undoPractice()
  expect(titles()).toEqual(['новое'])
})

it('каждый шаг засчитывается своим действием', async () => {
  await enter()
  const [add, check, move, plan, close] = TOUR
  expect(TOUR.some((s) => s.done(store))).toBe(false)
  const task = await store.createTask({ title: 'английский', date: today() })
  expect(add!.done(store)).toBe(true)
  await store.updateTask(task.id, { date: addDays(today(), 1) })
  expect(move!.done(store)).toBe(true)
  await store.finishTask(task.id)
  expect(check!.done(store)).toBe(true)
  await store.setSetting(DAY_PLAN_KEY, { auto: { [task.id]: '20:00' } })
  expect(plan!.done(store)).toBe(true)
  await store.saveReview('day', today(), { closed_at: new Date().toISOString() })
  expect(close!.done(store)).toBe(true)
})
