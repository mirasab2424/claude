import { describe, expect, it } from 'vitest'
import cases from '@contract/quick-entry.json'
import live from '@contract/quick-entry-live.json'
import { canonize, oneSlip } from './canon'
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

describe('как люди пишут и диктуют: contract/quick-entry-live.json', () => {
  it.each(live.cases.map((c) => [c.text, c] as const))('%s', (_, c) => {
    expect(asContract(parse(c.text, { now: new Date(live.now) }))).toMatchObject(c.expect)
  })
})

describe('черновое чтение строки', () => {
  it('приводит числа, опечатки и сокращения к одному виду', () => {
    expect(canonize('Завтар в восемнадцать тридцать').text).toBe('завтра в 18 30')
    expect(canonize('двадцать пятого янвря').text).toBe('25° января')
    expect(canonize('после завтра в9').text).toBe('послезавтра в 9')
  })
  it('настоящие слова не считает опечатками', () => {
    const text = 'завтрак четверо четверть марка марту субботник после завтрака пятно'
    expect(canonize(text).text).toBe(text)
  })
  it('каждый знак помнит своё место в исходной строке', () => {
    const src = 'Созвон в восемнадцать тридцать'
    const c = canonize(src)
    const at = c.text.indexOf('18 30')
    expect(src.slice(c.from[at], c.to[at + 4])).toBe('восемнадцать тридцать')
    expect([c.from.length, c.to.length]).toEqual([c.text.length, c.text.length])
  })
  it('одна ошибка — это замена, пропуск, лишняя буква или перестановка', () => {
    expect(['зватра', 'завтро', 'завта', 'завтрра'].every((w) => oneSlip(w, 'завтра'))).toBe(true)
    expect(oneSlip('завтра', 'завтра')).toBe(false)
    expect(oneSlip('затврк', 'завтра')).toBe(false)
  })
  it('снятая подсказка работает и для слов с опечаткой', () => {
    expect(parse('кино завтро', { ignore: ['завтро'] })).toMatchObject({ title: 'Кино завтро', date: null })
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
