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

export function toWall(utc: number, zone: string): number {
  const p = Object.fromEntries(format(zone).formatToParts(utc).map((x) => [x.type, Number(x.value)]))
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second)
}
/** Смещение пояса в миллисекундах. */
export const offsetAt = (utc: number, zone: string) => toWall(utc, zone) - Math.floor(utc / 1000) * 1000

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
