import type { Item } from '../model/types'
import { newItem } from '../model/placement'
import { Canvas, useThree } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Product } from '../catalog/products'
import { itemPieces } from '../scene/geometry'
import { useModels, request } from '../scene/models'
import s from './ImportModel.module.css'

type PreviewProps = { p: Product; item?: Item; className?: string; reset?: number }
function ObjectView({ p, item, reset }: PreviewProps) {
  const { camera, gl, invalidate, size } = useThree()
  const distance = item ? Math.max(1, size.height / Math.max(1, size.width)) : 1
  useEffect(() => {
    camera.position.set(0.95, 0.68, 1.55).multiplyScalar(distance)
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enablePan = false
    controls.minDistance = 0.5
    controls.maxDistance = 5
    controls.addEventListener('change', () => invalidate())
    controls.update()
    invalidate()
    return () => controls.dispose()
  }, [camera, gl, invalidate, distance, reset])
  const source = useModels(m => (p.model ? m.ready[p.model] : undefined))
  const model = useMemo(() => source?.clone(), [source])
  useEffect(() => {
    if (p.model) request(p.model)
  }, [p])
  const pieces = useMemo(() => itemPieces(item ?? newItem(p), !!model), [p, item, model])
  const { w, d, h } = item ?? p
  useEffect(() => invalidate(), [pieces, invalidate])
  return (
    <group dispose={null} scale={1000 / Math.hypot(w, d, h)}>
      <group position-y={-h / 2000}>
        {pieces.map((q, i) => (
          <mesh key={i} geometry={q.geometry} material={q.material} />
        ))}
        {model && <primitive object={model} scale={[((p.flip ? -1 : 1) * p.w) / 1000, p.h / 1000, p.d / 1000]} />}
      </group>
    </group>
  )
}
export default function ProductPreview({ p, item, className, reset }: PreviewProps) {
  const ready = useModels(m => !p.model || !!m.ready[p.model])
  const loading = useModels(m => m.wanted > m.done)
  return (
    <>
      <div className={className ?? s.stage}>
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0.95, 0.68, 1.55], fov: 36 }}
          fallback={<p>Previzualizarea necesită WebGL.</p>}
        >
          <hemisphereLight intensity={2} groundColor="#e0d7cd" />
          <directionalLight position={[3, 5, 4]} intensity={2} />
          <ObjectView p={p} item={item} reset={reset} />
        </Canvas>
      </div>
      {!ready && <small>{loading ? 'Se încarcă modelul…' : 'Model indisponibil · volum simplificat'}</small>}
    </>
  )
}
