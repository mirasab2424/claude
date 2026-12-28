import { describe, expect, it } from 'vitest'
import type { Setting, Task } from '@/core/types'
import type { PlanInput } from '../logic'
import { answers, at, brief, make, plan, WED } from './make'

const pref = (key: string, value: unknown): Setting => ({ id: key, key, value, is_test: true, created_at: '', updated_at: '', deleted_at: null })
const habit = pref('habit:run', { added: '2027-01-01' })
const THU = '2027-01-07'
const run = (fields: Partial<Task> = {}) => make('run', { importance: 'want', repeat_rule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR', duration_min: 40, ...fields })
const did = (day: string) => make(`did-${day}`, { title: 'Тест run', series_id: 'run', status: 'done', date: day, done_at: new Date(`${day}T12:00:00`).toISOString() })
const day = (tasks: Task[], date: string, extra: Partial<PlanInput> = {}) => plan(tasks, { date, now: at(6, 0, date), prefs: [habit], ...extra })

describe('норма привычки', () => {
  it('дни по правилу упущены: предлагает сделать сегодня, следующий раз придёт сам', () => {
    const p = day([run({ date: '2027-01-08' }), did('2027-01-04')], THU)
    expect(p.items).toMatchObject([{ key: 'run', kind: 'habit', date: THU, reason: 'До нормы недели ещё 2 раза' }])
  })

  it('дней хватает, норма есть или сегодня уже сделано — не навязывает', () => {
    expect(day([run({ date: '2027-01-08' }), did('2027-01-04'), did('2027-01-06')], THU).items).toEqual([])
    expect(day([run({ date: '2027-01-08' }), did('2027-01-04'), did('2027-01-05'), did('2027-01-06')], THU).items).toEqual([])
    expect(day([run({ date: '2027-01-08' }), did(THU)], THU).items).toEqual([])
  })

  it('без отметки «привычка» обычный повтор раньше срока не предлагается', () => {
    expect(day([run({ date: '2027-01-08' })], THU, { prefs: [] }).items).toEqual([])
  })

  it('последний шанс важнее другого «хочется», выполненная норма уступает', () => {
    const other = make('other', { importance: 'want', date: '2027-01-08', duration_min: 60, sort: -1 })
    const late = { now: at(21, 15, '2027-01-08') }
    // Пятница, до нормы три раза, дней три: сегодня пропускать нельзя.
    expect(brief(day([run({ date: '2027-01-08' }), other], '2027-01-08', late))).toEqual(['run 21:15'])
    const full = day([run({ date: '2027-01-08' }), other, did('2027-01-04'), did('2027-01-05'), did('2027-01-06')], '2027-01-08', late)
    expect(brief(full)).toEqual(['other 21:15'])
    expect(answers(full)).toEqual(['run skip'])
  })

  it('на неделе ставит недостающий раз раньше очередного', () => {
    const p = day([run({ date: '2027-01-08' })], THU, { scope: 'week' })
    expect(brief(p)).toEqual([`run ${THU}`])
  })

  it('нормы этой недели на следующую не действуют', () => {
    expect(day([run({ date: '2027-01-13' })], '2027-01-12', { now: at(6, 0, WED) }).items).toEqual([])
  })
})

it('выбранная идея получает место раньше другого «хочется» и не уступает первой', () => {
  const wish = pref('wish:1', { title: 'Скалодром', task_id: 'climb', answer: null })
  const climb = make('climb', { importance: 'want', duration_min: 60 })
  const other = make('other', { importance: 'want', duration_min: 60, sort: -1 })
  const evening = { now: at(21, 15), prefs: [wish] }
  const p = plan([climb, other], evening)
  expect(p.items).toMatchObject([{ key: 'climb', reason: 'Идея, которую вы выбрали попробовать' }])
  // Оба назначены на час, необходимому нужно одно место.
  const crowd = plan([make('must', { importance: 'must', duration_min: 60 }), { ...climb, start_time: '20:30' }, { ...other, start_time: '21:45' }], { now: at(19, 45), prefs: [wish] })
  expect(crowd.giveUp.map(one => one.key)).toEqual(['other'])
})
