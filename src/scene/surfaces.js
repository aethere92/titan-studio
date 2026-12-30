import * as T from 'three'
import { publish } from '../ui/state'
import { finishes, textureCanvas } from './materials.js'
const patterns = new Map()
function pattern(preset) {
  if (patterns.has(preset.id)) return patterns.get(preset.id)
  const { canvas, w, h } = textureCanvas(preset)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  const result = { tex, w, h }
  patterns.set(preset.id, result)
  if (patterns.size > 8) patterns.delete(patterns.keys().next().value)
  return result
}
function zone(x, z) {
  return x > 7.01
    ? z > 3.675
      ? 'Bucătărie'
      : 'Hol'
    : z > 5.48
      ? 'Balcon'
      : x > 3.47
        ? 'Sufragerie'
        : z > 1.87
          ? 'Dormitor'
          : x > 2.295
            ? 'Degajament'
            : 'Baie'
}
export function surfaces(scene, walls, tall) {
  const list = new Map(),
    register = (id, entry) => {
      if (!list.has(id)) list.set(id, [])
      list.get(id).push(entry)
    }
  const targets = [],
    names = new Map()
  function add(o, index, id, w, h, x, z) {
    const original = index < 0 ? o.material : o.material[index]
    register(id, { o, index, original, w, h, x, z })
    if (!names.has(o)) {
      names.set(o, {})
      targets.push(o)
    }
    names.get(o)[index] = id
  }
  scene.traverse((o) => {
    const f = o.userData.floorArea
    if (f)
      add(
        o,
        -1,
        zone(o.position.x, o.position.z) + ' · Podea',
        f.w,
        f.d,
        f.x,
        -f.z - f.d,
      )
    const cover = o.userData.cover
    if (cover) {
      register(cover, { cover: o })
      names.set(o, { '-1': cover })
      targets.push(o)
    }
  })
  for (const { o, w, d, height } of [
    ...walls,
    ...tall.map((o) => ({ o, w: o.scale.x, d: o.scale.z, height: o.scale.y })),
  ]) {
    if (!Array.isArray(o.material)) o.material = Array(6).fill(o.material)
    for (const i of w > d ? [4, 5] : [0, 1]) {
      const sign = i % 2 ? -1 : 1
      const x = o.position.x + (i < 2 ? sign * (w / 2 + 0.02) : 0),
        z = o.position.z + (i > 2 ? sign * (d / 2 + 0.02) : 0)
      if (x < 0 || x > 9.28 || z < 0 || z > 6.9) continue
      const id =
        zone(x, z) +
        ' · Perete ' +
        { 0: 'vest', 1: 'est', 4: 'nord', 5: 'sud' }[i]
      const width = i < 2 ? d : w
      add(
        o,
        i,
        id,
        width,
        height,
        (i < 2 ? -z : x) * sign - width / 2,
        o.position.y - height / 2,
      )
    }
  }
  let current = 'Sufragerie · Podea',
    data = {}
  const keys = [...list.keys()].sort()
  function pick(id) {
    if (list.has(id)) current = id
    publish({
      surfaceKey: current,
      surfaceKeys: keys,
      finish: data[current] || 'original',
    })
  }
  function set(next) {
    for (const id of keys) {
      if (data[id] === next[id]) continue
      const preset = finishes.find((f) => f.id === next[id])
      for (const e of list.get(id)) {
        if (e.cover) {
          e.cover.visible = !preset
          continue
        }
        if (e.custom) {
          e.custom.map?.dispose()
          e.custom.dispose()
          e.custom = null
        }
        let material = e.original
        if (preset) {
          material = e.custom = new T.MeshStandardMaterial({
            roughness:
              preset.category === 'Faianță'
                ? 0.34
                : preset.kind === 'veins'
                  ? 0.47
                  : 0.76,
          })
          if (preset.w) {
            const { tex, w, h } = pattern(preset)
            material.map = tex.clone()
            material.map.repeat.set(e.w / w, e.h / h)
            material.map.offset.set(e.x / w, e.z / h)
            material.map.needsUpdate = true
          } else material.color.set(preset.color)
        }
        if (e.index < 0) e.o.material = material
        else e.o.material[e.index] = material
      }
    }
    data = { ...next }
    pick(current)
  }
  pick(current)
  return {
    pick,
    set,
    get: () => ({ ...data }),
    valid: (d) =>
      d === undefined ||
      (!!d &&
        typeof d === 'object' &&
        !Array.isArray(d) &&
        Object.entries(d).every(
          ([k, v]) =>
            list.has(k) && finishes.some((f) => f.id === v && v !== 'original'),
        )),
    hit(ray) {
      for (const hit of ray.intersectObjects(targets, false)) {
        let visible = true
        for (let p = hit.object; p; p = p.parent)
          if (!p.visible) visible = false
        if (!visible) continue
        const ids = names.get(hit.object),
          id = ids[-1] || ids[hit.face.materialIndex]
        if (id) {
          pick(id)
          return true
        }
      }
      return false
    },
    apply(value, all) {
      const next = { ...data }
      for (const key of keys)
        if (
          key === current ||
          (all && key.startsWith(current.split(' · ')[0] + ' · Perete'))
        ) {
          if (value === 'original') delete next[key]
          else next[key] = value
        }
      set(next)
    },
  }
}
