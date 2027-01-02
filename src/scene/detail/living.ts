import * as T from 'three'
import { livingDefaults, mediaBase } from '../../catalog/living'
import { type Draw } from './kit'
import type { Skin } from '../skins'

/** Preserve the original render of unedited furniture in saved designs. */
export const withLiving =
  (fallback: Draw): Draw =>
  (k, p, w, d, h, c, edit) => {
    if (!edit && !p.id.startsWith('l-')) return fallback(k, p, w, d, h, c)
    const o = { ...livingDefaults(p), ...edit }
    if (o.shape) {
      const [m, color]: [Skin, string] =
        o.surface === 'walnut'
          ? ['walnut', '#70432e']
          : o.surface === 'oak'
            ? ['wood', '#d4b28a']
            : o.surface === 'marble'
              ? ['marble', '#ffffff']
              : ['stone', '#e6d4ba']
      const t = Math.min(46, h * 0.13)
      if (o.shape === 'nest') {
        for (const small of [false, true]) {
          const r = Math.min(w * (small ? 0.22 : 0.295), d * (small ? 0.38 : 0.5)),
            x = small ? w - r : r,
            y = small ? d - r : r,
            z = small ? h * 0.74 : h
          k.cyl(x, y, z - t, r, t, small ? '#f4f0e5' : color, { m: small ? 'lacquer' : m })
          for (let j = 0; j < 3; j++) {
            const a = (j * Math.PI * 2) / 3 + (small ? 0 : Math.PI)
            k.cyl(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64, 0, r * 0.075, z - t, color, { m })
          }
        }
        return
      }
      const shape = new T.Shape()
      if (o.shape === 'organic') {
        shape.moveTo(-0.5, 0)
        shape.bezierCurveTo(-0.5, 0.57, -0.16, 0.64, 0.14, 0.36)
        shape.bezierCurveTo(0.34, 0.18, 0.5, 0.3, 0.5, -0.05)
        shape.bezierCurveTo(0.5, -0.68, -0.5, -0.65, -0.5, 0)
      } else shape.absellipse(0, 0, 0.5, 0.5, 0, Math.PI * 2, false, 0)
      const g = new T.ExtrudeGeometry(shape, {
        depth: Math.max(0.0001, t / 1000 - 0.008),
        bevelThickness: 0.004,
        bevelSize: 0.005,
        bevelSegments: 3,
        curveSegments: 32,
      })
      g.scale((w - 10) / 1000, (d - 10) / 1000, 1).rotateX(-Math.PI / 2)
      k.add(g, color, m, w / 2, d / 2, h - t + 4)
      for (const x of [0.28, 0.72]) k.cyl(w * x, d * 0.5, 0, Math.min(w * 0.135, d * 0.245), h - t, color, { m })
      return
    }
    if (o.front) {
      const z = mediaBase(h, o.mount),
        n = Math.max(2, Math.round(w / 540)),
        step = w / n,
        m = c === '#7b543f' || c === '#50382e' ? 'walnut' : 'wood'
      if (z) for (const x of [70, w - 70]) for (const y of [55, d - 55]) k.cyl(x, y, 0, 16, z, '#332f2b', { m: 'metal' })
      k.box(0, 0, z, w, d - 21, h - z, c, { m, r: 4 })
      for (let j = 0; j < n; j++) {
        const x = j * step + 2
        k.box(x, d - 21, z + 2, step - 4, 20, h - z - 4, c, { m, r: 2 })
        if (o.front === 'cane') k.image(x + (step - 4) / 2, d, (h + z) / 2, step - 52, h - z - 50, 'cane')
        if (o.front === 'slats') {
          const count = Math.ceil(step / 18),
            pitch = (step - 4) / count
          for (let a = 0; a < count; a++) k.box(x + a * pitch, d - 1, z + 3, pitch * 0.68, 5, h - z - 6, c, { m, r: 1 })
        }
      }
      if (o.led === 'on') k.box(26, d - 75, z - 3, w - 52, 16, 4, '#ffe7bb', { m: 'led' })
      return
    }
    if (o.pattern) {
      k.box(0, 18, 0, w, d - 36, h, c, { m: 'knit', r: 4 })
      if (o.pattern !== 'wool') k.image(w / 2, d / 2, h + 1, w - 6, d - 42, o.pattern, c, [0, 0, 1, 1], 0, -Math.PI / 2)
      for (let i = 4; i < w; i += 10) for (const y of [0, d - 20]) k.box(i, y, 2, 6, 20, 3, c, { m: 'knit', r: 0 })
      return
    }
    if (o.print) {
      k.box(0, 0, 0, w, d - 2, h, c, { m: 'wood' })
      k.image(w / 2, d, h / 2, w - 28, h - 28, o.print)
      return
    }
    if (p.id === 'l-arc') {
      const r = Math.min(w * 0.19, d * 0.48),
        x = w - r,
        y = d / 2,
        b = c
      k.cyl(r, y, 0, r, 38, '#4e4438', { m: 'marble' })
      k.tube(
        [
          [r, y, 35],
          [r, y, h * 0.62],
          [r * 1.35, y, h * 0.89],
          [w * 0.54, y, h - 12],
          [x, y, h * 0.94],
          [x, y, h * 0.85],
        ],
        10,
        b,
        'metal',
        false,
        48,
      )
      k.lathe(
        x,
        y,
        h * 0.85 - r,
        [
          [r, 0],
          [r * 0.97, r * 0.35],
          [r * 0.8, r * 0.68],
          [r * 0.44, r * 0.94],
          [0, r],
        ],
        b,
        'metal',
      )
      k.cyl(x, y, h * 0.85 - r, r * 0.98, 5, '#fff0cd', { m: 'paper' })
      return
    }
    if (o.species) {
      const x = w / 2,
        y = d / 2,
        R = Math.min(x, y),
        r = R * 0.46,
        z = Math.min(h * 0.29, r * 2.35),
        tree = o.species === 'olive'
      k.lathe(
        x,
        y,
        0,
        [
          [0, 0],
          [r * 0.75, 0],
          [r, z * 0.76],
          [r * 0.98, z],
          [r * 0.9, z],
          [r * 0.88, z * 0.86],
        ],
        o.pot === 'clay' ? '#bc6f4a' : o.pot === 'basket' ? '#d9b685' : '#e5dfce',
        o.pot === 'basket' ? 'knit' : 'ceramic',
      )
      k.cyl(x, y, z * 0.87, r * 0.91, 8, '#453729', { m: 'matte' })
      if (tree) k.rod([x, y, z * 0.88], [x, y, h * 0.79], 17, '#614b38', 'wood', 8)
      for (let i = 0; i < (tree ? 23 : 12); i++) {
        const a = i * 2.4,
          dx = Math.cos(a),
          dy = Math.sin(a),
          l = R * (tree ? 0.68 : 0.38) * (1 - i / (tree ? 29 : 19)),
          top = z + (h - z) * ((tree ? 0.42 : 0.2) + i * (tree ? 0.024 : 0.062)),
          start = tree ? top - (h - z) * 0.23 : z * 0.9
        k.rod([x, y, start], [x + dx * l, y + dy * l, top], tree ? 5 : 7, tree ? '#756144' : '#416231', 'matte', 3)
        if (tree)
          for (let j = 0; j < 16; j++) {
            const t = 0.32 + j * 0.044
            k.leaf(
              x + dx * l * t,
              y + dy * l * t,
              start + (top - start) * t,
              R * 0.3,
              R * 0.064,
              a + (j % 2 ? 1 : -1) * k.rnd() * 1.7,
              0.45 + k.rnd(),
              1.15,
              j % 3 ? '#657341' : '#94a06a',
            )
          }
        else {
          const width = R * 0.5,
            len = R * 0.57
          for (let j = -4; j <= 4; j++)
            k.leaf(
              x + dx * l,
              y + dy * l,
              top,
              len * (1 - Math.abs(j) * 0.08),
              width * 0.32,
              a + j * 0.22,
              0.68,
              1.42,
              j % 2 ? '#376432' : '#44773e',
              2,
            )
        }
      }
      return
    }
    fallback(k, p, w, d, h, c, edit)
  }
