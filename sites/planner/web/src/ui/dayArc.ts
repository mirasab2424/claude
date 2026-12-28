/** Геометрия дуги дня: полуэллипс, по которому слева направо идёт время от подъёма до отбоя. */
export interface ArcBox { width: number; height: number; pad: number }
export interface Point { x: number; y: number }

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** Доля дня 0..1 для минуты суток. */
export const dayShare = (min: number, start: number, end: number) => clamp01((min - start) / (end - start))

export function arcPoint(share: number, box: ArcBox): Point {
  const angle = Math.PI * (1 - clamp01(share))
  const rx = box.width / 2 - box.pad
  const ry = box.height - box.pad * 2
  return { x: box.width / 2 + rx * Math.cos(angle), y: box.height - box.pad - ry * Math.sin(angle) }
}

/** Отрезок дуги между двумя долями дня как SVG path. */
export function arcPath(from: number, to: number, box: ArcBox): string {
  const a = arcPoint(from, box)
  const b = arcPoint(to, box)
  const rx = box.width / 2 - box.pad
  const ry = box.height - box.pad * 2
  const f = (n: number) => n.toFixed(2)
  return `M${f(a.x)} ${f(a.y)}A${f(rx)} ${f(ry)} 0 0 1 ${f(b.x)} ${f(b.y)}`
}

export type SkyPhase = 'dawn' | 'day' | 'evening' | 'night'

export function skyPhase(min: number): SkyPhase {
  if (min < 5 * 60 || min >= 21 * 60) return 'night'
  if (min < 9 * 60) return 'dawn'
  return min < 17 * 60 ? 'day' : 'evening'
}
