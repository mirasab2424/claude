/** Часовые пояса. «Стенное» время (wall) — миллисекунды, как если бы местное время было UTC. */
export interface Zone { toUtc: (wall: number) => number }

const formats = new Map<string, Intl.DateTimeFormat>()
function format(zone: string): Intl.DateTimeFormat {
  let f = formats.get(zone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    })
    formats.set(zone, f)
  }
  return f
}

export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

/** Смещение пояса в миллисекундах. Спрашивать браузер дорого, а смещение меняется только на границе четверти часа: помним ответ для каждой. */
const QUARTER = 900_000
const known = new Map<string, number>()
export function offsetAt(utc: number, zone: string): number {
  const at = Math.floor(utc / QUARTER) * QUARTER
  const key = `${zone}|${at}`
  let offset = known.get(key)
  if (offset === undefined) {
    if (known.size > 50_000) known.clear()
    offset = readWall(at, zone) - at
    known.set(key, offset)
  }
  return offset
}
export const toWall = (utc: number, zone: string) => utc + offsetAt(utc, zone)

function readWall(utc: number, zone: string): number {
  const p = Object.fromEntries(format(zone).formatToParts(utc).map((x) => [x.type, Number(x.value)]))
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second)
}

export function wallToUtc(wall: number, zone: string): number {
  const first = wall - offsetAt(wall, zone)
  return wall - offsetAt(first, zone)
}

/** Имя пояса, которое понимает браузер. Некоторые программы пишут «/mozilla.org/2005/Asia/Almaty». */
export function knownZone(tzid: string): string | null {
  const parts = tzid.split('/').filter(Boolean)
  for (const name of [tzid, parts.slice(-2).join('/'), parts.slice(-3).join('/')]) {
    try {
      format(name)
      return name
    } catch { /* пробуем следующее */ }
  }
  return null
}
