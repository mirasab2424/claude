import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { getMeta } from '@/core/db'
import { boot, session } from '@/core/session'

afterEach(() => vi.unstubAllGlobals())
const user = { id: 'u1', login: 'test', name: 'Тест' }
function server(status: number) {
  const fetch = vi.fn(async (url: string) =>
    new Response(JSON.stringify(status === 200 && url.endsWith('/me') ? { user, devices: [] } : { error: { code: 'auth', message: 'Войдите' } }), {
      status, headers: { 'content-type': 'application/json' },
    }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

it('обычный браузер без сохранённого входа сервер не спрашивает', async () => {
  const fetch = server(200)
  await boot()
  expect(session.user).toBeNull()
  expect(fetch).not.toHaveBeenCalled()
})

it('в приложении сайт узнаёт вход по cookie, а без неё просит войти', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android LifeplanApp/1')
  server(401)
  await boot()
  expect(session.user).toBeNull()
  server(200)
  await boot()
  expect(session.user).toEqual(user)
  expect(await getMeta('user', null)).toEqual(user)
})
