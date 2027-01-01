import { RemoveModel } from './RemoveModel'
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { maxBytes } from '../catalog/glb'
import { customProduct, type Product } from '../catalog/products'
import { modelBytes, publishModel, saveModel, useLibrary } from '../cloud/library'
import { inspectModel } from '../scene/models'
import { uid } from '../state/design'
import { toast, useStore } from '../state/store'
import { Btn, Dialog } from './kit'
import s from './ImportModel.module.css'

type Model = Awaited<ReturnType<typeof inspectModel>> & { file: ArrayBuffer; id: string; saved?: Product }
function Turntable({ model, tested }: { model: Model; tested: (image: string) => void }) {
  const { camera, gl, scene, invalidate } = useThree()
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enablePan = false
    controls.minDistance = 1.1
    controls.maxDistance = 5
    let moved = false
    controls.addEventListener('change', () => {
      moved = true
      invalidate()
    })
    controls.addEventListener('end', () => {
      if (!moved) return
      moved = false
      const thumb = document.createElement('canvas')
      thumb.width = 176
      thumb.height = 128
      const ctx = thumb.getContext('2d')
      if (!ctx) return
      gl.render(scene, camera)
      const el = gl.domElement,
        width = (el.height * thumb.width) / thumb.height
      ctx.fillStyle = '#f1eff5'
      ctx.fillRect(0, 0, thumb.width, thumb.height)
      ctx.drawImage(el, (el.width - width) / 2, 0, width, el.height, 0, 0, thumb.width, thumb.height)
      tested(thumb.toDataURL('image/jpeg', 0.8))
    })
    gl.domElement.dataset.controlsReady = 'true'
    return () => {
      delete gl.domElement.dataset.controlsReady
      controls.dispose()
    }
  }, [camera, gl, scene, invalidate, tested])
  return (
    <>
      <hemisphereLight intensity={2} groundColor="#e0d7cd" />
      <directionalLight position={[3, 5, 4]} intensity={2} />
      <group scale={1 / model.size.length()}>
        <primitive object={model.scene} />
      </group>
    </>
  )
}

export default function ImportModel({ close, place, initial }: { initial?: Product; close: () => void; place: (p: Product) => void }) {
  const [model, setModel] = useState<Model>()
  const [name, setName] = useState('')
  const [scale, setScale] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [thumbnail, ready] = useState('')
  const tested = !!thumbnail
  const library = useLibrary()
  const cloud = useStore(s => s.cloud)
  const local = library.models.filter(p => !library.published.has(p.id))
  useEffect(
    () => () => {
      model?.scene.traverse(o => {
        if ('isMesh' in o && o.isMesh) {
          const mesh = o as import('three').Mesh
          mesh.geometry.dispose()
          for (const m of [mesh.material].flat()) {
            for (const v of Object.values(m)) if (v?.isTexture) v.dispose()
            m.dispose()
          }
        }
      })
    },
    [model],
  )
  async function load(source: File | Product) {
    setBusy(true)
    setError('')
    ready('')
    setModel(undefined)
    try {
      const saved = 'id' in source ? source : undefined
      if (source instanceof File && source.size > maxBytes) throw new Error('Fișierul depășește 8 MB.')
      const file = source instanceof File ? await source.arrayBuffer() : await modelBytes(source.id)
      const result = await inspectModel(file)
      setScale(saved ? saved.w / (1000 * result.size.x) : 1)
      setName(source.name.replace(/\.glb$/i, '').slice(0, 60))
      setModel({ ...result, file, id: saved?.id ?? 'custom-' + uid(), saved })
    } catch (e) {
      setError(
        e instanceof Error && /^(Alege|Model|Extensie|Fișierul)/.test(e.message)
          ? e.message
          : 'Modelul nu poate fi încărcat. Exportă un GLB static cu texturi incluse.',
      )
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (initial) void load(initial)
  }, [initial])
  const mm = (n: number) => Math.round(n * scale * 1000)
  const p =
    model &&
    (model.saved
      ? { ...model.saved, name: name.trim() }
      : customProduct(model.id, name.trim(), mm(model.size.x), mm(model.size.z), mm(model.size.y)))
  const fits = p && p.w >= 10 && p.d >= 10 && p.h >= 1 && p.w <= 8000 && p.d <= 8000 && p.h <= 5000
  async function save(shared: boolean) {
    if (!model || !p || !fits || (!tested && (shared || !model.saved)) || busy || !p.name) return
    setBusy(true)
    setError('')
    try {
      const product = { ...p, thumbnail: thumbnail || p.thumbnail }
      if (shared) await publishModel(product, model.file)
      else await saveModel(product, model.file)
      close()
      if (shared) toast('Obiect publicat în catalogul comun.')
      else if (model.saved) toast('Modificările au fost salvate pe dispozitiv.')
      else if (!cloud) place(p)
      else toast('Salvat local. Deschide un proiect de pe dispozitiv pentru testare.')
    } catch {
      setError(shared ? 'Publicarea a eșuat. Verifică drepturile și conexiunea.' : 'Nu există suficient spațiu în browser.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open title={initial?'Gestionează modelul 3D':'Importă obiect 3D'} onClose={() => !busy && close()}>
      <div className={s.body}>
        {!initial && (
          <label>
            GLB 2.0 · maximum 8 MB
            <input
              type="file"
              accept=".glb,model/gltf-binary"
              disabled={busy}
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) void load(file)
                e.target.value = ''
              }}
            />
          </label>
        )}
        {!initial && !model && local.length > 0 && (
          <>
            <b>Salvate pe dispozitiv</b>
            {local.map(p => (
              <div key={p.id} className={s.localRow}>
                <Btn disabled={busy} onClick={() => void load(p)}>
                  {p.name}
                </Btn>
                <RemoveModel product={p} />
              </div>
            ))}
          </>
        )}
        {busy && <p role="status">Se procesează…</p>}
        {model && p && (
          <>
            <div className={s.stage}>
              <Canvas
                frameloop="demand"
                dpr={[1, 1.5]}
                camera={{ position: [1, 0.65, 1.45], fov: 36 }}
                fallback={<p>Previzualizarea necesită WebGL.</p>}
              >
                <Turntable model={model} tested={ready} />
              </Canvas>
            </div>
            <p>{tested ? 'Model verificat în 3D' : 'Trage pe model pentru a-l verifica din mai multe unghiuri.'}</p>
            <label>
              Nume
              <input value={name} disabled={busy} maxLength={60} onChange={e => setName(e.target.value)} />
            </label>
            {!model.saved && (
              <label>
                Scară (%)
                <input
                  type="number"
                  step="any"
                  min="0.001"
                  value={scale * 100 || ''}
                  onChange={e => setScale(Number(e.target.value) / 100)}
                />
              </label>
            )}
            <p>
              {p.w / 10} × {p.d / 10} × {p.h / 10} cm · lățime, adâncime, înălțime
            </p>
            {!fits && (
              <p role="alert">
                Ajustează scara. Baza trebuie să aibă între 1 și 800 cm pe fiecare latură, iar înălțimea cel mult 500 cm.
              </p>
            )}
            <Btn tone="soft" disabled={(!tested && !model.saved) || !fits || !p.name || busy} onClick={() => void save(false)}>
              {model.saved || cloud ? 'Salvează pe dispozitiv' : 'Salvează local și adaugă'}
            </Btn>
            {library.publish ? (
              <>
                <p>
                  Publicarea adaugă fișierul în catalogul tuturor conturilor. Publică doar modele pe care ai dreptul să le distribui.
                </p>
                <Btn tone="primary" disabled={!tested || !fits || !p.name || busy} onClick={() => void save(true)}>
                  Publică pentru toți
                </Btn>
              </>
            ) : (
              <p>Publicarea necesită un cont de creator și acces la biblioteca comună.</p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </Dialog>
  )
}
