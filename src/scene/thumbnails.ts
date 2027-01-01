import { newItem } from '../model/placement'
import * as T from 'three'
import { products, type Product } from '../catalog/products'
import { reflections } from './environment'
import { itemPieces } from './geometry'
import { gi } from './gi'
import { loadModel } from './models'

/** Used only by `npm run thumbs`. The app ships the finished pictures, so browsing the catalog costs no 3D work. */
export async function renderAll(ids: string[] = []): Promise<Record<string, string>> {
  const W = 440, H = 320, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, 0.01, 60), sun = new T.DirectionalLight('#fff3e0', 2.2)
  scene.environment = reflections(r); scene.environmentIntensity = 0.45
  sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004; const c = sun.shadow.camera; c.left = c.bottom = -2.5; c.right = c.top = 2.5; c.far = 20
  const ground = new T.Mesh(new T.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.16 })); ground.receiveShadow = true
  scene.add(new T.HemisphereLight('#ffffff', '#d8d0c6', 1.6), sun, sun.target, ground)
  const draw = async (p: Product) => {
    const group = new T.Group(), model = p.model ? await loadModel(p.model) : null
    for (const q of itemPieces(newItem(p), !!model)) { const m = new T.Mesh(q.geometry, q.material); m.castShadow = q.shadow; m.receiveShadow = true; group.add(m) }
    if (model) { model.scale.set((p.flip ? -p.w : p.w) / 1000, p.h / 1000, p.d / 1000); group.add(model) }
    scene.add(group)
    const s = new T.Box3().setFromObject(group).getBoundingSphere(new T.Sphere()), dist = (s.radius / Math.sin((24 * Math.PI) / 360)) * 0.98
    sun.position.copy(s.center).add(new T.Vector3(-2, 5, 4)); sun.target.position.copy(s.center); ground.position.y = p.z ? -9 : -0.002
    cam.position.copy(s.center).add(new T.Vector3(0.55, 0.5, 1).normalize().multiplyScalar(dist)); cam.lookAt(s.center)
    gi.giOn.value = gi.boxOn.value = 0 // the app runs on the same page; its rooms must not light the pictures
    r.render(scene, cam); scene.remove(group)
    const small = document.createElement('canvas'); small.width = 220; small.height = 160; const g = small.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, 0, 0, 220, 160)
    return small.toDataURL('image/webp', 0.84)
  }
  await new Promise((ok) => setTimeout(ok, 1500)) // surface textures
  const out: Record<string, string> = {}; for (const p of products) if (!ids.length || ids.includes(p.id)) out[p.id] = await draw(p)
  return out
}
