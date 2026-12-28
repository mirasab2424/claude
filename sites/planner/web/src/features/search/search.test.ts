import { describe, expect, it } from 'vitest'
import type { Area, Place, Task, TaskComment } from '@/core/types'
import { buildIndex, inPeriod, noFilters, pieces, search, type Filters } from './engine'
import { distance, stem, swapLayout } from './russian'
import { actionFor } from './shortcuts'

const TODAY = '2026-12-28'
const base = { created_at: '', updated_at: '', deleted_at: null, is_test: true }
const task = (id: string, title: string, p: Partial<Task> = {}): Task => ({
  ...base, id, title, number: null, importance: 'need', area_id: null, horizon: 'day', parent_id: null, date: TODAY, start_time: null, duration_min: null,
  remind_min: null, repeat_rule: null, series_id: null, status: 'open', done_at: null, moved_count: 0, notes: '', place_id: null, sort: 0, ...p,
})
const index = buildIndex({
  tasks: [
    task('run', 'Пробежка 5 км', { area_id: 'sport', importance: 'must', notes: 'Разминка пять минут, темп спокойный' }),
    task('words', 'Выучить новые слова', { date: '2026-12-20', status: 'done', place_id: 'lib' }),
    task('lesson', 'Разобрать урок по Vue', { date: null, importance: 'want' }),
    task('year', 'Полумарафон', { horizon: 'year', date: '2026-01-01', number: 12 }),
    task('hedgehog', 'Купить ёлку'),
  ],
  comments: [{ ...base, id: 'c', task_id: 'words', body: 'Нужны карточки, половина забылась', rating: 3 } as TaskComment],
  places: [{ ...base, id: 'lib', name: 'Библиотека', lat: 0, lng: 0, area_id: null, note: '' } as Place],
  areas: [{ ...base, id: 'sport', name: 'Спорт', color: 'coral', icon: 'dumbbell', sort: 0 } as Area],
})
const find = (q: string, f: Partial<Filters> = {}) => search(index, q, { ...noFilters(), ...f }, TODAY)
const ids = (q: string, f: Partial<Filters> = {}) => find(q, f).hits.map((h) => h.id)

describe('русские слова', () => {
  it.each([
    ['пробежка', 'пробежек'], ['пробежку', 'пробежками'], ['урок', 'уроков'], ['тренировка', 'тренировок'], ['слово', 'словами'],
    ['книга', 'книг'], ['новые', 'новыми'], ['библиотека', 'библиотеке'], ['день', 'дня'],
  ])('%s и %s — одно слово', (a, b) => expect(stem(a)).toBe(stem(b)))
  it('разные слова не склеиваются', () => {
    expect(stem('книга')).not.toBe(stem('карта'))
    expect(stem('vue')).toBe('vue')
  })
  it('считает правки, перестановка соседних букв — одна', () => {
    expect(distance('слово', 'солво', 2)).toBe(1)
    expect(distance('кот', 'корабль', 1)).toBe(2)
  })
  it('меняет раскладку', () => {
    expect(swapLayout('ghj,t;rf')).toBe('пробежка')
    expect(swapLayout('мгу')).toBe('vue')
  })
})

describe('поиск', () => {
  it('находит по форме слова, началу и ё', () => {
    expect(ids('пробежек')).toEqual(['run'])
    expect(ids('проб')).toEqual(['run'])
    expect(ids('елка')).toEqual(['hedgehog'])
  })
  it('прощает опечатку и чужую раскладку', () => {
    expect(ids('прабежка')).toEqual(['run'])
    expect(ids('билбиотека')).toContain('lib')
    expect(find('ghj,t;rf')).toMatchObject({ fixed: 'пробежка', hits: [{ id: 'run' }] })
  })
  it('ищет в заметках и комментариях и показывает, где нашлось', () => {
    expect(find('разминки').hits[0]).toMatchObject({ id: 'run', found: { kind: 'notes' } })
    expect(find('карточка').hits[0]).toMatchObject({ id: 'words', found: { kind: 'comments' } })
  })
  it('нужны все слова запроса, но они могут быть в разных полях', () => {
    expect(ids('пробежка разминка')).toEqual(['run'])
    expect(ids('пробежка карточки')).toEqual([])
  })
  it('место находится само и вместе со своими задачами, само — выше', () => expect(ids('библиотека')).toEqual(['lib', 'words']))
  it('по номеру и по типу', () => {
    expect(ids('12')).toEqual(['year'])
    expect(ids('спорт')).toEqual(['run'])
  })
  it('уточнения работают и без слов', () => {
    expect(ids('', { importance: 'want' })).toEqual(['lesson'])
    expect(ids('', { area: 'sport' })).toEqual(['run'])
    expect(ids('', { where: 'places' })).toEqual(['lib'])
    expect(ids('пробежка', { where: 'notes' })).toEqual([])
    expect(ids('')).toEqual([])
  })
  it('период учитывает горизонт задачи', () => {
    expect(ids('', { period: 'today' }).sort()).toEqual(['hedgehog', 'run', 'year'])
    expect(ids('', { period: 'past' })).toEqual(['words'])
    expect(ids('', { period: 'none' })).toEqual(['lesson'])
    expect(inPeriod({ horizon: 'week', date: '2026-12-28' }, 'month', '2027-01-02')).toBe(true)
  })
  it('повторяющееся дело — одна строка со счётом, найденный комментарий не прячется', () => {
    const copy = (n: number) => task(`p${n}`, 'Растяжка', { series_id: 's', status: 'done', date: `2026-12-${20 + n}` })
    const repeated = buildIndex({
      tasks: [task('s', 'Растяжка', { status: 'done', date: '2026-12-20' }), copy(1), copy(2), task('now', 'Растяжка', { series_id: 's' })],
      comments: [{ ...base, id: 'c', task_id: 'p1', body: 'Колено тянет', rating: null } as TaskComment], places: [], areas: [],
    })
    const all = search(repeated, 'растяжки', noFilters(), TODAY).hits
    expect(all.map((h) => [h.id, h.times])).toEqual([['now', 3]])
    expect(search(repeated, 'колено', noFilters(), TODAY).hits.map((h) => h.id)).toEqual(['p1'])
  })
  it('идеи находятся, но не мешают уточнениям по задачам', () => {
    const some = buildIndex({ tasks: [], comments: [], places: [], areas: [], ideas: [{ key: 'i1', title: 'Попробовать скалодром', note: 'с друзьями', closed: false, area_id: 'sport' }] })
    const get = (q: string, f: Partial<Filters> = {}) => search(some, q, { ...noFilters(), ...f }, TODAY).hits.map((h) => h.id)
    expect(get('скалодрома')).toEqual(['i1'])
    expect(get('', { where: 'ideas' })).toEqual(['i1'])
    expect(get('', { area: 'sport' })).toEqual(['i1'])
    expect(get('скалодром', { period: 'today' })).toEqual([])
  })
  it('несколько тысяч задач — быстрее кадра с запасом', () => {
    const many = buildIndex({ tasks: Array.from({ length: 5000 }, (_, i) => task(`t${i}`, `Дело номер ${i} про пробежку`)), comments: [], places: [], areas: [] })
    const from = performance.now()
    search(many, 'прабежка', noFilters(), TODAY)
    expect(performance.now() - from).toBeLessThan(400)
  })
})

describe('подсветка', () => {
  it('отмечает найденные слова и обрезает длинный текст вокруг них', () => {
    const { terms } = find('разминки').hits[0]!
    expect(pieces('Разминка пять', terms)).toEqual([{ text: 'Разминка', hit: true }, { text: ' ', hit: false }, { text: 'пять', hit: false }])
    const cut = pieces(`${'слово '.repeat(60)}разминка в конце`, terms, 60)
    expect(cut.some((p) => p.hit)).toBe(true)
    expect(cut[0]!.text.startsWith('…')).toBe(true)
  })
})

describe('горячие клавиши', () => {
  const e = (code: string, mod = {}) => ({ code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mod })
  it('в поле ввода работает только Ctrl K', () => {
    expect(actionFor(e('KeyK', { ctrlKey: true }), true)).toBe('search')
    expect(actionFor(e('KeyF'), true)).toBeNull()
    expect(actionFor(e('KeyF', { ctrlKey: true }), false)).toBeNull()
  })
  it('/ — поиск, ? — подсказка', () => {
    expect(actionFor(e('Slash'), false)).toBe('search')
    expect(actionFor(e('Slash', { shiftKey: true }), false)).toBe('help')
  })
})
