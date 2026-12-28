import type { Place, PlaceWish } from './types'

export interface Wanted {
  wish: PlaceWish
  place: Place
}

/** Места, где хочется побывать: сначала те, что уже в календаре, потом новые идеи. */
export function wantedPlaces(wishes: PlaceWish[], places: Place[]): Wanted[] {
  const byId = new Map(places.map((p) => [p.id, p]))
  const seen = new Set<string>()
  return wishes
    .flatMap((wish) => {
      const place = byId.get(wish.place_id)
      if (!place || seen.has(place.id)) return []
      seen.add(place.id)
      return [{ wish, place }]
    })
    .sort((a, b) => (a.wish.date ?? '9999').localeCompare(b.wish.date ?? '9999'))
}

/** Отметка исполняет желание, только если первый шаг не запланирован: запланированное закроет сама задача. */
export const fulfills = (wish: PlaceWish | undefined, date: string): boolean =>
  !!wish && !wish.planned && date >= wish.added
