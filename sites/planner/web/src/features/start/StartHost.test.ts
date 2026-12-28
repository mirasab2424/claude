import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { today } from '@/core/dates'
import { clearLocal, useStore } from '@/core/store'
import { syncState } from '@/core/sync'
import { hintKey, START_KEY } from './logic'
import StartHost from './StartHost.vue'
import { useStart } from './useStart'

const store = useStore()
async function show() {
  const page = { template: '<i />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', name: 'today', component: page }, { path: '/calendar', name: 'calendar', component: page }] })
  await router.push('/')
  const wrapper = mount(StartHost, { global: { plugins: [router], stubs: { StartSheet: { template: '<p class="sheet" />' } } } })
  await flushPromises()
  return { wrapper, router }
}

beforeEach(async () => {
  await clearLocal()
  syncState.lastSync = null
  useStart().open.value = false
})

it('ждёт первой синхронизации, чтобы не здороваться заново на втором устройстве', async () => {
  const { wrapper } = await show()
  expect(wrapper.find('.sheet').exists()).toBe(false)
  await store.setSetting(START_KEY, { finished_at: '2027-01-10T00:00:00.000Z', skipped: false })
  syncState.lastSync = '2027-01-10T00:00:00.000Z'
  await flushPromises()
  expect(wrapper.find('.sheet').exists()).toBe(false)
})

it('встречает нового человека, но не того, у кого уже есть свои дела', async () => {
  syncState.lastSync = '2027-01-10T00:00:00.000Z'
  const first = await show()
  expect(first.wrapper.find('.sheet').exists()).toBe(true)
  first.wrapper.unmount()
  useStart().open.value = false
  await store.createTask({ title: 'своё дело' })
  expect((await show()).wrapper.find('.sheet').exists()).toBe(false)
})

it('подсказка запоминается после ухода с экрана', async () => {
  syncState.lastSync = '2027-01-10T00:00:00.000Z'
  await store.setSetting(START_KEY, { finished_at: '2027-01-10T00:00:00.000Z', skipped: true })
  const task = await store.createTask({ title: 'дело', date: today() })
  const { wrapper, router } = await show()
  await store.startTimer(task.id)
  await flushPromises()
  expect(wrapper.find('.hint').exists()).toBe(false)
  await store.stopTimer()
  await flushPromises()
  expect(wrapper.find('.hint').text()).toContain('кружок')
  await router.push('/calendar')
  await flushPromises()
  expect(store.setting(hintKey('check'), false)).toBe(true)
  expect(store.setting(hintKey('move'), false)).toBe(false)
})
