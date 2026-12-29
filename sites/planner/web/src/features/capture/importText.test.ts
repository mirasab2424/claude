import { describe, expect, it } from 'vitest'
import { parseList } from './importText'

const areas = ['Спорт', 'Знание', 'Навык'].map((name) => ({ id: name, name }))
const now = new Date('2026-12-28T10:00')
const read = (text: string) => parseList(text, { now, areas })
const titles = (text: string) => read(text).items.map((i) => i.task.title)

describe('список задач из текста', () => {
  it('понимает маркеры, номера и отметки', () => {
    const { items } = read('- Купить молоко\n2) Позвонить маме завтра\n[x] Сдать отчёт\n☐ Помыть машину\n• ✅ Полить цветы\n\n---')
    expect(items.map((i) => [i.task.title, i.done])).toEqual([
      ['Купить молоко', false], ['Позвонить маме', false], ['Сдать отчёт', true], ['Помыть машину', false], ['Полить цветы', true],
    ])
    expect(items[1]!.task.date).toBe('2026-12-29')
  })

  it('заголовки задают день, тип, важность и повтор', () => {
    const { items } = read(`Завтра:
Пробежка в 7
Созвон в 15:00
## Спорт
Растяжка
# На следующей неделе
Записаться к врачу
Каждый вторник:
Планёрка в 10:00
Важно:
Оплатить налоги 5 января`)
    expect(items.map((i) => i.task)).toMatchObject([
      { title: 'Пробежка', date: '2026-12-29', startTime: '07:00' },
      { title: 'Созвон', date: '2026-12-29', startTime: '15:00' },
      { title: 'Растяжка', date: '2026-12-29', areaId: 'Спорт', areaGuessed: false },
      { title: 'Записаться к врачу', date: '2027-01-04', horizon: 'week' },
      { title: 'Планёрка', date: '2026-12-29', startTime: '10:00', repeatRule: 'FREQ=WEEKLY;BYDAY=TU' },
      { title: 'Оплатить налоги', date: '2027-01-05', importance: 'must', repeatRule: null },
    ])
  })

  it('незнакомый заголовок не становится задачей и сбрасывает раздел', () => {
    const { items } = read('Завтра:\nКупить хлеб\n\nИдеи на потом:\nСъездить в Чарын')
    expect(items.map((i) => [i.task.title, i.task.date])).toEqual([['Купить хлеб', '2026-12-29'], ['Съездить в Чарын', null]])
  })

  it('вложенные пункты получают родителя, а строки под задачей — заметки', () => {
    const { items } = read(`- Выучить английский на год #знание
  - Пройти курс в январе
    - Первый урок завтра
  - Словарь
- Купить лампу
  в прихожую, тёплый свет
  > не больше 5000`)
    expect(items.map((i) => i.parent)).toEqual([null, 0, 1, 0, null])
    expect(items[1]!.task).toMatchObject({ areaId: 'Знание', horizon: 'month', date: '2027-01-01' })
    expect(items[2]!.task).toMatchObject({ horizon: 'day', date: '2026-12-29' })
    expect(items[4]!.task.notes).toBe('в прихожую, тёплый свет\nне больше 5000')
  })

  it('строка с чертой читается дословно', () => {
    expect(read('- Прочитать «1984» завтра | 05.01 19:00 | 40 мин | хочется | #знание // глава 1').items[0]!.task).toMatchObject({
      title: 'Прочитать «1984» завтра', date: '2027-01-05', startTime: '19:00', durationMin: 40, importance: 'want', areaId: 'Знание', notes: 'глава 1',
    })
  })
})

describe('таблица из Excel', () => {
  it('столбцы находятся по заголовкам, пустая первая строка не мешает', () => {
    const { items } = read([
      '\t\t\t\t\t\t\t',
      'номер задачи\tВажность задачи\tТип задачи\tВремя задачи\tЗАДАЧА\tДата\tЗаметки\tКоментарии',
      '1\tнеобходимо\tспорт\tна день\tПробежка в парке\t05.01.2027\t"взять воду\nи куртку"\tпонравилось',
      '2\tхочется\tязыки\tна год\tВыучить испанский\t\t\t',
      '3\tнужно\tзнание\tна месяц\tПрочитать книгу\t15.02.2027\t\t',
    ].join('\n'))
    expect(items).toMatchObject([
      { task: { title: 'Пробежка в парке', importance: 'must', areaId: 'Спорт', date: '2027-01-05', horizon: 'day', notes: 'взять воду\nи куртку' }, comment: 'понравилось' },
      { task: { title: 'Выучить испанский', importance: 'want', newArea: 'Языки', date: '2027-01-01', horizon: 'year' } },
      { task: { title: 'Прочитать книгу', horizon: 'day', date: '2027-02-15' } },
    ])
  })
  it('без заголовков берётся порядок из исходной таблицы', () => {
    expect(read('1\tнужно\tспорт\tна неделю\tБассейн\t\t\t\n2\tнужно\tспорт\tна день\tЗал\t29.12.2026\t\t').items.map((i) => [i.task.title, i.task.horizon]))
      .toEqual([['Бассейн', 'week'], ['Зал', 'day']])
  })
  it('таблица с чертой по краям', () => {
    const { items } = read('| Задача | Дата | Время | Длительность |\n|---|---|---|---|\n| Зал | 29.12.2026 | 19:00 | 60 |')
    expect(items).toMatchObject([{ task: { title: 'Зал', date: '2026-12-29', startTime: '19:00', durationMin: 60 } }])
  })
  it('отступ табуляцией — это вложенный список', () => {
    expect(read('- Ремонт\n\t- Купить краску\n\t- Покрасить стену').items.map((i) => i.parent)).toEqual([null, 0, 0])
  })
})

describe('устойчивость', () => {
  it('пустой текст, одни заголовки и дни без дела', () => {
    expect(read('')).toEqual({ items: [], skipped: [] })
    expect(read('Завтра:\nСпорт:').items).toEqual([])
    expect(read('- завтра в 8').skipped).toEqual(['- завтра в 8'])
  })
  it('больше 500 строк за раз не берёт и говорит об этом', () => {
    const r = read(Array.from({ length: 510 }, (_, i) => `Дело ${i}`).join('\n'))
    expect([r.items.length, r.skipped.length]).toEqual([500, 10])
  })
  it('обычный список остаётся как есть', () => {
    expect(titles('молоко\nхлеб\nсыр 200 г')).toEqual(['Молоко', 'Хлеб', 'Сыр 200 г'])
  })
})
