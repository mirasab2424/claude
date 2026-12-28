import type { Day } from './day'
import { parseTask, type ParseContext, type ParsedTask } from './parse'

/**
 * Список задач из текста: по строке на задачу, с заголовками («Завтра:», «Спорт:»), отметками [x],
 * вложенными пунктами и заметками. Понимает и таблицу, скопированную из Excel или Google Таблиц.
 * Формат для людей описан в sites/planner/IMPORT.md.
 */
export interface ImportItem {
  /** Номер строки исходного текста, с нуля. */
  line: number
  task: ParsedTask
  done: boolean
  /** Вывод после выполнения. */
  comment: string
  /** Индекс более крупной задачи в этом же списке. */
  parent: number | null
}

export interface ImportResult {
  items: ImportItem[]
  /** Строки, которые не стали задачами и не были заголовками. */
  skipped: string[]
}

export const MAX_ITEMS = 500

const BULLET = /^(?:[-*•–—▪◦·]\s+|\d{1,3}[.)]\s+)/u
const CHECK = /^(?:\[([ xхv✓✔]?)\]|([☐☑☒✅✔✓]))\s*/iu

export function parseList(text: string, ctx: ParseContext): ImportResult {
  const table = readTable(text)
  return table ? fromTable(table, ctx) : fromLines(text, ctx)
}

type Defaults = NonNullable<ParseContext['defaults']>

function fromLines(text: string, ctx: ParseContext): ImportResult {
  const items: ImportItem[] = []
  const skipped: string[] = []
  const base: Defaults = ctx.defaults ?? {}
  let scope: Defaults = { ...base }
  let repeat: { rule: string; date: Day | null; startTime: string | null } | null = null
  let stack: { indent: number; index: number }[] = []

  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, line) => {
    if (!raw.trim() || /^\s*(?:[-=_*]\s*){3,}$/.test(raw) || /^\s*```/.test(raw)) return
    const indent = raw.replace(/\t/g, '    ').search(/\S/)
    let body = raw.trim()
    const last = items.at(-1)

    const note = /^(?:>|\/\/)\s*(.*)$/u.exec(body)
    if (note) {
      if (last) addNote(last.task, note[1]!)
      return
    }

    const isHash = /^#{1,6}\s/.test(body)
    if (isHash) body = body.replace(/^#+\s+/, '').replace(/\s+#+$/, '')
    const bullet = BULLET.test(body)
    if (bullet) body = body.replace(BULLET, '')
    const mark = CHECK.exec(body)
    if (mark) body = body.slice(mark[0].length)
    const done = !!mark && !/^(?: |)$/.test(mark[1] ?? 'x') && mark[2] !== '☐'

    // Отступ без маркера под задачей — продолжение её заметок
    if (last && indent > 0 && !bullet && !mark && stack.length && indent > stack.at(-1)!.indent) {
      addNote(last.task, body)
      return
    }

    // --- заголовок: «Завтра», «Спорт:», «## На этой неделе»
    if (!bullet && !mark) {
      const colon = /[:：]$/.test(body)
      const name = body.replace(/\s*[:：]$/, '')
      const area = ctx.areas?.find((a) => a.name.toLowerCase() === name.toLowerCase())
      const head = parseTask(name, { ...ctx, defaults: {} })
      if (area || !head.title || isHash || (colon && indent === 0)) {
        stack = []
        if (area) scope = { ...scope, areaId: area.id, newArea: null }
        else if (!head.title) {
          const kinds = new Set(head.tokens.map((t) => t.kind))
          if (kinds.has('area')) scope = { ...scope, areaId: head.areaId, newArea: head.newArea }
          if (kinds.has('importance')) scope = { ...scope, importance: head.importance }
          if (kinds.has('repeat')) repeat = { rule: head.repeatRule!, date: head.date, startTime: head.startTime }
          else if (head.date) {
            repeat = null
            scope = { ...scope, date: head.date, horizon: head.horizon, startTime: head.startTime }
          }
        } else {
          // Незнакомый заголовок начинает раздел заново; его даты и важность всё равно годятся
          repeat = null
          scope = { ...base }
          if (head.date) scope = { ...scope, date: head.date, horizon: head.horizon }
        }
        return
      }
    }

    while (stack.length && stack.at(-1)!.indent >= indent) stack.pop()
    const parent = stack.at(-1)?.index ?? null
    const up = parent === null ? undefined : items[parent]!.task
    const defaults: Defaults = up && !up.repeatRule
      ? { ...scope, areaId: up.areaId ?? scope.areaId, newArea: up.newArea ?? scope.newArea, date: up.date ?? scope.date, horizon: up.date ? up.horizon : scope.horizon }
      : scope
    const task = parseTask(body, { ...ctx, defaults })
    if (!task.title) {
      skipped.push(raw.trim())
      return
    }
    if (repeat && !task.repeatRule && !task.tokens.some((t) => t.kind === 'date' || t.kind === 'horizon')) {
      task.repeatRule = repeat.rule
      task.date = repeat.date
      task.horizon = 'day'
      task.startTime ??= repeat.startTime
    }
    if (items.length >= MAX_ITEMS) {
      skipped.push(raw.trim())
      return
    }
    stack.push({ indent, index: items.length })
    items.push({ line, task, done, comment: '', parent })
  })
  return { items, skipped }
}

function addNote(task: ParsedTask, text: string) {
  if (text.trim()) task.notes = task.notes ? `${task.notes}\n${text.trim()}` : text.trim()
}

// ---------- таблица ----------

type Column = 'title' | 'importance' | 'area' | 'when' | 'date' | 'time' | 'duration' | 'repeat' | 'notes' | 'comment' | 'place' | 'done' | 'skip'

/** Порядок важен: «Важность задачи» содержит и слово «задача». */
const HEADERS: [RegExp, Column][] = [
  [/^(?:№|#|n)$|номер/, 'skip'], [/важн|приоритет/, 'importance'], [/тип|категор|сфера/, 'area'], [/длител/, 'duration'],
  [/повтор/, 'repeat'], [/дата|день/, 'date'], [/^время$|начало/, 'time'], [/время|срок|период/, 'when'], [/замет/, 'notes'],
  [/ком+ент|вывод/, 'comment'], [/мест/, 'place'], [/статус|готов|сделан/, 'done'], [/задач|назван|дело|что/, 'title'],
]
/** Порядок столбцов из таблицы, с которой всё начиналось. */
const DEFAULT_COLUMNS: Column[] = ['skip', 'importance', 'area', 'when', 'title', 'date', 'notes', 'comment']

interface Row { line: number; cells: string[] }

/** Строки таблицы: табуляция из Excel (с переносами внутри кавычек) или разметка с чертой по краям. */
function readTable(text: string): Row[] | null {
  const clean = text.replace(/\r\n?/g, '\n')
  const lines = clean.split('\n')
  const filled = lines.filter((l) => l.trim())
  if (filled.length > 1 && filled.every((l) => /^\s*\|.*\|\s*$/.test(l))) {
    return lines.flatMap((l, line) =>
      !l.trim() || /^[\s|:-]+$/.test(l) ? [] : [{ line, cells: l.trim().slice(1, -1).split('|').map((c) => c.trim()) }])
  }
  if (!clean.includes('\t') || filled.filter((l) => /\S.*\t/.test(l) || /\t.*\S/.test(l)).length < filled.length / 2) return null
  // Отступ табуляцией — это вложенный список, а не таблица
  if (filled.every((l) => !l.trimStart().includes('\t') || !l.trim().includes('\t'))) return null

  const rows: Row[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 0
  let start = 0
  for (let i = 0; i <= clean.length; i++) {
    const c = clean[i]
    if (quoted && c !== undefined) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else { if (c === '\n') line++; cell += c }
    } else if (c === '"' && !cell) quoted = true
    else if (c === '\t') { cells.push(cell.trim()); cell = '' }
    else if (c === '\n' || c === undefined) {
      cells.push(cell.trim())
      if (cells.some(Boolean)) rows.push({ line: start, cells })
      cells = []
      cell = ''
      start = ++line
    } else cell += c
  }
  return rows
}

function columnsOf(row: Row): Column[] | null {
  const cols = row.cells.map((c) => HEADERS.find(([re]) => re.test(c.toLowerCase()))?.[1] ?? 'skip')
  const known = cols.filter((c) => c !== 'skip').length
  return cols.includes('title') && known >= 2 && row.cells.every((c) => c.length <= 40) ? cols : null
}

function fromTable(rows: Row[], ctx: ParseContext): ImportResult {
  const items: ImportItem[] = []
  const skipped: string[] = []
  const head = rows.slice(0, 5).findIndex((r) => columnsOf(r))
  const width = Math.max(...rows.map((r) => r.cells.length))
  const columns = head >= 0 ? columnsOf(rows[head]!)! : width >= 7 ? DEFAULT_COLUMNS : null

  for (const { line, cells } of rows.slice(head + 1)) {
    if (!columns) {
      const [title = '', ...rest] = cells.filter(Boolean)
      const task = parseTask([title, ...rest].join(' | '), ctx)
      if (task.title && items.length < MAX_ITEMS) items.push({ line, task, done: false, comment: '', parent: null })
      else if (title) skipped.push(cells.filter(Boolean).join(' · '))
      continue
    }
    const get = (name: Column) => columns.flatMap((c, i) => (c === name && cells[i] ? [cells[i]!] : [])).join(' ')
    const title = get('title').replace(/\s+/g, ' ').replaceAll(' |', ',')
    if (!title || items.length >= MAX_ITEMS) {
      if (cells.some(Boolean)) skipped.push(cells.filter(Boolean).join(' · '))
      continue
    }
    const area = get('area')
    const time = get('time')
    const attributes = [
      get('importance'), area && `#${area.replace(/^#/, '').replace(/[^\p{L}\p{N}]+/gu, '_')}`, get('date'),
      /^\d{1,2}$/.test(time) ? `${time}:00` : time.replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1'),
      get('duration').replace(/^\d+$/, '$& мин'), get('repeat'), get('when'), get('place') && `@«${get('place')}»`,
    ].filter(Boolean)
    // Слово «//» и черта внутри названия не должны стать разметкой
    const task = parseTask(`${title.replaceAll('//', '/')} | ${attributes.join(' | ')}`, ctx)
    addNote(task, get('notes'))
    const done = /^(?:да|\+|x|х|✓|✅|готово|сделано|выполнено|done|true|истина)$/i.test(get('done'))
    items.push({ line, task, done, comment: get('comment'), parent: null })
  }
  return { items, skipped }
}
