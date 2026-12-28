import { computed, reactive, shallowReactive } from 'vue'
import { localDay, stamp, today } from './dates'
import { db, keyOf, type Dirty } from './db'
import { TABLES, defaultsOf } from './schema'
import type { AnyRecord, Draft, Patch, TableName, Tables, Task } from './types'
import { uuidv4, uuidv5 } from './uuid'

export type Op = { [T in TableName]: { table: T; id: string; patch: Patch<T> | Draft<T> } }[TableName]
export type Undo = () => Promise<void>

const maps = Object.fromEntries(TABLES.map((t) => [t, shallowReactive(new Map())])) as {
  [T in TableName]: Map<string, Tables[T]>
}
const mapOf = (t: TableName) => maps[t] as Map<string, AnyRecord>

const live = <T extends TableName>(t: T) =>
  computed(() => [...maps[t].values()].filter((r) => !r.deleted_at) as Tables[T][])

const plain = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)))

/** Следующий день по правилу строго после after; date — день текущей записи. */
export type NextDate = (rule: string, date: string, after: string) => string | null
let nextDate: NextDate | null = null
export const registerRepeat = (fn: NextDate) => void (nextDate = fn)

const listeners = new Set<() => void>()
/** Вызывается после каждой местной правки (синхронизация, другие вкладки). */
export const onLocalChange = (fn: () => void) => void listeners.add(fn)

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('planner')
channel?.addEventListener('message', async (e: MessageEvent<string[]>) => {
  for (const row of await db.records.bulkGet(e.data)) if (row) mapOf(row.table).set(row.value.id, row.value)
})
export const tellOtherTabs = (keys: string[]) => channel?.postMessage(keys)

/** Записывает правки одним шагом: сразу на экран, затем в IndexedDB. Возвращает отмену. */
async function commit(ops: Op[]): Promise<Undo> {
  const at = stamp()
  const undo: Op[] = []
  const touched = new Map<string, { table: TableName; id: string; fields: string[] }>()

  for (const op of ops) {
    const map = mapOf(op.table)
    const old = map.get(op.id)
    const patch = plain(op.patch) as Record<string, unknown>
    delete patch.id
    delete patch.number
    let next: AnyRecord
    if (old) {
      for (const k of Object.keys(patch)) {
        if (JSON.stringify(patch[k]) === JSON.stringify(old[k as keyof AnyRecord])) delete patch[k]
      }
      if (!Object.keys(patch).length) continue
      next = { ...old, ...patch, updated_at: at }
      const before = Object.fromEntries(Object.keys(patch).map((k) => [k, old[k as keyof AnyRecord]]))
      undo.unshift({ table: op.table, id: op.id, patch: before } as Op)
    } else {
      next = {
        deleted_at: null, is_test: false, ...defaultsOf(op.table), ...patch,
        id: op.id, created_at: (patch.created_at as string | undefined) ?? at, updated_at: at,
      } as unknown as AnyRecord
      undo.unshift({ table: op.table, id: op.id, patch: { deleted_at: at } } as Op)
    }
    map.set(op.id, next)
    const key = keyOf(op.table, op.id)
    const names = old ? Object.keys(patch) : Object.keys(next).filter((k) => !['id', 'updated_at', 'number'].includes(k))
    const seen = touched.get(key)
    touched.set(key, { table: op.table, id: op.id, fields: [...(seen?.fields ?? []), ...names] })
  }

  if (touched.size) {
    await db.transaction('rw', db.records, db.dirty, async () => {
      for (const [key, { table, id, fields }] of touched) {
        const dirty: Dirty = (await db.dirty.get(key)) ?? { key, table, id, fields: {} }
        for (const f of fields) dirty.fields[f] = at
        await db.dirty.put(dirty)
        await db.records.put({ key, table, value: mapOf(table).get(id)! })
      }
    })
    tellOtherTabs([...touched.keys()])
    listeners.forEach((fn) => fn())
  }
  return async () => void (await commit(undo))
}

/** Кладёт записи с сервера, не трогая ещё не отправленные поля. */
export async function applyRemote(changes: Partial<Record<TableName, AnyRecord[]>>): Promise<void> {
  const keys: string[] = []
  await db.transaction('rw', db.records, db.dirty, async () => {
    for (const table of TABLES) {
      for (const remote of changes[table] ?? []) {
        const key = keyOf(table, remote.id)
        const mine = mapOf(table).get(remote.id) as Record<string, unknown> | undefined
        const pending = Object.keys((await db.dirty.get(key))?.fields ?? {})
        const merged = { ...mine, ...remote } as Record<string, unknown>
        if (mine) for (const f of pending) merged[f] = mine[f]
        mapOf(table).set(remote.id, merged as unknown as AnyRecord)
        await db.records.put({ key, table, value: merged as unknown as AnyRecord })
        keys.push(key)
      }
    }
  })
  if (keys.length) tellOtherTabs(keys)
}

export async function loadAll(): Promise<void> {
  for (const t of TABLES) mapOf(t).clear()
  await db.records.each((row) => void mapOf(row.table).set(row.value.id, row.value))
}

export async function clearLocal(): Promise<void> {
  await Promise.all([db.records.clear(), db.dirty.clear(), db.meta.clear()])
  await loadAll()
}

export interface CompleteOptions {
  /** Сколько минут заняло на самом деле, если человек это указал. */
  spent_min?: number | null
  rating?: number | null
  comment?: string
}

function nextOccurrence(task: Task): Op | null {
  if (!task.repeat_rule || !task.date || !nextDate) return null
  const after = task.date > today() ? task.date : today()
  const date = nextDate(task.repeat_rule, task.date, after)
  if (!date) return null
  const id = uuidv5('next', task.id)
  const existing = maps.tasks.get(id)
  if (existing && !existing.deleted_at) return null
  const { id: _i, created_at: _c, updated_at: _u, number: _n, ...copy } = task
  return {
    table: 'tasks', id,
    patch: { ...copy, date, status: 'open', done_at: null, moved_count: 0, deleted_at: null, series_id: task.series_id ?? task.id },
  }
}

const actions = {
  commit,

  async create<T extends TableName>(table: T, draft: Draft<T>): Promise<Tables[T]> {
    const id = (draft as { id?: string }).id ?? uuidv4()
    await commit([{ table, id, patch: draft } as unknown as Op])
    return maps[table].get(id)!
  },
  update<T extends TableName>(table: T, id: string, patch: Patch<T>): Promise<Undo> {
    return commit([{ table, id, patch } as unknown as Op])
  },
  remove: (table: TableName, id: string): Promise<Undo> => commit([{ table, id, patch: { deleted_at: stamp() } } as Op]),

  createTask: (draft: Draft<'tasks'>) => actions.create('tasks', draft),
  /** Несколько задач одним шагом (импорт); отмена убирает все. */
  createTasks: (drafts: Draft<'tasks'>[]): Promise<Undo> =>
    commit(drafts.map((d) => ({ table: 'tasks', id: d.id ?? uuidv4(), patch: d }))),

  updateTask(id: string, patch: Patch<'tasks'>): Promise<Undo> {
    const old = maps.tasks.get(id)
    const later = old?.status === 'open' && old.date && patch.date && patch.date > old.date
    return commit([{ table: 'tasks', id, patch: later && patch.moved_count === undefined ? { ...patch, moved_count: old.moved_count + 1 } : patch }])
  },

  /** Отметить сделанной или пропущенной; повторяющаяся задача сразу получает следующую запись. */
  async finishTask(id: string, status: 'done' | 'skipped' = 'done', extra: CompleteOptions = {}): Promise<Undo> {
    const task = maps.tasks.get(id)
    if (!task) return async () => {}
    const now = stamp()
    const ops: Op[] = [{ table: 'tasks', id, patch: { status, done_at: status === 'done' ? now : null } }]
    const running = maps.time_logs
    for (const log of running.values()) {
      if (log.task_id === id && log.duration_sec === null && !log.deleted_at) ops.push(stopOp(log.id))
    }
    if (extra.spent_min) {
      const sec = Math.round(extra.spent_min * 60)
      ops.push({ table: 'time_logs', id: uuidv4(), patch: { task_id: id, started_at: new Date(Date.now() - sec * 1000).toISOString(), duration_sec: sec, source: 'web', is_test: task.is_test } })
    }
    if (extra.rating || extra.comment?.trim()) {
      ops.push({ table: 'task_comments', id: uuidv4(), patch: { task_id: id, body: extra.comment?.trim() ?? '', rating: extra.rating ?? null, is_test: task.is_test } })
    }
    const next = task.status === 'open' ? nextOccurrence(task) : null
    if (next) ops.push(next)
    return commit(ops)
  },

  /** Вернуть в работу; нетронутая следующая запись повтора убирается. */
  reopenTask(id: string): Promise<Undo> {
    const ops: Op[] = [{ table: 'tasks', id, patch: { status: 'open', done_at: null } }]
    const next = maps.tasks.get(uuidv5('next', id))
    if (next && next.status === 'open' && !next.deleted_at) ops.push({ table: 'tasks', id: next.id, patch: { deleted_at: stamp() } })
    return commit(ops)
  },

  addComment: (task_id: string, body: string, rating: number | null = null) =>
    actions.create('task_comments', { task_id, body, rating, is_test: maps.tasks.get(task_id)?.is_test ?? false }),

  startTimer(task_id: string): Promise<Undo> {
    const ops = [...maps.time_logs.values()].filter((l) => l.duration_sec === null && !l.deleted_at).map((l) => stopOp(l.id))
    ops.push({ table: 'time_logs', id: uuidv4(), patch: { task_id, started_at: stamp(), duration_sec: null, source: 'web', is_test: maps.tasks.get(task_id)?.is_test ?? false } })
    return commit(ops)
  },
  stopTimer: (): Promise<Undo> =>
    commit([...maps.time_logs.values()].filter((l) => l.duration_sec === null && !l.deleted_at).map((l) => stopOp(l.id))),

  saveReview(period: Tables['reviews']['period'], period_start: string, patch: Patch<'reviews'>): Promise<Undo> {
    return commit([{ table: 'reviews', id: uuidv5(`review:${period}:${period_start}`), patch: { period, period_start, deleted_at: null, ...patch } }])
  },

  setSetting: (key: string, value: unknown): Promise<Undo> =>
    commit([{ table: 'settings', id: uuidv5(`setting:${key}`), patch: { key, value, deleted_at: null } }]),
}

/** Все записи таблицы, в том числе удалённые: для полной копии и восстановления. */
export const allRecords = (table: TableName): AnyRecord[] => [...mapOf(table).values()]

export const allTestRecords = () =>
  TABLES.flatMap((table) => [...mapOf(table).values()].filter((r) => r.is_test && !r.deleted_at).map((r) => ({ table, id: r.id })))

function stopOp(id: string): Op {
  const log = maps.time_logs.get(id)!
  const sec = Math.max(0, Math.round((Date.now() - Date.parse(log.started_at)) / 1000))
  return { table: 'time_logs', id, patch: { duration_sec: Math.min(sec, 604800) } }
}

const getters = {
  /** Запись по id, в том числе удалённая: нужна для истории. */
  get: <T extends TableName>(table: T, id: string | null | undefined): Tables[T] | undefined => (id ? maps[table].get(id) : undefined),
  commentsOf: (task_id: string) =>
    store.comments.filter((c) => c.task_id === task_id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
  /** Минуты по time_logs; null — время не записано, приравнивать к плану нельзя. */
  spentMin(task_id: string): number | null {
    const done = store.timeLogs.filter((l) => l.task_id === task_id && l.duration_sec !== null)
    return done.length ? Math.round(done.reduce((s, l) => s + l.duration_sec!, 0) / 60) : null
  },
  setting: <T>(key: string, fallback: T): T => (maps.settings.get(uuidv5(`setting:${key}`))?.value as T | undefined) ?? fallback,
  doneDay: (t: Task) => (t.done_at ? localDay(t.done_at) : null),
}

const store = reactive({
  tasks: live('tasks'),
  areas: computed(() => live('areas').value.sort((a, b) => a.sort - b.sort)),
  comments: live('task_comments'),
  timeLogs: live('time_logs'),
  places: live('places'),
  visits: live('visits'),
  reviews: live('reviews'),
  templates: live('templates'),
  settings: live('settings'),
  runningTimer: computed(() => [...maps.time_logs.values()].find((l) => l.duration_sec === null && !l.deleted_at) ?? null),
  hasTestData: computed(() => allTestRecords().length > 0),
  ...getters,
  ...actions,
})

/** Единственный вход к данным для экранов. */
export const useStore = () => store
