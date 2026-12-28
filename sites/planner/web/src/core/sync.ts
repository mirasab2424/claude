import { reactive } from 'vue'
import { ApiError, api, isOffline } from './api'
import { serverNow, setClockOffset } from './dates'
import { DEMO, db, getMeta, keyOf, setMeta, WEAK_TIME, type Dirty } from './db'
import { hasUnsaved, mergeRemote, onLocalChange, saveState, showRows, type Changes } from './store'
import type { TableName } from './types'

export interface Rejected {
  table: TableName
  id: string
  code: string
  message: string
}
interface SyncResponse {
  cursor: number
  has_more: boolean
  changes: Changes
  rejected: Rejected[]
}

export const syncState = reactive({
  status: 'idle' as 'idle' | 'syncing' | 'offline' | 'error' | 'signed-out',
  pending: 0,
  lastSync: null as string | null,
  error: '',
  rejected: [] as Rejected[],
})

/** Сколько строк шлём за раз; сервер принимает до 2000. */
const MAX_ROWS = 1500
const POLL_MS = 120_000

let clockBase: number | null = null
/** Разница часов и счётчика времени работы страницы меняется, только если часы перевели. */
const clockDrift = () => Date.now() - performance.now()

/**
 * Перед отправкой правок сверяем часы, если ещё не сверяли или их перевели. Иначе правка «из будущего» при повторе
 * запроса каждый раз получала бы новое время и затирала более свежие правки с других устройств.
 */
const clockKnown = () => clockBase !== null && Math.abs(clockDrift() - clockBase) < 2000
async function checkClock(): Promise<void> {
  if (clockKnown()) return
  const start = performance.now()
  const before = clockDrift()
  const { server_time } = await api<{ server_time: string }>('GET', '/ping')
  const trip = performance.now() - start
  const drift = clockDrift()
  // Часы перевели прямо во время проверки: результат ничего не значит, проверим в следующий круг.
  if (Math.abs(drift - before) > 1000) return
  const offset = Math.round(Date.parse(server_time) + trip / 2 - performance.now() - drift)
  setClockOffset(Math.abs(offset) > Math.max(1000, trip) ? offset : 0)
  clockBase = drift
}

/** Группирует неотправленные поля по времени правки: у каждого поля остаётся своё время. */
async function collect() {
  const dirty: Dirty[] = []
  const changes: Partial<Record<TableName, Record<string, unknown>[]>> = {}
  let count = 0
  // Правка могла появиться только что: без сверенных часов её не отправляем, следующий круг сверит.
  // Секунда запаса: быстрые правки подряд получают время на миллисекунды вперёд.
  const now = new Date(serverNow()).toISOString()
  const limit = new Date(serverNow() + 1000).toISOString()
  if (!clockKnown()) return { dirty, changes }
  await db.transaction('rw', db.records, db.dirty, async () => {
    const queue = (await db.dirty.toArray()).filter((d) => !d.held)
    for (const d of queue) {
      const size = new Set(Object.values(d.fields)).size
      if (dirty.length && count + size > MAX_ROWS) break
      count += size
      let ahead = false
      for (const [f, at] of Object.entries(d.fields)) if (at > limit) { d.fields[f] = now; ahead = true }
      if (ahead) await db.dirty.put(d)
      dirty.push(d)
    }
    const records = await db.records.bulkGet(dirty.map((d) => d.key))
    dirty.forEach((d, i) => {
      const value = records[i]?.value as Record<string, unknown> | undefined
      if (!value) return
      const byTime = new Map<string, Record<string, unknown>>()
      for (const [field, at] of Object.entries(d.fields)) {
        if (!byTime.has(at)) byTime.set(at, { id: d.id, updated_at: at })
        byTime.get(at)![field] = value[field]
      }
      const rows = [...byTime.values()].sort((a, b) => (String(a.updated_at) < String(b.updated_at) ? -1 : 1))
      ;(changes[d.table] ??= []).push(...rows)
    })
  })
  return { dirty, changes }
}

const allFields = (value: object, at: string) =>
  Object.fromEntries(Object.keys(value).filter((k) => !['id', 'updated_at', 'number'].includes(k)).map((f) => [f, at]))

/** Сервер восстановили из старой копии: отправляем ему всё, что есть здесь. */
async function queueEverything() {
  const queued = new Map((await db.dirty.toArray()).map((d) => [d.key, d]))
  const rows = await db.records.toArray()
  await db.dirty.bulkPut(rows.map(({ key, table, value }) => {
    const d = queued.get(key)
    return { ...d, key, table, id: value.id, fields: { ...allFields(value, value.updated_at), ...d?.fields } }
  }))
}

/** Убирает из очереди отправленное. Поле, изменённое во время запроса, имеет новое время и остаётся. */
async function clearSent(dirty: Dirty[], rejected: Rejected[]) {
  const refused = new Map(rejected.map((r) => [keyOf(r.table, r.id), r]))
  const queued = await db.dirty.bulkGet(dirty.map((d) => d.key))
  const put: Dirty[] = []
  const drop: string[] = []
  for (const [i, sent] of dirty.entries()) {
    const now = queued[i]
    if (!now) continue
    const no = refused.get(sent.key)
    if (no) {
      const row = no.code === 'missing' && !sent.full ? await db.records.get(sent.key) : undefined
      // Записи на сервере нет: отправим её целиком. Остальные поля человек сейчас не менял, поэтому время у них слабое.
      if (row) put.push({ ...now, full: true, fields: { ...allFields(row.value, WEAK_TIME), ...now.fields } })
      else if (Object.entries(now.fields).every(([f, at]) => sent.fields[f] === at)) put.push({ ...now, held: { code: no.code, message: no.message } })
      continue
    }
    for (const [f, at] of Object.entries(sent.fields)) if (now.fields[f] === at) delete now.fields[f]
    if (Object.keys(now.fields).length) put.push({ ...now, full: undefined })
    else drop.push(sent.key)
  }
  await db.dirty.bulkPut(put)
  await db.dirty.bulkDelete(drop)
}

async function countPending() {
  const all = await db.dirty.toArray()
  const held = all.filter((d) => d.held)
  syncState.pending = all.length
  syncState.rejected = held.map((d) => ({ table: d.table, id: d.id, ...d.held! }))
  return all.length - held.length
}

async function round(): Promise<boolean> {
  if (await countPending()) await checkClock()
  const { dirty, changes } = await collect()
  const cursor = await getMeta('cursor', 0)
  const res = await api<SyncResponse>('POST', '/sync', { cursor, changes })
  // Один шаг: если страницу закроют посередине, всё повторится целиком и ничего не потеряется.
  const rows = await db.transaction('rw', db.records, db.dirty, db.meta, async () => {
    await clearSent(dirty, res.rejected)
    if (res.cursor < cursor) await queueEverything()
    const merged = await mergeRemote(res.changes)
    await setMeta('cursor', res.cursor)
    return merged
  })
  showRows(rows)
  return (await countPending()) > 0 || res.has_more
}

let running: Promise<void> | null = null
let again = false

export function syncNow(): Promise<void> {
  if (DEMO || syncState.status === 'signed-out') return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    syncState.status = 'syncing'
    try {
      const loop = async () => {
        // Предел только на случай ошибки: за раз приходит 500 записей.
        for (let i = 0; i < 2000 && (await round()); i++);
      }
      // Две вкладки не должны отправлять одно и то же одновременно.
      if (navigator.locks) await navigator.locks.request('planner-sync', loop)
      else await loop()
      syncState.status = 'idle'
      syncState.error = ''
      syncState.lastSync = new Date().toISOString()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) syncState.status = 'signed-out'
      else syncState.status = isOffline(e) ? 'offline' : 'error'
      syncState.error = e instanceof Error ? e.message : String(e)
    } finally {
      await countPending()
      running = null
      if (again) {
        again = false
        schedule()
      }
    }
  })()
  return running
}

let timer: ReturnType<typeof setTimeout> | undefined
function schedule(ms = 2000) {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), ms)
}

export function startSync(): void {
  if (DEMO) return
  onLocalChange(() => {
    void countPending()
    schedule()
  })
  addEventListener('beforeunload', (e) => {
    if (saveState.failed && hasUnsaved()) e.preventDefault()
  })
  // Просим браузер не стирать данные сайта, когда на устройстве мало места.
  void navigator.storage?.persist?.().catch(() => {})
  addEventListener('online', () => schedule(0))
  document.addEventListener('visibilitychange', () => {
    // Уходим со страницы — отправляем сразу, вернулись — забираем новое.
    schedule(0)
  })
  setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow()
  }, POLL_MS)
  void syncNow()
}
