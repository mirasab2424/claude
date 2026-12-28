import { reactive } from 'vue'
import { ApiError, api, isOffline } from './api'
import { DEMO, db, getMeta, keyOf, setMeta } from './db'
import { applyRemote, onLocalChange } from './store'
import type { AnyRecord, TableName } from './types'

export interface Rejected {
  table: TableName
  id: string
  code: string
  message: string
}
interface SyncResponse {
  cursor: number
  has_more: boolean
  changes: Partial<Record<TableName, AnyRecord[]>>
  rejected: Rejected[]
}

export const syncState = reactive({
  status: 'idle' as 'idle' | 'syncing' | 'offline' | 'error' | 'signed-out',
  pending: 0,
  lastSync: null as string | null,
  error: '',
  rejected: [] as Rejected[],
})

const LIMIT = 200
const POLL_MS = 120_000

/** Группирует неотправленные поля по времени правки: у каждого поля остаётся своё время. */
async function collect() {
  const dirty = await db.dirty.limit(LIMIT).toArray()
  const records = await db.records.bulkGet(dirty.map((d) => d.key))
  const changes: Partial<Record<TableName, Record<string, unknown>[]>> = {}
  dirty.forEach((d, i) => {
    const value = records[i]?.value as Record<string, unknown> | undefined
    if (!value) return
    const byTime = new Map<string, Record<string, unknown>>()
    for (const [field, at] of Object.entries(d.fields)) {
      if (!byTime.has(at)) byTime.set(at, { id: d.id, updated_at: at })
      byTime.get(at)![field] = value[field]
    }
    const rows = [...byTime.values()].sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at)))
    ;(changes[d.table] ??= []).push(...rows)
  })
  return { dirty, changes }
}

/** Записи, которой на сервере нет, отправляем целиком; остальные отказы показываем в настройках. */
async function handleRejected(rejected: Rejected[]) {
  for (const r of rejected) {
    const row = r.code === 'missing' ? await db.records.get(keyOf(r.table, r.id)) : undefined
    if (!row) {
      syncState.rejected.push(r)
      continue
    }
    const fields = Object.keys(row.value).filter((k) => !['id', 'updated_at', 'number'].includes(k))
    await db.dirty.put({ key: row.key, table: r.table, id: r.id, fields: Object.fromEntries(fields.map((f) => [f, row.value.updated_at])) })
  }
}

async function round(): Promise<boolean> {
  const { dirty, changes } = await collect()
  const res = await api<SyncResponse>('POST', '/sync', { cursor: await getMeta('cursor', 0), changes })
  await db.transaction('rw', db.dirty, async () => {
    for (const sent of dirty) {
      const now = await db.dirty.get(sent.key)
      if (!now) continue
      // Поле, изменённое во время запроса, имеет новое время и остаётся в очереди.
      for (const [f, at] of Object.entries(sent.fields)) if (now.fields[f] === at) delete now.fields[f]
      if (Object.keys(now.fields).length) await db.dirty.put(now)
      else await db.dirty.delete(sent.key)
    }
  })
  await applyRemote(res.changes)
  await setMeta('cursor', res.cursor)
  await handleRejected(res.rejected)
  return res.has_more || (await db.dirty.count()) > 0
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
        for (let i = 0; i < 50 && (await round()); i++);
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
      syncState.pending = await db.dirty.count()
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
    void db.dirty.count().then((n) => (syncState.pending = n))
    schedule()
  })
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
