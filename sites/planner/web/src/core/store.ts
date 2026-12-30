import { computed, reactive, readonly, ref, shallowReactive } from 'vue'
import { localDay, stamp, today } from './dates'
import { db, keyOf, WEAK_TIME, type Dirty, type StoredRecord } from './db'
import { TABLES, defaultsOf } from './schema'
import type { AnyRecord, Draft, Patch, TableName, Tables, Task, TimeLog } from './types'
import { isForgotten } from '@/features/focus/timer'
import { uuidv4, uuidv5 } from './uuid'

/** derived — поля, которые вычислены, а не заданы человеком: у новой записи они уступают любой настоящей правке. */
export type Op = { [T in TableName]: { table: T; id: string; patch: Patch<T> | Draft<T>; derived?: string[] } }[TableName]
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

interface Edit {
  key: string
  table: TableName
  id: string
  /** Только заданные поля. */
  patch: Record<string, unknown>
  derived: string[]
  /** Вся запись, если она новая. */
  fresh: AnyRecord | null
}

/** Правки, которые уже на экране, но ещё пишутся в IndexedDB: ключ записи → правки по порядку. */
const inflight = new Map<string, Edit[]>()

/**
 * Учебный режим: на экране выдуманные дела, правки живут только в памяти. Настоящие данные лежат в IndexedDB
 * и продолжают синхронизироваться; перезагрузка страницы просто возвращает их.
 */
const practice = ref(false)
export const inPractice = readonly(practice)
/** Отмена, взятая в одном режиме, не должна сработать в другом. */
let era = 0
/** Настоящие записи, пришедшие во время учебного режима. */
let unseen: StoredRecord[] = []

/** Показывает сохранённую запись вместе с правками, которые ещё пишутся. */
function show(row: StoredRecord) {
  if (practice.value) return void unseen.push(row)
  const { key, table, value } = row
  const waiting = inflight.get(key)
  mapOf(table).set(value.id, waiting?.length ? Object.assign({}, value, ...waiting.map((e) => e.patch)) : value)
}

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('planner')
channel?.addEventListener('message', async (e: MessageEvent<string[]>) => {
  for (const row of await db.records.bulkGet(e.data)) if (row) show(row)
})
export const tellOtherTabs = (keys: string[]) => channel?.postMessage(keys)

/** failed — браузер не даёт записать правки на устройство; они пока только на экране, запись повторяется. */
export const saveState = reactive({ failed: false })

const later = (at: string) => new Date(Date.parse(at) + 1).toISOString()

/**
 * Основа — то, что лежит в базе, а не на экране: другая вкладка могла только что изменить другое поле.
 * Время правки всегда позже того, что она заменяет, даже если часы устройства отстают.
 */
function writeEdits(edits: Edit[], at: string): Promise<StoredRecord[]> {
  return db.transaction('rw', db.records, db.dirty, async () => {
    const keys = edits.map((e) => e.key)
    const [stored, queued] = await Promise.all([db.records.bulkGet(keys), db.dirty.bulkGet(keys)])
    const rows: StoredRecord[] = []
    const dirty: Dirty[] = []
    edits.forEach(({ key, table, id, patch, derived, fresh }, i) => {
      const base = stored[i]?.value ?? null
      const time = base && base.updated_at >= at ? later(base.updated_at) : at
      const fields = { ...queued[i]?.fields }
      if (!base) {
        for (const f of Object.keys(fresh!)) if (!['id', 'updated_at', 'number'].includes(f)) fields[f] = WEAK_TIME
      }
      const weak = new Set(derived)
      const set = Object.fromEntries(Object.entries(patch).filter(([f]) => !weak.has(f)))
      for (const f of Object.keys(set)) fields[f] = time
      // Вычисленные поля нужны только новой записи: если её уже создала другая вкладка, там могли быть правки.
      rows.push({ key, table, value: { ...(base ?? fresh!), ...set, updated_at: time } as AnyRecord })
      dirty.push({ key, table, id, fields })
    })
    await db.records.bulkPut(rows)
    await db.dirty.bulkPut(dirty)
    return rows
  })
}

const RETRY_MS = [50, 500, 5000]
let tail: Promise<unknown> = Promise.resolve()
let busy = 0

/** Записи идут строго по очереди. Не получилось (кончилось место) — повторяем, пока не получится, и предупреждаем. */
function save(edits: Edit[], at: string): Promise<void> {
  for (const e of edits) inflight.set(e.key, [...(inflight.get(e.key) ?? []), e])
  const job = async () => {
    let rows: StoredRecord[]
    for (let i = 0; ; i++) {
      try {
        rows = await writeEdits(edits, at)
        break
      } catch (error) {
        console.error('Правка пока не сохранена на устройстве', error)
        if (i > 0) saveState.failed = true
        await new Promise((r) => setTimeout(r, RETRY_MS[Math.min(i, RETRY_MS.length - 1)]))
      }
    }
    saveState.failed = false
    for (const e of edits) {
      const rest = inflight.get(e.key)!.filter((x) => x !== e)
      if (rest.length) inflight.set(e.key, rest)
      else inflight.delete(e.key)
    }
    rows.forEach(show)
    tellOtherTabs(rows.map((r) => r.key))
    listeners.forEach((fn) => fn())
  }
  // Обычно очередь пуста: пишем сразу, чтобы закрытие страницы не застало правку в ожидании.
  const done = busy ? tail.then(job) : job()
  busy++
  tail = done.finally(() => busy--)
  return done
}

/** Есть ли правки, которые ещё не записаны на устройство: закрывать страницу рано. */
export const hasUnsaved = () => inflight.size > 0

/** Записывает правки одним шагом: сразу на экран, затем в IndexedDB. Возвращает отмену. */
async function commit(ops: Op[]): Promise<Undo> {
  const mine = era
  const at = stamp()
  const undo: Op[] = []
  const edits = new Map<string, Edit>()

  for (const op of ops) {
    const map = mapOf(op.table)
    const old = map.get(op.id)
    const patch = plain(op.patch) as Record<string, unknown>
    delete patch.id
    delete patch.number
    let fresh: AnyRecord | null = null
    if (old) {
      for (const k of Object.keys(patch)) {
        if (JSON.stringify(patch[k]) === JSON.stringify(old[k as keyof AnyRecord])) delete patch[k]
      }
      if (!Object.keys(patch).length) continue
      map.set(op.id, { ...old, ...patch, updated_at: at })
      const before = Object.fromEntries(Object.keys(patch).map((k) => [k, old[k as keyof AnyRecord]]))
      undo.unshift({ table: op.table, id: op.id, patch: before } as Op)
    } else {
      fresh = {
        deleted_at: null, is_test: false, ...defaultsOf(op.table), ...patch,
        id: op.id, created_at: (patch.created_at as string | undefined) ?? at, updated_at: at,
      } as unknown as AnyRecord
      map.set(op.id, fresh)
      undo.unshift({ table: op.table, id: op.id, patch: { deleted_at: at } } as Op)
    }
    const key = keyOf(op.table, op.id)
    const seen = edits.get(key)
    if (seen) {
      Object.assign(seen.patch, patch)
      seen.derived = seen.derived.filter((f) => !(f in patch))
    } else edits.set(key, { key, table: op.table, id: op.id, patch, derived: op.derived ?? [], fresh: fresh ?? map.get(op.id)! })
  }

  if (edits.size && !practice.value) await save([...edits.values()], at)
  return async () => { if (mine === era) await commit(undo) }
}

export type Changes = Partial<Record<TableName, AnyRecord[]>>

/** Внутри транзакции: кладёт записи с сервера, не трогая ещё не отправленные поля. Показать результат — showRows. */
export async function mergeRemote(changes: Changes): Promise<StoredRecord[]> {
  const list = TABLES.flatMap((table) => (changes[table] ?? []).map((remote) => ({ key: keyOf(table, remote.id), table, remote })))
  if (!list.length) return []
  const keys = list.map((x) => x.key)
  const [stored, queued] = await Promise.all([db.records.bulkGet(keys), db.dirty.bulkGet(keys)])
  const rows = list.map(({ key, table, remote }, i): StoredRecord => {
    const mine = stored[i]?.value as Record<string, unknown> | undefined
    const pending = queued[i]?.fields
    const merged = { ...mine, ...remote } as Record<string, unknown>
    if (mine && pending) {
      for (const [f, at] of Object.entries(pending)) {
        // Время создания у записи одно на всех, его хранит сервер.
        if (f === 'created_at') continue
        merged[f] = mine[f]
        if (at > String(merged.updated_at)) merged.updated_at = at
      }
    }
    return { key, table, value: merged as unknown as AnyRecord }
  })
  await db.records.bulkPut(rows)
  return rows
}
export function showRows(rows: StoredRecord[]): void {
  rows.forEach(show)
  if (rows.length) tellOtherTabs(rows.map((r) => r.key))
}
export async function applyRemote(changes: Changes): Promise<void> {
  showRows(await db.transaction('rw', db.records, db.dirty, () => mergeRemote(changes)))
}

export async function loadAll(): Promise<void> {
  for (const t of TABLES) mapOf(t).clear()
  for (const row of await db.records.toArray()) mapOf(row.table).set(row.value.id, row.value)
}

/** keep — какие настоящие записи видны и в учебном режиме (типы задач, часы дня). */
export async function enterPractice(ops: Op[], keep: (table: TableName, record: AnyRecord) => boolean): Promise<void> {
  if (practice.value) return
  practice.value = true
  era++
  for (const t of TABLES) {
    for (const [id, record] of mapOf(t)) if (!keep(t, record)) mapOf(t).delete(id)
  }
  await commit(ops)
}

export async function leavePractice(): Promise<void> {
  if (!practice.value) return
  unseen = []
  const rows = await db.records.toArray()
  // Дальше без ожиданий: экран не должен увидеть пустое хранилище.
  era++
  practice.value = false
  for (const t of TABLES) mapOf(t).clear()
  ;[...rows, ...unseen].forEach(show)
  unseen = []
}

export async function clearLocal(): Promise<void> {
  // Правка, которая ещё пишется, не должна появиться в уже очищенной базе.
  if (!saveState.failed) await tail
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
  // Возвращаем убранную запись, а не создаём заново: в ней могли быть правки с другого устройства.
  if (existing) return existing.deleted_at ? { table: 'tasks', id, patch: { deleted_at: null, status: 'open', done_at: null, date } } : null
  const { id: _i, created_at: _c, updated_at: _u, number: _n, ...copy } = task
  return {
    table: 'tasks', id,
    // Следующую запись могли уже создать и изменить на другом устройстве. Настоящее время только у deleted_at:
    // иначе повтор, который там отменили, оборвался бы.
    derived: [...Object.keys(copy), 'series_id'].filter((f) => f !== 'deleted_at'),
    patch: { ...copy, date, status: 'open', done_at: null, moved_count: 0, deleted_at: null, series_id: task.series_id ?? task.id },
  }
}

const COPIED = ['title', 'importance', 'area_id', 'parent_id', 'start_time', 'duration_min', 'remind_min', 'repeat_rule', 'notes', 'place_id'] as const
/** Человек ещё ничего не менял в следующей записи: удалить её и потом создать заново можно без потерь. */
const isUntouchedCopy = (task: Task, next: Task) => next.moved_count === 0 && COPIED.every((f) => next[f] === task[f])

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
    const ops: Op[] = [{ table: 'tasks', id, patch: later && patch.moved_count === undefined ? { ...patch, moved_count: old.moved_count + 1 } : patch }]
    // Задачу вернули в работу и поправили: убранная следующая запись повторяет те же правки, если её саму не меняли.
    const next = old?.repeat_rule ? maps.tasks.get(uuidv5('next', id)) : undefined
    if (old && next?.deleted_at) {
      const same = COPIED.filter((f) => f in patch && next[f] === old[f])
      if (same.length) ops.push({ table: 'tasks', id: next.id, patch: Object.fromEntries(same.map((f) => [f, patch[f]])) as Patch<'tasks'> })
    }
    return commit(ops)
  },

  /** Отметить сделанной или пропущенной; повторяющаяся задача сразу получает следующую запись. */
  async finishTask(id: string, status: 'done' | 'skipped' = 'done', extra: CompleteOptions = {}): Promise<Undo> {
    const task = maps.tasks.get(id)
    if (!task) return async () => {}
    const now = stamp()
    const ops: Op[] = [{ table: 'tasks', id, patch: { status, done_at: status === 'done' ? now : null } }]
    ops.push(...stopOps((log) => log.task_id === id))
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

  /** Вернуть в работу; нетронутая следующая запись повтора убирается, изменённая остаётся. */
  reopenTask(id: string): Promise<Undo> {
    const ops: Op[] = [{ table: 'tasks', id, patch: { status: 'open', done_at: null } }]
    const task = maps.tasks.get(id)
    const next = maps.tasks.get(uuidv5('next', id))
    if (task && next && next.status === 'open' && !next.deleted_at && isUntouchedCopy(task, next)) {
      ops.push({ table: 'tasks', id: next.id, patch: { deleted_at: stamp() } })
    }
    return commit(ops)
  },

  addComment: (task_id: string, body: string, rating: number | null = null) =>
    actions.create('task_comments', { task_id, body, rating, is_test: maps.tasks.get(task_id)?.is_test ?? false }),

  startTimer(task_id: string): Promise<Undo> {
    const ops = stopOps()
    ops.push({ table: 'time_logs', id: uuidv4(), patch: { task_id, started_at: stamp(), duration_sec: null, source: 'web', is_test: maps.tasks.get(task_id)?.is_test ?? false } })
    return commit(ops)
  },
  stopTimer: (): Promise<Undo> =>
    commit(stopOps()),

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

const openLogs = () => [...maps.time_logs.values()].filter((l) => l.duration_sec === null && !l.deleted_at)

/** Забытый таймер (больше 12 часов) сами не закрываем: сколько заняло на самом деле, знает только человек. */
function stopOps(match: (log: TimeLog) => boolean = () => true): Op[] {
  const now = Date.now()
  return openLogs().filter((l) => match(l) && !isForgotten(l, now)).map((l) => ({
    table: 'time_logs', id: l.id, patch: { duration_sec: Math.max(0, Math.round((now - Date.parse(l.started_at)) / 1000)) },
  }))
}

/** Записи по задаче: экраны спрашивают их для каждой строки списка. */
function byTask<R extends { task_id: string }>(rows: () => R[]) {
  return computed(() => {
    const out = new Map<string, R[]>()
    for (const r of rows()) {
      const list = out.get(r.task_id)
      if (list) list.push(r)
      else out.set(r.task_id, [r])
    }
    return out
  })
}
const commentsByTask = byTask(() => store.comments)
const logsByTask = byTask(() => store.timeLogs)

const getters = {
  /** Запись по id, в том числе удалённая: нужна для истории. */
  get: <T extends TableName>(table: T, id: string | null | undefined): Tables[T] | undefined => (id ? maps[table].get(id) : undefined),
  commentsOf: (task_id: string): Tables['task_comments'][] =>
    [...(commentsByTask.value.get(task_id) ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  /** Минуты по time_logs; null — время не записано, приравнивать к плану нельзя. */
  spentMin(task_id: string): number | null {
    const done = (logsByTask.value.get(task_id) ?? []).filter((l) => l.duration_sec !== null)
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
  /** Запущенный последним: рядом может лежать забытый. */
  runningTimer: computed(() => openLogs().reduce<TimeLog | null>((a, b) => (a && a.started_at >= b.started_at ? a : b), null)),
  hasTestData: computed(() => TABLES.some((t) => [...mapOf(t).values()].some((r) => r.is_test && !r.deleted_at))),
  ...getters,
  ...actions,
})

/** Единственный вход к данным для экранов. */
export const useStore = () => store
