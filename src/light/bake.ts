/**
 * Bounced light, worked out by following rays through a coarse model of the furnished apartment.
 * Runs in a worker in a fraction of a second, so it is simply redone after every edit.
 *
 * The result is a grid of points in every room; each point stores the light arriving from the six main directions.
 * World axes, in metres: x right, y up, z towards the balcony.
 */
export type RGB = [number, number, number]
/** `rot` in radians around the vertical axis, as three.js counts it. */
export interface Block { x: number; y: number; z: number; w: number; h: number; d: number; rot: number; c: RGB; e?: number }
export interface Lamp { x: number; y: number; z: number; i: RGB; /** Points down only. */ down?: boolean }
export interface Space { min: RGB; max: RGB; floor: RGB; walls: { n: RGB; e: RGB; s: RGB; w: RGB } }
export interface BakeInput {
  shell: Block[]; blocks: Block[]; lamps: Lamp[]; rooms: Space[]; ceiling: number
  min: [number, number]; max: [number, number]
  /** Without a ceiling, as in the view from above. */
  open: boolean
  sun: RGB; sunColor: RGB; sky: RGB; horizon: RGB; ground: RGB
  rays: number; spacing: number
}
export interface Region { min: RGB; max: RGB; res: RGB; x: number; mean: number; /** Average colour of the light, green = 1. */ tint: RGB }
export interface BakeOutput { data: Float32Array; size: [number, number, number]; regions: Region[] }

const CELL = 0.08, WALL = 1, FLOOR = 2, TOP = 3, STEPS = 4
/** +x −x +y −y +z −z */
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]

export function bake(q: BakeInput): BakeOutput {
  const nx = Math.ceil((q.max[0] - q.min[0]) / CELL), nz = Math.ceil((q.max[1] - q.min[1]) / CELL), ny = Math.round(q.ceiling / CELL) + 2
  const ch = q.ceiling / (ny - 2), x0 = q.min[0], z0 = q.min[1], y0 = -ch
  const grid = new Uint16Array(nx * ny * nz), palette: RGB[] = [[0, 0, 0], [0.8, 0.8, 0.8], [0.5, 0.4, 0.3], [0.86, 0.85, 0.83]], glow: number[] = [0, 0, 0, 0], known = new Map<string, number>()
  const fill = (b: Block, id: number) => {
    const c = Math.cos(b.rot), s = Math.sin(b.rot), hw = Math.max(b.w / 2, CELL * 0.5), hh = Math.max(b.h / 2, ch * 0.5), hd = Math.max(b.d / 2, CELL * 0.5)
    const ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd
    const i0 = Math.max(0, Math.floor((b.x - ex - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((b.x + ex - x0) / CELL)), k0 = Math.max(0, Math.floor((b.z - ez - z0) / CELL)), k1 = Math.min(nz - 1, Math.floor((b.z + ez - z0) / CELL))
    const j0 = Math.max(0, Math.floor((b.y - hh - y0) / ch)), j1 = Math.min(ny - 1, Math.floor((b.y + hh - y0) / ch))
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const dx = x0 + (i + 0.5) * CELL - b.x, dz = z0 + (k + 0.5) * CELL - b.z
      if (Math.abs(dx * c - dz * s) > hw || Math.abs(dx * s + dz * c) > hd) continue
      for (let j = j0; j <= j1; j++) if (Math.abs(y0 + (j + 0.5) * ch - b.y) <= hh) { const o = i + nx * (j + ny * k); if (id !== WALL || !grid[o]) grid[o] = id }
    }
  }
  for (const b of q.shell) fill(b, WALL)
  // Nothing outside the building: the slab and the ceiling end with the rooms.
  for (const r of q.rooms) {
    const w = r.max[0] - r.min[0] + 0.3, d = r.max[2] - r.min[2] + 0.3, x = (r.min[0] + r.max[0]) / 2, z = (r.min[2] + r.max[2]) / 2
    for (const [id, y] of q.open ? [[FLOOR, -ch / 2]] : [[FLOOR, -ch / 2], [TOP, q.ceiling + ch / 2]]) fill({ x, y, z, w, h: ch * 0.5, d, rot: 0, c: [0, 0, 0] }, id)
  }
  for (const b of q.blocks) {
    const key = b.c.map((v) => Math.round(v * 40)).join() + (b.e ?? 0); let id = known.get(key)
    if (!id) { id = palette.length; palette.push(b.c); glow.push(b.e ?? 0); known.set(key, id) }
    fill(b, id)
  }
  const roomAt = (x: number, z: number) => { let best = -1, m = 0.35; for (let i = 0; i < q.rooms.length; i++) { const r = q.rooms[i], d = Math.max(r.min[0] - x, x - r.max[0], r.min[2] - z, z - r.max[2]); if (d < m) { m = d; best = i } } return best }

  // Ray through the cells. Leaves the cell in `hit` and the side it entered by in `side`; false when it gets out.
  let hit = 0, side = 0
  const cast = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number) => {
    let i = Math.floor((ox - x0) / CELL), j = Math.floor((oy - y0) / ch), k = Math.floor((oz - z0) / CELL)
    const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1
    const tx = Math.abs(CELL / (dx || 1e-9)), ty = Math.abs(ch / (dy || 1e-9)), tz = Math.abs(CELL / (dz || 1e-9))
    let a = Math.abs((x0 + (i + (dx > 0 ? 1 : 0)) * CELL - ox) / (dx || 1e-9)), b = Math.abs((y0 + (j + (dy > 0 ? 1 : 0)) * ch - oy) / (dy || 1e-9)), c = Math.abs((z0 + (k + (dz > 0 ? 1 : 0)) * CELL - oz) / (dz || 1e-9)), t = 0
    for (;;) {
      if (a < b && a < c) { i += si; t = a; a += tx; side = dx > 0 ? 1 : 0; if (i < 0 || i >= nx) return false }
      else if (b < c) { j += sj; t = b; b += ty; side = dy > 0 ? 3 : 2; if (j < 0 || j >= ny) return false }
      else { k += sk; t = c; c += tz; side = dz > 0 ? 5 : 4; if (k < 0 || k >= nz) return false }
      if (t > far) return false
      const o = i + nx * (j + ny * k); if (grid[o]) { hit = o; return true }
    }
  }

  // Grid points, half a step inside every room.
  const regions: Region[] = []; let sx = 0, sz = 1; const sy = Math.max(3, Math.round(q.ceiling / q.spacing))
  for (const r of q.rooms) {
    const res: RGB = [Math.max(2, Math.round((r.max[0] - r.min[0]) / q.spacing)), sy, Math.max(2, Math.round((r.max[2] - r.min[2]) / q.spacing))]
    regions.push({ min: r.min, max: r.max, res, x: sx, mean: 0, tint: [1, 1, 1] }); sx += res[0]; sz = Math.max(sz, res[2])
  }
  const count = sx * sy * sz, light = new Float32Array(count * 18), fixed = new Float32Array(count * 18), state = new Uint8Array(count) // 0 unused, 1 free, 2 inside an object
  const faces = new Map<number, number>(), fPos: number[] = [], fN: number[] = [], fAlb: number[] = [], fDir: number[] = [], fRoom: number[] = []
  const N = q.rays, dirs = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3) }
  const rays = new Int32Array(count * N).fill(-1), k4 = (4 * Math.PI) / N

  const sun = q.sun, sunlit = (x: number, y: number, z: number) => !cast(x, y, z, sun[0], sun[1], sun[2], 1e9)
  const lampAt = (l: Lamp, x: number, y: number, z: number, n: number[] | null, out: number[], o: number) => {
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 60 || l.i[0] < d2 * 0.004) return
    const d = Math.max(.001, Math.sqrt(d2)), ux = dx / d, uy = dy / d, uz = dz / d; if (l.down && uy < 0.05) return
    if (n && ux * n[0] + uy * n[1] + uz * n[2] <= 0) return
    if (d > 0.3 && cast(x, y, z, ux, uy, uz, d - 0.22)) return
    const f = (l.down ? Math.min(1, uy * 1.4) : 1) / Math.max(d2, 0.06)
    if (n) { const c = f * (ux * n[0] + uy * n[1] + uz * n[2]); for (let h = 0; h < 3; h++) out[o + h] += l.i[h] * c }
    else for (let a = 0; a < 6; a++) { const c = f * (ux * AXES[a][0] + uy * AXES[a][1] + uz * AXES[a][2]); if (c > 0) for (let h = 0; h < 3; h++) out[o + a * 3 + h] += l.i[h] * c }
  }
  /** One lit surface per cell side, shared by all the rays that reach it. */
  const face = () => {
    const key = hit * 6 + side; let f = faces.get(key); if (f !== undefined) return f
    f = fRoom.length; faces.set(key, f)
    const n = AXES[side], i = hit % nx, j = Math.floor(hit / nx) % ny, k = Math.floor(hit / (nx * ny))
    const px = x0 + (i + 0.5 + n[0] * 0.52) * CELL, py = y0 + (j + 0.5 + n[1] * 0.52) * ch, pz = z0 + (k + 0.5 + n[2] * 0.52) * CELL
    const room = roomAt(px + n[0] * 0.05, pz + n[2] * 0.05), id = grid[hit]; let c = palette[id]
    if (room >= 0 && id === FLOOR) c = q.rooms[room].floor
    if (room >= 0 && id === WALL) { const w = q.rooms[room].walls; c = side === 0 ? w.w : side === 1 ? w.e : side === 4 ? w.n : side === 5 ? w.s : palette[WALL] }
    const e = [0, 0, 0], facing = n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]
    if (facing > 0) {
      let open = 0; for (let s = 0; s < 4; s++) { const u = ((s & 1) - 0.5) * 0.5, v = ((s >> 1) - 0.5) * 0.5; if (sunlit(px + (n[0] ? 0 : u * CELL), py + (n[1] ? 0 : (n[0] ? u : v) * ch), pz + (n[2] ? 0 : v * CELL))) open++ }
      for (let h = 0; h < 3; h++) e[h] = (q.sunColor[h] * facing * open) / 4
    }
    for (const l of q.lamps) lampAt(l, px, py, pz, n, e, 0)
    for (let h = 0; h < 3; h++) e[h] += (glow[id] * Math.PI) / Math.max(0.05, c[h])
    fPos.push(px, py, pz); fN.push(side); fAlb.push(c[0], c[1], c[2]); fDir.push(e[0], e[1], e[2]); fRoom.push(room); return f
  }
  const index = (g: Region, i: number, j: number, k: number) => g.x + i + sx * (j + sy * k)

  const tmp = new Array(18)
  for (const g of regions) for (let k = 0; k < g.res[2]; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < g.res[0]; i++) {
    const p = index(g, i, j, k), x = g.min[0] + ((i + 0.5) * (g.max[0] - g.min[0])) / g.res[0], y = g.min[1] + ((j + 0.5) * (g.max[1] - g.min[1])) / sy, z = g.min[2] + ((k + 0.5) * (g.max[2] - g.min[2])) / g.res[2]
    const cell = Math.floor((x - x0) / CELL) + nx * (Math.floor((y - y0) / ch) + ny * Math.floor((z - z0) / CELL))
    if (grid[cell]) { state[p] = 2; continue }
    state[p] = 1; tmp.fill(0)
    // Low cabinet strips may sit below the centre of the bottom grid cell.
    // Sample their contribution near the floor so they still illuminate it.
    for (const l of q.lamps) lampAt(l, x, j === 0 && l.down && l.y < .35 ? .025 : y, z, null, tmp, 0)
    for (let r = 0; r < N; r++) {
      const dx = dirs[r * 3], dy = dirs[r * 3 + 1], dz = dirs[r * 3 + 2]
      if (cast(x, y, z, dx, dy, dz, 1e9)) { rays[p * N + r] = face(); continue }
      const t = Math.sqrt(Math.max(0, dy))
      for (let h = 0; h < 3; h++) { const l = k4 * (dy > 0 ? q.horizon[h] + (q.sky[h] - q.horizon[h]) * t : q.ground[h]); if (dx > 0) tmp[h] += l * dx; else tmp[3 + h] -= l * dx; if (dy > 0) tmp[6 + h] += l * dy; else tmp[9 + h] -= l * dy; if (dz > 0) tmp[12 + h] += l * dz; else tmp[15 + h] -= l * dz }
    }
    fixed.set(tmp, p * 18)
  }

  const heal = () => { // points swallowed by furniture take the light of their free neighbours
    const st = state.slice()
    for (let round = 0; round < 5; round++) {
      const next: number[] = []
      for (const g of regions) for (let k = 0; k < g.res[2]; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < g.res[0]; i++) {
        const p = index(g, i, j, k); if (st[p] !== 2) continue
        let n = 0; tmp.fill(0)
        for (const [a, b, c] of AXES) { const u = i + a, v = j + b, w = k + c; if (u < 0 || v < 0 || w < 0 || u >= g.res[0] || v >= sy || w >= g.res[2]) continue; const o = index(g, u, v, w); if (st[o] === 1) { n++; for (let h = 0; h < 18; h++) tmp[h] += light[o * 18 + h] } }
        if (n) { for (let h = 0; h < 18; h++) light[p * 18 + h] = tmp[h] / n; next.push(p) }
      }
      if (!next.length) break; for (const p of next) st[p] = 1
    }
  }
  const out = new Float32Array(fRoom.length * 3), clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
  for (let step = 0; step < STEPS; step++) {
    // What every surface sends back into the room.
    for (let f = 0; f < fRoom.length; f++) {
      const r = fRoom[f], a = fN[f]; let e0 = fDir[f * 3], e1 = fDir[f * 3 + 1], e2 = fDir[f * 3 + 2]
      if (r < 0) { const s = a === 2 ? 2.4 : a === 3 ? 0.6 : 1.4; e0 += s * q.sky[0]; e1 += s * q.sky[1]; e2 += s * q.sky[2] }
      else if (step) {
        const g = regions[r], n = AXES[a], o = q.spacing * 0.5
        const u = clamp(((fPos[f * 3] + n[0] * o - g.min[0]) / (g.max[0] - g.min[0])) * g.res[0] - 0.5, 0, g.res[0] - 1.001), v = clamp(((fPos[f * 3 + 1] + n[1] * o - g.min[1]) / (g.max[1] - g.min[1])) * sy - 0.5, 0, sy - 1.001), w = clamp(((fPos[f * 3 + 2] + n[2] * o - g.min[2]) / (g.max[2] - g.min[2])) * g.res[2] - 0.5, 0, g.res[2] - 1.001)
        const i = Math.floor(u), j = Math.floor(v), k = Math.floor(w)
        for (let s = 0; s < 8; s++) { const wt = (s & 1 ? u - i : 1 - u + i) * (s & 2 ? v - j : 1 - v + j) * (s & 4 ? w - k : 1 - w + k), m = index(g, i + (s & 1), j + ((s >> 1) & 1), k + (s >> 2)) * 18 + a * 3; e0 += light[m] * wt; e1 += light[m + 1] * wt; e2 += light[m + 2] * wt }
      }
      out[f * 3] = (e0 * fAlb[f * 3]) / Math.PI; out[f * 3 + 1] = (e1 * fAlb[f * 3 + 1]) / Math.PI; out[f * 3 + 2] = (e2 * fAlb[f * 3 + 2]) / Math.PI
    }
    for (let p = 0; p < count; p++) {
      if (state[p] !== 1) continue
      const o = p * 18; let a0 = 0, a1 = 0, a2 = 0, b0 = 0, b1 = 0, b2 = 0, c0 = 0, c1 = 0, c2 = 0, d0 = 0, d1 = 0, d2 = 0, e0 = 0, e1 = 0, e2 = 0, g0 = 0, g1 = 0, g2 = 0
      for (let r = 0; r < N; r++) {
        const f = rays[p * N + r] * 3; if (f < 0) continue
        const dx = dirs[r * 3], dy = dirs[r * 3 + 1], dz = dirs[r * 3 + 2], l0 = out[f], l1 = out[f + 1], l2 = out[f + 2]
        if (dx > 0) { a0 += l0 * dx; a1 += l1 * dx; a2 += l2 * dx } else { b0 -= l0 * dx; b1 -= l1 * dx; b2 -= l2 * dx }
        if (dy > 0) { c0 += l0 * dy; c1 += l1 * dy; c2 += l2 * dy } else { d0 -= l0 * dy; d1 -= l1 * dy; d2 -= l2 * dy }
        if (dz > 0) { e0 += l0 * dz; e1 += l1 * dz; e2 += l2 * dz } else { g0 -= l0 * dz; g1 -= l1 * dz; g2 -= l2 * dz }
      }
      const v = [a0, a1, a2, b0, b1, b2, c0, c1, c2, d0, d1, d2, e0, e1, e2, g0, g1, g2]; for (let h = 0; h < 18; h++) light[o + h] = fixed[o + h] + v[h] * k4
    }
    heal()
  }

  // Evens out the grain left by the limited number of rays.
  const smooth = (axis: number) => {
    const before = light.slice()
    for (const g of regions) for (let k = 0; k < g.res[2]; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < g.res[0]; i++) {
      const at = [i, j, k], p = index(g, i, j, k), n = [g.res[0], sy, g.res[2]][axis]
      const near = [-1, 1].map((s) => { const q = [...at]; q[axis] = clamp(q[axis] + s, 0, n - 1); return index(g, q[0], q[1], q[2]) })
      for (let h = 0; h < 18; h++) light[p * 18 + h] = before[p * 18 + h] * 0.5 + before[near[0] * 18 + h] * 0.25 + before[near[1] * 18 + h] * 0.25
    }
  }
  smooth(0); smooth(1); smooth(2)

  // Six blocks along z, one per direction.
  const data = new Float32Array(count * 6 * 4)
  for (const g of regions) {
    let sum = 0, n = 0; const all = [0, 0, 0]
    for (let k = 0; k < g.res[2]; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < g.res[0]; i++) { const p = index(g, i, j, k); if (state[p] === 1) for (let s = p * 18; s < p * 18 + 18; s += 3) { sum += Math.log(0.001 + 0.3 * light[s] + 0.59 * light[s + 1] + 0.11 * light[s + 2]); n++; for (let h = 0; h < 3; h++) all[h] += Math.sqrt(light[s + h]) } }
    const mean = (g.mean = n ? Math.exp(sum / n) : 0.1); g.tint = all[1] > 0 ? [Math.max(.01, all[0] / all[1]) ** 2, 1, Math.max(.01, all[2] / all[1]) ** 2] : [1, 1, 1]
    for (let k = 0; k < g.res[2]; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < g.res[0]; i++) {
      const p = index(g, i, j, k)
      // As a camera with a wide range would: dark corners are lifted a little, bright ones held back.
      for (let a = 0; a < 6; a++) { const o = (i + g.x + sx * (j + sy * (k + sz * a))) * 4, s = p * 18 + a * 3, m = Math.pow(mean / (0.004 + 0.3 * light[s] + 0.59 * light[s + 1] + 0.11 * light[s + 2]), q.open ? 0.4 : 0.16); data[o] = light[s] * m; data[o + 1] = light[s + 1] * m; data[o + 2] = light[s + 2] * m; data[o + 3] = 1 }
    }
  }
  return { data, size: [sx, sy, sz * 6], regions }
}
