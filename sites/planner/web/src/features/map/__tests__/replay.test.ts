import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildEvents } from '../events'
import ReplayPanel, { type ReplayFrame } from '../ReplayPanel.vue'
import { replayDays, replayRange, replaySummary, shiftReplay, stepDelay, trail } from '../replay'
import { demoData } from './fixture'

const today = '2026-12-28'
const events = buildEvents(demoData(today))
const month = replayDays(events, replayRange('month', today))

describe('лента времени', () => {
  it('идёт по порядку и только по дням, когда что-то было', () => {
    const dates = month.map((d) => d.date)
    expect(dates).toEqual([...dates].sort())
    expect(dates[0]! >= '2026-12-01').toBe(true)
    expect(month.every((d) => d.events.length > 0)).toBe(true)
  })
  it('соседний период переходит через год', () => {
    expect(replayRange('month', shiftReplay('month', '2027-01-15', -1))).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(replayRange('year', shiftReplay('year', today, 1))).toEqual({ from: '2027-01-01', to: '2027-12-31' })
  })
  it('год укладывается в минуту, месяц не мелькает', () => {
    expect(stepDelay(365) * 365).toBeLessThan(60_000)
    expect(stepDelay(10)).toBeGreaterThanOrEqual(1000)
  })
  it('путь не повторяет одно место подряд и ограничен', () => {
    const line = trail(month, month.length - 1, 4)
    expect(line).toHaveLength(4)
    expect(line.at(-1)!.id).toBe('demo-place-park')
    line.forEach((p, i) => expect(p.id).not.toBe(line[i + 1]?.id))
    expect(trail([], -1)).toEqual([])
  })
  it('итог считает новые места только по прошлому до периода', () => {
    const s = replaySummary(events, month)
    expect(s.visits).toBe(month.flatMap((d) => d.events).length)
    // Библиотека и мастерская были раньше
    expect(s.fresh.map((p) => p.id).sort()).toEqual(['demo-place-cafe', 'demo-place-gym', 'demo-place-park'])
    // Парк и зал по два раза: явного любимца нет
    expect(s.top).toBeNull()
  })
})

describe('экран ленты', () => {
  afterEach(() => vi.useRealTimers())
  it('проигрывает с начала до конца и сам останавливается', async () => {
    vi.useFakeTimers()
    const w = mount(ReplayPanel, { props: { events, today, start: 'month', filter: '', vars: () => ({}) } })
    const last = () => (w.emitted('frame')!.at(-1) as [ReplayFrame])[0]
    const all = last().events.length
    expect(w.text()).toContain('посещени')
    await w.get('.play').trigger('click')
    expect(last().events.length).toBeLessThan(all)
    for (let i = 0; i < month.length; i++) {
      vi.advanceTimersByTime(stepDelay(month.length))
      await flushPromises()
    }
    expect(last().events).toHaveLength(all)
    expect(w.get('.play').attributes('aria-label')).toBe('Проиграть')
    w.unmount()
  })
  it('карта переезжает только вслед за другим городом', async () => {
    const far = events.map((e, i) => (i === 0 ? { ...e, place: { ...e.place, id: 'far', lat: 43, lng: 76 } } : e))
    const w = mount(ReplayPanel, { props: { events: far, today, start: 'month', filter: '', vars: () => ({}) } })
    const views = () => (w.emitted('view') as [{ id: string }[]][]).map(([places]) => places.map((p) => p.id))
    expect(views()).toEqual([['far']])
    const range = w.get('input[type=range]')
    for (const i of [2, 1, 0]) await range.setValue(i)
    expect(views()).toHaveLength(2)
    expect(views()[1]).not.toContain('far')
  })
  it('пустой месяц не ломает экран', () => {
    const w = mount(ReplayPanel, { props: { events: [], today, start: 'year', filter: '', vars: () => ({}) } })
    expect(w.text()).toContain('ничего нет')
  })
})
