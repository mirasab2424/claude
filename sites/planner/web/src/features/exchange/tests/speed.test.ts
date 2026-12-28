import { expect, it } from 'vitest'
import { readIcs } from '../fromIcs'

it('большой календарь с сотнями повторов читается быстро', () => {
  const events = Array.from({ length: 500 }, (_, i) => `BEGIN:VEVENT\r\nUID:e${i}\r\nSUMMARY:Дело ${i}\r\nDTSTART;TZID=${i % 2 ? 'Asia/Almaty' : 'Europe/Berlin'}:20180102T100000\r\nRRULE:FREQ=WEEKLY;BYDAY=TU,TH\r\nEXDATE;TZID=Asia/Almaty:20180109T100000\r\nEND:VEVENT`)
  const from = performance.now()
  expect(readIcs(`BEGIN:VCALENDAR\r\n${events.join('\r\n')}\r\nEND:VCALENDAR`, '2026-12-28', 'Asia/Qyzylorda').items).toHaveLength(500)
  const ms = performance.now() - from
  expect(ms).toBeLessThan(5000)
}, 60_000)
