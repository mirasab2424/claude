import 'fake-indexeddb/auto'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { clearLocal, useStore } from '@/core/store'
import type { TaskView } from '@/ui'
import RateStrip from './RateStrip.vue'
import TaskCard from './TaskCard.vue'
import { appendNote, parentOptions, periodChoices } from './taskCard'

const base: TaskView = {
  id: 'a', number: 1, title: 'Тест', importance: 'need', area_id: null, horizon: 'day', parent_id: null, date: null, start_time: null,
  duration_min: null, repeat_rule: null, status: 'open', notes: '', place_id: null,
}

it('заметка дописывается новой строкой со временем', () => {
  expect(appendNote('', ' взять воду ', '09:05')).toBe('09:05 взять воду')
  expect(appendNote('список\n', 'ещё', '10:00')).toBe('список\n10:00 ещё')
})

it('родителем может быть только цель крупнее', () => {
  const t = (id: string, horizon: TaskView['horizon'], status: TaskView['status'] = 'open') => ({ ...base, id, horizon, status })
  const all = [t('y', 'year'), t('m', 'month'), t('w', 'week'), t('d', 'day'), t('old', 'week', 'done')]
  expect(parentOptions(all, base).map((x) => x.id)).toEqual(['w', 'm', 'y'])
  expect(parentOptions(all, t('w2', 'month')).map((x) => x.id)).toEqual(['y'])
  expect(parentOptions(all, { ...base, parent_id: 'old' }).map((x) => x.id)).toContain('old')
})

it('период цели выбирается целиком и хранится первым днём', () => {
  expect(periodChoices('week', null, '2026-12-30')).toEqual([
    { value: '2026-12-28', label: '28 декабря – 3 января' },
    { value: '2027-01-04', label: '4 – 10 января' },
    { value: null, label: 'Без срока' },
  ])
  expect(periodChoices('month', '2026-05-09', '2026-12-30').map((o) => o.label)).toEqual(['май 2026', 'декабрь 2026', 'январь 2027', 'Без срока'])
  expect(periodChoices('year', '2026-01-01', '2026-12-30').map((o) => o.value)).toEqual(['2026-01-01', '2027-01-01', null])
})

describe('с хранилищем', () => {
  const store = useStore()
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
  const global = { plugins: [router] }
  beforeEach(clearLocal)
  /** Свойства свёрнуты в строки: открыть нужную. */
  const open = (w: VueWrapper, label: string) => w.findAll('.props .line').find((b) => b.text().startsWith(label))!.trigger('click')

  it('оценка в одно касание сохраняется сразу, текст дополняет ту же запись', async () => {
    const task = await store.createTask({ title: 'Тест' })
    const w = mount(RateStrip, { props: { taskId: task.id }, global })
    await w.get('[aria-label="Хорошо"]').trigger('click')
    await vi.waitFor(() => expect(store.comments).toHaveLength(1))
    await w.get('textarea').setValue('Начинать раньше')
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('close')).toHaveLength(1)
    await vi.waitFor(() => expect(store.comments[0]!.body).toBe('Начинать раньше'))
    expect(store.comments).toHaveLength(1)
    expect(store.comments[0]).toMatchObject({ task_id: task.id, rating: 4 })
  })

  it('недописанное не теряется при закрытии карточки', async () => {
    const task = await store.createTask({ title: 'Тест' })
    const w = mount(TaskCard, { props: { task }, global })
    await w.get('[aria-label="Задача"]').setValue('Новое название')
    await w.get('[aria-label="Новая заметка"]').setValue('взять ключи')
    w.unmount()
    await flushPromises()
    expect(store.tasks[0]!.title).toBe('Новое название')
    expect(store.tasks[0]!.notes).toMatch(/^\d\d:\d\d взять ключи$/)
  })

  it('пустое название не сохраняется', async () => {
    const task = await store.createTask({ title: 'Тест' })
    const w = mount(TaskCard, { props: { task }, global })
    await w.get('[aria-label="Задача"]').setValue('  ')
    w.unmount()
    await flushPromises()
    expect(store.tasks[0]!.title).toBe('Тест')
  })

  it('выбранную длительность можно убрать', async () => {
    const task = await store.createTask({ title: 'Тест', duration_min: 45 })
    const w = mount(TaskCard, { props: { task }, global })
    await open(w, 'Сколько займёт')
    const unknown = w.get('.edit').findAll('[role=radio]').find((b) => b.text() === 'Не знаю')!
    await unknown.trigger('click')
    await flushPromises()
    expect(store.tasks[0]!.duration_min).toBeNull()
  })

  it('смена горизонта переводит дату на начало периода и убирает время', async () => {
    const task = await store.createTask({ title: 'Тест', date: '2026-12-30', start_time: '10:00' })
    const w = mount(TaskCard, { props: { task }, global })
    await open(w, 'Горизонт')
    await w.get('.edit').findAll('[role=radio]')[2]!.trigger('click')
    await flushPromises()
    expect(store.tasks[0]).toMatchObject({ horizon: 'week', date: '2026-12-28', start_time: null })
  })

  it('показывает выводы прошлого раза и меняет место', async () => {
    const old = await store.createTask({ title: 'Тест' })
    await store.addComment(old.id, 'Начинать раньше', 4)
    await store.finishTask(old.id)
    const place = await store.create('places', { name: 'Тестовое место', lat: 51.1, lng: 71.4 })
    const task = await store.createTask({ title: 'Тест' })
    const w = mount(TaskCard, { props: { task }, global })
    expect(w.text()).toContain('Начинать раньше')
    await open(w, 'Место')
    await w.findAll('.picker button').find((b) => b.text() === 'Тестовое место')!.trigger('click')
    await flushPromises()
    expect(store.get('tasks', task.id)!.place_id).toBe(place.id)
  })

  it('повтор переносит дату на первый подходящий день, снятие даты убирает повтор', async () => {
    const task = await store.createTask({ title: 'Тест', date: '2027-01-06' }) // среда
    const get = () => store.get('tasks', task.id)!
    const w = mount(TaskCard, { props: { task }, global })
    await open(w, 'Повтор')
    await w.get('.edit').findAll('[role=radio]')[2]!.trigger('click')
    await flushPromises()
    expect(get()).toMatchObject({ repeat_rule: 'FREQ=WEEKLY;BYDAY=WE', date: '2027-01-06' })
    await w.setProps({ task: get() })
    await w.get('[aria-label="пятница"]').trigger('click')
    await flushPromises()
    await w.setProps({ task: get() })
    await w.get('[aria-label="среда"]').trigger('click')
    await flushPromises()
    expect(get()).toMatchObject({ repeat_rule: 'FREQ=WEEKLY;BYDAY=FR', date: '2027-01-08' })
    await w.setProps({ task: get() })
    await w.get('[aria-label="Дата"]').findAll('[role=radio]').at(-1)!.trigger('click')
    await flushPromises()
    expect(get()).toMatchObject({ repeat_rule: null, date: null })
  })

  it('свойства видны значениями; выбор пальцем сворачивает строку, с клавиатуры — нет', async () => {
    const task = await store.createTask({ title: 'Тест', duration_min: 45 })
    const w = mount(TaskCard, { props: { task }, global })
    expect(w.get('.props').text()).toContain('Сколько займёт45 мин')
    expect(w.find('.edit').exists()).toBe(false)
    await open(w, 'Сколько займёт')
    await w.get('.edit [role=radio]').trigger('click', { detail: 0 })
    expect(w.find('.edit').exists()).toBe(true)
    await w.get('.edit [role=radio]').trigger('click', { detail: 1 })
    expect(w.find('.edit').exists()).toBe(false)
  })
})
