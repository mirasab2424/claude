import { deflateRawSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { readIcs } from '../fromIcs'
import { icsFromZip, isZip } from '../zip'

function zip(files: [string, string][]): Uint8Array {
  const parts: Buffer[] = []
  const list: Buffer[] = []
  let at = 0
  for (const [name, text] of files) {
    const data = deflateRawSync(Buffer.from(text))
    const head = Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50); head.writeUInt16LE(8, 8); head.writeUInt32LE(data.length, 18); head.writeUInt16LE(Buffer.byteLength(name), 26)
    const row = Buffer.alloc(46)
    row.writeUInt32LE(0x02014b50); row.writeUInt16LE(8, 10); row.writeUInt32LE(data.length, 20); row.writeUInt16LE(Buffer.byteLength(name), 28); row.writeUInt32LE(at, 42)
    parts.push(head, Buffer.from(name), data)
    list.push(row, Buffer.from(name))
    at += 30 + Buffer.byteLength(name) + data.length
  }
  const dir = Buffer.concat(list)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16)
  return new Uint8Array(Buffer.concat([...parts, dir, end]))
}
const cal = (uid: string) => `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:${uid}\r\nSUMMARY:Дело ${uid}\r\nDTSTART:20261230T100000\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`

it('читает все календари из архива Google', async () => {
  const bytes = zip([['личный.ics', cal('1')], ['readme.txt', 'x'], ['работа.ics', cal('2')]])
  expect(isZip(bytes)).toBe(true)
  const file = readIcs((await icsFromZip(bytes)).join('\n'), '2026-12-28', 'Asia/Qyzylorda')
  expect(file.items.map((i) => i.title)).toEqual(['Дело 1', 'Дело 2'])
})

it('говорит понятно, если архив пустой или битый', async () => {
  await expect(icsFromZip(zip([['a.txt', 'x']]))).rejects.toThrow('нет файлов календаря')
  await expect(icsFromZip(zip([['a.ics', cal('1')]]).slice(0, 60))).rejects.toThrow('повреждён')
})

it('большой календарь за десять лет читается быстро', () => {
  const pad = (n: number) => String(n).padStart(2, '0')
  const events = Array.from({ length: 4000 }, (_, i) => `BEGIN:VEVENT\r\nUID:e${i}\r\nSUMMARY:Дело ${i}\r\nDTSTART;TZID=Asia/Almaty:20${17 + (i % 10)}${pad((i % 12) + 1)}${pad((i % 28) + 1)}T100000\r\n${i % 20 ? '' : 'RRULE:FREQ=WEEKLY;COUNT=500\r\n'}END:VEVENT`)
  const from = performance.now()
  expect(readIcs(`BEGIN:VCALENDAR\r\n${events.join('\r\n')}\r\nEND:VCALENDAR`, '2026-12-28', 'Asia/Qyzylorda').items).toHaveLength(4000)
  const ms = performance.now() - from
  expect(ms).toBeLessThan(5000)
})
