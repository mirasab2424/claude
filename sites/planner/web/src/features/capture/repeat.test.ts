import { describe, expect, it } from 'vitest'
import cases from '@contract/repeat-cases.json'
import { describeRepeat, formatRule, nextDate, occurrences, parseRule } from './repeat'

describe('следующая дата, contract/repeat-cases.json', () => {
  it.each(cases.map((c) => [`${c.rule} от ${c.date} после ${c.after}`, c] as const))('%s', (_, c) => {
    expect(nextDate(c.rule, c.date, c.after)).toBe(c.next)
  })
})

describe('повторы', () => {
  it('даты для календаря включают обе границы и не начинаются раньше задачи', () => {
    expect(occurrences('FREQ=WEEKLY;BYDAY=MO,WE', '2026-12-30', '2026-12-01', '2027-01-06')).toEqual(['2026-12-30', '2027-01-04', '2027-01-06'])
    expect(occurrences('FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31', '2027-02-01', '2027-04-30')).toEqual(['2027-02-28', '2027-03-31', '2027-04-30'])
    expect(occurrences('FREQ=DAILY;UNTIL=20270102', '2026-12-31', '2026-12-01', '2027-02-01')).toEqual(['2026-12-31', '2027-01-01', '2027-01-02'])
  })
  it('совпадает с перебором по дням', () => {
    for (const rule of ['FREQ=DAILY;INTERVAL=5', 'FREQ=WEEKLY;INTERVAL=3;BYDAY=SU', 'FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=30']) {
      const all = occurrences(rule, '2026-12-27', '2026-12-27', '2029-12-31')
      expect(occurrences(rule, '2026-12-27', '2028-02-11', '2029-12-31')).toEqual(all.filter((d) => d >= '2028-02-11'))
      all.slice(1).forEach((d, i) => expect(nextDate(rule, '2026-12-27', all[i]!)).toBe(d))
    }
  })
  it('правило читается и пишется без потерь, чужое отвергается', () => {
    const rule = 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR;UNTIL=20270301'
    expect(formatRule(parseRule(rule)!)).toBe(rule)
    expect(parseRule('FREQ=HOURLY')).toBeNull()
    expect(parseRule('FREQ=WEEKLY;BYSETPOS=1')).toBeNull()
    expect(parseRule(null)).toBeNull()
  })
  it.each([
    ['FREQ=DAILY', 'каждый день'],
    ['FREQ=DAILY;INTERVAL=2', 'через день'],
    ['FREQ=DAILY;INTERVAL=3', 'каждые 3 дня'],
    ['FREQ=WEEKLY;BYDAY=WE', 'каждую среду'],
    ['FREQ=WEEKLY;BYDAY=TU,TH,SA', 'по вт, чт и сб'],
    ['FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', 'по будням'],
    ['FREQ=WEEKLY;INTERVAL=2;BYDAY=SA', 'раз в 2 недели, сб'],
    ['FREQ=MONTHLY;BYMONTHDAY=15', 'каждый месяц, 15-го'],
    ['FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=9;UNTIL=20300101', 'каждый год, 9 мая до 1 января 2030'],
  ])('%s — «%s»', (rule, text) => expect(describeRepeat(rule)).toBe(text))
})
