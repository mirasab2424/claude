import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { clearLocal, registerRepeat, useStore } from '@/core/store'
import { nextDate } from '@/features/capture/repeat'
import { useToast } from '@/ui'
import { DAY_PLAN_KEY, pruneAuto, readMemory } from '../apply'
import PlanButton from '../PlanButton.vue'
import PlanSheet from '../PlanSheet.vue'
import { make } from './make'

const store = useStore()
const WED = '2027-01-06'
registerRepeat(nextDate)

async function show(date = WED) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
  await router.push('/')
  const page = mount(PlanSheet, { props: { date }, global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return page
}
const press = async (page: Awaited<ReturnType<typeof show>>, text: string) => {
  await page.findAll('button').find(button => button.text() === text || button.attributes('aria-label') === text)!.trigger('click')
  await flushPromises()
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 6, 9) })
  document.body.innerHTML = ''
  useToast().dismiss()
  await clearLocal()
})
afterEach(() => void vi.useRealTimers())

it('«Принять всё» записывает время, шаг к цели и память; одна отмена возвращает как было', async () => {
  const own = await store.createTask({ title: 'Дело', date: WED })
  const week = await store.createTask({ title: 'Неделя', horizon: 'week', date: '2027-01-04', duration_min: 60 })
  const goal = await store.createTask({ title: 'Цель', horizon: 'month', date: '2027-01-01' })
  const page = await show()
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(page.emitted('close')).toBeTruthy())
  expect(store.get('tasks', own.id)).toMatchObject({ start_time: '09:00', duration_min: 30, moved_count: 0 })
  expect(store.get('tasks', week.id)).toMatchObject({ horizon: 'day', date: WED, moved_count: 0 })
  const step = store.tasks.find(task => task.parent_id === goal.id)!
  expect(step).toMatchObject({ title: 'Цель', horizon: 'day', date: WED })
  expect(readMemory(store.setting(DAY_PLAN_KEY, null)).auto).toMatchObject({ [own.id]: '09:00', [step.id]: step.start_time })

  useToast().undo()
  await vi.waitFor(() => expect(store.get('tasks', own.id)).toMatchObject({ start_time: null, duration_min: null }))
  await vi.waitFor(() => expect(store.tasks).toHaveLength(3))
  expect(store.get('tasks', week.id)).toMatchObject({ horizon: 'week', date: '2027-01-04' })
})

it('принять можно одно дело, остальные остаются предложением', async () => {
  await store.createTasks([{ title: 'Первое', date: WED }, { title: 'Второе', date: WED }])
  const page = await show()
  await press(page, 'Принять: Второе')
  await vi.waitFor(() => expect(store.tasks.find(task => task.title === 'Второе')!.start_time).not.toBeNull())
  expect(store.tasks.find(task => task.title === 'Первое')!.start_time).toBeNull()
  expect(page.emitted('close')).toBeFalsy()
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
  expect(page.find('[aria-label="Принять: Первое"]').exists()).toBe(true)
  expect(page.find('[aria-label="Принять: Второе"]').exists()).toBe(false)
})

it('убранное дело дня попадает в переносы, и его можно вернуть', async () => {
  const task = await store.createTask({ title: 'Дело', date: WED })
  const page = await show()
  await press(page, 'Убрать: Дело')
  expect(page.text()).toContain('Перенести: завтра')
  await press(page, 'Вернуть')
  expect(page.text()).not.toContain('Чем пожертвовать')
  await press(page, 'Убрать: Дело')
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(store.get('tasks', task.id)).toMatchObject({ date: '2027-01-07', start_time: null, moved_count: 1 }))
  // Запись заканчивается сообщением: без ожидания оно попало бы в следующий тест.
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
})

it('лишний повтор пропускается, следующий остаётся в своём дне, отмена убирает его', async () => {
  vi.setSystemTime(new Date(2027, 0, 6, 22, 50))
  const task = await store.createTask({ title: 'Слова', date: WED, repeat_rule: 'FREQ=DAILY', duration_min: 30 })
  const page = await show()
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(store.get('tasks', task.id)!.status).toBe('skipped'))
  expect(store.tasks.filter(one => one.status === 'open').map(one => one.date)).toEqual(['2027-01-07'])
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
  useToast().undo()
  await vi.waitFor(() => expect(store.tasks.map(one => [one.id, one.status])).toEqual([[task.id, 'open']]))
})

it('убранная идея не возвращается при следующей перестройке дня', async () => {
  await store.createTasks([{ title: 'Идея' }, { title: 'Дело', date: WED }])
  const page = await show()
  await press(page, 'Убрать: Идея')
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(page.emitted('close')).toBeTruthy())
  expect((await show()).text()).not.toContain('Идея')
  expect((await show('2027-01-07')).text()).toContain('Идея')
})

it('сдвинутый сегодня повтор завтра возвращается на своё время', async () => {
  const run = await store.createTask({ title: 'Бег', date: WED, start_time: '07:30', duration_min: 30, repeat_rule: 'FREQ=DAILY' })
  await press(await show(), 'Принять: Бег')
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
  expect(store.get('tasks', run.id)!.start_time).toBe('09:00')
  await store.finishTask(run.id)
  vi.setSystemTime(new Date(2027, 0, 7, 6))
  useToast().dismiss()
  const page = await show('2027-01-07')
  expect(page.text()).toContain('Возвращается на обычное время')
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
  expect(store.tasks.find(task => task.status === 'open')!.start_time).toBe('07:30')
  expect(readMemory(store.setting(DAY_PLAN_KEY, null))).toEqual({ auto: {}, home: {}, dropped: null })
})

it('время, выбранное в плане, становится своим: планировщик его не запоминает как подвижное', async () => {
  const task = await store.createTask({ title: 'Дело', date: WED, duration_min: 30 })
  const page = await show()
  await page.get('[aria-label="Другое время: Дело"]').setValue('19:20')
  await flushPromises()
  expect(page.text()).toContain('Время выбрали вы')
  await press(page, 'Принять всё')
  await vi.waitFor(() => expect(useToast().toast.value).not.toBeNull())
  expect(store.get('tasks', task.id)!.start_time).toBe('19:20')
  expect(readMemory(store.setting(DAY_PLAN_KEY, null)).auto).toEqual({})
})

it('кнопка называет то, что сейчас полезно: день, остаток дня или завтра', async () => {
  const label = async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
    const page = mount(PlanButton, { props: { date: WED }, global: { plugins: [router] } })
    await flushPromises()
    return page.text()
  }
  expect(await label()).toBe('')
  await store.createTask({ title: 'Завтра', date: '2027-01-07' })
  expect(await label()).toBe('Собрать день')
  vi.setSystemTime(new Date(2027, 0, 6, 21, 30))
  expect(await label()).toBe('Собрать завтра')
  await store.createTask({ title: 'Хвост', date: WED, start_time: '10:00', duration_min: 30 })
  expect(await label()).toBe('Перестроить остаток дня')
})

it('испорченная память не ломает план, устаревшая забывается', () => {
  for (const bad of [null, 'x', { auto: [1], dropped: 5 }, { auto: { a: 3 } }]) expect(readMemory(bad)).toEqual({ auto: {}, home: {}, dropped: null })
  const tasks = [make('a', { start_time: '10:00' }), make('b', { start_time: '11:00' }), make('c', { start_time: '12:00', status: 'done' })]
  expect(pruneAuto({ a: '10:00', b: '09:00', c: '12:00', gone: '08:00' }, tasks)).toEqual({ a: '10:00' })
})
