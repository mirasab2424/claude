import { reactive } from 'vue'
import { api, ApiError } from './api'
import { DEMO, db, getMeta, setMeta } from './db'
import { defaultAreaOps, testDataOps } from './seed'
import { clearLocal, loadAll, useStore } from './store'
import { startSync, syncNow, syncState } from './sync'

export interface User { id: string; login: string; name: string }
export interface Device { id: string; name: string; kind: 'web' | 'android'; last_used_at: string; current: boolean }

export const session = reactive({ user: null as User | null })

/** Имя устройства для списка входов. */
function deviceName(): string {
  const ua = navigator.userAgent
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Linux'
  const app = /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Edg\//.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /Chrome/.test(ua) ? 'Chrome' : 'Safari'
  return `${app}, ${os}`
}

export async function boot(): Promise<void> {
  await loadAll()
  if (DEMO) {
    session.user = { id: 'demo', login: 'demo', name: 'Тест' }
    if (!(await db.records.count())) await useStore().commit([...defaultAreaOps(), ...testDataOps()])
    return
  }
  // Сеть не ждём: с сохранённым входом сайт открывается сразу и без интернета.
  session.user = await getMeta<User | null>('user', null)
  if (session.user) startSync()
}

async function enter(path: string, body: object): Promise<void> {
  const { user } = await api<{ user: User }>('POST', path, { ...body, device: deviceName(), kind: 'web' })
  const known = await getMeta<User | null>('user', null)
  // Данные другого человека на общем устройстве не смешиваем.
  if (known && known.id !== user.id) await clearLocal()
  await setMeta('user', user)
  session.user = user
  const first = syncState.status !== 'signed-out'
  syncState.status = 'idle'
  if (first) startSync()
  else void syncNow()
}
export const login = (login: string, password: string) => enter('/auth/login', { login, password })
export const setup = (form: { code: string; login: string; name: string; password: string }) => enter('/auth/setup', form)

/** Выход стирает данные из этого браузера, на сервере они остаются. */
export async function logout(): Promise<void> {
  await api('POST', '/auth/logout').catch((e) => {
    if (!(e instanceof ApiError && e.status === 401)) throw e
  })
  await clearLocal()
  location.assign('/login')
}
