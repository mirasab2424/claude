import Dexie from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { vi } from 'vitest'

export const newDisk = () => new IDBFactory()

// Канал вкладок общий только у тех, у кого общая база: разные устройства друг друга не слышат.
const Channel = globalThis.BroadcastChannel
const names = new Map<object, string>()

/** Отдельная копия кода сайта: со своей базой это другое устройство, с общей — вторая вкладка. */
export async function open(disk = newDisk()) {
  Dexie.dependencies.indexedDB = disk as never
  Dexie.dependencies.IDBKeyRange = IDBKeyRange as never
  if (!names.has(disk)) names.set(disk, `disk-${names.size}`)
  globalThis.BroadcastChannel = class extends Channel {
    constructor(name: string) {
      super(`${name}:${names.get(disk)}`)
    }
  } as never
  vi.resetModules()
  const store = await import('@/core/store')
  const { db, getMeta, setMeta } = await import('@/core/db')
  const sync = await import('@/core/sync')
  const session = await import('@/core/session')
  await store.loadAll()
  return { store: store.useStore(), core: store, db, getMeta, setMeta, sync, session, disk }
}
export type Device = Awaited<ReturnType<typeof open>>

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
export const answer = (extra: object = {}) => json({ cursor: 1, has_more: false, changes: {}, rejected: [], ...extra })
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Подставной сервер: на сверку часов отвечает сам, остальные запросы отдаёт fn. */
export const fakeServer = (fn: (url: string, init: RequestInit) => unknown) =>
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) =>
    url.endsWith('/ping') ? json({ ok: true, server_time: new Date().toISOString() }) : fn(url, init))
