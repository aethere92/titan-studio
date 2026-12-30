// Distances in metres. Only consider edges of neighbours on the same span.
export function snapOffset(box, neighbours, axis) {
  const size = axis === 'x' ? 'w' : 'd',
    cross = axis === 'x' ? 'z' : 'x',
    span = axis === 'x' ? 'd' : 'w'
  let best = 0.051,
    delta = null
  for (const n of neighbours) {
    if (
      n.hidden ||
      n[cross] > box[cross] + box[span] + 0.1 ||
      box[cross] > n[cross] + n[span] + 0.1
    )
      continue
    const gap =
      Math.min(n[cross] + n[span], box[cross] + box[span]) -
      Math.max(n[cross], box[cross])
    const candidates = [
      n[axis] - box[axis] - box[size],
      n[axis] + n[size] - box[axis],
    ]
    if (gap < 0.005)
      candidates.push(
        n[axis] - box[axis],
        n[axis] + n[size] - box[axis] - box[size],
      )
    for (const d of candidates)
      if (Math.abs(d) < best) {
        best = Math.abs(d)
        delta = d
      }
  }
  return delta
}
