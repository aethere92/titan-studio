import * as T from 'three'
import type { Box3 } from '../model/types'

/** Collects coloured solids into one geometry, so an object costs one draw call per material. Input mm, output metres. */
export class Builder {
  private pos: number[] = []
  private nor: number[] = []
  private col: number[] = []
  private uv: number[] = []
  private c = new T.Color()
  private shift = 0
  /** Tiles: the pattern runs on from piece to piece instead of starting anew. */
  constructor(private tiled = false) {}

  /** Texture coordinates in metres, projected along the face normal, with the grain along `long`. */
  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, long: number) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(this.c.r, this.c.g, this.c.b)
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), p = [x, y, z]
    const [a, b] = ay >= ax && ay >= az ? [0, 2] : ax >= az ? [2, 1] : [0, 1]
    if (this.tiled) this.uv.push(p[a], p[b]); else if (long === a) this.uv.push(p[b] + this.shift, p[a] + this.shift); else this.uv.push(p[a] + this.shift, p[b] + this.shift)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, top = color) {
    const X = w / 2000, Y = h / 2000, Z = d / 2000, cx = x / 1000, cy = y / 1000, cz = z / 1000, long = w >= h && w >= d ? 0 : h >= d ? 1 : 2
    this.shift = ((x * 7.3 + y * 3.1 + z * 5.7) % 900) / 900
    const face = (n: number[], v: number[][], color: string) => {
      this.c.set(color)
      for (const i of [0, 1, 2, 0, 2, 3]) this.vertex(cx + v[i][0] * X, cy + v[i][1] * Y, cz + v[i][2] * Z, n[0], n[1], n[2], long)
    }
    face([1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], color)
    face([-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], color)
    face([0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], top)
    face([0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], color)
    face([0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], color)
    face([0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], color)
  }
  /** Plan box, optionally cut at a height. */
  solid(b: Box3, color: string, cut = Infinity, top?: string) {
    const z1 = Math.min(b.z1, cut); if (z1 - b.z0 < 1) return
    this.box(b.x + b.w / 2, (b.z0 + z1) / 2, b.y + b.d / 2, b.w, z1 - b.z0, b.d, color, z1 < b.z1 ? top : undefined)
  }
  mesh(g: T.BufferGeometry, color: string, x: number, y: number, z: number, long = 1) {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal
    this.c.set(color); this.shift = ((x * 7.3 + y * 3.1 + z * 5.7) % 900) / 900
    for (let i = 0; i < p.count; i++) this.vertex(p.getX(i) + x / 1000, p.getY(i) + y / 1000, p.getZ(i) + z / 1000, n.getX(i), n.getY(i), n.getZ(i), long)
    if (q !== g) q.dispose(); g.dispose()
  }
  /** Keeps the texture coordinates of the geometry. */
  raw(g: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv; this.c.set(color)
    for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i) + x / 1000, p.getY(i) + y / 1000, p.getZ(i) + z / 1000); this.nor.push(n.getX(i), n.getY(i), n.getZ(i)); this.col.push(this.c.r, this.c.g, this.c.b); this.uv.push(uv.getX(i), uv.getY(i)) }
    if (q !== g) q.dispose(); g.dispose()
  }
  /** Place a complete subassembly without losing vertex colours or remapping its UVs. */
  append(other: Builder, transform: T.Matrix4) {
    const g = other.build().applyMatrix4(transform)
    for (const [attribute, values] of [['position', this.pos], ['normal', this.nor], ['color', this.col], ['uv', this.uv]] as const) {
      for (const v of g.getAttribute(attribute).array) values.push(v)
    }
    g.dispose()
  }
  get vertexCount() { return this.pos.length / 3 }
  get empty() { return !this.pos.length }
  build() {
    const g = new T.BufferGeometry(), set = (n: string, a: number[], k: number) => g.setAttribute(n, new T.Float32BufferAttribute(a, k))
    set('position', this.pos, 3); set('normal', this.nor, 3); set('color', this.col, 3); set('uv', this.uv, 2)
    g.computeBoundingSphere(); return g
  }
}
