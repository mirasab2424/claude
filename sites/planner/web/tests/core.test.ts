import 'fake-indexeddb/auto'
import { beforeEach, expect, it, vi } from 'vitest'
import { addDays, periodEnd, periodStart, today } from '@/core/dates'
import { db, getMeta, keyOf, WEAK_TIME } from '@/core/db'
import { testDataOps } from '@/core/seed'
import { applyRemote, clearLocal, loadAll, registerRepeat, useStore } from '@/core/store'
import { syncNow, syncState } from '@/core/sync'
import { uuidv5 } from '@/core/uuid'

const store = useStore()
const ping = () => reply({ ok: true, server_time: new Date().toISOString() })
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

beforeEach(async () => {
  await clearLocal()
  syncState.status = 'idle'
  syncState.rejected = []
  vi.unstubAllGlobals()
})

it('uuidv5 совпадает с примером из стандарта', () => {
  expect(uuidv5('www.example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8')).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2')
})

it('считает границы периодов', () => {
  expect(periodStart('week', '2027-01-03')).toBe('2026-12-28')
  expect(periodEnd('month', '2028-02-10')).toBe('2028-02-29')
  expect(periodEnd('year', '2026-05-05')).toBe('2026-12-31')
})

it('создаёт, меняет и отменяет; данные переживают перезагрузку', async () => {
  const t = await store.createTask({ title: 'а' })
  expect(t.importance).toBe('need')
  const undo = await store.updateTask(t.id, { title: 'б' })
  await loadAll()
  expect(store.tasks[0]!.title).toBe('б')
  await undo()
  expect(store.tasks[0]!.title).toBe('а')
  const back = await store.remove('tasks', t.id)
  expect(store.tasks).toHaveLength(0)
  await back()
  expect(store.tasks).toHaveLength(1)
})

it('считает перенос только на более поздний день', async () => {
  const t = await store.createTask({ title: 'а', date: '2026-01-05' })
  await store.updateTask(t.id, { date: '2026-01-04' })
  expect(store.get('tasks', t.id)!.moved_count).toBe(0)
  await store.updateTask(t.id, { date: '2026-01-09' })
  expect(store.get('tasks', t.id)!.moved_count).toBe(1)
})

it('выполненный повтор создаёт следующую запись один раз, отмена её убирает', async () => {
  registerRepeat((_rule, _date, after) => addDays(after, 1))
  const t = await store.createTask({ title: 'а', date: addDays(today(), -3), repeat_rule: 'FREQ=DAILY' })
  await store.finishTask(t.id, 'done', { spent_min: 12, rating: 4 })
  const next = store.get('tasks', uuidv5('next', t.id))!
  expect(next).toMatchObject({ date: addDays(today(), 1), status: 'open', series_id: t.id, done_at: null })
  expect(store.spentMin(t.id)).toBe(12)
  await store.reopenTask(t.id)
  expect(store.tasks.map((x) => x.id)).toEqual([t.id])
  await store.finishTask(t.id)
  expect(store.tasks).toHaveLength(2)
})

it('ответ сервера не затирает неотправленные поля', async () => {
  const t = await store.createTask({ title: 'моё' })
  await applyRemote({ tasks: [{ ...t, title: 'чужое', number: 7 }] })
  expect(store.get('tasks', t.id)).toMatchObject({ title: 'моё', number: 7 })
})

it('отправляет только изменённое, со своим временем у каждой правки', async () => {
  const sent: any[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/ping')) return ping()
    sent.push(JSON.parse(init.body as string))
    return reply({ cursor: sent.length, has_more: false, changes: {}, rejected: [] })
  })
  const t = await store.createTask({ title: 'а' })
  await syncNow()
  await store.updateTask(t.id, { title: 'б' })
  await store.updateTask(t.id, { notes: 'в' })
  await syncNow()
  const rows = sent.at(-1).changes.tasks
  expect(rows.map((r: object) => Object.keys(r).sort())).toEqual([['id', 'title', 'updated_at'], ['id', 'notes', 'updated_at']])
  expect(await db.dirty.count()).toBe(0)
  expect(await getMeta('cursor', 0)).toBe(2)
})

it('без сети правки остаются в очереди', async () => {
  vi.stubGlobal('fetch', async () => { throw new TypeError('net') })
  await store.createTask({ title: 'а' })
  await syncNow()
  expect(syncState).toMatchObject({ status: 'offline', pending: 1 })
})

it('тестовые данные помечены и связаны', async () => {
  await store.commit(testDataOps('2026-12-28'))
  expect(store.tasks.every((t) => t.is_test)).toBe(true)
  for (const t of store.tasks) if (t.parent_id) expect(store.get('tasks', t.parent_id)).toBeTruthy()
})

const HOUR = 3600_000
it('забытый таймер сам не закрывается, свежий закрывается', async () => {
  const t = await store.createTask({ title: 'а' })
  const old = await store.create('time_logs', { task_id: t.id, started_at: new Date(Date.now() - 14 * HOUR).toISOString(), duration_sec: null })
  await store.startTimer(t.id)
  expect(store.runningTimer!.id).not.toBe(old.id)
  await store.finishTask(t.id)
  expect(store.get('time_logs', old.id)!.duration_sec).toBeNull()
  expect(store.timeLogs.filter((l) => l.duration_sec === null)).toHaveLength(1)
})

it('в следующем повторе настоящее время только у deleted_at, остальное уступает правкам с других устройств', async () => {
  const t = await store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  await store.finishTask(t.id)
  const { fields } = (await db.dirty.get(keyOf('tasks', uuidv5('next', t.id))))!
  expect(Object.keys(fields).filter((f) => fields[f] !== WEAK_TIME)).toEqual(['deleted_at'])
})

it('изменённый следующий повтор не удаляется, когда задачу вернули в работу', async () => {
  const t = await store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  await store.finishTask(t.id)
  const next = uuidv5('next', t.id)
  await store.updateTask(next, { notes: 'важное' })
  await store.reopenTask(t.id)
  await store.finishTask(t.id)
  expect(store.get('tasks', next)).toMatchObject({ notes: 'важное', deleted_at: null })
})

it('вернули, поправили и снова сделали: следующий повтор уже с поправкой', async () => {
  const t = await store.createTask({ title: 'а', date: today(), repeat_rule: 'FREQ=DAILY' })
  await store.finishTask(t.id)
  await store.reopenTask(t.id)
  await store.updateTask(t.id, { title: 'б' })
  await store.finishTask(t.id)
  expect(store.get('tasks', uuidv5('next', t.id))).toMatchObject({ title: 'б', deleted_at: null, status: 'open' })
})

it('правка другой вкладки, о которой эта ещё не знает, не затирается', async () => {
  const t = await store.createTask({ title: 'а' })
  const key = keyOf('tasks', t.id)
  await db.records.update(key, { 'value.notes': 'из другой вкладки' } as never)
  await store.updateTask(t.id, { title: 'б' })
  expect((await db.records.get(key))!.value).toMatchObject({ title: 'б', notes: 'из другой вкладки' })
  expect(store.get('tasks', t.id)!.notes).toBe('из другой вкладки')
})

it('правка всегда новее того, что заменяет, даже если часы отстают', async () => {
  const t = await store.createTask({ title: 'а' })
  const ahead = new Date(Date.now() + HOUR).toISOString()
  await db.dirty.clear()
  await applyRemote({ tasks: [{ ...t, title: 'с сервера', updated_at: ahead }] })
  await store.updateTask(t.id, { title: 'моё' })
  expect((await db.dirty.get(keyOf('tasks', t.id)))!.fields.title! > ahead).toBe(true)
})

it('непринятая правка остаётся на устройстве и уходит снова после исправления', async () => {
  let refuse = true
  const sent: any[] = []
  const t = await store.createTask({ title: 'длинное' })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/ping')) return ping()
    const { changes } = JSON.parse(init.body as string)
    sent.push(changes)
    return reply({ cursor: 1, has_more: false, changes: {}, rejected: refuse && changes.tasks ? [{ table: 'tasks', id: t.id, code: 'invalid', message: 'Поле title' }] : [] })
  })
  await syncNow()
  await syncNow()
  expect(sent.filter((c) => c.tasks)).toHaveLength(1)
  expect(syncState).toMatchObject({ pending: 1, rejected: [{ id: t.id, code: 'invalid' }] })
  refuse = false
  await store.updateTask(t.id, { title: 'короче' })
  await syncNow()
  expect(sent.at(-1).tasks.some((r: any) => r.title === 'короче')).toBe(true)
  expect(syncState).toMatchObject({ pending: 0, rejected: [] })
})

it('записи нет на сервере: отправляется целиком, незаданные поля остаются слабыми', async () => {
  const t = await store.createTask({ title: 'а', notes: 'б' })
  await db.dirty.clear()
  await store.updateTask(t.id, { notes: 'в' })
  const sent: any[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/ping')) return ping()
    sent.push(JSON.parse(init.body as string).changes)
    return reply({ cursor: 1, has_more: false, changes: {}, rejected: sent.length === 1 ? [{ table: 'tasks', id: t.id, code: 'missing', message: '' }] : [] })
  })
  await syncNow()
  expect(sent[1].tasks).toEqual([expect.objectContaining({ title: 'а', updated_at: WEAK_TIME }), expect.objectContaining({ notes: 'в' })])
  expect(sent[1].tasks[1].updated_at > WEAK_TIME).toBe(true)
})

it('сервер восстановили из старой копии: устройство отправляет всё заново', async () => {
  const t = await store.createTask({ title: 'а' })
  await db.dirty.clear()
  await db.meta.put({ key: 'cursor', value: 50 })
  const sent: any[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/ping')) return ping()
    sent.push(JSON.parse(init.body as string).changes)
    return reply({ cursor: 3 + sent.length, has_more: false, changes: {}, rejected: [] })
  })
  await syncNow()
  expect(sent[1].tasks[0]).toMatchObject({ id: t.id, title: 'а' })
})
