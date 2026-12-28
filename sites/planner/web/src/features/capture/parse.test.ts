import { describe, expect, it } from 'vitest'
import cases from '@contract/quick-entry.json'
import { parseTask, type ParsedTask, type ParseContext } from './parse'

const areas = ['Спорт', 'Знание', 'Навык'].map((name) => ({ id: name, name }))
const now = new Date('2026-12-28T10:00') // понедельник
const parse = (text: string, over: Partial<ParseContext> = {}) => parseTask(text, { now, areas, ...over })

/** Общие примеры записаны полями контракта, их же читают тесты на Kotlin. */
const asContract = (t: ParsedTask): Record<string, unknown> => ({
  title: t.title, date: t.date, start_time: t.startTime, duration_min: t.durationMin, importance: t.importance,
  horizon: t.horizon, area: t.areaId ?? t.newArea, repeat_rule: t.repeatRule, notes: t.notes, place: t.place, deadline: t.deadline,
})

describe('общие примеры contract/quick-entry.json', () => {
  it.each(cases.map((c) => [c.text, c] as const))('%s', (_, c) => {
    expect(asContract(parse(c.text, { now: new Date(c.now) }))).toMatchObject(c.expect)
  })
})

describe('подсказки и значения по умолчанию', () => {
  it('снятая подсказка возвращает слова в название', () => {
    expect(parse('Кино завтра в 19:00', { ignore: ['завтра'] })).toMatchObject({ title: 'Кино завтра', startTime: '19:00' })
  })
  it('снятое «в 2 часа» не превращается в длительность', () => {
    expect(parse('Созвон в 2 часа', { ignore: ['в 2 часа'] })).toMatchObject({ title: 'Созвон в 2 часа', startTime: null, durationMin: null })
  })
  it('подсказки указывают на свои места в строке', () => {
    const text = 'Зал завтра в 19:00 на час !!'
    for (const t of parse(text).tokens) expect(text.slice(t.start, t.end)).toBe(t.text)
    expect(parse(text).tokens.map((t) => t.kind)).toEqual(['date', 'time', 'duration', 'importance'])
  })
  it('день из календаря подставляется, но слово из текста важнее', () => {
    const defaults = { date: '2027-01-10', startTime: '12:00' }
    expect(parse('Обед', { defaults })).toMatchObject({ date: '2027-01-10', startTime: '12:00' })
    expect(parse('Обед завтра в 13:00', { defaults })).toMatchObject({ date: '2026-12-29', startTime: '13:00' })
    expect(parse('Обед в 13:00', { defaults })).toMatchObject({ date: '2027-01-10', startTime: '13:00' })
  })
  it('прошедшее время при сегодняшнем дне по умолчанию — это завтра', () => {
    expect(parse('Подъём 06:30', { defaults: { date: '2026-12-28' } }).date).toBe('2026-12-29')
  })
  it('угаданный тип отличается от названного', () => {
    expect(parse('Пробежка').areaGuessed).toBe(true)
    expect(parse('Пробежка #спорт').areaGuessed).toBe(false)
  })
  it('пустая и очень длинная строка не ломают разбор', () => {
    expect(parse('').title).toBe('')
    const started = performance.now()
    parse('купить молоко и ещё '.repeat(500))
    expect(performance.now() - started).toBeLessThan(1000)
  })
})
