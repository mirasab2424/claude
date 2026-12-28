export interface Point<T> {
  x: number
  y: number
  item: T
}

export interface Cluster<T> {
  x: number
  y: number
  items: T[]
}

/** Собирает точки ближе `radius` пикселей в одну, чтобы по ним можно было попасть пальцем. */
export function clusterPoints<T>(points: Point<T>[], radius = 44): Cluster<T>[] {
  const clusters: Cluster<T>[] = []
  for (const p of points) {
    const near = clusters.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < radius)
    if (near) near.items.push(p.item)
    else clusters.push({ x: p.x, y: p.y, items: [p.item] })
  }
  return clusters
}
