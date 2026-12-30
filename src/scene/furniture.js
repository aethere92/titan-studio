import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import models from '../../assets/selected.json'
// Product dimensions in metres, after rotation into the apartment axes (X, height, Z).
const sizes = {
  70404804: [2.1, 1, 1.75],
  89483368: [0.3, 2.37, 0.8],
  29517045: [1.51, 0.86, 2.3],
  90339290: [0.36, 0.54, 1.5],
  59417619: [2, 0.73, 0.6],
  70261131: [0.6, 1.8, 0.24],
  50263838: [0.28, 2.02, 0.4],
}
const cache = {},
  loader = new GLTFLoader()
async function load(id) {
  const data = Uint8Array.from(atob(models[id]), (c) => c.charCodeAt(0))
  const raw = await new Response(
    new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const { scene } = await loader.parseAsync(raw, '')
  scene.traverse((m) => {
    if (m.isMesh) {
      m.receiveShadow = m.castShadow = true
      m.material.side = T.DoubleSide
      if (m.material.map) m.material.map.anisotropy = 8
    }
  })
  return scene
}
export function arrange(parent, refresh) {
  let pending = []
  function place(id, x, y, z, angle = 0, scale = 1, roll = 0) {
    let group = new T.Group()
    parent.add(group)
    pending.push(
      (cache[id] ??= load(id)).then((obj) => {
        const m = obj.clone()
        m.rotation.order = 'YXZ'
        m.rotation.set(0, angle, roll)
        m.scale.setScalar(scale)
        let b = new T.Box3().setFromObject(m, true)
        const calibrated =
          id === '59581884'
            ? angle
              ? [0.28, 2.37, 0.4]
              : [0.4, 2.37, 0.28]
            : sizes[id]
        if (calibrated) {
          const target = new T.Vector3(...calibrated),
            s = target.clone().divide(b.getSize(new T.Vector3()))
          if (Math.abs(Math.sin(angle)) > 0.99) m.scale.set(s.z, s.y, s.x)
          else m.scale.copy(s)
          b.setFromObject(m, true)
          if (b.getSize(new T.Vector3()).distanceTo(target) > 1e-5)
            throw Error('Scale ' + id)
          group.userData.product = id
        }
        m.position.set(
          x - (b.min.x + b.max.x) / 2,
          y - b.min.y,
          z - (b.min.z + b.max.z) / 2,
        )
        group.add(m)
        refresh()
      }),
    )
    return group
  }
  return { place, ready: () => Promise.all(pending) }
}
