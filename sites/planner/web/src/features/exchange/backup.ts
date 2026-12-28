import { CONTRACT_VERSION, TABLES, fieldsOf } from '@/core/schema'
import { allRecords, type Op } from '@/core/store'
import type { AnyRecord, TableName } from '@/core/types'

/** Полная копия: тот же вид, что отдаёт сервер в GET /export. */
export interface Backup { exported_at: string; contract: number; tables: Partial<Record<TableName, Record<string, unknown>[]>> }
export interface RestorePlan {
  made: string
  /** Есть в копии, а сейчас нет или удалено. */
  missing: Op[]
  /** Есть и там и тут, но отличается. */
  changed: Op[]
  same: number
  broken: number
  counts: Partial<Record<TableName, number>>
}
export class NotBackup extends Error {}

type Row = Record<string, unknown>
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const SKIP = new Set(['id', 'created_at', 'updated_at', 'deleted_at', 'number'])

export function makeBackup(now = new Date()): Backup {
  return {
    exported_at: now.toISOString(), contract: CONTRACT_VERSION,
    tables: Object.fromEntries(TABLES.map((t) => [t, allRecords(t).filter((r) => !r.deleted_at)])),
  }
}

function valid(field: ReturnType<typeof fieldsOf>[string] & { values?: string[]; min?: number; max?: number }, v: unknown): boolean {
  if (v === null) return !!field.nullable
  const inRange = (n: number) => n >= (field.min ?? -Infinity) && n <= (field.max ?? Infinity)
  switch (field.type) {
    case 'uuid': return typeof v === 'string' && UUID.test(v)
    case 'timestamp': return typeof v === 'string' && !Number.isNaN(Date.parse(v))
    case 'date': return typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v))
    case 'time': return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
    case 'enum': return field.values!.includes(v as string)
    case 'boolean': return typeof v === 'boolean'
    case 'integer': return Number.isInteger(v) && inRange(v as number)
    case 'number': return typeof v === 'number' && Number.isFinite(v) && inRange(v)
    case 'string': return typeof v === 'string' && [...v].length <= (field.max ?? Infinity)
    default: return v !== undefined
  }
}

/** Проверяет каждую запись: испорченные строки не должны попасть в базу и застрять в отправке. */
function clean(table: TableName, raw: unknown): Row | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const row = raw as Row
  if (typeof row.id !== 'string' || !UUID.test(row.id)) return null
  const out: Row = {}
  for (const [name, field] of Object.entries(fieldsOf(table))) {
    if (SKIP.has(name)) continue
    if (!(name in row)) {
      if (!('default' in field)) return null
      continue
    }
    if (!valid(field, row[name])) return null
    out[name] = row[name]
  }
  if (typeof row.is_test === 'boolean') out.is_test = row.is_test
  if (typeof row.created_at === 'string' && !Number.isNaN(Date.parse(row.created_at))) out.created_at = row.created_at
  return out
}

/** Сравнивает без учёта порядка ключей: сервер и браузер могут писать их по-разному. */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Row).sort(([a], [b]) => (a < b ? -1 : 1))) : x))

export function planRestore(text: string): RestorePlan {
  let data: Backup
  try {
    data = JSON.parse(text)
  } catch {
    throw new NotBackup('Файл повреждён или это не копия данных.')
  }
  if (!data || typeof data !== 'object' || !data.tables || typeof data.tables !== 'object') throw new NotBackup('Это не копия «Планирования жизни».')
  if (Number(data.contract) > CONTRACT_VERSION) throw new NotBackup('Копия сделана в более новой версии. Обновите страницу и попробуйте снова.')
  const plan: RestorePlan = { made: String(data.exported_at ?? ''), missing: [], changed: [], same: 0, broken: 0, counts: {} }
  for (const table of TABLES) {
    const rows = data.tables[table]
    if (!Array.isArray(rows)) continue
    const mine = new Map(allRecords(table).map((r) => [r.id, r as AnyRecord & Row]))
    for (const raw of rows) {
      const row = clean(table, raw)
      if (!row) {
        plan.broken++
        continue
      }
      const id = (raw as Row).id as string
      const old = mine.get(id)
      plan.counts[table] = (plan.counts[table] ?? 0) + 1
      const { created_at, ...fields } = row
      if (!old) plan.missing.push({ table, id, patch: created_at ? { ...fields, created_at } : fields } as Op)
      else if (old.deleted_at) plan.missing.push({ table, id, patch: { ...fields, deleted_at: null } } as Op)
      else {
        const diff = Object.fromEntries(Object.entries(fields).filter(([k, v]) => canon(v) !== canon(old[k])))
        if (Object.keys(diff).length) plan.changed.push({ table, id, patch: diff } as Op)
        else plan.same++
      }
    }
  }
  return plan
}

/** Когда копию скачивали в последний раз: общая настройка для всех устройств. */
export const LAST_BACKUP = 'last_backup'
export function backupAge(value: unknown, now = Date.now()): { text: string; old: boolean } | null {
  const at = typeof value === 'string' ? Date.parse(value) : NaN
  if (Number.isNaN(at)) return null
  const day = new Date(at).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ г\.$/, '')
  const old = now - at > 30 * 86_400_000
  return { old, text: `Последняя копия: ${day}.${old ? ' Прошло больше месяца, пора скачать новую.' : ''}` }
}
