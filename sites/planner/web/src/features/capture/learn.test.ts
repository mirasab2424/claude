import { describe, expect, it } from 'vitest'
import { goalByName, placeByName } from './link'
import { parseTask } from './parse'
import { enrich, openGoals, pastTitles } from './suggest'
import { likeness, stems } from './words'

const now = new Date('2026-12-28T10:00')
const old = '2026-12-01T00:00:00Z'
const areas = [{ id: 'sport', name: 'Спорт' }, { id: 'work', name: 'Работа' }, { id: 'people', name: 'Люди' }].map((a) => ({ ...a, created_at: old }))
const place = (name: string) => ({ id: name, name, created_at: old })
const goal = (title: string, horizon: 'year' | 'month' | 'week' = 'year') => ({ id: title, title, horizon, created_at: old })
let n = 0
const task = (title: string, over = {}) => ({
  id: String(++n), title, area_id: null, duration_min: null, importance: 'need' as const, series_id: null, place_id: null, parent_id: null,
  created_at: `2026-12-20T00:00:${String(n).padStart(2, '0')}Z`, ...over,
})
const run = (text: string, tasks: ReturnType<typeof task>[] = [], known: { places?: ReturnType<typeof place>[]; goals?: ReturnType<typeof goal>[] } = {}) =>
  enrich(parseTask(text, { now, areas }), pastTitles(tasks), { areas, places: [], goals: [], ...known })

describe('правки запоминаются', () => {
  it('одной поправки типа хватает для похожих дел', () => {
    expect(run('созвон с Дамиром').areaId).toBe('work')
    const fixed = [task('Созвон с Ерланом', { area_id: 'people' })]
    expect(run('созвон с Ерланом', fixed).areaId).toBe('people')
    expect(run('завтра созвон с Дамиром', fixed).areaId).toBe('people')
    expect(run('созвон #работа', fixed).areaId).toBe('work')
  })
  it('поправка в одном деле не переучивает то, что много раз было верным', () => {
    const tasks = [task('Созвон с клиентом', { area_id: 'work' }), task('Созвон по отчету', { area_id: 'work' }), task('Созвон с Ерланом', { area_id: 'people' })]
    expect(run('созвон с Дамиром', tasks).areaId).toBe('work')
  })
  it('общий глагол ничего не решает', () => {
    expect(run('купить лампу', [task('Купить кроссовки', { area_id: 'sport' }), task('Купить гантели', { area_id: 'sport' })]).areaId).toBeNull()
  })
  it('снятый тип в том же деле больше не подставляется', () => {
    expect(run('зал').areaId).toBe('sport')
    expect(run('зал', [task('Зал')]).areaId).toBeNull()
    expect(run('зал', [task('Зал', { created_at: '2026-11-01' })]).areaId).toBe('sport') // типа тогда ещё не было
  })
  it('длительность берётся из последнего похожего дела, сказанная важнее', () => {
    const tasks = [task('Зал', { duration_min: 60 }), task('Зал', { duration_min: 90 })]
    expect(run('зал', tasks).durationMin).toBe(90)
    expect(run('зал с Ерланом', tasks).durationMin).toBe(90)
    expect(run('зал 45 минут', tasks).durationMin).toBe(45)
    expect(run('убрать зал', tasks).durationMin).toBeNull()
    expect(run('урок 6', [task('Урок 5', { duration_min: 30 })]).durationMin).toBe(30)
  })
  it('место и цель повторяются, пока они есть', () => {
    const tasks = [task('Зал', { place_id: 'Олимп', parent_id: 'Набрать форму' })]
    const known = { places: [place('Олимп')], goals: [goal('Набрать форму')] }
    expect(run('зал завтра', tasks, known)).toMatchObject({ placeId: 'Олимп', parentId: 'Набрать форму' })
    expect(run('зал завтра', tasks)).toMatchObject({ placeId: null, parentId: null })
    expect(run('зал @дом', tasks, known).placeId).toBeNull()
    expect(run('зал', [...tasks, task('Зал')], known)).toMatchObject({ placeId: null, parentId: null })
  })
})

describe('места по названию', () => {
  const places = ['Олимп', 'Дом', 'Работа', 'Парк Победы', 'Парк', 'Fitness First', 'Библиотека'].map(place)
  it.each([
    ['тренировка в олимпе', 'Олимп'], ['встретиться у Олимпа', 'Олимп'], ['олимп', 'Олимп'], ['олимп с Ерланом', 'Олимп'],
    ['убраться дома', 'Дом'], ['заехать домой', 'Дом'], ['купить дом', null], ['домашнее задание', null],
    ['работа над сайтом', null], ['отвезти ноутбук на работу', 'Работа'], ['бег в парке', 'Парк'], ['бег в парке победы', 'Парк Победы'],
    ['присед fitness first', 'Fitness First'], ['сдать книги в библиотеку', 'Библиотека'], ['почитать', null],
  ])('%s → %s', (text, name) => expect(placeByName(text, places)?.name ?? null).toBe(name))
  it('из двух одинаковых не выбирает', () => {
    expect(placeByName('бег в парке', [place('Парк'), { ...place('Парк'), id: '2' }])).toBeNull()
  })
  it('название места в задаче остаётся', () => {
    expect(run('завтра в 18 тренировка в Олимпе', [], { places })).toMatchObject({ title: 'Тренировка в Олимпе', startTime: '18:00', placeId: 'Олимп' })
  })
  it('убранное место в том же деле не возвращается', () => {
    expect(run('бег в парке', [task('Бег в парке')], { places }).placeId).toBeNull()
  })
})

describe('цели по названию', () => {
  const goals = ['Выучить английский', 'Купить велосипед', 'Ремонт кухни', 'Прочитать 12 книг'].map((t) => goal(t))
  it.each([
    ['учить английский язык', null, ['Выучить английский']], ['выучить английские слова', 'Выучить английский', []],
    ['починить велосипед', null, ['Купить велосипед']], ['ремонт на кухне: плитка', 'Ремонт кухни', []],
    ['купить хлеб', null, []], ['читать книгу', null, ['Прочитать 12 книг']],
  ])('%s', (text, sure, maybe) => {
    const r = goalByName(text, goals)
    expect([r.sure?.title ?? null, r.maybe.map((g) => g.title)]).toEqual([sure, maybe])
  })
  it('цель крупнее задачи и ещё не закончилась', () => {
    expect(run('ремонт кухни на год', [], { goals }).parentId).toBeNull()
    expect(run('ремонт кухни', [], { goals }).parentId).toBe('Ремонт кухни')
    const t = (date: string | null, status = 'open') => ({ horizon: 'week', date, status }) as never
    expect(openGoals([t('2026-12-28'), t('2026-12-14'), t(null), t('2026-12-28', 'done')], '2026-12-28')).toHaveLength(2)
  })
})

describe('слова', () => {
  it('падежи не мешают', () => {
    for (const [a, b] of [['мама', 'маме'], ['парк', 'парками'], ['книга', 'книгу'], ['врач', 'врачом'], ['Английский', 'английского']])
      expect(stems(a!)).toEqual(stems(b!))
  })
  it('похожи дела, а не глаголы', () => {
    expect(likeness(stems('Купить хлеб'), stems('Купить лампу'))).toBe(0)
    expect(likeness(stems('Купить хлеб'), stems('Купить хлеб и молоко'))).toBeGreaterThan(0.5)
  })
  it('пять тысяч задач не тормозят набор', () => {
    const many = pastTitles(Array.from({ length: 5000 }, (_, i) => ({ ...task(`Дело слово${String.fromCharCode(1072 + (i % 30))} номер${i}`), created_at: old, area_id: 'work' })))
    const parsed = parseTask('дело со словом завтра', { now, areas })
    const start = performance.now()
    for (let i = 0; i < 10; i++) enrich(parsed, many, { areas, places: [], goals: [] })
    const each = (performance.now() - start) / 10
    expect(each).toBeLessThan(100)
  })
})
