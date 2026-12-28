import { describe, expect, it } from 'vitest'
import { behind, swapsFor } from '../logic'
import { answers, at, brief, HOURS, log, make, plan, WED } from './make'

describe('обычный день', () => {
  it('важное первым, в свободное время: не в работу, не сразу после подъёма, с паузами', () => {
    const p = plan([
      make('want', { importance: 'want', duration_min: 60 }),
      make('must', { importance: 'must', duration_min: 60 }),
      make('need', { duration_min: 60 }),
    ])
    // 07:30–09:30 до работы: два часа с паузой не входят, поэтому второе дело уже после 16:30.
    expect(brief(p)).toEqual(['must 07:30', 'need 16:30', 'want 17:45'])
    expect(p.giveUp).toEqual([])
  })

  it('назначенное человеком не двигается и не попадает в предложения', () => {
    const p = plan([make('fixed', { start_time: '17:00', duration_min: 120 }), make('own', { importance: 'must', duration_min: 150 })])
    expect(p.standing.map(one => one.task.id)).toEqual(['fixed'])
    expect(brief(p)).toEqual(['own 19:15'])
  })

  it('объясняет выбор: цель года, долг, конец недели', () => {
    const p = plan([
      make('year', { horizon: 'year', date: '2027-01-01', title: 'Марафон' }),
      make('step', { parent_id: 'year', duration_min: 30 }),
      make('debt', { date: '2027-01-04', duration_min: 30 }),
      make('week', { horizon: 'week', date: '2027-01-04', duration_min: 30, importance: 'must' }),
    ], { date: '2027-01-10', now: at(6, 0, '2027-01-10') })
    const reasons = Object.fromEntries(p.items.map(item => [item.key, item.reason]))
    expect(reasons.debt).toBe('Осталось с пн, 4 января')
    expect(reasons.week).toBe('Последний день недели, необходимо')
    expect(plan([make('year', { horizon: 'year', date: '2027-01-01', title: 'Марафон' }), make('step', { parent_id: 'year', duration_min: 30 })])
      .items.find(item => item.key === 'step')!.reason).toBe('Шаг к цели «Марафон»')
  })

  it('забытая цель получает один шаг, причём нижняя, а не обе', () => {
    const goals = [make('year', { horizon: 'year', date: '2027-01-01' }), make('month', { horizon: 'month', date: '2027-01-01', parent_id: 'year', duration_min: 600 })]
    const p = plan(goals)
    expect(p.items).toMatchObject([{ key: 'month#1', step: true, duration: 30, source: 'guess' }])
    // Есть незапланированный шаг — берём его, а не выдумываем новый.
    expect(brief(plan([...goals, make('idea', { date: null, parent_id: 'month', duration_min: 20 })]))).toEqual(['idea 07:30'])
  })
})

describe('длительность и привычное время — из прошлого', () => {
  const past = (id: string, n: number, extra = {}) => make(id, { title: 'Бег', status: 'done', date: `2027-01-0${n}`, done_at: `2027-01-0${n}T10:00:00.000Z`, start_time: '18:30', duration_min: 30, ...extra })

  it('замеры важнее плана, если их хотя бы два', () => {
    const tasks = [past('a', 1), past('b', 2), make('run', { title: 'Бег', duration_min: 30 })]
    expect(plan(tasks, { logs: [log('a', 50), log('b', 60)] }).items[0]).toMatchObject({ duration: 55, source: 'fact', start: '18:30' })
    expect(plan(tasks, { logs: [log('a', 50)] }).items[0]).toMatchObject({ duration: 30, source: 'plan' })
  })

  it('уже потраченное вычитается, но дело не исчезает', () => {
    expect(plan([make('half', { duration_min: 60 })], { logs: [log('half', 40)] }).items[0]!.duration).toBe(20)
    expect(plan([make('over', { duration_min: 60 })], { logs: [log('over', 90)] }).items[0]!.duration).toBe(15)
  })
})

describe('день переполнен', () => {
  const evening = { now: at(20) }

  it('уступает то, что хочется, и сразу назван новый день', () => {
    const p = plan([make('must', { importance: 'must', duration_min: 90 }), make('want', { importance: 'want', duration_min: 90 })], evening)
    expect(brief(p)).toEqual(['must 20:00'])
    expect(answers(p)).toEqual(['want move 2027-01-07'])
  })

  it('необходимое вытесняет назначенное «хочется», но не другое необходимое', () => {
    const must = make('must', { importance: 'must', duration_min: 90 })
    const p = plan([must, make('film', { importance: 'want', start_time: '20:30', duration_min: 120, title: 'Кино' })], evening)
    expect(brief(p)).toEqual(['must 20:00'])
    expect(p.giveUp[0]).toMatchObject({ key: 'film', reason: 'Уступает место «Тест must»' })

    const both = plan([must, make('train', { importance: 'must', start_time: '20:30', duration_min: 120 })], evening)
    expect(both.standing.map(one => one.task.id)).toEqual(['train'])
    expect(answers(both)).toEqual(['must move 2027-01-07'])
  })

  it('жертвует только тем, без чего не обойтись', () => {
    const p = plan([
      make('must', { importance: 'must', duration_min: 100 }),
      make('small', { importance: 'want', start_time: '22:15', duration_min: 15 }),
      make('big', { importance: 'want', start_time: '20:15', duration_min: 90 }),
    ], evening)
    expect(p.giveUp.map(one => one.key)).toEqual(['big'])
  })

  it('повтор пропускается, а много раз отложенное «хочется» предлагается отпустить', () => {
    const p = plan([
      make('must', { importance: 'must', duration_min: 100 }),
      make('daily', { repeat_rule: 'FREQ=DAILY', duration_min: 60 }),
      make('old', { importance: 'want', moved_count: 4, duration_min: 60 }),
    ], evening)
    expect(answers(p)).toEqual(['daily skip', 'old cancel'])
  })

  it('дело длиннее любого окна честно остаётся без ответа', () => {
    expect(answers(plan([make('huge', { importance: 'must', duration_min: 14 * 60 })]))).toEqual(['huge none'])
  })

  it('несколько дел не сваливаются на один и тот же день', () => {
    const big = ['a', 'b', 'c'].map(id => make(id, { duration_min: 200 }))
    const moved = plan(big, { now: at(22, 30) }).giveUp.map(one => (one.action.kind === 'move' ? one.action.date : null))
    expect(new Set(moved).size).toBe(3)
  })
})

describe('перестройка в течение дня', () => {
  it('пропущенное ставится заново, своё время планировщика сдвигается только при нужде', () => {
    const tasks = [
      make('late', { importance: 'must', start_time: '17:00', duration_min: 60 }),
      make('auto', { start_time: '18:30', duration_min: 60 }),
      make('later', { start_time: '21:00', duration_min: 30 }),
    ]
    const p = plan(tasks, { now: at(18, 5), auto: { auto: '18:30', later: '21:00' } })
    expect(brief(p)).toEqual(['late 19:45'])
    expect(p.items[0]!.reason).toBe('17:00 уже прошло, необходимо')
    expect(p.standing.map(one => one.task.id)).toEqual(['auto', 'later'])
    // Новая встреча заняла место: сдвигается только то, что ей мешает.
    const busy = plan([...tasks.slice(1), make('call', { importance: 'must', start_time: '18:15', duration_min: 60 })], { now: at(18, 5), auto: { auto: '18:30', later: '21:00' } })
    expect(busy.items).toMatchObject([{ key: 'auto', start: '19:30', reason: 'Сдвинулось с 18:30' }])
  })

  it('повторный расчёт сразу после принятия ничего не меняет', () => {
    const tasks = [make('a', { importance: 'must', duration_min: 45 }), make('b', { duration_min: 60 }), make('c', { importance: 'want', duration_min: 30 })]
    const first = plan(tasks, { now: at(17, 20) })
    const accepted = tasks.map(task => ({ ...task, start_time: first.items.find(item => item.key === task.id)!.start }))
    const again = plan(accepted, { now: at(17, 20), auto: Object.fromEntries(accepted.map(task => [task.id, task.start_time!])) })
    expect(again.items).toEqual([])
    expect(again.giveUp).toEqual([])
  })

  it('идущее сейчас не трогаем, таймер занимает время вперёд', () => {
    const tasks = [make('now', { start_time: '18:00', duration_min: 60 }), make('next', { duration_min: 30 })]
    expect(brief(plan(tasks, { now: at(18, 20) }))).toEqual(['next 19:15'])
    const timer = plan([make('run', { duration_min: 60 }), make('next', { duration_min: 30 })], { now: at(18), running: { taskId: 'run', elapsedMin: 20 } })
    expect(brief(timer)).toEqual(['next 19:00'])
  })

  it('пересечение: менее важное ищет другое место', () => {
    const p = plan([make('a', { importance: 'must', start_time: '18:00', duration_min: 60 }), make('b', { start_time: '18:30', duration_min: 60 })])
    expect(p.items).toMatchObject([{ key: 'b', start: '19:15', reason: 'Пересекается с «Тест a»' }])
  })

  it('считает, сколько уже не по плану', () => {
    const tasks = [make('a', { start_time: '09:00' }), make('b', { start_time: '12:00', duration_min: 60 }), make('c', { start_time: '08:00', status: 'done' })]
    expect(behind(tasks, WED, 12 * 60 + 30)).toBe(1)
  })
})

describe('неудобные дни', () => {
  it('поздно вечером и за пределами дня план не выдумывает время', () => {
    for (const now of [at(22, 50), at(23, 30)]) {
      const p = plan([make('a', { duration_min: 30 })], { now })
      expect(p.items).toEqual([])
      expect(answers(p)).toEqual(['a move 2027-01-07'])
    }
  })

  it('прошедший день и пустой список', () => {
    expect(plan([make('a')], { date: '2027-01-05' })).toMatchObject({ items: [], giveUp: [], days: [] })
    expect(plan([])).toMatchObject({ items: [], giveUp: [], standing: [] })
  })

  it('работа во весь день: ничего не ставится, необходимое переезжает', () => {
    const all = { start: '07:00', end: '23:00' }
    const p = plan([make('a', { importance: 'must', duration_min: 30 })], { settings: { ...HOURS, work: HOURS.work.map((one, i) => (i === 2 ? all : one)) } })
    expect(p.items).toEqual([])
    expect(answers(p)).toEqual(['a move 2027-01-07'])
  })

  it('быт занимает весь день: запас не уходит в минус, дело ждёт выходного', () => {
    const p = plan([make('a', { duration_min: 30 })], { settings: { ...HOURS, routine_min: 900 } })
    expect(p.days[0]).toMatchObject({ free: 0, planned: 0 })
    expect(answers(p)).toEqual(['a move 2027-01-09'])
  })

  it('последний день года: перенос уходит в январь', () => {
    const p = plan([make('a', { date: '2026-12-31', duration_min: 60 })], { date: '2026-12-31', now: at(22, 45, '2026-12-31') })
    expect(answers(p)).toEqual(['a move 2027-01-01'])
  })

  it('много идей не забивают день: в меру и с запасом', () => {
    const p = plan(Array.from({ length: 30 }, (_, i) => make(`i${i}`, { date: null, duration_min: 40 })))
    expect(p.items).toHaveLength(4)
    expect(p.spare).toHaveLength(26)
    expect(p.giveUp).toEqual([])
  })

  it('завтрашний повтор занимает место, но не предлагается второй раз', () => {
    const daily = make('daily', { repeat_rule: 'FREQ=DAILY', start_time: '16:30', duration_min: 60 })
    const p = plan([daily, make('x', { date: '2027-01-07', duration_min: 150 })], { date: '2027-01-07' })
    expect(brief(p)).toEqual(['x 17:45'])
  })
})

describe('решения человека', () => {
  const ideas = ['a', 'b', 'c', 'd', 'e'].map((id, i) => make(id, { date: null, duration_min: 30, sort: i }))

  it('убранная идея уступает следующей, убранное дело дня переезжает', () => {
    expect(plan(ideas, { dropped: new Set(['a']) }).items.map(item => item.key)).toEqual(['b', 'c', 'd', 'e'])
    const p = plan([make('own', { duration_min: 30 })], { dropped: new Set(['own']) })
    expect(p.giveUp).toMatchObject([{ key: 'own', byHand: true, action: { kind: 'move', date: '2027-01-07' } }])
  })

  it('замена встаёт на то же место', () => {
    const p = plan(ideas)
    const item = p.items[1]!
    const [swap] = swapsFor(p, item)
    expect(swap!.key).toBe('e')
    const after = plan(ideas, { dropped: new Set([item.key]), pinned: new Map([[swap!.key, { date: WED, start: item.start }]]) })
    expect(after.items[1]).toMatchObject({ key: 'e', start: item.start })
    expect(after.items).toHaveLength(4)
  })

  it('своё время: ставится точно, занятое — рядом, принятое дальше не двигается', () => {
    const tasks = [make('a', { duration_min: 30 }), make('fixed', { start_time: '20:00', duration_min: 60 })]
    const pin = (start: string) => plan(tasks, { pinned: new Map([['a', { date: WED, start, exact: true }]]) }).items[0]
    expect(pin('18:40')).toMatchObject({ start: '18:40', chosen: true, reason: 'Время выбрали вы' })
    expect(pin('20:30')).toMatchObject({ start: '21:15', reason: 'В 20:30 не помещается, это ближайшее время' })
    expect(pin('20:30')!.chosen).toBeUndefined()
  })

  it('«оставить» убирает дело из советов', () => {
    const p = plan([make('a', { duration_min: 600 })], { kept: new Set(['a']) })
    expect(p.giveUp).toEqual([])
    expect(p.items).toEqual([])
  })
})
