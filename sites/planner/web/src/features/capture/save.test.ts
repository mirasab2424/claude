import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Op } from '@/core/store'
import { clearLocal, useStore } from '@/core/store'
import '.'
import guide from './importGuide.txt?raw'
import { parseList } from './importText'
import { parseTask } from './parse'
import { entriesToOps } from './save'
import { enrich, frequent, learnArea, matchPast, pastTitles } from './suggest'

const store = useStore()
const now = new Date('2026-12-28T10:00')
const today = '2026-12-28'
const ctx = () => ({ now, areas: store.areas })
const byTitle = (title: string) => store.tasks.find((t) => t.title === title)!

beforeEach(async () => {
  await clearLocal()
  await store.create('areas', { name: 'Спорт', color: 'coral', icon: 'dumbbell', sort: 0 })
})

async function importText(text: string) {
  const { items } = parseList(text, ctx())
  return store.commit(entriesToOps(items, store, today).ops)
}

describe('сохранение', () => {
  it('список с целью, выводом и новым типом ложится в базу и отменяется целиком', async () => {
    const undo = await importText('- Выучить испанский на год #языки\n  - Первый урок завтра\n- [x] Пробежка вчера #спорт\n- Слова #языки')
    expect(store.tasks).toHaveLength(4)
    expect(store.areas.map((a) => a.name)).toEqual(['Спорт', 'Языки'])
    const goal = byTitle('Выучить испанский')
    expect(goal).toMatchObject({ horizon: 'year', date: '2027-01-01', status: 'open' })
    expect(byTitle('Первый урок')).toMatchObject({ parent_id: goal.id, area_id: goal.area_id, date: '2026-12-29' })
    expect(byTitle('Пробежка')).toMatchObject({ status: 'done', date: '2026-12-27' })
    expect(store.doneDay(byTitle('Пробежка'))).toBe('2026-12-27')
    await undo()
    expect(store.tasks).toHaveLength(0)
    expect(store.areas).toHaveLength(1)
  })

  it('место находится по названию, а незнакомое остаётся в заметках', async () => {
    const place = await store.create('places', { name: 'Парк Победы', lat: 1, lng: 1 })
    await importText('Бег @парк\nЙога @«Студия у дома»')
    expect(byTitle('Бег')).toMatchObject({ place_id: place.id, notes: '' })
    expect(byTitle('Йога')).toMatchObject({ place_id: null, notes: 'Место: Студия у дома' })
  })

  it('слишком длинное название целиком уходит в заметки', () => {
    const task = parseTask('слово '.repeat(80), ctx())
    const patch = entriesToOps([{ task }], store, today).ops[0]!.patch as Extract<Op, { table: 'tasks' }>['patch']
    expect(patch.title!.length).toBe(300)
    expect(patch.notes).toBe(task.title)
  })

  it('после отметки повтор получает следующую дату', async () => {
    await importText('Каждый день зарядка')
    await store.finishTask(byTitle('Зарядка').id)
    const next = store.tasks.find((t) => t.status === 'open')!
    expect(next).toMatchObject({ title: 'Зарядка', repeat_rule: 'FREQ=DAILY' })
    expect(next.date! > today).toBe(true)
  })

  it('пример из инструкции для Claude читается полностью', () => {
    const sample = guide.split('Пример:\n')[1]!.split('\nМои дела:')[0]!
    const { items, skipped } = parseList(sample, ctx())
    expect(skipped).toEqual([])
    expect(items.map((i) => ({ ...i.task, done: i.done, parent: i.parent }))).toMatchObject([
      { title: 'Пробежка в парке', date: '2027-01-05', startTime: '07:00', durationMin: 40, repeatRule: 'FREQ=WEEKLY;BYDAY=TU,TH', notes: 'взять воду', done: false },
      { title: 'Выучить английский', horizon: 'year', date: '2027-01-01', importance: 'must' },
      { title: 'Пройти первый урок', parent: 1, date: '2027-01-06', durationMin: 30 },
      { title: 'Оплатить хостинг', done: true, date: '2026-12-27' },
    ])
  })
})

describe('подсказки из истории', () => {
  const task = (id: string, title: string, area_id: string | null, over = {}) =>
    ({ id, title, area_id, duration_min: null, importance: 'need' as const, created_at: `2026-12-0${id}`, series_id: null, place_id: null, parent_id: null, ...over })
  const tasks = [
    task('1', 'Бассейн', 'a', { duration_min: 60 }), task('2', 'бассейн', 'a', { duration_min: 45, importance: 'must' }),
    task('3', 'Глажка рубашек', 'b'), task('4', 'Глажка штор', 'b'), task('5', 'Зарядка', 'a', { series_id: 's' }), task('6', 'Зарядка', 'a', { series_id: 's' }),
  ]
  const past = pastTitles(tasks)
  const areas = [{ id: 'a', name: 'Здоровье' }, { id: 'b', name: 'Дом' }]
  const known = { areas, places: [], goals: [] }

  it('знакомое название приносит тип, длительность и важность', () => {
    expect(enrich(parseTask('бассейн завтра', { now }), past, known)).toMatchObject({ areaId: 'a', durationMin: 45, importance: 'must' })
    expect(enrich(parseTask('бассейн 20 минут ! #спорт', { now, areas: [{ id: 'z', name: 'Спорт' }] }), past, known))
      .toMatchObject({ areaId: 'z', durationMin: 20, importance: 'need' })
  })
  it('частыми считаются разные записи, а не повторы одной серии', () => {
    expect(frequent(past, []).map((s) => s.title)).toEqual(['бассейн'])
    expect(frequent(past, ['Бассейн'])).toEqual([])
  })
  it('поиск по началу слов и тип по похожим словам', () => {
    expect(matchPast('шт гла', past).map((s) => s.title)).toEqual(['Глажка штор'])
    expect(matchPast('г', past)).toEqual([])
    expect(learnArea('Глажка брюк', past, areas)).toBe('b')
    expect(learnArea('Купить лампу', past, areas)).toBeNull()
  })
})
