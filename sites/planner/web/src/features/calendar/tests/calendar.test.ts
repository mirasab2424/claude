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

it('несколько выбранных задач переносит разом: каждая со своим временем, отмена общая', async () => {
  const early = await store.createTask({ title: 'Тест: раз', date: today(), start_time: '10:00' })
  const late = await store.createTask({ title: 'Тест: два', date: today() })
  const other = await store.createTask({ title: 'Тест: три', date: today() })
  const { page } = await show('?view=week')
  await page.get('[aria-label="Выбрать несколько задач"]').trigger('click')
  for (const name of ['раз', 'два']) await page.findAll('.cal-chip__body').find(chip => chip.text().includes(name))!.trigger('click')
  expect(page.get('.cal-bar').text()).toContain('Выбрано: 2')
  await page.get('.cal-bar').findAll('button').find(button => button.text() === 'Перенести')!.trigger('click')
  await page.findAll('.cal-quick button').find(button => button.text().startsWith('Завтра'))!.trigger('click')
  await vi.waitFor(() => expect(useToast().toast.value?.text).toBe('Перенесены 2 задачи на 7 января'))
  expect([early, late, other].map(task => [store.get('tasks', task.id)!.date, store.get('tasks', task.id)!.start_time]))
    .toEqual([['2027-01-07', '10:00'], ['2027-01-07', null], ['2027-01-06', null]])
  expect(page.find('.cal-bar').exists()).toBe(false)

  useToast().undo()
  await flushPromises()
  expect([early, late].map(task => store.get('tasks', task.id)!.date)).toEqual(['2027-01-06', '2027-01-06'])
})

it('«Все» выбирает открытые задачи дня, удаление отменяется', async () => {
  await store.createTasks([1, 2, 3].map(n => ({ title: `Тест: импорт ${n}`, date: today() })))
  await store.createTask({ title: 'Тест: завтра', date: addDays(today(), 1) })
  const { page } = await show('?view=day')
  await page.get('[aria-label="Выбрать несколько задач"]').trigger('click')
  await page.findAll('.cal-bar button').find(button => button.text() === 'Все 3')!.trigger('click')
  await page.get('.cal-bar [aria-label="Удалить"]').trigger('click')
  await vi.waitFor(() => expect(useToast().toast.value?.text).toBe('Удалено: 3'))
  expect(store.tasks.map(task => task.title)).toEqual(['Тест: завтра'])
  useToast().undo()
  await vi.waitFor(() => expect(store.tasks).toHaveLength(4))
})

it('длину задачи меняют и стрелками', async () => {
  const task = await store.createTask({ title: 'Тест: длина', date: today(), start_time: '10:00', duration_min: 30 })
  const { page } = await show('?view=day')
  await page.get('[aria-label="Длина: Тест: длина"]').trigger('keydown', { key: 'ArrowDown' })
  await flushPromises()
  expect(store.get('tasks', task.id)!.duration_min).toBe(45)
})

it('испорченная настройка часов не ломает календарь', () => {
  expect(readDayHours(null)).toEqual(DEFAULT_DAY_HOURS)
  expect(readDayHours({ awake: { start: '9', end: '25:00' }, work: [{ start: '10:00', end: '12:00' }, 'x'], routine_min: 'много' }))
    .toEqual({ ...DEFAULT_DAY_HOURS, work: [{ start: '10:00', end: '12:00' }, null, null, null, null, null, null] })
})
