import type * as core from '@/core/types'

/** Только те поля записей контракта, которые нужны карте. */
export type Area = Pick<core.Area, 'id' | 'name' | 'color' | 'icon'>
export type Place = Pick<core.Place, 'id' | 'name' | 'lat' | 'lng' | 'area_id' | 'note'>
export type Visit = Pick<core.Visit, 'id' | 'place_id' | 'task_id' | 'date' | 'note'>
export type MapTask = Pick<core.Task, 'id' | 'title' | 'area_id' | 'place_id' | 'horizon' | 'date' | 'status'> & {
  /** Местный день выполнения */
  done_date: string | null
}

/** Открытая идея с местом: «хочу побывать». Сама идея живёт в разделе «Привычки и идеи». */
export interface PlaceWish {
  /** Ключ идеи */
  key: string
  place_id: string
  added: string
  /** Первый шаг, который уже в календаре */
  step_id: string | null
  /** День первого шага */
  date: string | null
}

export interface MapData {
  areas: Area[]
  places: Place[]
  visits: Visit[]
  tasks: MapTask[]
  wishes: PlaceWish[]
}

/**
 * «Был там-то тогда-то». Получается из отметки (visit) или из выполненной
 * задачи с местом: во втором случае записывать ничего не нужно.
 */
export interface PlaceEvent {
  key: string
  place: Place
  date: string
  area_id: string | null
  task: MapTask | null
  visit: Visit | null
  note: string
}

export interface LatLng {
  lat: number
  lng: number
}
