// A straight route is common. For corners, explore a 5 cm grid, then
// remove unnecessary waypoints only where the whole segment is clear.
export function route(start, end, valid) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  if (!valid(end.x, end.z)) return []
  function clear(a, b) {
    const n = Math.ceil(distance(a, b) / 0.02)
    for (let i = 1; i <= n; i++)
      if (!valid(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n))
        return false
    return true
  }
  if (clear(start, end)) return [end]
  const step = 0.05,
    toGrid = (p) => Math.round(p / step)
  const seen = new Set(),
    queue = []
  function add(x, z, parent) {
    const key = x + 256 * z
    if (seen.has(key)) return
    seen.add(key)
    const p = { x: x * step, z: z * step }
    if (valid(p.x, p.z) && (!parent ? clear(start, p) : true))
      queue.push({ ...p, i: x, j: z, parent })
  }
  for (let x = -1; x <= 1; x++)
    for (let z = -1; z <= 1; z++)
      add(toGrid(start.x) + x, toGrid(start.z) + z, null)
  for (let i = 0; i < queue.length && i < 30000; i++) {
    const p = queue[i]
    if (distance(p, end) < 0.09 && clear(p, end)) {
      const path = [end]
      for (let n = p; n; n = n.parent) path.push(n)
      path.reverse()
      const result = []
      for (let from = start, k = 0; k < path.length;) {
        let j = k
        while (j + 1 < path.length && clear(from, path[j + 1])) j++
        from = path[j]
        result.push({ x: from.x, z: from.z })
        k = j + 1
      }
      return result
    }
    add(p.i + 1, p.j, p)
    add(p.i - 1, p.j, p)
    add(p.i, p.j + 1, p)
    add(p.i, p.j - 1, p)
  }
  return []
}
