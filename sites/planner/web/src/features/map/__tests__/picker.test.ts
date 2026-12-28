import { flushPromises, mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { localDay } from '@/core/dates'
import PlacePicker from '../PlacePicker.vue'
import { demoData, memoryRepository } from './fixture'

const today = localDay()
const open = (locatePosition = () => Promise.resolve({ lat: 50.0797, lng: 14.4297, accuracy: 10 })) =>
  mount(PlacePicker, { props: { repository: memoryRepository(demoData(today)), modelValue: null, locatePosition } })
const chip = (w: ReturnType<typeof open>, text: string) => w.findAll('button').find((b) => b.text().includes(text))!

it('выбирает место и убирает его', async () => {
  const w = open()
  await chip(w, 'Тест: парк').trigger('click')
  expect(w.emitted('update:modelValue')).toEqual([['demo-place-park']])
  await w.setProps({ modelValue: 'demo-place-park' })
  await chip(w, 'Без места').trigger('click')
  expect(w.emitted('update:modelValue')!.at(-1)).toEqual([null])
})

it('«Я здесь» выбирает единственное место рядом', async () => {
  const w = open()
  await chip(w, 'Я здесь').trigger('click')
  await flushPromises()
  expect(w.emitted('update:modelValue')).toEqual([['demo-place-gym']])
})

it('отказ в геолокации объясняется словами', async () => {
  const w = open(() => Promise.reject('denied'))
  await chip(w, 'Я здесь').trigger('click')
  await flushPromises()
  expect(w.text()).toContain('Доступ к геолокации закрыт')
})
