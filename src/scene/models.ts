import { checkGlb } from '../catalog/glb'
import { customId } from '../catalog/products'
import { modelBytes } from '../cloud/library'
import { publicFile } from '../pages'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { create } from 'zustand'
import { frame } from './frame'
import { lit } from './gi'

/** Product models load two at a time, only when used; the simple shape is shown meanwhile. */
export const useModels = create<{ ready: Record<string, T.Group>; wanted: number; done: number }>(() => ({ ready: {}, wanted: 0, done: 0 }))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const asked = new Set<string>(), queue: string[] = []; let active = 0

export function request(id: string) {
  if (asked.has(id)) return
  asked.add(id); queue.push(id); useModels.setState((s) => ({ wanted: s.wanted + 1 })); void pump()
}
async function pump() {
  if (active >= 2) return
  const id = queue.shift(); if (!id) return
  active++
  try {
    const group = await loadModel(id); await frame.compile(group)
    useModels.setState((s) => ({ ready: { ...s.ready, [id]: group }, done: s.done + 1 }))
  } catch { asked.delete(id); useModels.setState((s) => ({ wanted: s.wanted - 1 })) } // keeps the simple shape, retried next time it is used
  active--; void pump()
}
export async function inspectModel(bytes:ArrayBuffer) {
  checkGlb(bytes)
  const manager=new T.LoadingManager()
  manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw new Error('Resurse externe nepermise');return url})
  const { scene, parser } = await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '')
  scene.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const missingNormals = !o.geometry.hasAttribute('normal')
    if (missingNormals) o.geometry.computeVertexNormals()
    for (const material of [o.material].flat()) {
      if (!(material instanceof T.MeshStandardMaterial)) continue
      if (missingNormals) material.flatShading = false
      const index = parser.associations.get(material)?.materials
      if (index === undefined) continue
      const pbr = parser.json.materials[index].pbrMetallicRoughness
      // Texture-only furniture exports can omit metallicFactor. The glTF
      // default (1) leaves no diffuse light in a room with weak reflections.
      if (pbr?.baseColorTexture && !material.map) throw new Error('Model cu textură imposibil de decodat.')
      if (material.map && pbr?.metallicFactor === undefined && !pbr?.metallicRoughnessTexture) {
        material.metalness = 0
      }
    }
  })
  const box=new T.Box3().setFromObject(scene,true), size=box.getSize(new T.Vector3())
  if(size.toArray().some(n=>!Number.isFinite(n)||n<=0))throw new Error('Model fără volum.')
  scene.position.sub(box.getCenter(new T.Vector3()))
  return {scene,size}
}
/** Normalised to a 1 × 1 × 1 box standing on the floor, so an item only has to scale it. */
export async function loadModel(id: string): Promise<T.Group> {
  const { scene } = customId(id) ? await inspectModel(await modelBytes(id)) : await loader.loadAsync(publicFile(`models/${id}.glb`))
  const box = new T.Box3().setFromObject(scene, true), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3())
  const inner = new T.Group(); inner.add(scene); inner.scale.set(1 / size.x, 1 / size.y, 1 / size.z); inner.position.set(-c.x / size.x, -box.min.y / size.y, -c.z / size.z)
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.castShadow = o.receiveShadow = true
    const m = o.material as T.MeshStandardMaterial; m.side = T.DoubleSide; if (m.map) m.map.anisotropy = 8; lit(m)
  })
  const out = new T.Group(); out.add(inner); return out
}
