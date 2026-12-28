import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { applyRemote, clearLocal, loadAll, useStore } from '@/core/store'
import type { Task, TimeLog } from '@/core/types'
import FocusHost from './FocusHost.vue'
import { clock, isForgotten, openRows, settle, totalSec } from './timer'

const log = (id: string, at: string, sec: number | null = null, task_id = 'a') =>
  ({ id, task_id, started_at: `2026-12-28T${at}:00.000Z`, duration_sec: sec, source: 'web', deleted_at: null }) as TimeLog
const open = { status: 'open', deleted_at: null } as Task

describe('правила таймера', () => {
  const now = Date.parse('2026-12-28T10:10:00.000Z')
  it('всего = закрытые отрезки и идущий', () => {
    expect(totalSec([log('1', '09:00', 300), log('2', '10:00'), log('3', '08:00', 99, 'b')], 'a', now)).toBe(900)
    expect(clock(245)).toBe('4:05')
    expect(clock(3845)).toBe('1:04:05')
  })
  it('из двух идущих остаётся последний, время не считается дважды', () => {
    const logs = [log('2', '10:05', null, 'b'), log('1', '10:00')]
    expect(settle(logs, () => open)).toEqual([{ id: '1', duration_sec: 300 }])
    expect(settle([...logs].reverse(), () => open)).toEqual([{ id: '1', duration_sec: 300 }])
  })
  it('задачу закончили на часах — таймер кончается вместе с ней', () => {
    const done = { status: 'done', done_at: '2026-12-28T10:07:00.000Z', deleted_at: null } as Task
    expect(settle([log('1', '10:00')], () => done)).toEqual([{ id: '1', duration_sec: 420 }])
    expect(settle([log('1', '10:00')], () => undefined)).toEqual([])
  })
  it('полсуток сами не закрываем', () => {
    const done = { status: 'done', done_at: '2026-12-29T09:00:00.000Z', deleted_at: null } as Task
    expect(settle([log('1', '10:00')], () => done)).toEqual([])
    const later = Date.parse('2026-12-29T09:10:00.000Z')
    const rows = openRows([log('1', '10:00'), { ...log('2', '10:00'), started_at: '2026-12-29T09:00:00.000Z' }], later)
    expect([rows.forgotten?.id, rows.running?.id]).toEqual(['1', '2'])
  })
  it('больше двенадцати часов — забыли выключить', () => {
    expect(isForgotten(log('1', '10:00'), now)).toBe(false)
    expect(isForgotten(log('1', '10:00'), now + 13 * 3600_000)).toBe(true)
  })
})

describe('экран фокуса', () => {
  const store = useStore()
  let wrapper: ReturnType<typeof mount> | undefined
  async function show(path: string) {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<i />' } }] })
    await router.push(path)
    wrapper = mount(FocusHost, { global: { plugins: [router] }, attachTo: document.body })
    await flushPromises()
    return { w: wrapper, router }
  }
  const button = (text: string) => wrapper!.findAll('button').find((b) => b.text().includes(text))!
  const settleDb = async () => { await new Promise((r) => setTimeout(r, 40)); await flushPromises() }

  beforeEach(async () => { await clearLocal() })
  afterEach(() => { wrapper?.unmount(); wrapper = undefined; vi.restoreAllMocks() })

  it('таймер переживает закрытую вкладку', async () => {
    const t = await store.createTask({ title: 'Дело' })
    await store.create('time_logs', { task_id: t.id, started_at: new Date(Date.now() - 600_000).toISOString(), duration_sec: null, source: 'watch' })
    await loadAll()
    const { w } = await show('/')
    expect(w.find('.pill').text()).toMatch(/10:0\d/)
  })
  it('завершение закрывает таймер, вывод сохраняется при уходе', async () => {
    const t = await store.createTask({ title: 'Дело' })
    await store.create('time_logs', { task_id: t.id, started_at: new Date(Date.now() - 600_000).toISOString(), duration_sec: null, source: 'web' })
    const { w, router } = await show(`/?focus=${t.id}`)
    await w.find('textarea').setValue('Новая заметка')
    await button('Сделано').trigger('click')
    await settleDb()
    expect(store.get('tasks', t.id)).toMatchObject({ status: 'done', notes: 'Новая заметка' })
    expect(store.runningTimer).toBeNull()
    expect(store.spentMin(t.id)).toBe(10)
    await w.find('textarea').setValue('Хорошо пошло')
    await button('Готово').trigger('click')
    await settleDb()
    expect(router.currentRoute.value.query.focus).toBeUndefined()
    expect(store.commentsOf(t.id).map((c) => c.body)).toEqual(['Хорошо пошло'])
  })
  it('забытый таймер спрашивает, а не пишет полсуток', async () => {
    const t = await store.createTask({ title: 'Дело', duration_min: 45 })
    await store.create('time_logs', { task_id: t.id, started_at: new Date(Date.now() - 20 * 3600_000).toISOString(), duration_sec: null, source: 'phone' })
    const { w } = await show(`/?focus=${t.id}`)
    expect(w.find('dialog').exists()).toBe(false)
    await button('45 мин').trigger('click')
    await settleDb()
    expect(store.spentMin(t.id)).toBe(45)
  })
  it('второй таймер с часов: пауза с часов важнее догадки, лишний идущий закрывается', async () => {
    const [a, b] = [await store.createTask({ title: 'Первое' }), await store.createTask({ title: 'Второе' })]
    const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()
    const mine = await store.create('time_logs', { task_id: a.id, started_at: ago(60), duration_sec: null, source: 'web' })
    await show('/')
    const { db } = await import('@/core/db')
    await db.dirty.clear()
    const row = (id: string, min: number, sec: number | null) =>
      ({ ...mine, id, task_id: b.id, started_at: ago(min), duration_sec: sec, source: 'watch' }) as TimeLog
    // Сначала приходит новый таймер, потом пауза прежнего на пятой минуте
    await applyRemote({ time_logs: [row('w1', 10, null)] })
    await applyRemote({ time_logs: [{ ...mine, duration_sec: 300 }] })
    await new Promise((r) => setTimeout(r, 1200))
    expect(store.spentMin(a.id)).toBe(5)
    await applyRemote({ time_logs: [row('w2', 4, null)] })
    await new Promise((r) => setTimeout(r, 1200))
    expect(store.runningTimer?.id).toBe('w2')
    // Между двумя ago() прошло чуть больше секунды
    const w1 = store.get('time_logs', 'w1')!.duration_sec!
    expect(w1).toBeGreaterThanOrEqual(360)
    expect(w1).toBeLessThan(370)
  })
  it('таймер не включали — время указывается касанием, его можно поменять и убрать', async () => {
    const t = await store.createTask({ title: 'Дело' })
    await show(`/?focus=${t.id}`)
    await button('Сделано').trigger('click')
    await settleDb()
    await button('30 мин').trigger('click')
    await settleDb()
    await button('1 ч').trigger('click')
    await settleDb()
    expect(store.spentMin(t.id)).toBe(60)
    await button('Не указывать').trigger('click')
    await settleDb()
    expect(store.spentMin(t.id)).toBeNull()
  })
  it('звук выключен по умолчанию и звучит один раз, когда план вышел', async () => {
    const start = vi.fn()
    const param = { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }
    const node = { connect: (n: unknown) => n, frequency: { value: 0 }, gain: param, start, stop: vi.fn() }
    vi.stubGlobal('AudioContext', class { state = 'running'; currentTime = 0; destination = {}; createOscillator = () => node; createGain = () => node })
    const t = await store.createTask({ title: 'Дело', duration_min: 1 })
    await store.create('time_logs', { task_id: t.id, started_at: new Date(Date.now() - 58_800).toISOString(), duration_sec: null, source: 'web' })
    const { w } = await show(`/?focus=${t.id}`)
    const sound = w.find('[role=switch]')
    expect(sound.attributes('aria-checked')).toBe('false')
    await sound.trigger('click')
    // Две ноты — образец при включении, ещё две — когда вышла минута
    expect(start).toHaveBeenCalledTimes(2)
    await new Promise((r) => setTimeout(r, 3200))
    expect(start).toHaveBeenCalledTimes(4)
    await sound.trigger('click')
    expect(start).toHaveBeenCalledTimes(4)
    expect(localStorage.getItem('planner-focus-sound')).toBe('0')
    vi.unstubAllGlobals()
  })
  it('случайное касание короче пяти секунд не попадает в учёт', async () => {
    const t = await store.createTask({ title: 'Дело' })
    await show(`/?focus=${t.id}`)
    await button('Начать').trigger('click')
    await settleDb()
    expect(store.runningTimer?.task_id).toBe(t.id)
    await button('Пауза').trigger('click')
    await settleDb()
    expect(store.timeLogs).toEqual([])
  })
})
