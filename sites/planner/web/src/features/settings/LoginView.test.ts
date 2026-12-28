import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { router } from '@/router'
import LoginView from './LoginView.vue'

afterEach(() => vi.unstubAllGlobals())
const open = async (needs_setup: boolean) => {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true, needs_setup }), { headers: { 'content-type': 'application/json' } }))
  vi.stubGlobal('fetch', fetch)
  const wrapper = mount(LoginView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

it('первый вход объясняет, откуда код, а пароль можно увидеть', async () => {
  const w = await open(true)
  expect(w.text()).toContain('Он приходит вместе с адресом нового сайта')
  const password = w.find('[autocomplete=new-password]')
  expect(password.attributes('type')).toBe('password')
  await w.find('[type=checkbox]').setValue(true)
  expect(password.attributes('type')).toBe('text')
})

it('обычный вход просит только логин и пароль', async () => {
  const w = await open(false)
  expect(w.text()).not.toContain('Код установки')
  expect(w.findAll('input:not([type=checkbox])')).toHaveLength(2)
})
