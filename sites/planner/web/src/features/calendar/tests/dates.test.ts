import { describe, expect, it } from 'vitest'
import * as d from '../logic/dates'

describe('даты', () => {
  it('переходит через границы месяца, года и високосный день', () => {
    expect(d.addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(d.addDays('2028-03-01', -1)).toBe('2028-02-29')
    expect(d.addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(d.addMonths('2027-01-15', -1)).toBe('2026-12-15')
    expect(d.addMonths('2027-01-15', 12)).toBe('2028-01-15')
  })

  it('не сдвигает день при переводе часов', () => {
    // В Европе часы переводят 28 марта 2027 года.
    expect(d.addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(d.diffDays('2027-03-27', '2027-03-29')).toBe(2)
  })

  it('отклоняет невозможное время', () => {
    expect(() => d.toMinutes('25:00')).toThrow(RangeError)
    expect(() => d.toMinutes('10:75')).toThrow(RangeError)
  })

  it('начинает неделю с понедельника', () => {
    expect(d.periodOf('week', '2027-01-03')).toMatchObject({ from: '2026-12-28', to: '2027-01-03' })
    expect(d.periodOf('week', '2027-01-04')).toMatchObject({ from: '2027-01-04', to: '2027-01-10' })
  })

  it('считает номер недели на стыке лет', () => {
    expect(d.weekNumber('2026-12-31')).toBe(53)
    expect(d.weekNumber('2027-01-03')).toBe(53)
    expect(d.weekNumber('2027-01-04')).toBe(1)
  })

  it('листает периоды любого размера', () => {
    expect(d.shiftPeriod(d.periodOf('month', '2027-01-31'), 1)).toMatchObject({ from: '2027-02-01', to: '2027-02-28' })
    expect(d.shiftPeriod(d.periodOf('week', '2027-01-01'), -1).from).toBe('2026-12-21')
    expect(d.shiftPeriod(d.periodOf('year', '2027-05-05'), 1)).toMatchObject({ from: '2028-01-01', to: '2028-12-31' })
  })

  it('строит сетку месяца целыми неделями', () => {
    const february = d.monthGrid('2027-02-10') // 1 февраля 2027 — понедельник, 28 дней
    expect(february).toHaveLength(4)
    expect(d.monthGrid('2027-05-01')).toHaveLength(6)
    expect(d.monthGrid('2027-05-01')[0]![0]).toBe('2027-04-26')
  })

  it('пишет заголовки по-русски', () => {
    expect(d.periodTitle(d.periodOf('day', '2027-01-04'))).toBe('Понедельник, 4 января')
    expect(d.periodTitle(d.periodOf('week', '2027-01-04'))).toBe('4–10 января')
    expect(d.periodTitle(d.periodOf('week', '2027-01-01'))).toBe('28 декабря – 3 января')
    expect(d.periodTitle(d.periodOf('month', '2027-01-04'))).toBe('Январь 2027')
  })
})
