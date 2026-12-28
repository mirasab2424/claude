import Dexie, { type Table } from 'dexie'
import type { AnyRecord, TableName } from './types'

export interface StoredRecord {
  key: string
  table: TableName
  value: AnyRecord
}
/** Неотправленные правки: поле → время правки. */
export interface Dirty {
  key: string
  table: TableName
  id: string
  fields: Record<string, string>
}

export const DEMO = import.meta.env.MODE === 'demo'
export const keyOf = (table: TableName, id: string) => `${table}:${id}`

class PlannerDb extends Dexie {
  records!: Table<StoredRecord, string>
  dirty!: Table<Dirty, string>
  meta!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super(DEMO ? 'planner-demo' : 'planner')
    this.version(1).stores({ records: 'key', dirty: 'key', meta: 'key' })
  }
}

export const db = new PlannerDb()

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  return ((await db.meta.get(key))?.value as T | undefined) ?? fallback
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value })
