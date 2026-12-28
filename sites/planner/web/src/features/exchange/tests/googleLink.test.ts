import { expect, it } from 'vitest'
import { googleLink } from '../googleLink'

const base = { title: 'Зал & бег', date: '2026-12-31', start_time: '23:45', duration_min: 30, repeat_rule: null, status: 'open' as const }
const q = (t: Partial<typeof base> | object, place?: string) => Object.fromEntries(new URL(googleLink({ ...base, ...t }, place, 'Asia/Qyzylorda')!).searchParams)

it('передаёт время, пояс, место и переход через полночь', () => {
  expect(q({}, 'Парк')).toEqual({ action: 'TEMPLATE', text: 'Зал & бег', dates: '20261231T234500/20270101T001500', ctz: 'Asia/Qyzylorda', location: 'Парк' })
})
it('без времени — на весь день, повтор — правилом', () => {
  expect(q({ start_time: null, repeat_rule: 'FREQ=WEEKLY;BYDAY=TH' })).toMatchObject({ dates: '20261231/20270101', recur: 'RRULE:FREQ=WEEKLY;BYDAY=TH' })
  expect(googleLink({ ...base, date: null })).toBeNull()
})
