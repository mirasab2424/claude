import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { arcPoint, dayShare, skyPhase } from './dayArc'
import { addDays, formatDuration, plural, relativeDay, weekDays } from './dates'
import { areaVars } from './labels'
import AppSheet from './AppSheet.vue'
import ChoiceRow from './ChoiceRow.vue'
import TaskCheck from './TaskCheck.vue'
import TaskRow from './TaskRow.vue'
import { useToast } from './useToast'
import type { TaskView } from './types'

const task: TaskView = {
  id: 'a', number: 1, title: 'Тестовая задача', importance: 'must', area_id: null, horizon: 'day', parent_id: null, date: '2027-01-01',
  start_time: '23:30', duration_min: 60, repeat_rule: null, status: 'open', notes: '', place_id: null,
}

describe('даты', () => {
  it('переходят через месяц и год', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(weekDays('2027-01-03')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })
  it('подписываются по-русски', () => {
    expect(relativeDay('2027-01-02', '2027-01-01')).toBe('Завтра')
    expect(relativeDay('2027-01-08', '2027-01-01')).toBe('пт, 8 января')
    expect([formatDuration(0), formatDuration(60), formatDuration(95)]).toEqual(['0 мин', '1 ч', '1 ч 35 мин'])
    expect([1, 3, 11, 25].map((n) => plural(n, 'задача', 'задачи', 'задач'))).toEqual(['задача', 'задачи', 'задач', 'задач'])
  })
})

describe('дуга дня', () => {
  it('ограничена подъёмом и отбоем, полдень наверху', () => {
    const box = { width: 400, height: 200, pad: 20 }
    expect([dayShare(0, 420, 1380), dayShare(900, 420, 1380), dayShare(1439, 420, 1380)]).toEqual([0, 0.5, 1])
    expect(arcPoint(0.5, box).y).toBeCloseTo(20)
    expect(arcPoint(0, box)).toMatchObject({ x: 20 })
    expect([0, 7, 12, 18, 22].map((h) => skyPhase(h * 60))).toEqual(['night', 'dawn', 'day', 'evening', 'night'])
  })
})

describe('компоненты', () => {
  it('подложка переключателя стоит под выбранной частью, у ленты чипов её нет', async () => {
    const options = [{ value: 'a', label: 'А' }, { value: 'b', label: 'Б' }]
    const w = mount(ChoiceRow, { props: { options, label: 'Выбор', segmented: true, modelValue: 'b' } })
    expect(w.classes()).toContain('picked')
    expect(w.attributes('style')).toContain('--at: 1')
    await w.setProps({ modelValue: undefined })
    expect(w.classes()).not.toContain('picked')
    await w.setProps({ segmented: false })
    expect(w.classes()).toContain('fade-x')
  })
  it('сообщение с отменой видно и внутри открытой панели', async () => {
    const undo = vi.fn()
    const w = mount(AppSheet, { props: { open: true, label: 'Панель' } })
    useToast().show('Перенесено', undo)
    await w.vm.$nextTick()
    await w.findAll('button').find((b) => b.text() === 'Отменить')!.trigger('click')
    expect(undo).toHaveBeenCalledOnce()
    await w.setProps({ open: false })
    expect(w.find('[role=status]').exists()).toBe(false)
  })
  it('отметка празднует нажатие, но не уже готовую задачу', async () => {
    const w = mount(TaskCheck, { props: { importance: 'need', status: 'done' } })
    expect(w.classes()).not.toContain('fresh')
    await w.setProps({ status: 'open' })
    await w.setProps({ status: 'done' })
    expect(w.classes()).toContain('fresh')
  })
  it('незнакомый цвет типа не ломает экран', () => {
    expect(areaVars('#123')['--area']).toBe('var(--ink-2)')
    expect(areaVars('teal')['--area']).toBe('var(--area-teal)')
  })
  it('TaskRow: отметка, открытие, конец после полуночи', async () => {
    const w = mount(TaskRow, { props: { task, today: '2027-01-01' } })
    expect(w.get('.time').text()).toContain('00:30')
    await w.get('[role=checkbox]').trigger('click')
    expect(w.emitted('toggle')).toHaveLength(1)
    expect(w.emitted('open')).toBeUndefined()
    await w.get('.main').trigger('click')
    expect(w.emitted('open')).toHaveLength(1)
  })
  it('ChoiceRow меняет значение по касанию', async () => {
    const w = mount(ChoiceRow, { props: { label: 'x', options: [{ value: 'a', label: 'А' }, { value: 'b', label: 'Б' }], modelValue: 'a' } })
    await w.findAll('[role=radio]')[1]!.trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([['b']])
  })
})
