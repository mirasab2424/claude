import { describe, expect, it } from 'vitest'
import rules from './rules.json'
import type { Task } from '@/core/types'
import { occurrences } from '@/features/capture/repeat'
import { expand, readRule } from '../expand'
import { readIcs, type IcsItem } from '../fromIcs'
import { compare, rowsToOps, type Have } from '../plan'
import { fold, ruleText, toIcs, uidOf } from '../toIcs'

const TODAY = '2026-12-28'
const ZONE = 'Asia/Qyzylorda'
const cal = (body: string, head = '') => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${head}${body.trim().replace(/\n\s*/g, '\r\n')}\r\nEND:VCALENDAR\r\n`
const event = (body: string) => cal(`BEGIN:VEVENT\n${body.trim()}\nEND:VEVENT`)
const read = (text: string, zone = ZONE) => readIcs(text, TODAY, zone).items
const brief = (i: IcsItem) => [i.date, i.start_time, i.duration_min, i.repeat_rule]

const task = (p: Partial<Task>): Task => ({
  id: '11111111-1111-4111-8111-111111111111', number: null, title: 'Дело', importance: 'need', area_id: null, horizon: 'day', parent_id: null, date: '2026-12-30',
  start_time: null, duration_min: null, remind_min: null, repeat_rule: null, series_id: null, status: 'open', done_at: null, moved_count: 0, notes: '', place_id: null,
  sort: 0, created_at: '2026-12-28T00:00:00.000Z', updated_at: '2026-12-28T00:00:00.000Z', deleted_at: null, is_test: false, ...p,
})
const have = (tasks: Task[]): Have => ({ tasks: tasks.filter((t) => !t.deleted_at), areas: [], places: [], get: (id) => tasks.find((t) => t.id === id) })

describe('чтение событий', () => {
  it('переводит время из UTC и чужого пояса в местное', () => {
    expect(brief(read(event('UID:a\nSUMMARY:Созвон\nDTSTART:20261229T203000Z\nDTEND:20261229T211500Z'))[0]!)).toEqual(['2026-12-30', '01:30', 45, null])
    expect(brief(read(event('UID:a\nDTSTART;TZID=Europe/Berlin:20270701T100000\nDURATION:PT1H30M'))[0]!)).toEqual(['2027-07-01', '13:00', 90, null])
    expect(brief(read(event('UID:a\nDTSTART:20261229T090000'))[0]!)).toEqual(['2026-12-29', '09:00', null, null])
  })

  it('берёт пояс из самого файла, если браузер такого имени не знает', () => {
    const zone = `BEGIN:VTIMEZONE\nTZID:My Berlin\nBEGIN:STANDARD\nDTSTART:16010101T030000\nTZOFFSETFROM:+0200\nTZOFFSETTO:+0100\nRRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=10\nEND:STANDARD
      BEGIN:DAYLIGHT\nDTSTART:16010101T020000\nTZOFFSETFROM:+0100\nTZOFFSETTO:+0200\nRRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=3\nEND:DAYLIGHT\nEND:VTIMEZONE`
    const at = (d: string) => read(cal(`${zone}\nBEGIN:VEVENT\nUID:a\nDTSTART;TZID=My Berlin:${d}T100000\nEND:VEVENT`))[0]!.start_time
    expect(at('20270701')).toBe('13:00')
    expect(at('20270201')).toBe('14:00')
    expect(at('20271215')).toBe('14:00')
  })

  it('незнакомый пояс не угадывает, а сообщает о нём', () => {
    const file = readIcs(event('UID:a\nDTSTART;TZID=Nowhere:20261229T100000'), TODAY, ZONE)
    expect(file.unknownZones).toEqual(['Nowhere'])
    expect(file.items[0]!.start_time).toBe('10:00')
  })

  it('склеивает перенесённые строки, убирает HTML, читает место и напоминание', () => {
    const [i] = read(event('UID:a\nSUMMARY;LANGUAGE=ru:Встреча\\, важ~ная\nDTSTART:20261229T090000Z\nLOCATION:Кафе\\; центр\nDESCRIPTION:Взять <b>паспорт</b><br>и чек\nBEGIN:VALARM\nTRIGGER:-PT1H\nEND:VALARM\nBEGIN:VALARM\nTRIGGER:-PT15M\nEND:VALARM').replace('~', '\r\n '))
    expect(i).toMatchObject({ title: 'Встреча, важная', place: 'Кафе; центр', notes: 'Взять паспорт\nи чек', remind_min: 15 })
  })

  it('событие на несколько дней ставит на первый и говорит об этом', () => {
    const [i] = read(event('UID:a\nSUMMARY:Отпуск\nDTSTART;VALUE=DATE:20270104\nDTEND;VALUE=DATE:20270109'))
    expect(brief(i!)).toEqual(['2027-01-04', null, null, null])
    expect(i!.notes).toBe('Идёт до 08.01.2027')
    expect(i!.remarks).toHaveLength(1)
  })

  it('идущее сейчас многодневное событие не считает прошедшим', () => {
    expect(read(event('UID:a\nDTSTART;VALUE=DATE:20261225\nDTEND;VALUE=DATE:20261230'))[0]!.past).toBe(false)
    expect(read(event('UID:a\nDTSTART;VALUE=DATE:20261225\nDTEND;VALUE=DATE:20261228'))[0]!.past).toBe(true)
  })

  it('пропускает отменённое, не падает на мусоре и на чужом файле', () => {
    expect(readIcs(event('UID:a\nSTATUS:CANCELLED\nDTSTART:20261229T090000'), TODAY, ZONE)).toMatchObject({ items: [], cancelled: 1 })
    expect(readIcs(event('UID:a\nDTSTART:20261399T090000'), TODAY, ZONE)).toMatchObject({ items: [], broken: 1 })
    expect(() => read('<html>')).toThrow('не файл календаря')
  })
})

describe('повторы из файла', () => {
  it('начинает с ближайшего дня, а не с прошлого', () => {
    expect(brief(read(event('UID:a\nDTSTART:20250107T090000\nRRULE:FREQ=WEEKLY;BYDAY=TU,TH'))[0]!)).toEqual(['2026-12-29', '09:00', null, 'FREQ=WEEKLY;BYDAY=TU,TH'])
  })

  it('сдвигает дни недели вместе с часовым поясом', () => {
    // 20:00 UTC понедельника здесь уже вторник
    expect(brief(read(event('UID:a\nDTSTART:20261228T200000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO'))[0]!)).toEqual(['2026-12-29', '01:00', null, 'FREQ=WEEKLY;BYDAY=TU'])
  })

  it('число повторов превращает в последний день', () => {
    expect(read(event('UID:a\nDTSTART:20261228T090000\nRRULE:FREQ=DAILY;COUNT=5'))[0]!.repeat_rule).toBe('FREQ=DAILY;UNTIL=20270101')
    const [old] = read(event('UID:a\nDTSTART:20260101T090000\nRRULE:FREQ=DAILY;COUNT=5'))
    expect(old).toMatchObject({ past: true, repeat_rule: null })
  })

  it('последний повтор по UNTIL в UTC не теряется', () => {
    const [i] = read(event('UID:a\nDTSTART;TZID=Europe/Berlin:20261228T100000\nRRULE:FREQ=DAILY;UNTIL=20270405T080000Z'))
    expect(i!.repeat_rule).toBe('FREQ=DAILY;UNTIL=20270405')
  })

  it('исключения и перенос одного дня: дни по отдельности, потом обычный повтор', () => {
    const items = read(cal(`BEGIN:VEVENT\nUID:a\nSUMMARY:Зал\nDTSTART;TZID=Asia/Almaty:20261201T190000\nRRULE:FREQ=WEEKLY;BYDAY=TU\nEXDATE;TZID=Asia/Almaty:20270105T190000\nEND:VEVENT
      BEGIN:VEVENT\nUID:a\nSUMMARY:Зал\nRECURRENCE-ID;TZID=Asia/Almaty:20270112T190000\nDTSTART;TZID=Asia/Almaty:20270113T200000\nEND:VEVENT`))
    expect(items.map(brief)).toEqual([
      ['2026-12-29', '19:00', null, null], ['2027-01-13', '20:00', null, null], ['2027-01-19', '19:00', null, 'FREQ=WEEKLY;BYDAY=TU'],
    ])
    expect(new Set(items.map((i) => i.id)).size).toBe(3)
  })

  it('сложный повтор раскладывает по дням и предупреждает', () => {
    const items = read(event('UID:a\nDTSTART:20261127T180000\nRRULE:FREQ=MONTHLY;BYDAY=-1FR'))
    expect(items.map((i) => i.date)).toEqual(['2027-01-29', '2027-02-26', '2027-03-26'])
    expect(items[0]!.remarks[0]).toContain('Сложный повтор')
  })

  it('раскрывает правила по RFC', () => {
    const days = (rule: string, start: string, to: string) => expand(readRule(rule), start, to)
    expect(days('FREQ=MONTHLY;BYDAY=2TU;COUNT=3', '2026-12-08', '2028-01-01')).toEqual(['2026-12-08', '2027-01-12', '2027-02-09'])
    expect(days('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', '2026-12-31', '2027-02-28')).toEqual(['2026-12-31', '2027-01-29', '2027-02-26'])
    expect(days('FREQ=MONTHLY;BYMONTHDAY=31', '2026-12-31', '2027-04-30')).toEqual(['2026-12-31', '2027-01-31', '2027-03-31'])
    expect(days('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=SU', '2026-12-28', '2027-01-15')).toEqual(['2026-12-28', '2027-01-10', '2027-01-11'])
    expect(days('FREQ=HOURLY', '2026-12-28', '2027-01-15')).toBeNull()
  })
})

describe('сверка с независимой библиотекой (python-dateutil)', () => {
  it.each(rules)('$rule с $start', ({ rule, start, to, days }) => {
    expect(expand(readRule(rule), start, to)).toEqual(days)
  })
})

describe('летнее время в чужом поясе', () => {
  it('берёт час ближайшего повтора и предупреждает о переводе часов', () => {
    const [i] = read(event('UID:a\nSUMMARY:Созвон\nDTSTART;TZID=America/New_York:20260730T101500\nRRULE:FREQ=WEEKLY;BYDAY=TH'))
    expect(brief(i!)).toEqual(['2026-12-31', '20:15', null, 'FREQ=WEEKLY;BYDAY=TH'])
    expect(i!.remarks[0]).toContain('время станет 19:15')
  })
  it('если ближайшие дни отменены, повтор начинается после них, а отменённый день не возвращается', () => {
    expect(read(event('UID:a\nDTSTART:20270204T100000\nRRULE:FREQ=MONTHLY;INTERVAL=2;BYDAY=1TH\nEXDATE:20270204T100000'))).toEqual([])
  })
})

describe('файлы разных программ', () => {
  it('Outlook: свои имена поясов, 1601 год, пустые поля', () => {
    const [i] = read(cal(`METHOD:PUBLISH\nBEGIN:VTIMEZONE\nTZID:Custom Central Asia\nBEGIN:STANDARD\nDTSTART:16010101T000000\nTZOFFSETFROM:+0600\nTZOFFSETTO:+0600\nEND:STANDARD\nEND:VTIMEZONE
      BEGIN:VEVENT\nCLASS:PUBLIC\nDESCRIPTION: \\n\nDTSTART;TZID="Custom Central Asia":20261229T100000\nDTEND;TZID="Custom Central Asia":20261229T113000\nLOCATION:\nPRIORITY:5\nSUMMARY;LANGUAGE=ru:Планёрка\nUID:040000008200E00074C5B7101A82E008\nX-MICROSOFT-CDO-BUSYSTATUS:BUSY\nEND:VEVENT`))
    expect(i).toMatchObject({ title: 'Планёрка', date: '2026-12-29', start_time: '09:00', duration_min: 90, notes: '', place: '' })
  })
  it('Apple: место с координатами и параметрами в кавычках, напоминание точным временем', () => {
    const [i] = read(event('UID:A-1\nSUMMARY:Ужин\nDTSTART;TZID=Asia/Almaty:20261230T190000\nDTEND;TZID=Asia/Almaty:20261230T210000\nX-APPLE-STRUCTURED-LOCATION;VALUE=URI;X-TITLE="Кафе: у парка, 2":geo:0,0\nLOCATION:Кафе: у парка\\, 2\nBEGIN:VALARM\nTRIGGER;VALUE=DATE-TIME:19760401T005545Z\nACTION:NONE\nEND:VALARM'))
    expect(i).toMatchObject({ place: 'Кафе: у парка, 2', start_time: '19:00', duration_min: 120, remind_min: null })
  })
  it('Samsung и Google: день рождения каждый год, BOM в начале и переводы строк \\n', () => {
    const [i] = readIcs('\uFEFF' + event('UID:b\nSUMMARY:День рождения\nDTSTART;VALUE=DATE:19900315\nDTEND;VALUE=DATE:19900316\nRRULE:FREQ=YEARLY').replaceAll('\r\n', '\n'), TODAY, ZONE).items
    expect(brief(i!)).toEqual(['2027-03-15', null, null, 'FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=15'])
  })
  it('без UID: один и тот же файл всё равно узнаётся', () => {
    const text = event('SUMMARY:Дело\nDTSTART:20261230T100000')
    expect(read(text)[0]!.id).toBe(read(text)[0]!.id)
  })
})

describe('запись файла', () => {
  const written = (t: Partial<Task>, zone = ZONE) => toIcs([task(t)], [], { notes: true, now: 0, zone })

  it('наше правило в чужом календаре даёт те же дни', () => {
    for (const [rule, day] of [
      ['FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31'], ['FREQ=MONTHLY;BYMONTHDAY=30', '2026-12-30'], ['FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', '2028-02-29'],
      ['FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,SA', '2026-12-28'], ['FREQ=WEEKLY', '2026-12-30'], ['FREQ=DAILY;INTERVAL=3;UNTIL=20270131', '2026-12-28'],
    ] as const) {
      const text = ruleText(rule, day, null, ZONE)!
      const until = /UNTIL=(\d{4})(\d\d)(\d\d)/.exec(text)
      expect(expand(readRule(text), day, '2030-12-31', until ? `${until[1]}-${until[2]}-${until[3]}` : null), rule).toEqual(occurrences(rule, day, day, '2030-12-31'))
    }
  })

  it('записанное читается обратно без потерь, в том числе со сменой времени', () => {
    for (const zone of [ZONE, 'Europe/Berlin', 'America/New_York', 'UTC']) {
      const t = task({ title: 'Зал; ноги, спина', date: '2026-12-29', start_time: '07:30', duration_min: 50, remind_min: 10, repeat_rule: 'FREQ=MONTHLY;UNTIL=20271029;BYMONTHDAY=29', notes: 'a\nб\\n' })
      const [i] = read(toIcs([t], [], { notes: true, zone }), zone)
      expect(i, zone).toMatchObject({ id: t.id, title: t.title, date: t.date, start_time: '07:30', duration_min: 50, remind_min: 10, notes: t.notes })
      expect(i!.repeat_rule, zone).toBe('FREQ=MONTHLY;BYMONTHDAY=29;UNTIL=20271029')
      expect(brief(read(toIcs([task({ start_time: '23:45', duration_min: 30 })], [], { notes: true, zone }), zone)[0]!), zone).toEqual(['2026-12-30', '23:45', 30, null])
    }
  })

  it('дело без времени — на весь день', () => {
    const text = written({})
    expect(text).toContain('DTSTART;VALUE=DATE:20261230\r\nDTEND;VALUE=DATE:20261231')
    expect(brief(read(text)[0]!)).toEqual(['2026-12-30', null, null, null])
  })

  it('режет длинные строки по байтам и не ломает буквы', () => {
    const title = 'Очень длинное название 🏋️ '.repeat(10).trim()
    for (const line of written({ title }).split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(fold('ж'.repeat(100)).replaceAll('\r\n ', '')).toBe('ж'.repeat(100))
    expect(read(written({ title }))[0]!.title).toBe(title)
  })

  it('перенос строки в названии не добавляет в файл чужих полей', () => {
    expect(written({ title: 'a\r\nATTENDEE:x' })).not.toMatch(/^ATTENDEE/m)
  })

  it('UID повтора не меняется после отметки', () => {
    const first = task({ repeat_rule: 'FREQ=DAILY' })
    const next = { ...first, id: '22222222-2222-4222-8222-222222222222', series_id: first.id }
    expect(uidOf(next)).toBe(uidOf(first))
    expect(uidOf({ ...first, status: 'done' })).not.toBe(uidOf(next))
  })
})

describe('сравнение с тем, что уже есть', () => {
  const text = event('UID:x\nSUMMARY:Врач\nDTSTART:20261230T100000')
  const saved = (items: IcsItem[]) => rowsToOps(compare(items, have([]), TODAY), have([]), null).map((o) => task({ ...(o.patch as Partial<Task>), id: o.id }))

  it('тот же файл второй раз ничего не добавляет', () => {
    const again = compare(read(text), have(saved(read(text))), TODAY)
    expect(again.map((r) => r.state)).toEqual(['same'])
    expect(rowsToOps(again, have([]), null)).toEqual([])
  })

  it('перенос в файле показывает как изменение и меняет только его', () => {
    const [row] = compare(read(event('UID:x\nSUMMARY:Врач\nDTSTART:20261231T100000')), have(saved(read(text)).map((t) => ({ ...t, notes: 'моё' }))), TODAY)
    expect(row).toMatchObject({ state: 'changed', patch: { date: '2026-12-31' }, was: '30.12, 10:00' })
  })

  it('удалённое и похожее само не возвращается', () => {
    expect(compare(read(text), have(saved(read(text)).map((t) => ({ ...t, deleted_at: 'x' }))), TODAY)[0]!.state).toBe('removed')
    expect(compare(read(text), have([task({ title: 'врач', start_time: '10:00' })]), TODAY)[0]!.state).toBe('twin')
  })

  it('повтор, который ушёл вперёд после отметок, остаётся тем же', () => {
    const [first] = saved(read(event('UID:r\nSUMMARY:Бег\nDTSTART:20261228T070000\nRRULE:FREQ=DAILY')))
    const next = { ...first!, id: '22222222-2222-4222-8222-222222222222', series_id: first!.id, date: '2027-01-03' }
    const list = have([{ ...first!, status: 'done' }, next])
    expect(compare(read(event('UID:r\nSUMMARY:Бег\nDTSTART:20261228T070000\nRRULE:FREQ=DAILY')), list, TODAY)[0]!.state).toBe('same')
    expect(compare(read(toIcs([next], [], { notes: true, zone: ZONE })), list, TODAY)[0]!.state).toBe('same')
  })

  it('прошедшее загружается как сделанное', () => {
    const [op] = rowsToOps(compare(read(event('UID:x\nDTSTART:20261201T100000')), have([]), TODAY), have([]), null)
    expect(op!.patch).toMatchObject({ status: 'done', date: '2026-12-01' })
  })
})
