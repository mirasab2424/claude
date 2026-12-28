import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { localDay } from '@/core/dates'
import { useToast } from '@/ui/useToast'
import type { LocateError, Position } from '../geo'
import MapScreen from '../MapScreen.vue'
import type { MapRepository } from '../repository'
import { demoData, memoryRepository } from './fixture'

vi.mock('../MapCanvas.vue', () => ({
  default: {
    name: 'MapCanvas',
    props: ['markers', 'selectedId', 'draft'],
    emits: ['select', 'hold', 'tap', 'tiles'],
    methods: { fit() {}, focus() {}, center: () => ({ lat: 1, lng: 2 }) },
    template: '<div />',
  },
}))

const today = localDay()
let repository: MapRepository
const toast = () => useToast().toast.value?.text ?? ''
const undo = async () => {
  useToast().undo()
  await flushPromises()
}
const open = (position: Position | LocateError = 'denied') =>
  mount(MapScreen, {
    props: {
      repository,
      locatePosition: () => (typeof position === 'string' ? Promise.reject(position) : Promise.resolve(position)),
    },
  })
type Screen = ReturnType<typeof open>
const press = async (w: Screen, text: string) => {
  const button = w.findAll('button').find((b) => b.text().includes(text))
  if (!button) throw new Error(`Нет кнопки «${text}»`)
  await button.trigger('click')
  await flushPromises()
}

beforeEach(() => {
  repository = memoryRepository(demoData(today))
})

describe('экран карты', () => {
  it('«Я здесь» у знакомого места: одно нажатие, связь с задачей дня и отмена', async () => {
    const before = repository.data.visits.length
    const w = open({ lat: 50.0797, lng: 14.4297, accuracy: 10 })
    await press(w, 'Я здесь')
    expect(repository.data.visits.at(-1)).toMatchObject({
      place_id: 'demo-place-gym', date: today, task_id: 'demo-task-5',
    })
    await undo()
    expect(repository.data.visits).toHaveLength(before)
  })

  it('без геолокации место выбирается из списка', async () => {
    const w = open('denied')
    await press(w, 'Я здесь')
    expect(w.text()).toContain('Доступ к геолокации закрыт')
    await press(w, 'Тест: кафе')
    expect(repository.data.visits.at(-1)).toMatchObject({ place_id: 'demo-place-cafe', date: today })
    await press(w, 'Тест: силовая тренировка')
    expect(repository.data.visits.at(-1)).toMatchObject({ place_id: 'demo-place-cafe', task_id: 'demo-task-5' })
  })

  it('повторная отметка не создаёт копию', async () => {
    const w = open({ lat: 50.0797, lng: 14.4297, accuracy: 10 })
    await press(w, 'Я здесь')
    const count = repository.data.visits.length
    await w.get('.mark').trigger('submit')
    await flushPromises()
    expect(repository.data.visits).toHaveLength(count)
    expect(toast()).toContain('Уже отмечено')
  })

  it('новое место: название, и отметка уже стоит', async () => {
    const w = open({ lat: 10, lng: 20, accuracy: 10 })
    await press(w, 'Я здесь')
    await w.get('input[type=text]').setValue('  Тест: новое  ')
    await w.get('form').trigger('submit')
    await flushPromises()
    const place = repository.data.places.at(-1)!
    expect(place).toMatchObject({ name: 'Тест: новое', lat: 10, lng: 20 })
    expect(repository.data.visits.at(-1)).toMatchObject({ place_id: place.id, date: today })
  })

  it('удалённое место возвращается вместе с историей', async () => {
    const w = open()
    await press(w, 'Тест: парк')
    await press(w, 'Удалить место')
    expect(w.text()).not.toContain('последний раз: вчера')
    await undo()
    expect(w.text()).toContain('последний раз: вчера')
  })

  it('фильтр по типу меняет список, задача и день открываются из истории', async () => {
    const w = open()
    await press(w, 'Навык')
    expect(w.text()).toContain('Тест: мастерская')
    expect(w.text()).not.toContain('Тест: кафе')
    await press(w, 'Тест: мастерская')
    await press(w, 'Тест: урок керамики')
    expect(w.emitted('open-task')).toEqual([['demo-task-4']])
    await w.get('.day').trigger('click')
    expect(w.emitted('open-date')).toHaveLength(1)
  })

  it('«Хочу побывать»: место попадает в список, а отметка исполняет желание', async () => {
    const w = open('denied')
    await press(w, 'Хочу побывать')
    expect(w.text()).toContain('Куда хочется попасть?')
    await press(w, 'Добавить место')
    await w.get('input[type=text]').setValue('Тест: горы')
    await w.get('form').trigger('submit')
    await flushPromises()
    const visits = repository.data.visits.length
    expect(repository.data.wishes).toHaveLength(1)
    await press(w, 'Выбрать день')
    expect(w.emitted('open-wish')).toEqual([[repository.data.wishes[0]!.key]])
    await w.get('.mark').trigger('submit')
    await flushPromises()
    expect(repository.data.wishes).toHaveLength(0)
    expect(repository.data.visits).toHaveLength(visits + 1)
    await undo()
    expect(repository.data.wishes).toHaveLength(1)
    expect(repository.data.visits).toHaveLength(visits)
  })

  it('отметка закрывает шаг, назначенный на другой день, без лишнего посещения', async () => {
    const step = repository.data.tasks.find((x) => x.id === 'demo-task-5')!
    Object.assign(step, { place_id: 'demo-place-cafe', date: '2099-01-01' })
    repository.data.wishes.push({ key: 'wish:1', place_id: 'demo-place-cafe', added: today, step_id: step.id, date: step.date })
    const visits = repository.data.visits.length
    const w = open('denied')
    await press(w, 'Я здесь')
    await press(w, 'Тест: кафе')
    expect(step.status).toBe('done')
    expect(repository.data.visits).toHaveLength(visits)
    await undo()
    expect(step.status).toBe('open')
  })

  it('ошибка сохранения видна', async () => {
    repository.saveVisit = () => Promise.reject(new Error('нет места'))
    const w = open({ lat: 50.0797, lng: 14.4297, accuracy: 10 })
    await press(w, 'Я здесь')
    expect(toast()).toContain('Не удалось сохранить')
  })
})
