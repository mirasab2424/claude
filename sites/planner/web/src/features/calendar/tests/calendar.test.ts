import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { today } from '@/core/dates'
import { clearLocal, useStore } from '@/core/store'
import { useToast } from '@/ui'
import CalendarView from '../CalendarView.vue'
import { DEFAULT_DAY_HOURS, readDayHours } from '../dayHours'
import { addDays, dayAndMonth, periodOf } from '../logic/dates'

const store = useStore()

async function show(query = '') {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/calendar', component: CalendarView }] })
  await router.push(`/calendar${query}`)
  return { router, page: mount(CalendarView, { global: { plugins: [router] }, attachTo: document.body }) }
}

beforeEach(async () => {
  // Среда, утро. Подменяем только дату: таймеры нужны базе в браузере.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 6, 9) })
  document.body.innerHTML = ''
  localStorage.clear()
  await clearLocal()
})
afterEach(() => void vi.useRealTimers())

it('ссылка с датой открывает этот день, а неверная дата — сегодня', async () => {
  expect((await show('?date=2027-03-08')).page.get('h2').text()).toBe('Понедельник, 8 марта')
  expect((await show('?date=2027-13-99')).page.get('h2').text()).toContain(dayAndMonth(today()))
})

it('перенос без перетаскивания: в два касания и с отменой', async () => {
  const task = await store.createTask({ title: 'Тест: перенос', date: today(), start_time: '10:00' })
  const { page } = await show('?view=day')
  await page.get('[aria-label="Перенести: Тест: перенос"]').trigger('click')
  await page.findAll('.cal-quick button').find(button => button.text().startsWith('Завтра'))!.trigger('click')
  await vi.waitFor(() => expect(useToast().toast.value?.text).toBe('Перенесено на 7 января, 10:00'))
  expect(store.get('tasks', task.id)).toMatchObject({ date: addDays(today(), 1), start_time: '10:00', moved_count: 1 })

  useToast().undo()
  await flushPromises()
  expect(store.get('tasks', task.id)).toMatchObject({ date: today(), moved_count: 0 })
})

it('выбрать день задаче недели — не откладывание, счётчик переносов не растёт', async () => {
  const task = await store.createTask({ title: 'Тест: неделя', horizon: 'week', date: periodOf('week', today()).from, duration_min: 30 })
  const { page } = await show('?view=week')
  await page.findAll('button').find(button => button.text() === 'Собрать неделю')!.trigger('click')
  await flushPromises()
  await page.findAll('button').find(button => button.text() === 'Принять всё')!.trigger('click')
  await vi.waitFor(() => expect(store.get('tasks', task.id)!.horizon).toBe('day'))
  // Сегодня часть дня уже прошла, поэтому самый свободный день — завтра.
  expect(store.get('tasks', task.id)).toMatchObject({ horizon: 'day', date: '2027-01-07', moved_count: 0 })
})

it('испорченная настройка часов не ломает календарь', () => {
  expect(readDayHours(null)).toEqual(DEFAULT_DAY_HOURS)
  expect(readDayHours({ awake: { start: '9', end: '25:00' }, work: [{ start: '10:00', end: '12:00' }, 'x'], routine_min: 'много' }))
    .toEqual({ ...DEFAULT_DAY_HOURS, work: [{ start: '10:00', end: '12:00' }, null, null, null, null, null, null] })
})
