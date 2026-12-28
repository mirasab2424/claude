import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { clearLocal, useStore } from '@/core/store'
import { addDays, localDay } from './day'
import ListImport from './ListImport.vue'
import QuickEntry from './QuickEntry.vue'
import RepeatPicker from './RepeatPicker.vue'

const store = useStore()
const today = localDay(new Date())

function open(text: string, prefill = {}) {
  const w = mount(QuickEntry, { props: { modelValue: text, prefill, 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) } })
  return w
}
const saved = () => vi.waitFor(() => { expect(store.tasks.length).toBeGreaterThan(0); return store.tasks[0]! })

beforeEach(async () => {
  await clearLocal()
  await store.create('areas', { name: 'Спорт', color: 'coral', icon: 'dumbbell', sort: 0 })
})

describe('поле быстрого ввода', () => {
  it('Enter сохраняет, очищает поле и предлагает отмену', async () => {
    const w = open('завтра в 18:30 зал на час !!')
    await w.find('textarea').trigger('keydown.enter')
    expect(await saved()).toMatchObject({ title: 'Зал', date: addDays(today, 1), start_time: '18:30', duration_min: 60, importance: 'must', area_id: store.areas[0]!.id })
    await vi.waitFor(() => expect(w.find('.added').text()).toContain('Зал: завтра, 18:30'))
    expect(w.props('modelValue')).toBe('')
    await w.find('.added button').trigger('click')
    await vi.waitFor(() => expect(store.tasks).toHaveLength(0))
  })
  it('без даты задача ложится на сегодня, выбранное руками важнее текста', async () => {
    const w = open('купить хлеб завтра')
    await w.findAll('[aria-label="Когда"] [role=radio]').find((b) => b.text() === 'Без даты')!.trigger('click')
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ title: 'Купить хлеб', date: null })
    await vi.waitFor(() => expect(w.emitted('close')).toHaveLength(1))
  })
  it('снятая подсказка возвращается в название', async () => {
    const w = open('фильм завтра')
    await w.find('.chip').trigger('click')
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ title: 'Фильм завтра', date: today })
  })
  it('шаг цели сохраняет связь и тип', async () => {
    const w = open('первый урок', { parent_id: 'goal', area_id: 'x', horizon: 'day', date: '2027-02-01' })
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ parent_id: 'goal', area_id: 'x', date: '2027-02-01' })
  })
  it('пустое название не сохраняется', async () => {
    const w = open('завтра в 8')
    await w.find('form').trigger('submit')
    await nextTick()
    expect(store.tasks).toHaveLength(0)
  })
  it('заготовка добавляется одним касанием', async () => {
    await store.create('templates', { name: 'Зарядка', payload: { title: 'Зарядка', duration_min: 10, importance: 'need' } })
    const w = open('')
    await w.find('.pill').trigger('click')
    expect(await saved()).toMatchObject({ title: 'Зарядка', duration_min: 10, date: today })
    expect(store.templates[0]!.use_count).toBe(1)
  })
})

describe('список', () => {
  it('повтор существующей задачи по умолчанию не добавляется', async () => {
    await store.createTask({ title: 'Купить хлеб', date: null })
    const w = mount(ListImport, { props: { modelValue: 'купить хлеб\nпозвонить маме', prefill: {} } })
    expect(w.text()).toContain('Такая задача уже есть')
    expect(w.find('[type=submit]').text()).toBe('Добавить 1 задачу')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(store.tasks.map((t) => t.title)).toEqual(['Купить хлеб', 'Позвонить маме']))
  })
})

describe('выбор повтора', () => {
  it('дни недели собираются в правило, последний день снять нельзя', async () => {
    const w = mount(RepeatPicker, { props: { modelValue: null as string | null, start: '2026-12-29', 'onUpdate:modelValue': (v: string | null) => w.setProps({ modelValue: v }) } })
    await w.findAll('[role=radio]')[2]!.trigger('click')
    expect(w.props('modelValue')).toBe('FREQ=WEEKLY;BYDAY=TU')
    await w.find('[aria-label=четверг]').trigger('click')
    await w.find('[aria-label=вторник]').trigger('click')
    await w.find('[aria-label=четверг]').trigger('click')
    expect(w.props('modelValue')).toBe('FREQ=WEEKLY;BYDAY=TH')
    await w.findAll('[role=radio]')[0]!.trigger('click')
    expect(w.props('modelValue')).toBeNull()
  })
})
