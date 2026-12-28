// @vitest-environment node
/**
 * Проверка сохранности: настоящий код сайта и настоящий сервер, несколько устройств по одной-две вкладки, случайные правки,
 * обрывы связи, повторы запросов, сбитые часы, закрытие вкладки посреди записи, сбои записи в браузере.
 *
 * Правило: если правку сделали, видя прежнее значение, прежнее значение не может остаться в конце.
 * Больше шагов: SIM_STEPS=5000 SIM_SEED=7 npx vitest run tests/sync-simulation.test.ts
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { AsyncLocalStorage } from 'node:async_hooks'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import type { TableName } from '@/core/types'

const STEPS = Number(process.env.SIM_STEPS ?? 700)
const SEED = Number(process.env.SIM_SEED ?? 1)
const PORT = 18000 + (process.pid % 2000)
const BASE = `http://127.0.0.1:${PORT}`
const server = resolve(import.meta.dirname, '../../server')
const ready = existsSync(join(server, 'vendor/autoload.php'))

let state = SEED
const rnd = () => {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const chance = (p: number) => rnd() < p
const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)]!
const RealDate = Date
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

interface Device { name: string; idb: IDBFactory; token: string; skew: number; online: boolean; tabs: Tab[]; lock: Tab | null }
interface Tab {
  device: Device; dead: boolean; killIn: number | null; hear: ((e: { data: unknown }) => void)[]
  store: typeof import('@/core/store'); sync: typeof import('@/core/sync'); db: typeof import('@/core/db')
}
const current = new AsyncLocalStorage<Tab>()
const stats = { edits: 0, requests: 0, lostBefore: 0, lostAfter: 0, repeated: 0, killed: 0, failedWrites: 0, clockJumps: 0 }
let calm = false

class SkewedDate extends RealDate {
  constructor(...args: unknown[]) {
    if (args.length) super(...(args as [number]))
    else super(SkewedDate.now())
  }
  static now() { return RealDate.now() + (current.getStore()?.device.skew ?? 0) }
}

async function fakeFetch(path: string, init: RequestInit): Promise<Response> {
  const tab = current.getStore()!
  const { device } = tab
  const send = () => realFetch(BASE + path, { ...init, credentials: undefined, cache: undefined, headers: { ...(init.headers as object), Authorization: `Bearer ${device.token}` } })
  const never = () => new Promise<never>(() => {})
  await sleep(rnd() * 4)
  if (tab.dead) return never()
  history.push(`${RealDate.now()} ${device.name} skew=${device.skew} ${init.body ?? path}`)
  if (!device.online || (!calm && chance(0.1))) { stats.lostBefore++; throw new TypeError('нет сети') }
  stats.requests++
  const res = await send()
  if (!calm && chance(0.1)) {
    // Тот же запрос доходит до сервера ещё раз, позже.
    stats.repeated++
    late.push(sleep(rnd() * 80).then(send).then((r) => r.arrayBuffer()))
  }
  await sleep(rnd() * 4)
  if (tab.dead) return never()
  if (!calm && chance(0.12)) { stats.lostAfter++; throw new TypeError('ответ потерян') }
  return res
}
const realFetch = globalThis.fetch
/** Все запросы: по ним видно, где пропала правка. */
const history: string[] = []
const late: Promise<unknown>[] = []

class Channel {
  tab = opening!
  addEventListener(_: string, fn: (e: { data: unknown }) => void) { this.tab.hear.push(fn) }
  postMessage(data: unknown) {
    for (const other of this.tab.device.tabs) {
      if (other !== this.tab) setTimeout(() => { if (!other.dead) current.run(other, () => other.hear.forEach((fn) => fn({ data }))) }, rnd() * 15)
    }
  }
}
const locks = {
  async request(_: string, fn: () => Promise<unknown>) {
    const tab = current.getStore()!
    while (tab.device.lock && !tab.device.lock.dead) await sleep(1)
    tab.device.lock = tab
    try { return await fn() } finally { if (tab.device.lock === tab) tab.device.lock = null }
  },
}

let opening: Tab | null = null
async function openTab(device: Device): Promise<Tab> {
  const tab = { device, dead: false, killIn: null, hear: [] } as unknown as Tab
  opening = tab
  Dexie.dependencies.indexedDB = device.idb as unknown as IDBFactory
  vi.resetModules()
  tab.db = await import('@/core/db')
  tab.store = await import('@/core/store')
  tab.sync = await import('@/core/sync')
  opening = null
  tab.store.registerRepeat((_rule, _date, after) => new RealDate(RealDate.parse(`${after}T00:00:00Z`) + 86400000).toISOString().slice(0, 10))
  const { db } = tab.db
  /** Обрыв между шагами записи: закрытая вкладка дальше ничего не делает. Внутри шага база сама откатывает всё. */
  const guard = (target: object, name: string, failing: boolean) => {
    const real = (target as Record<string, (...a: unknown[]) => unknown>)[name]!.bind(target)
    ;(target as Record<string, unknown>)[name] = (...args: unknown[]) => {
      if (!Dexie.currentTransaction) {
        if (tab.killIn !== null && --tab.killIn < 0) tab.dead = true
        if (tab.dead) return new Promise(() => {})
        if (failing && !calm && chance(0.01)) { stats.failedWrites++; return Dexie.Promise.reject(new Error('Диск переполнен')) }
      }
      return real(...args)
    }
  }
  guard(db, 'transaction', true)
  guard(db.meta, 'put', false)
  guard(db.dirty, 'put', false)
  await current.run(tab, () => tab.store.loadAll())
  device.tabs.push(tab)
  return tab
}

/** Значения, которые кто-то видел и заменил: такое значение не должно вернуться. */
const replaced = new Set<string>()
const made = new Set<string>()
const created: { table: TableName; id: string }[] = []
let counter = 0

type Row = Record<string, unknown>
const TEXT: [TableName, string[]][] = [
  ['tasks', ['title', 'notes']], ['task_comments', ['body']], ['places', ['name', 'note']], ['visits', ['note']],
]
const mark = (table: string, id: string, field: string, v: unknown) => `${table}:${id}:${field}=${JSON.stringify(v)}`

async function write(tab: Tab, table: TableName, id: string, patch: Row, extra: Row = {}) {
  const store = tab.store.useStore()
  const old = store.get(table, id) as unknown as Row | undefined
  const before = Object.keys(patch).map((f) => (old ? mark(table, id, f, old[f]) : ''))
  const seenAt = RealDate.now()
  await store.commit([{ table, id, patch: { ...extra, ...patch } } as never])
  stats.edits++
  history.push(`${seenAt} ПРАВКА ${tab.device.name} skew=${tab.device.skew} ${before} -> ${JSON.stringify(patch)} ${(store.get(table, id) as unknown as Row).updated_at}`)
  for (const [f, v] of Object.entries(patch)) made.add(mark(table, id, f, v))
  before.filter(Boolean).forEach((x) => replaced.add(x))
}

async function edit(tab: Tab) {
  const store = tab.store.useStore()
  const value = `${tab.device.name}#${++counter}`
  const what = rnd()
  if (what < 0.2 || !store.tasks.length) {
    const id = crypto.randomUUID()
    const [table, fields] = store.tasks.length ? pick(TEXT) : TEXT[0]!
    const link = store.tasks.length ? pick(store.tasks).id : null
    const need: Row = table === 'tasks' ? { title: value, repeat_rule: chance(0.3) ? 'FREQ=DAILY' : null, date: '2026-12-28' }
      : table === 'places' ? { name: value, lat: 1, lng: 2 }
      : table === 'visits' ? { place_id: crypto.randomUUID(), date: '2026-12-28' } : { task_id: link }
    await write(tab, table, id, { [fields.at(-1)!]: value }, need)
    created.push({ table, id })
  } else if (what < 0.32) {
    // Одинаковый id на всех устройствах.
    const week = `2026-12-0${1 + Math.floor(rnd() * 5)}`
    const { uuidv5 } = await import('@/core/uuid')
    if (chance(0.5)) await write(tab, 'reviews', uuidv5(`review:week:${week}`), { note: value }, { period: 'week', period_start: week })
    else await write(tab, 'reviews', uuidv5(`review:week:${week}`), { moved_task_ids: [value] }, { period: 'week', period_start: week })
  } else if (what < 0.42) {
    const t = pick(store.tasks)
    await (t.status === 'open' ? store.finishTask(t.id) : store.reopenTask(t.id))
    stats.edits++
  } else if (what < 0.45) {
    const undo = await store.remove('tasks', pick(store.tasks).id)
    if (chance(0.7)) await undo()
  } else {
    const [table, fields] = pick(TEXT)
    const list = ({ tasks: store.tasks, task_comments: store.comments, places: store.places, visits: store.visits } as Record<string, { id: string }[]>)[table]!
    if (list.length) await write(tab, table, pick(list.slice(-12)).id, { [pick(fields)]: value })
  }
}

let php: ChildProcess | undefined
let dir = ''
const env = () => ({ ...process.env, APP_ENV: 'local', APP_KEY: `base64:${Buffer.alloc(32, 7).toString('base64')}`, DB_DATABASE: join(dir, 'db.sqlite'), PLANNER_SETUP_CODE: 'sim', LOG_CHANNEL: 'stderr', PHP_CLI_SERVER_WORKERS: '4', BCRYPT_ROUNDS: '4', CACHE_STORE: 'array' })

beforeAll(async () => {
  if (!ready) return
  dir = mkdtempSync(join(tmpdir(), 'planner-sim-'))
  writeFileSync(join(dir, 'db.sqlite'), '')
  execFileSync('php', ['artisan', 'migrate', '--force'], { cwd: server, env: env() })
  // Своя группа процессов: рабочие процессы PHP иначе переживают остановку.
  php = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', 'public', 'public/index.php'], { cwd: server, env: env(), stdio: 'ignore', detached: true })
  for (let i = 0; i < 100; i++) if (await realFetch(`${BASE}/api/v1/ping`).then((r) => r.ok, () => false)) break; else await sleep(50)
}, 60_000)
afterAll(() => {
  if (php?.pid) process.kill(-php.pid)
  if (dir) rmSync(dir, { recursive: true, force: true })
  vi.unstubAllGlobals()
})

const post = async (path: string, body: object, token = '') => {
  const r = await realFetch(`${BASE}/api/v1${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Planner': '1', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const data = await r.json()
  if (!r.ok) throw new Error(`${path}: ${JSON.stringify(data)}`)
  return data
}

test.skipIf(!ready)(`ни одна правка не пропадает, устройства сходятся (${STEPS} шагов)`, async () => {
  const main = await post('/auth/setup', { code: 'sim', login: 'sim', name: 'Тест', password: 'password-sim', device: 'phone', kind: 'android' })
  vi.stubGlobal('Date', SkewedDate)
  vi.stubGlobal('fetch', fakeFetch)
  vi.stubGlobal('BroadcastChannel', Channel)
  vi.stubGlobal('navigator', { locks, userAgent: 'sim' })
  Dexie.dependencies.IDBKeyRange = IDBKeyRange

  const devices: Device[] = []
  for (const name of ['phone', 'laptop', 'tablet']) {
    const token = devices.length ? (await post('/auth/login', { login: 'sim', password: 'password-sim', device: name, kind: 'android' })).token : main.token
    const device: Device = { name, idb: new IDBFactory(), token, skew: 0, online: true, tabs: [], lock: null }
    devices.push(device)
    await openTab(device)
  }
  await openTab(devices[1]!)

  const work = new Set<Promise<unknown>>()
  /** Не ждём: действия идут внахлёст, как у живого человека. Закрытая вкладка не отвечает никогда. */
  const go = (tab: Tab, fn: () => Promise<unknown>) => {
    const p = current.run(tab, fn).catch((e) => { if (!/Диск/.test(String(e))) throw e }).finally(() => work.delete(p))
    work.add(p)
  }
  const settle = () => Promise.race([Promise.all(work), sleep(3000)])

  for (let step = 0; step < STEPS; step++) {
    const device = pick(devices)
    const tab = pick(device.tabs)
    const what = rnd()
    if (what < 0.72) go(tab, () => edit(tab))
    else if (what < 0.9) go(tab, () => tab.sync.syncNow())
    else if (what < 0.94) device.online = !device.online
    else if (what < 0.965) {
      device.skew = pick([0, 0, 3 * 60e3, -3600e3, 3600e3, -400 * 864e5, 400 * 864e5])
      stats.clockJumps++
    } else if (what < 0.985) {
      // Вкладку закрыли через несколько шагов записи, потом открыли снова.
      tab.killIn = Math.floor(rnd() * 4)
      go(tab, () => edit(tab))
      go(tab, () => tab.sync.syncNow())
      await sleep(rnd() * 30)
      tab.dead = true
      stats.killed++
      work.clear()
      device.tabs.splice(device.tabs.indexOf(tab), 1)
      await openTab(device)
    }
    if (chance(0.5)) await sleep(rnd() * 3)
  }

  await settle()
  await Promise.all(late)
  calm = true
  for (const d of devices) d.online = true
  for (let i = 0; i < 4; i++) for (const d of devices) for (const t of d.tabs) await current.run(t, async () => { await t.sync.syncNow(); await t.sync.syncNow() })
  await sleep(100)
  vi.unstubAllGlobals()

  const { tables } = await (await realFetch(`${BASE}/api/v1/export`, { headers: { Authorization: `Bearer ${main.token}`, Accept: 'application/json' } })).json()
  expect(tables, 'сервер отдал выгрузку').toBeTruthy()
  const live = new Map<string, Row>()
  for (const [table, rows] of Object.entries(tables as Record<string, Row[]>)) for (const r of rows) live.set(`${table}:${r.id}`, r)

  const problems: string[] = []
  const all = new Map<string, Row>()
  for (const d of devices) {
    const stored = new Map((await d.tabs[0]!.db.db.records.toArray()).map((r) => [r.key, r.value as unknown as Row]))
    if (await d.tabs[0]!.db.db.dirty.count()) problems.push(`${d.name}: остались неотправленные правки`)
    for (const [key, row] of live) {
      const mine = stored.get(key)
      if (JSON.stringify(sorted(mine)) !== JSON.stringify(sorted(row))) problems.push(`${d.name}: ${key} отличается от сервера: ${Object.keys(row).filter((f) => JSON.stringify(mine?.[f]) !== JSON.stringify(row[f]))}`)
    }
    for (const [key, row] of stored) {
      if (!row.deleted_at && !live.has(key)) problems.push(`${d.name}: лишняя запись ${key}`)
      all.set(key, row)
      for (const t of d.tabs) {
        const [table, id] = key.split(':') as [TableName, string]
        if (JSON.stringify(sorted(t.store.useStore().get(table, id) as unknown as Row)) !== JSON.stringify(sorted(row))) problems.push(`${d.name}: на экране не то, что сохранено, ${key}`)
      }
    }
  }
  for (const { table, id } of created) if (!all.has(`${table}:${id}`)) problems.push(`пропала запись ${table}:${id}`)
  for (const [key, row] of all) {
    for (const [f, v] of Object.entries(row)) if (replaced.has(`${key}:${f}=${JSON.stringify(v)}`)) problems.push(`правка пропала: вернулось старое ${key}.${f} = ${JSON.stringify(v)}`)
  }
  const touched = new Set([...made].map((m) => m.slice(0, m.indexOf('='))))
  for (const t of touched) {
    const [table, id, f] = t.split(':') as [string, string, string]
    const v = all.get(`${table}:${id}`)?.[f]
    if (!made.has(`${t}=${JSON.stringify(v)}`) && !/^"?\w+#\d+/.test(String(v))) problems.push(`правка пропала: ${t} = ${JSON.stringify(v)}`)
  }
  process.stdout.write(`seed ${SEED} ${JSON.stringify({ ...stats, records: all.size, problems: problems.length })}\n`)
  if (problems.length && process.env.SIM_LOG) writeFileSync(process.env.SIM_LOG, [...problems, '', ...history].join('\n'))
  expect(problems.slice(0, 15)).toEqual([])
}, 600_000)

const sorted = (r: Row | undefined) => r && Object.fromEntries(Object.entries(r).sort(([a], [b]) => a.localeCompare(b)))
