import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { db } from '@/core/db'
import { defaultAreaOps, testDataOps } from '@/core/seed'
import { allRecords, clearLocal, useStore } from '@/core/store'
import { TABLES } from '@/core/schema'
import { backupAge, makeBackup, planRestore } from '../backup'
import ExchangePanel from '../ExchangePanel.vue'

const store = useStore()
beforeEach(clearLocal)
const strip = () => Object.fromEntries(TABLES.map((t) => [t, allRecords(t).map(({ updated_at: _u, ...r }) => r).sort((a, b) => a.id.localeCompare(b.id))]))

it('пустой аккаунт после восстановления равен прежнему, со временем создания', async () => {
  await store.commit([...defaultAreaOps(), ...testDataOps()])
  await store.setSetting('day_hours', { awake: { start: '06:00', end: '22:00' } })
  const before = strip()
  const text = JSON.stringify(makeBackup())
  await clearLocal()
  const plan = planRestore(text)
  expect(plan).toMatchObject({ broken: 0, same: 0, changed: [] })
  await store.commit(plan.missing)
  expect(strip()).toEqual(before)
  expect(planRestore(text)).toMatchObject({ missing: [], changed: [] })
  // Всё восстановленное должно уйти на сервер.
  expect(await db.dirty.count()).toBe(plan.missing.length)
})

it('возвращает удалённое, а изменённое — отдельно', async () => {
  const a = await store.createTask({ title: 'Первая' })
  const b = await store.createTask({ title: 'Вторая' })
  const text = JSON.stringify(makeBackup())
  await store.remove('tasks', a.id)
  await store.updateTask(b.id, { title: 'Вторая, новая' })
  await store.createTask({ title: 'Третья' })
  const plan = planRestore(text)
  expect(plan.missing.map((o) => o.id)).toEqual([a.id])
  expect(plan.changed).toEqual([{ table: 'tasks', id: b.id, patch: { title: 'Вторая' } }])
  const undo = await store.commit([...plan.missing, ...plan.changed])
  expect(store.tasks.map((t) => t.title).sort()).toEqual(['Вторая', 'Первая', 'Третья'])
  await undo()
  expect(store.tasks.map((t) => t.title).sort()).toEqual(['Вторая, новая', 'Третья'])
})

it('пропускает испорченные записи и отказывается от чужих файлов', () => {
  const plan = planRestore(JSON.stringify({ contract: 1, tables: { tasks: [{ id: 'x' }, null, { id: '11111111-1111-4111-8111-111111111111', title: 'ok', importance: 'огонь' }, { id: '11111111-1111-4111-8111-111111111112', title: 'ok' }] } }))
  expect([plan.broken, plan.missing.length]).toEqual([3, 1])
  expect(() => planRestore('{"a":1}')).toThrow('не копия')
  expect(() => planRestore('{')).toThrow('повреждён')
  expect(() => planRestore('{"contract":99,"tables":{}}')).toThrow('более новой')
})

it('панель открывает оба вида файлов одной кнопкой', () => {
  const w = mount(ExchangePanel, { global: { stubs: { AppSheet: true } } })
  expect(w.find('input[type=file]').attributes('accept')).toContain('.ics')
  expect(w.text()).toContain('Скачать копию')
})

it('напоминает о новой копии только через месяц', () => {
  const now = Date.parse('2026-12-28T10:00:00Z')
  expect(backupAge(null, now)).toBeNull()
  expect(backupAge('2026-12-20T10:00:00Z', now)).toMatchObject({ old: false })
  expect(backupAge('2026-11-20T10:00:00Z', now)!.text).toContain('пора скачать новую')
})
