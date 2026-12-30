import { describe, expect, it } from 'vitest'
import { clusterPoints } from '../cluster'
import { periodRange } from '../dates'
import { buildEvents, filterEvents, groupByMonth, summarizePlaces } from '../events'
import { distance, locate, type Position } from '../geo'
import { linkableTasks, quickAction, sameVisit, taskForVisit } from '../quick'
import type { MapData, MapTask, Place } from '../types'
import { demoData } from './fixture'

const today = '2026-12-28' // понедельник
const place = (id: string, lat = 50, lng = 14, area_id: string | null = null): Place => ({
  id, name: id, lat, lng, area_id, note: '',
})
const task = (over: Partial<MapTask>): MapTask => ({
  id: 't', title: 't', area_id: null, place_id: 'gym', date: today, horizon: 'day', status: 'open', done_date: null, ...over,
})
const at = (lat: number, lng: number, accuracy = 15): Position => ({ lat, lng, accuracy })

describe('периоды', () => {
  it('неделя идёт с понедельника по воскресенье', () => {
    expect(periodRange('week', today)).toEqual({ from: '2026-12-28', to: '2027-01-03' })
    expect(periodRange('week', '2027-01-03')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  })
  it('знает длину февраля', () => {
    expect(periodRange('month', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })
  it('переставляет перепутанные даты', () => {
    expect(periodRange('custom', today, { from: '2026-05-02', to: '2026-05-01' }))
      .toEqual({ from: '2026-05-01', to: '2026-05-02' })
  })
})

describe('события', () => {
  const base: MapData = { areas: [], places: [place('gym', 50, 14, 'sport')], visits: [], tasks: [], wishes: [] }

  it('выполненная задача с местом попадает на карту сама, невыполненная нет', () => {
    expect(buildEvents({ ...base, tasks: [task({})] })).toEqual([])
    const [e] = buildEvents({ ...base, tasks: [task({ status: 'done', done_date: '2026-12-27' })] })
    expect(e).toMatchObject({ visit: null, date: '2026-12-27', area_id: 'sport' })
  })
  it('отметка и выполненная задача одного дня считаются один раз', () => {
    const visit = { id: 'v', place_id: 'gym', task_id: 't', date: today, note: '' }
    const done = task({ status: 'done', done_date: today })
    expect(buildEvents({ ...base, tasks: [done], visits: [visit] })).toHaveLength(1)
    expect(buildEvents({ ...base, tasks: [done], visits: [{ ...visit, date: '2026-12-20' }] })).toHaveLength(2)
  })
  it('не показывает отметки удалённого места', () => {
    const visits = [{ id: 'v', place_id: 'gone', task_id: null, date: today, note: '' }]
    expect(buildEvents({ ...base, visits })).toEqual([])
  })
  it('фильтрует по типу и периоду вместе', () => {
    const events = buildEvents(demoData(today))
    const range = periodRange('month', today)
    const found = filterEvents(events, { areaIds: ['demo-sport'], range })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((e) => e.area_id === 'demo-sport' && e.date >= '2026-12-01')).toBe(true)
    expect(filterEvents(events, { areaIds: [], range: { from: null, to: null } })).toHaveLength(events.length)
  })
  it('сводка считает разы и последнюю дату, места без отметок в конце', () => {
    const list = summarizePlaces(buildEvents(demoData(today)), [...demoData(today).places, place('new')])
    expect(list[0]).toMatchObject({ place: { id: 'demo-place-park' }, count: 2, last: '2026-12-27' })
    expect(list.at(-1)).toMatchObject({ place: { id: 'new' }, count: 0, last: null })
  })
  it('группирует историю по месяцам, новые сверху', () => {
    const titles = groupByMonth(buildEvents(demoData(today))).map((g) => g.title)
    expect(titles[0]).toBe('Декабрь 2026')
    expect(new Set(titles).size).toBe(titles.length)
  })
})

describe('«Я здесь»', () => {
  const gym = place('gym', 50.0797, 14.4297)

  it('расстояние верное', () => {
    expect(distance({ lat: 50, lng: 14 }, { lat: 51, lng: 14 })).toBeCloseTo(111_195, -2)
  })
  it('одно место рядом отмечается сразу', () => {
    expect(quickAction(at(50.0798, 14.4298), [gym])).toEqual({ kind: 'mark', place: gym })
  })
  it('два места рядом или плохая точность: спрашивает', () => {
    const cafe = place('cafe', 50.0799, 14.4299)
    expect(quickAction(at(50.0798, 14.4298), [gym, cafe])).toMatchObject({ kind: 'choose' })
    expect(quickAction(at(50.0798, 14.4298, 300), [gym])).toMatchObject({ kind: 'choose' })
  })
  it('рядом ничего нет: новое место, даже при огромной погрешности', () => {
    expect(quickAction(at(50.2, 14.6, 20_000), [gym])).toMatchObject({ kind: 'create' })
  })
  it('связывает с задачей дня, только если она одна', () => {
    expect(taskForVisit(gym, today, [task({})])?.id).toBe('t')
    expect(taskForVisit(gym, today, [task({}), task({ id: 't2' })])).toBeNull()
    expect(linkableTasks(today, [task({ status: 'skipped' }), task({ date: '2026-12-27' })])).toEqual([])
  })
  it('находит уже сделанную отметку', () => {
    const visit = { id: 'v', place_id: 'gym', task_id: null, date: today, note: '' }
    expect(sameVisit([visit], 'gym', today, null)).toBe(visit)
    expect(sameVisit([visit], 'gym', '2026-12-27', null)).toBeNull()
  })
  it('положение запрашивается один раз, отказ понятен', async () => {
    let calls = 0
    const geo = (ok: boolean) => ({
      getCurrentPosition(done: PositionCallback, fail: PositionErrorCallback) {
        calls++
        if (ok) done({ coords: { latitude: 50.12345678, longitude: 14, accuracy: 9 } } as GeolocationPosition)
        else fail({ code: 1 } as GeolocationPositionError)
      },
    }) as unknown as Geolocation
    await expect(locate(geo(true))).resolves.toEqual({ lat: 50.123457, lng: 14, accuracy: 9 })
    await expect(locate(geo(false))).rejects.toBe('denied')
    expect(calls).toBe(2)
  })
})

it('склеивает близкие точки и не теряет ни одной', () => {
  const points = [0, 10, 200].map((x) => ({ x, y: 0, item: x }))
  expect(clusterPoints(points).map((c) => c.items)).toEqual([[0, 10], [200]])
  expect(clusterPoints(points, 0)).toHaveLength(3)
})
