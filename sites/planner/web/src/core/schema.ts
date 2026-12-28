import schema from '@contract/schema.json'
import type { TableName } from './types'

interface Field {
  type: string
  default?: unknown
  nullable?: boolean
  readonly?: boolean
}

export const NAMESPACE = schema.namespace
export const CONTRACT_VERSION = schema.version
export const TABLES = Object.keys(schema.tables) as TableName[]

export function fieldsOf(table: TableName): Record<string, Field> {
  return schema.tables[table] as Record<string, Field>
}

/** Значения по умолчанию для новой записи, каждый раз новые объекты. */
export function defaultsOf(table: TableName): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [name, field] of Object.entries(fieldsOf(table))) {
    if ('default' in field) out[name] = structuredClone(field.default)
  }
  return out
}
