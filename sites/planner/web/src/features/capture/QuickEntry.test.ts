import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  it('место из текста видно, снятое не сохраняется и в следующий раз не предлагается', async () => {
    const place = await store.create('places', { name: 'Олимп', lat: 1, lng: 1 })
    const w = open('тренировка в Олимпе')
    expect(w.find('.link-chip').text()).toBe('Олимп')
    await w.find('.link-chip').trigger('click')
    expect(w.find('.link-chip').exists()).toBe(false)
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ title: 'Тренировка в Олимпе', place_id: null })
    expect(open('тренировка в Олимпе').find('.link-chip').exists()).toBe(false)
    expect(open('йога в Олимпе').find('.link-chip').text()).toBe(place.name)
  })
  it('место выбирается в подробностях и потом подставляется само', async () => {
    const place = await store.create('places', { name: 'Олимп', lat: 1, lng: 1 })
    const w = open('зал')
    await w.find('.more').trigger('click')
    await w.findAll('[aria-label="Место"] [role=radio]').find((b) => b.text() === 'Олимп')!.trigger('click')
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ place_id: place.id })
    expect(open('зал завтра').find('.link-chip').text()).toBe('Олимп')
  })
  it('похожая цель предлагается, а связь ставит человек', async () => {
    const goal = await store.create('tasks', { title: 'Выучить английский', horizon: 'year', date: `${today.slice(0, 4)}-01-01` })
    const w = open('английский полчаса')
    await w.find('[aria-label="Связать с целью"] button').trigger('click')
    expect(w.find('.link-chip').text()).toBe('К цели: Выучить английский')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(store.tasks.find((t) => t.title === 'Английский')).toMatchObject({ parent_id: goal.id, duration_min: 30 }))
    expect(open('английский завтра').find('.link-chip').text()).toContain('Выучить английский')
  })
  it('тип, исправленный в карточке задачи, тоже учит', async () => {
    const people = await store.create('areas', { name: 'Люди', color: 'pink', icon: 'users', sort: 1 })
    const t = await store.createTask({ title: 'Футбол с Ерланом', area_id: store.areas[0]!.id })
    await store.update('tasks', t.id, { area_id: people.id })
    const w = open('футбол с Дамиром')
    expect(w.find('[aria-label="Тип задачи"] [aria-checked=true]').text()).toBe('Люди')
  })
  it('«В идеи» кладёт в «Хочу попробовать», а не в задачи', async () => {
    const w = open('хочу попробовать сёрфинг // спросить про школу')
    await w.findAll('.end button').find((b) => b.text() === 'В идеи')!.trigger('click')
    await vi.waitFor(() => expect(store.settings).toHaveLength(1))
    expect(store.settings[0]!.value).toMatchObject({ title: 'Сёрфинг', note: 'спросить про школу' })
    expect(store.tasks).toHaveLength(0)
    expect(w.emitted('close')).toHaveLength(1)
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

describe('голос', () => {
  class FakeSpeech {
    static last: FakeSpeech
    lang = ''
    onresult: ((e: unknown) => void) | null = null
    onerror: ((e: { error: string }) => void) | null = null
    onend: (() => void) | null = null
    constructor() { FakeSpeech.last = this }
    start() {}
    stop() { this.onend?.() }
    abort() {}
  }
  afterEach(() => vi.unstubAllGlobals())

  it('сказанное дописывается к тексту и разбирается', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeSpeech)
    const w = open('зал')
    await w.find('.mic').trigger('click')
    expect(FakeSpeech.last.lang).toBe('ru-RU')
    FakeSpeech.last.onresult!({ results: [Object.assign([{ transcript: 'завтра в семь вечера' }], { isFinal: true })] })
    FakeSpeech.last.onend!()
    await vi.waitFor(() => expect(w.props('modelValue')).toBe('зал завтра в семь вечера'))
    await w.find('form').trigger('submit')
    expect(await saved()).toMatchObject({ title: 'Зал', date: addDays(today, 1), start_time: '19:00' })
  })
  it('отказ в микрофоне объясняется словами, без распознавания кнопки нет', async () => {
    expect(open('').find('.mic').exists()).toBe(false)
    vi.stubGlobal('webkitSpeechRecognition', FakeSpeech)
    const w = open('')
    await w.find('.mic').trigger('click')
    FakeSpeech.last.onerror!({ error: 'not-allowed' })
    FakeSpeech.last.onend!()
    await nextTick()
    expect(w.find('[role=alert]').text()).toContain('Нет доступа к микрофону')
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
