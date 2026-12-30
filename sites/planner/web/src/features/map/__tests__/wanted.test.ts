import { expect, it } from 'vitest'
import type { Place, PlaceWish } from '../types'
import { fulfills, wantedPlaces } from '../wanted'

const place = (id: string): Place => ({ id, name: id, lat: 0, lng: 0, area_id: null, note: '' })
const wish = (place_id: string, date: string | null = null): PlaceWish => ({ key: `wish:${place_id}`, place_id, added: '2026-12-10', step_id: date && 'step', date })

it('сначала запланированные по дате; удалённые места и повторы не показываем', () => {
  const list = wantedPlaces([wish('a'), wish('b', '2027-02-01'), wish('c', '2027-01-01'), wish('a'), wish('gone')], ['a', 'b', 'c'].map(place))
  expect(list.map((w) => w.place.id)).toEqual(['c', 'b', 'a'])
})

it('желание исполняет только отметка после него и без назначенного дня', () => {
  expect(fulfills(wish('a'), '2026-12-10')).toBe(true)
  expect(fulfills(wish('a'), '2026-12-09')).toBe(false)
  expect(fulfills(wish('a', '2027-01-01'), '2026-12-20')).toBe(false)
  expect(fulfills(undefined, '2026-12-20')).toBe(false)
})
