import { describe, expect, it } from 'vitest'
import { closePlan, duePeriods, leftovers } from './close'
import { conclusions, type ConclusionId } from './conclusions'
import { nextPeriod, periodLabel, periodOf, prevPeriod } from './period'
import { goalProgress, indexChildren } from './progress'
import { pastComments, periodStats } from './stats'
import { count, factor, minutes } from './text'
import type { CommentLike, ReviewData, ReviewLike, TaskLike } from './types'

// Тестовые данные. 2026-12-28 — понедельник.
let n = 0
const task = (over: Partial<TaskLike> = {}): TaskLike => ({
  id: `t${++n}`, title: `Тестовое дело ${n}`, importance: 'need', area_id: null, horizon: 'day', parent_id: null,
  date: '2026-12-28', start_time: null, duration_min: null, spent_min: null, repeat_rule: null, status: 'open',
  done_at: null, moved_count: 0, deleted_at: null, ...over,
})
const at = (day: string, hour = 12) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`)
const done = (day: string, over: Partial<TaskLike> = {}) =>
  task({ date: day, status: 'done', done_at: at(day).toISOString(), ...over })
const comment = (task_id: string, over: Partial<CommentLike> = {}): CommentLike => ({
  id: `c${++n}`, task_id, body: 'Тестовый комментарий', rating: null, created_at: at('2026-12-28').toISOString(), ...over,
})
const review = (over: Partial<ReviewLike>): ReviewLike => ({
  id: `r${++n}`, period: 'day', period_start: '2026-12-28', closed_at: at('2026-12-28', 21).toISOString(),
  rating: null, note: '', moved_task_ids: [], ...over,
})
const data = (over: Partial<ReviewData>): ReviewData => ({ tasks: [], comments: [], areas: [], reviews: [], ...over })
const times = <T>(k: number, make: (i: number) => T): T[] => Array.from({ length: k }, (_, i) => make(i))
const ids = (d: ReviewData, kind: 'day' | 'week' | 'month' | 'year', day: string, today = day): ConclusionId[] => {
  const p = periodOf(kind, day)
  return conclusions(periodStats(d, p, today), periodStats(d, prevPeriod(p), today), d.areas, 99).map((c) => c.id)
}
const sport = { id: 'sport', name: 'Спорт' }

describe('периоды', () => {
  it('неделя начинается с понедельника и переходит через год', () => {
    expect(periodOf('week', '2027-01-03')).toEqual({ kind: 'week', start: '2026-12-28', end: '2027-01-03' })
    expect(nextPeriod(periodOf('week', '2026-12-28')).start).toBe('2027-01-04')
  })
  it('знает длину месяцев и високосный год', () => {
    expect(periodOf('month', '2028-02-10').end).toBe('2028-02-29')
    expect(periodOf('month', '2027-02-10').end).toBe('2027-02-28')
    expect(prevPeriod(periodOf('month', '2027-03-31')).start).toBe('2027-02-01')
  })
  it('подписывает по-русски', () => {
    expect(periodLabel(periodOf('week', '2026-12-28'))).toBe('28 декабря – 3 января')
    expect(periodLabel(periodOf('week', '2026-12-15'))).toBe('14 – 20 декабря')
    expect(periodLabel(periodOf('month', '2026-12-15'))).toBe('декабрь 2026')
  })
})

describe('текст', () => {
  it('склоняет и форматирует', () => {
    expect(count(21, 'раз', 'раза', 'раз')).toBe('21 раз')
    expect(count(3, 'раз', 'раза', 'раз')).toBe('3 раза')
    expect(count(11, 'дело', 'дела', 'дел')).toBe('11 дел')
    expect(minutes(130)).toBe('2 ч 10 мин')
    expect(minutes(120)).toBe('2 ч')
    expect(minutes(0)).toBe('0 мин')
    expect(factor(1.44)).toBe('1,4')
  })
})

describe('прогресс целей', () => {
  const year = periodOf('year', '2026-12-28')
  it('собирается из самых мелких шагов через все уровни', () => {
    const goal = task({ horizon: 'year' })
    const month = task({ horizon: 'month', parent_id: goal.id })
    const steps = [done('2026-12-01', { parent_id: month.id }), task({ parent_id: month.id }), task({ parent_id: goal.id })]
    const g = goalProgress(goal, indexChildren([goal, month, ...steps]), year)
    expect([g.stepsDone, g.stepsTotal, g.percent]).toEqual([1, 3, 33])
    expect(g.lastStepDay).toBe('2026-12-01')
  })
  it('не меняется, когда закрывают промежуточную цель', () => {
    const goal = task({ horizon: 'year' })
    const tree = (status: 'open' | 'done') => {
      const month = task({ horizon: 'month', parent_id: goal.id, status })
      return [goal, month, ...times(2, () => done('2026-12-01', { parent_id: month.id }))]
    }
    const steps = (s: 'open' | 'done') => goalProgress(goal, indexChildren(tree(s)), year).stepsDone
    expect([steps('open'), steps('done')]).toEqual([2, 2])
  })
  it('не показывает процент без шагов и не считает пропущенные и удалённые', () => {
    const goal = task({ horizon: 'year' })
    const rest = [task({ parent_id: goal.id, status: 'skipped' }), task({ parent_id: goal.id, deleted_at: '2026-12-01' })]
    expect(goalProgress(goal, indexChildren([goal, ...rest]), year).percent).toBeNull()
  })
  it('не показывает 100 %, пока остался хотя бы один шаг', () => {
    const goal = task({ horizon: 'year' })
    const steps = [...times(299, () => done('2026-12-01', { parent_id: goal.id })), task({ parent_id: goal.id })]
    expect(goalProgress(goal, indexChildren([goal, ...steps]), year).percent).toBe(99)
  })
  it('не зацикливается на испорченных связях', () => {
    const a = task({ id: 'a', parent_id: 'b', horizon: 'year' })
    const b = task({ id: 'b', parent_id: 'a', horizon: 'month' })
    expect(goalProgress(a, indexChildren([a, b]), year).stepsDone).toBe(0)
  })
})

describe('план и результат', () => {
  it('помнит перенесённые дела закрытого дня', () => {
    const moved = task({ date: '2026-12-29', moved_count: 1 })
    const d = data({ tasks: [done('2026-12-28'), moved], reviews: [review({ moved_task_ids: [moved.id] })] })
    const s = periodStats(d, periodOf('day', '2026-12-28'), '2026-12-29')
    expect([s.plannedDone.length, s.planned.length, s.moved.length]).toEqual([1, 2, 1])
  })
  it('сделанное назавтра не засчитывает вчерашнему дню, но засчитывает неделе один раз', () => {
    const late = done('2026-12-29')
    const d = data({ tasks: [late], reviews: [review({ moved_task_ids: [late.id] })] })
    expect(periodStats(d, periodOf('day', '2026-12-28'), '2026-12-30').plannedDone).toHaveLength(0)
    const week = periodStats(d, periodOf('week', '2026-12-28'), '2026-12-30')
    expect([week.planned.length, week.plannedDone.length]).toEqual([1, 1])
  })
  it('будущие дела не считает невыполненными', () => {
    const d = data({ tasks: [done('2026-12-28'), task({ date: '2026-12-31' })] })
    const s = periodStats(d, periodOf('week', '2026-12-28'), '2026-12-29')
    expect([s.planned.length, s.due.length]).toEqual([2, 1])
  })
  it('цель с шагами не считает отдельным делом', () => {
    const goal = task({ horizon: 'week' })
    const s = periodStats(data({ tasks: [goal, done('2026-12-28', { parent_id: goal.id })] }), periodOf('week', '2026-12-28'), '2026-12-28')
    expect(s.planned).toHaveLength(1)
    expect(s.goals[0]?.percent).toBe(100)
  })
  it('сравнивает время только там, где известны и план, и факт', () => {
    const d = data({
      tasks: [
        done('2026-12-28', { duration_min: 30, spent_min: 45 }),
        done('2026-12-28', { duration_min: 60 }),
        done('2026-12-28', { spent_min: 20 }),
      ],
    })
    const s = periodStats(d, periodOf('day', '2026-12-28'), '2026-12-28')
    expect([s.time.tasks.length, s.time.planMin, s.time.factMin]).toEqual([1, 30, 45])
    expect([s.byArea[0]?.label, s.byArea[0]?.spentMin, s.byArea[0]?.spentKnown]).toEqual(['Без типа', 65, 2])
  })
  it('находит прошлые комментарии к тому же делу', () => {
    const old = done('2026-12-20', { title: 'Тестовый  забег' })
    const now = task({ title: 'тестовый забег ' })
    const other = done('2026-12-20')
    const c = comment(old.id)
    expect(pastComments(now, [old, now, other], [c, comment(other.id), comment(old.id, { body: ' ' })])).toEqual([c])
  })
})

describe('выводы', () => {
  const day = '2026-12-28'
  it('молчат, когда данных мало', () => {
    expect(ids(data({}), 'week', day)).toEqual([])
    expect(ids(data({ tasks: [task({ importance: 'must' }), done(day, { importance: 'want', duration_min: 10, spent_min: 90 })] }), 'week', day, '2027-01-04')).toEqual([])
  })
  it('замечают, что необходимое отстаёт', () => {
    const tasks = [...times(3, () => task({ importance: 'must' })), ...times(3, () => done(day, { importance: 'want' }))]
    expect(ids(data({ tasks }), 'week', day, '2026-12-29')).toEqual(['must-behind'])
  })
  it('не считают маленькую разницу отставанием', () => {
    const tasks = [
      task({ importance: 'must' }), ...times(2, () => done(day, { importance: 'must' })),
      task(), ...times(3, () => done(day)),
    ]
    expect(ids(data({ tasks }), 'week', day, '2026-12-29')).toEqual([])
  })
  it('советуют про время по типу и не верят одному выбросу', () => {
    const tasks = times(5, () => done(day, { area_id: 'sport', duration_min: 30, spent_min: 45 }))
    const p = periodOf('day', day)
    const found = conclusions(periodStats(data({ tasks, areas: [sport] }), p, day), null, [sport], 99)
    expect(found.find((c) => c.id === 'estimate')?.fact).toBe('Спорт: времени уходит в 1,5 раза больше, чем в плане (по 5 делам).')
    const outlier = times(5, (i) => done(day, { duration_min: 30, spent_min: i ? 30 : 200 }))
    expect(ids(data({ tasks: outlier }), 'day', day)).not.toContain('estimate')
  })
  it('называют задачу, которую всё время переносят', () => {
    expect(ids(data({ tasks: [task({ moved_count: 3 })] }), 'day', day)).toEqual(['stuck-task'])
    expect(ids(data({ tasks: [task({ moved_count: 2 })] }), 'day', day)).toEqual([])
  })
  it('напоминают о цели без следующего шага, но не днём', () => {
    const tasks = [task({ horizon: 'year' })]
    expect(ids(data({ tasks }), 'week', day)).toEqual(['goal-no-step'])
    expect(ids(data({ tasks }), 'day', day)).toEqual([])
  })
  it('предлагают закрыть цель, когда шаги кончились', () => {
    const goal = task({ horizon: 'month' })
    expect(ids(data({ tasks: [goal, done('2026-12-05', { parent_id: goal.id })] }), 'month', day)).toEqual(['goal-ready'])
  })
  it('замечают перегруз, низкие оценки и забытый тип', () => {
    expect(ids(data({ tasks: [...times(6, () => task()), ...times(4, () => done(day))] }), 'week', day, '2026-12-29')).toEqual(['overload'])
    const rated = times(3, () => done(day, { area_id: 'sport' }))
    expect(ids(data({ tasks: rated, areas: [sport], comments: rated.map((t) => comment(t.id, { rating: 2 })) }), 'day', day)).toContain('low-rating')
    const gone = [...times(3, () => done('2026-12-22', { area_id: 'sport' })), ...times(5, () => done(day))]
    const reviews = [review({ period: 'week', period_start: day })]
    expect(ids(data({ tasks: gone, areas: [sport], reviews }), 'week', day)).toContain('area-gone')
  })
  it('хвалят только за полностью сделанный план', () => {
    const tasks = times(3, () => done(day))
    expect(ids(data({ tasks }), 'day', day)).toEqual(['all-done'])
    expect(ids(data({ tasks: [...tasks, task()] }), 'day', day)).toEqual([])
  })
})

describe('закрытие в одно касание', () => {
  it('предлагает всё, что кончилось, вместе', () => {
    const d = data({ tasks: [task({ date: '2026-12-31' })] })
    expect(duePeriods(d, at('2026-12-31', 15)).map((p) => p.kind)).toEqual([])
    expect(duePeriods(d, at('2026-12-31', 20)).map((p) => p.kind)).toEqual(['day', 'month', 'year'])
    expect(duePeriods(d, at('2027-01-01', 9)).map((p) => p.kind)).toEqual(['day', 'month', 'year'])
  })
  it('не копит пропущенные дни, не предлагает пустое и закрытое', () => {
    const d = data({ tasks: [task()] })
    expect(duePeriods(d, at('2026-12-30', 9))).toEqual([])
    expect(duePeriods(data({}), at('2026-12-28', 22))).toEqual([])
    expect(duePeriods({ ...d, reviews: [review({})] }, at('2026-12-28', 22))).toEqual([])
  })
  it('переносит незакрытое вместе с хвостом, повторы пропускает', () => {
    const tail = task({ date: '2026-12-20' })
    const meeting = task({ start_time: '10:00' })
    const daily = task({ repeat_rule: 'daily' })
    const week = task({ horizon: 'week' })
    const later = task({ date: '2026-12-30' })
    const d = data({ tasks: [tail, meeting, daily, week, later, done('2026-12-28')] })
    const day = periodOf('day', '2026-12-28')
    const items = leftovers(d, [day], '2026-12-28')
    expect(items.map((i) => [i.task.id, i.action, i.moveTo])).toEqual([
      [tail.id, 'move', '2026-12-29'], [meeting.id, 'move', '2026-12-29'], [daily.id, 'skip', '2026-12-29'],
    ])
    const plan = closePlan([day], items, at('2026-12-28', 21), { rating: 4, note: ' ' })
    expect(plan.patches[1]?.patch).toEqual({ date: '2026-12-29', start_time: null, moved_count: 1 })
    expect(plan.reviews).toEqual([{
      period: 'day', period_start: '2026-12-28', closed_at: at('2026-12-28', 21).toISOString(), rating: 4, note: '', moved_task_ids: [meeting.id],
    }])
  })
  it('утром переносит на сегодня, а отмеченное засчитывает вчера', () => {
    const t = task()
    const day = periodOf('day', '2026-12-28')
    const [item] = leftovers(data({ tasks: [t] }), [day], '2026-12-29')
    expect(item?.moveTo).toBe('2026-12-29')
    const plan = closePlan([day], [{ ...item!, action: 'done' }], at('2026-12-29', 9))
    const after = { ...t, ...plan.patches[0]!.patch }
    expect(periodStats(data({ tasks: [after] }), day, '2026-12-29').plannedDone).toHaveLength(1)
  })
  it('цель месяца переезжает на начало нового месяца', () => {
    const month = task({ horizon: 'month', date: '2026-12-01' })
    const items = leftovers(data({ tasks: [month] }), [periodOf('month', '2026-12-31')], '2027-01-03')
    expect(items.map((i) => i.moveTo)).toEqual(['2027-01-01'])
  })
  it('цель недели уходит на следующую неделю только с закрытием недели', () => {
    const week = task({ horizon: 'week', date: '2026-12-21' })
    const periods = [periodOf('day', '2026-12-27'), periodOf('week', '2026-12-27')]
    const items = leftovers(data({ tasks: [week] }), periods, '2026-12-27')
    expect(items.map((i) => i.moveTo)).toEqual(['2026-12-28'])
    expect(closePlan(periods, items, at('2026-12-27', 21)).reviews.map((r) => r.moved_task_ids)).toEqual([[], [week.id]])
  })
})
