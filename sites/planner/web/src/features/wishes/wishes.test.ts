import 'fake-indexeddb/auto'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { testDataOps } from '@/core/seed'
import { clearLocal, useStore } from '@/core/store'
import '@/features/capture'
import { buildHabits, createHabitOps, habitCandidates, habitOp, habitText, habitTotals, markDay, rollOps, unmarkDay, weeklyGoal, type Habit } from './logic/habits'
import { firstOp, goalMonth, goalOps, ideaForNow, ideaOps, ideaTitle, newWish, planOps, queueOf, queueStart, readWishes, stepDays, wishOp, wishState, type Wish } from './logic/wishes'
import WishesView from './WishesView.vue'

const store = useStore()
/** Среда. */
const TODAY = '2026-12-30'

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:00:00`) })
  await clearLocal()
})
afterEach(() => vi.useRealTimers())

const wishes = () => readWishes(store.settings)
const stateOf = (w: Wish) => wishState(w, store.get('tasks', w.task_id))
const step = { title: 'Первый урок', date: '2026-12-31', start_time: '19:00', duration_min: 30 }
async function idea(title: string) {
  await store.commit([wishOp(newWish(title, null, TODAY))])
  return wishes().find((w) => w.title === title)!
}
const get = (id: string | null) => store.get('tasks', id)

describe('хочу попробовать', () => {
  it('идея не становится задачей, а первый шаг ставится в календарь', async () => {
    const w = await idea('Гончарный круг')
    expect(store.tasks).toHaveLength(0)
    expect(stateOf(w)).toBe('idea')
    await store.commit(planOps(w, step, wishes(), get))
    expect(store.tasks[0]).toMatchObject({ ...step, horizon: 'day', importance: 'want', status: 'open' })
    expect(stateOf(wishes()[0]!)).toBe('planned')
  })

  it('на неделе одна идея: прежняя возвращается в список, отмена возвращает всё', async () => {
    await store.commit(planOps(await idea('Гитара'), step, wishes(), get))
    const undo = await store.commit(planOps(await idea('Сёрфинг'), step, wishes(), get))
    const states = () => Object.fromEntries(wishes().map((w) => [w.title, stateOf(w)]))
    expect(states()).toEqual({ Гитара: 'idea', Сёрфинг: 'planned' })
    await undo()
    expect(states()).toEqual({ Гитара: 'planned', Сёрфинг: 'idea' })
  })

  it('перенос меняет ту же задачу; удалённая или пропущенная возвращает идею', async () => {
    await store.commit(planOps(await idea('Гитара'), step, wishes(), get))
    await store.commit(planOps(wishes()[0]!, { ...step, date: '2027-01-02' }, wishes(), get))
    expect(store.tasks).toHaveLength(1)
    expect(store.tasks[0]!.date).toBe('2027-01-02')
    await store.finishTask(store.tasks[0]!.id, 'skipped')
    expect(stateOf(wishes()[0]!)).toBe('idea')
  })

  it('после пробы идея становится целью, а проба — её первым шагом', async () => {
    await store.commit(planOps(await idea('Гитара'), step, wishes(), get))
    const tried = store.tasks[0]!
    await store.finishTask(tried.id)
    const w = wishes()[0]!
    expect(stateOf(w)).toBe('ask')
    const { ops, id } = goalOps(w, store.get('tasks', tried.id)!, TODAY)
    await store.commit(ops)
    expect(store.get('tasks', id)).toMatchObject({ title: 'Гитара', horizon: 'month', date: '2027-01-01' })
    expect(store.get('tasks', tried.id)!.parent_id).toBe(id)
    expect(stateOf(wishes()[0]!)).toBe('closed')
  })

  it('место идеи переживает правки и переходит в первый шаг; «побывали» закрывает идею', async () => {
    const place = await store.create('places', { name: 'Тест: каньон', lat: 1, lng: 1 })
    await store.commit([wishOp(newWish('Каньон', null, TODAY), { place_id: place.id })])
    await store.commit([wishOp(wishes()[0]!, { note: 'весной' })])
    expect(wishes()[0]).toMatchObject({ place_id: place.id, note: 'весной' })
    await store.commit(planOps(wishes()[0]!, step, wishes(), get))
    expect(store.tasks[0]!.place_id).toBe(place.id)
    await store.commit([wishOp(wishes()[0]!, { answer: 'been' })])
    expect(stateOf(wishes()[0]!)).toBe('closed')
  })

  it('испорченные записи пропускаются, а дни и месяц подбираются с запасом', async () => {
    await store.commit([{ table: 'settings', id: '00000000-0000-4000-8000-000000000001', patch: { key: 'wish:x', value: 5 } }])
    expect(wishes()).toEqual([])
    expect(goalMonth('2026-12-10')).toBe('2026-12-01')
    expect(stepDays('2026-12-28')).toEqual(expect.arrayContaining(['2026-12-28', '2027-01-03']))
    expect(stepDays('2027-01-03')).toHaveLength(7)
  })
})

it('список идей вставляется целиком, лишние слова и повторы убираются', async () => {
  expect(ideaTitle('хочу попробовать сёрфинг')).toBe('Сёрфинг')
  expect(ideaTitle('Попробовать')).toBe('Попробовать')
  expect(ideaTitle('- [ ] 3D-печать')).toBe('3D-печать')
  await idea('Гитара')
  await store.commit(ideaOps('1. гитара\n\n• Каяк\nПопробовать каяк\n- Рамен', wishes(), [], TODAY))
  expect(wishes().map((w) => w.title).sort()).toEqual(['Гитара', 'Каяк', 'Рамен'])
})

describe('очередь идей', () => {
  const titles = () => queueOf(wishes().filter((w) => stateOf(w) === 'idea')).map((w) => w.title)
  const start = () => queueStart(wishes(), get, TODAY)

  it('новая идея встаёт в конец, любую можно поставить первой', async () => {
    await store.commit([wishOp({ ...newWish('Гитара', null, '2026-12-01') })])
    await store.commit([wishOp({ ...newWish('Каяк', null, '2026-12-05') })])
    await idea('Рамен')
    expect(titles()).toEqual(['Гитара', 'Каяк', 'Рамен'])
    const first = (title: string) => store.commit([firstOp(wishes().find((w) => w.title === title)!, wishes())])
    await first('Рамен')
    const undo = await first('Каяк')
    expect(titles()).toEqual(['Каяк', 'Рамен', 'Гитара'])
    await undo()
    expect(titles()).toEqual(['Рамен', 'Гитара', 'Каяк'])
  })

  it('на сегодня предлагается первая в очереди, а после выбора — ничего', async () => {
    const now = () => ideaForNow(store.settings, get, TODAY)?.title ?? null
    expect(now()).toBeNull()
    const w = await idea('Гитара')
    await idea('Каяк')
    expect(now()).toBe('Гитара')
    await store.commit(planOps(w, step, wishes(), get))
    expect(now()).toBeNull()
  })

  it('выбранная или попробованная идея занимает неделю', async () => {
    const w = await idea('Гитара')
    expect(start()).toBe('2026-12-28')
    await store.commit(planOps(w, step, wishes(), get))
    expect(start()).toBe('2027-01-04')
    await store.commit(planOps(wishes()[0]!, { ...step, date: '2027-01-05' }, wishes(), get))
    expect(start()).toBe('2027-01-11')
    // Просроченный первый шаг ещё ждёт
    await store.commit(planOps(wishes()[0]!, { ...step, date: '2026-12-20' }, wishes(), get))
    expect(start()).toBe('2027-01-04')
    await store.finishTask(wishes()[0]!.task_id!)
    await store.commit([wishOp(wishes()[0]!, { answer: 'no' })])
    expect(start()).toBe('2027-01-04')
  })
})

describe('привычки', () => {
  const habit = (): Habit => buildHabits(store.tasks, store.settings, TODAY)[0]!
  const start = (days: number[]) => store.commit(createHabitOps({ title: 'Растяжка', days, duration_min: 10, area_id: null }, TODAY))
  async function mark(day: string) {
    const p = markDay(habit(), day, TODAY)
    return 'finish' in p ? store.finishTask(p.finish) : store.commit(p.ops)
  }
  async function unmark(day: string) {
    const p = unmarkDay(habit().series, day, TODAY, store.tasks)
    return 'reopen' in p ? store.reopenTask(p.reopen) : store.commit(p.ops)
  }
  const open = () => store.tasks.filter((t) => t.status === 'open').map((t) => t.date)

  it('цель недели берётся из правила', () => {
    expect(weeklyGoal('FREQ=DAILY')).toBe(7)
    expect(weeklyGoal('FREQ=WEEKLY;BYDAY=MO,WE,FR')).toBe(3)
    expect(weeklyGoal('FREQ=WEEKLY')).toBe(1)
    expect(weeklyGoal('FREQ=MONTHLY;BYMONTHDAY=1')).toBeNull()
    expect(weeklyGoal('FREQ=DAILY;INTERVAL=2')).toBeNull()
  })

  it('отметка сегодня двигает повтор, снятие возвращает', async () => {
    await start([0, 2, 4])
    expect(open()).toEqual([TODAY])
    await mark(TODAY)
    expect(habit().count).toBe(1)
    expect(open()).toEqual(['2027-01-01'])
    await unmark(TODAY)
    expect(habit().count).toBe(0)
    expect(open()).toEqual([TODAY])
  })

  it('забытый вчерашний день отмечается и не отнимает сегодняшний', async () => {
    await start([0, 1, 2, 3, 4, 5, 6])
    await mark('2026-12-29')
    expect(habit()).toMatchObject({ count: 1, goal: 7 })
    expect(open()).toEqual([TODAY])
    const past = store.tasks.find((t) => t.status === 'done')!
    expect(past).toMatchObject({ date: '2026-12-29', repeat_rule: null })
    expect(store.doneDay(past)).toBe('2026-12-29')
    await unmark('2026-12-29')
    expect(habit().count).toBe(0)
    expect(store.tasks).toHaveLength(1)
  })

  it('сделано раньше намеченного дня: засчитан ближайший день этой недели', async () => {
    await start([4])
    await mark(TODAY)
    expect(habit()).toMatchObject({ count: 1, goal: 1 })
    expect(open()).toEqual(['2027-01-08'])
    expect(habitText(habit())).toBe('Неделя получилась')
  })

  it('пропущенный день не копится: запись переезжает вперёд, обычный повтор остаётся', async () => {
    const late = { date: '2026-12-28', repeat_rule: 'FREQ=WEEKLY;BYDAY=MO,TH' }
    const t = await store.createTask({ title: 'Бег', ...late })
    await store.createTask({ title: 'Отчёт', ...late })
    await store.commit([habitOp(t.id, TODAY, false)])
    expect(rollOps(store.tasks, store.settings, TODAY, t.id)).toEqual([])
    await store.commit(rollOps(store.tasks, store.settings, TODAY))
    expect(store.get('tasks', t.id)).toMatchObject({ date: '2026-12-31', moved_count: 0, status: 'open' })
    expect(store.tasks.find((x) => x.title === 'Отчёт')!.date).toBe('2026-12-28')
    expect(rollOps(store.tasks, store.settings, TODAY)).toEqual([])
  })

  it('пропущенные недели видны, но ничего не обнуляют', async () => {
    await start([2])
    await mark('2026-12-16')
    expect(habit().weeks.map((w) => w.count)).toEqual([1, 0])
    expect(habit().total).toBe(1)
    expect(habitText(habit())).toBe('Можно просто продолжить')
  })

  it('итоги считают дни с отметкой внутри периода', async () => {
    await start([0, 2])
    await mark('2026-12-29')
    await mark(TODAY)
    await mark('2026-12-20')
    const total = (from: string, to: string) => habitTotals(store.tasks, store.settings, TODAY, from, to)[0]
    expect(total('2026-12-28', '2027-01-03')).toMatchObject({ count: 2, goal: 2 })
    expect(total('2026-12-01', '2026-12-31')).toMatchObject({ count: 3 })
  })

  it('существующий повтор становится привычкой вместе со своей историей', async () => {
    const t = await store.createTask({ title: 'Бег', date: TODAY, repeat_rule: 'FREQ=WEEKLY;BYDAY=WE,SA', is_test: true })
    await store.finishTask(t.id)
    expect(habitCandidates(store.tasks, store.settings)).toHaveLength(1)
    await store.commit([habitOp(t.id, TODAY, t.is_test)])
    expect(habitCandidates(store.tasks, store.settings)).toHaveLength(0)
    expect(habit()).toMatchObject({ count: 1, goal: 2, is_test: true })
    expect(store.settings[0]!.is_test).toBe(true)
  })

  it('сделанная сегодня проба засчитывается новой привычке', async () => {
    const tried = await store.createTask({ title: 'Йога', date: TODAY })
    await store.finishTask(tried.id)
    await store.commit(createHabitOps({ title: 'Йога', days: [0, 2, 4], duration_min: null, area_id: null, tried: store.get('tasks', tried.id) }, TODAY))
    expect(habit().count).toBe(1)
    expect(open()).toEqual(['2027-01-01'])
  })
})

it('тестовые данные показывают привычки с историей и вопрос после пробы', async () => {
  await store.commit(testDataOps(TODAY))
  const [words, gym] = buildHabits(store.tasks, store.settings, TODAY)
  expect(words!.weeks.length).toBeGreaterThan(2)
  expect(gym).toMatchObject({ goal: 2, is_test: true })
  expect(readWishes(store.settings).map((w) => [w.is_test, stateOf(w)])).toEqual(expect.arrayContaining([[true, 'idea'], [true, 'ask']]))
})

describe('экран', () => {
  it('идея в одну строку, отметка привычки в одно касание', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:a(.*)*', component: { template: '<i/>' } }] })
    await store.commit(createHabitOps({ title: 'Растяжка', days: [2], duration_min: null, area_id: null }, TODAY))
    const w = mount(WishesView, { global: { plugins: [router] } })
    await w.find('textarea[aria-label="Новая идея"]').setValue('Каякинг')
    await w.find('textarea[aria-label="Новая идея"]').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(w.find('.ideas').text()).toContain('Каякинг'))
    await w.find('[role=checkbox][aria-label*="среда"]').trigger('click')
    await vi.waitFor(() => expect(w.find('[role=checkbox][aria-label*="среда"]').attributes('aria-checked')).toBe('true'))
    await flushPromises()
    expect(w.find('.count').text()).toBe('1/1')
  })

  it('у идеи виден срок очереди, а свободное время можно занять сразу', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:all(.*)*', component: { template: '<i />' } }] })
    await router.push('/wishes')
    await store.commit(ideaOps('Гитара\nКаяк\nРамен', [], [], TODAY))
    const w = mount(WishesView, { global: { plugins: [router], stubs: { teleport: true } }, attachTo: document.body })
    const list = () => w.findAll('.ideas li').map((li) => li.find('small').text())
    expect(list()).toEqual(['на этой неделе', 'с 4 января 2027', 'с 11 января 2027'])
    expect(w.text()).toContain('дойдёте до всех к 17 января 2027')
    const press = async (text: string) => {
      await vi.waitFor(() => expect([...document.querySelectorAll('button')].some((b) => b.textContent!.includes(text))).toBe(true))
      ;[...document.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click()
    }
    await w.findAll('.ideas button')[2]!.trigger('click')
    await press('Начать сейчас')
    await vi.waitFor(() => expect(store.runningTimer).toBeTruthy())
    expect(store.tasks[0]).toMatchObject({ date: TODAY, start_time: '10:00', duration_min: 30, status: 'open' })
    await vi.waitFor(() => expect(router.currentRoute.value.query.focus).toBe(store.tasks[0]!.id))
    w.unmount()
  })
})
