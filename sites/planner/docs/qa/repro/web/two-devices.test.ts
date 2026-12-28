// Два устройства и настоящий сервер. Запускать с QA_SERVER=http://127.0.0.1:8100 (см. README), иначе пропускается.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, today } from '@/core/dates'
import { uuidv5 } from '@/core/uuid'
import { open, type Device } from './device'

const base = process.env.QA_SERVER
const net = globalThis.fetch
const DAY = 86_400_000
let token = ''
let calls = 0
let limit = Infinity

const post = async (path: string, body: object) =>
  (await net(`${base}/api/v1${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Planner': '1', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) })).json() as any

async function sync(d: Device) {
  await d.sync.syncNow()
  expect(d.sync.syncState.error).toBe('')
}

describe.skipIf(!base)('два устройства', () => {
  beforeEach(async () => {
    if (!token) {
      const form = { login: 'qa-user', password: 'qa-only-password', device: 'QA', kind: 'android' }
      const made = await post('/auth/setup', { ...form, code: 'local-setup', name: 'QA' })
      token = made.token ?? (await post('/auth/login', form)).token
    }
    calls = 0
    limit = Infinity
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
      if (++calls > limit) throw new TypeError('хватит')
      return net(base + url, { method: init.method, body: init.body, headers: { ...(init.headers as object), Authorization: `Bearer ${token}` } })
    })
  })
  afterEach(() => vi.useRealTimers())

  it('C-03 часы одного устройства отстают: после обмена оба показывают одно и то же', async () => {
    const a = await open()
    const b = await open()
    const t = await a.store.createTask({ title: 'начало' })
    await sync(a)
    await a.store.updateTask(t.id, { title: 'с компьютера' })
    await sync(a)
    await sync(b)
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() - 10 * 60_000 })
    await b.store.updateTask(t.id, { title: 'с телефона, позже' })
    await sync(b)
    vi.useRealTimers()
    await sync(a)
    await sync(b)
    expect(b.store.get('tasks', t.id)!.title).toBe(a.store.get('tasks', t.id)!.title)
  })

  it('C-04 устаревшее устройство не открывает заново уже выполненный повтор', async () => {
    const a = await open()
    const b = await open()
    for (const d of [a, b]) d.core.registerRepeat((_r, _d, after) => addDays(after, 1))
    const start = Date.now() - 3 * DAY
    vi.useFakeTimers({ toFake: ['Date'], now: start })
    const t = await a.store.createTask({ title: 'зарядка', date: today(), repeat_rule: 'FREQ=DAILY' })
    await sync(a)
    await sync(b)
    await a.store.finishTask(t.id)
    const next = uuidv5('next', t.id)
    vi.setSystemTime(start + DAY)
    await a.store.updateTask(next, { notes: 'сделал 30 повторов' })
    await a.store.finishTask(next)
    await sync(a)
    // Второе устройство два дня было без сети и отмечает ту же первую задачу.
    vi.setSystemTime(start + 2 * DAY)
    await b.store.finishTask(t.id)
    await sync(b)
    await sync(a)
    expect(a.store.get('tasks', next)).toMatchObject({ status: 'done', notes: 'сделал 30 повторов' })
  })

  it('C-02 исправление отклонённой новой задачи не стирает её день и заметки', async () => {
    const a = await open()
    const t = await a.store.createTask({ title: 'я'.repeat(301), date: '2027-01-05', notes: 'важное' })
    await sync(a)
    await a.store.updateTask(t.id, { title: 'коротко' })
    await sync(a)
    expect(a.store.get('tasks', t.id)).toMatchObject({ title: 'коротко', date: '2027-01-05', notes: 'важное' })
  })

  it('C-02 правка записи, которой на сервере нет, не обнуляет её поля', async () => {
    const a = await open()
    const t = await a.store.createTask({ title: 'а', date: '2027-01-05', notes: 'важное' })
    // Сервер восстановили из копии, сделанной до этой задачи, а другое устройство уже успело прислать своё:
    // номер ревизии обогнал здешний cursor, и отправка всех записей не включается.
    await a.db.dirty.clear()
    await a.store.updateTask(t.id, { title: 'б' })
    await sync(a)
    expect(a.store.get('tasks', t.id)).toMatchObject({ title: 'б', date: '2027-01-05', notes: 'важное' })
  })

  it('C-09 половина эмодзи в одной задаче не останавливает отправку остальных', async () => {
    const a = await open()
    await a.store.createTask({ title: 'Бег 🏃'.slice(0, 5) })
    const good = await a.store.createTask({ title: 'обычная' })
    await a.sync.syncNow()
    const b = await open()
    await sync(b)
    expect(b.store.get('tasks', good.id)?.title).toBe('обычная')
  })

  it('C-10 запись без обязательного поля не вызывает десятки запросов подряд', async () => {
    const a = await open()
    limit = 5 // без ограничения их 50, по одному за другим
    await a.store.create('places', { name: 'без координат' })
    await a.sync.syncNow()
    expect(calls).toBeLessThanOrEqual(3)
  })

  it('ок: заметка с одного устройства и отметка с другого сохраняются обе', async () => {
    const a = await open()
    const b = await open()
    const t = await a.store.createTask({ title: 'общая' })
    await sync(a)
    await sync(b)
    await a.store.updateTask(t.id, { notes: 'с компьютера' })
    await b.store.finishTask(t.id)
    await sync(b)
    await sync(a)
    await sync(b)
    for (const d of [a, b]) expect(d.store.get('tasks', t.id)).toMatchObject({ notes: 'с компьютера', status: 'done' })
  })

  it('C-28 второе закрытие того же дня без оценки не стирает оценку и заметку первого', async () => {
    const { closePlan } = await import('@/features/reviews/logic/close')
    const { periodOf } = await import('@/features/reviews/logic/period')
    const { saveClose } = await import('@/features/reviews/save')
    const a = await open()
    const b = await open()
    const period = periodOf('day', addDays(today(), -1))
    await saveClose(a.store as never, closePlan([period], [], new Date(), { rating: 4, note: 'хороший день' }))
    await sync(a)
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 60_000 })
    await saveClose(b.store as never, closePlan([period], [], new Date()))
    await sync(b)
    vi.useRealTimers()
    await sync(a)
    expect(a.store.reviews.find((r) => r.period_start === period.start)).toMatchObject({ rating: 4, note: 'хороший день' })
  })

  it('C-29 идея: заметка с одного устройства и выбранный день с другого сохраняются обе', async () => {
    const { newWish, planOps, readWishes, wishOp } = await import('@/features/wishes/logic/wishes')
    const a = await open()
    const b = await open()
    const wish = newWish('Сёрфинг', null, today())
    const mine = (d: Device) => readWishes(d.store.settings).find((w) => w.key === wish.key)!
    await a.store.commit([wishOp(wish)])
    await sync(a)
    await sync(b)
    // Б без сети ставит первый шаг в календарь, А чуть позже дописывает заметку.
    const step = { title: 'Сёрфинг', date: today(), start_time: null, duration_min: 60 }
    await b.store.commit(planOps(mine(b), step, [], (id) => b.store.get('tasks', id)))
    await new Promise((r) => setTimeout(r, 20))
    await a.store.commit([wishOp(mine(a), { note: 'спросить про школу' })])
    await sync(b)
    await sync(a)
    await sync(b)
    expect(mine(a).note).toBe('спросить про школу')
    expect(mine(a).task_id).not.toBeNull()
  })
})
