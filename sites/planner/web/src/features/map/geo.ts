import type { LatLng, Place } from './types'

export interface Position extends LatLng {
  /** Погрешность в метрах */
  accuracy: number
}

const EARTH_RADIUS = 6_371_000

export function distance(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)))
}

const REGION = 60_000

/** Места того же города. Так карта не показывает полмира, если бывали в разных городах. */
export const sameRegion = <T extends LatLng>(around: LatLng, places: T[]): T[] =>
  places.filter((p) => distance(around, p) <= REGION)

const NEAR = 120
const MAX_NEAR = 400

export interface Nearby {
  place: Place
  meters: number
}

/** Места рядом: порог растёт с погрешностью телефона, но не бесконечно. */
export function nearbyPlaces(position: Position, places: Place[]): Nearby[] {
  const limit = Math.min(MAX_NEAR, Math.max(NEAR, position.accuracy))
  return places
    .map((place) => ({ place, meters: distance(position, place) }))
    .filter((n) => n.meters <= limit)
    .sort((a, b) => a.meters - b.meters)
}

/**
 * Одно подходящее место, если сомнений нет: положение точное, а следующее место
 * заметно дальше. Иначе null, и человек выбирает сам.
 */
export function certainPlace(position: Position, nearby: Nearby[]): Place | null {
  const [first, second] = nearby
  if (!first || position.accuracy > NEAR) return null
  if (second && second.meters - first.meters < Math.max(50, position.accuracy)) return null
  return first.place
}

/** ~10 см: точнее телефон всё равно не знает */
export function roundCoord(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

export type LocateError = 'denied' | 'unavailable' | 'timeout' | 'unsupported'

/** Один запрос положения по нажатию. Фонового слежения нет. */
export function locate(geo: Geolocation | undefined = globalThis.navigator?.geolocation): Promise<Position> {
  return new Promise((resolve, reject: (reason: LocateError) => void) => {
    if (!geo) return reject('unsupported')
    geo.getCurrentPosition(
      ({ coords }) =>
        resolve({
          lat: roundCoord(coords.latitude),
          lng: roundCoord(coords.longitude),
          accuracy: coords.accuracy,
        }),
      (e) => reject(e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable'),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    )
  })
}
