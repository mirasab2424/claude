import areas from '@contract/default-areas.json'
import data from '@contract/test-data.json'
import { addDays, periodStart, today } from './dates'
import type { Op } from './store'
import type { Draft, Horizon, Patch } from './types'
import { uuidv5 } from './uuid'

const areaId = (key?: string | null) => (key ? uuidv5(`area:${key}`) : null)
const testId = (key?: string) => (key ? uuidv5(`test:${key}`) : null)

export const defaultAreaOps = (): Op[] =>
  areas.map(({ key, ...a }, sort) => ({ table: 'areas', id: areaId(key)!, patch: { ...a, sort } as Draft<'areas'> }))

interface TestTask {
  key: string; title: string; importance: string; area: string
  series?: string; horizon?: string; period_shift?: number; day?: number; parent?: string; place?: string
  start_time?: string; duration_min?: number; remind_min?: number; repeat_rule?: string; notes?: string
  status?: string; moved_count?: number; spent_min?: number; comment?: string; rating?: number
}

/** Те же тестовые данные, что создаёт сервер, для режима без сервера (npm run dev:demo). */
export function testDataOps(now = today()): Op[] {
  const mark = { is_test: true, deleted_at: null }
  const ops: Op[] = data.places.map((p) => ({
    table: 'places', id: testId(p.key)!, patch: { ...mark, name: p.name, lat: p.lat, lng: p.lng, note: p.note, area_id: areaId(p.area) },
  }))
  ;(data.tasks as TestTask[]).forEach((t, sort) => {
    const horizon = (t.horizon ?? 'day') as Horizon
    const date = t.horizon ? periodStart(horizon, now) : t.day === undefined ? null : addDays(now, t.day)
    const id = testId(t.key)!
    const doneAt = t.status === 'done' ? new Date(`${date}T20:00:00`).toISOString() : null
    ops.push({
      table: 'tasks', id,
      patch: {
        ...mark, title: t.title, importance: t.importance, area_id: areaId(t.area), horizon, date, sort,
        parent_id: testId(t.parent), series_id: testId(t.series), place_id: testId(t.place), start_time: t.start_time ?? null,
        duration_min: t.duration_min ?? null, remind_min: t.remind_min ?? null, repeat_rule: t.repeat_rule ?? null,
        notes: t.notes ?? '', status: t.status ?? 'open', done_at: doneAt, moved_count: t.moved_count ?? 0,
      } as Patch<'tasks'>,
    })
    if (t.spent_min && doneAt) {
      ops.push({ table: 'time_logs', id: testId(`${t.key}:log`)!, patch: { ...mark, task_id: id, started_at: new Date(Date.parse(doneAt) - t.spent_min * 60000).toISOString(), duration_sec: t.spent_min * 60, source: 'web' } })
    }
    if (t.rating) ops.push({ table: 'task_comments', id: testId(`${t.key}:comment`)!, patch: { ...mark, task_id: id, body: t.comment ?? '', rating: t.rating } })
  })
  for (const v of data.visits) {
    ops.push({ table: 'visits', id: testId(v.key)!, patch: { ...mark, place_id: testId(v.place)!, date: addDays(now, v.day), note: v.note } })
  }
  const setting = (key: string, value: unknown) =>
    ops.push({ table: 'settings', id: uuidv5(`setting:${key}`), patch: { ...mark, key, value } })
  for (const key of data.habits) setting(`habit:${testId(key)}`, { added: now })
  for (const w of data.wishes) {
    setting(`wish:${testId(`wish:${w.key}`)}`, { title: w.title, note: '', area_id: areaId(w.area), added: now, task_id: testId(w.task), answer: null })
  }
  return ops
}
