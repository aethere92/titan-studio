import { newItem } from '../model/placement'
import { Canvas, useThree } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Product } from '../catalog/products'
import { itemPieces } from '../scene/geometry'
import { useModels, request } from '../scene/models'
import s from './ImportModel.module.css'

function ObjectView({ p }: { p: Product }) {
  const { camera, gl, invalidate } = useThree()
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enablePan = false
    controls.minDistance = 0.5
    controls.maxDistance = 5
    controls.addEventListener('change', () => invalidate())
    controls.update()
    invalidate()
    return () => controls.dispose()
  }, [camera, gl, invalidate])
  const source = useModels(m => (p.model ? m.ready[p.model] : undefined))
  const model = useMemo(() => source?.clone(), [source])
  useEffect(() => {
    if (p.model) request(p.model)
  }, [p])
  const pieces = useMemo(() => itemPieces(newItem(p), !!model), [p, model])
  return (
    <group dispose={null} scale={1000 / Math.hypot(p.w, p.d, p.h)}>
      <group position-y={-p.h / 2000}>
        {pieces.map((q, i) => (
          <mesh key={i} geometry={q.geometry} material={q.material} />
        ))}
        {model && <primitive object={model} scale={[((p.flip ? -1 : 1) * p.w) / 1000, p.h / 1000, p.d / 1000]} />}
      </group>
    </group>
  )
}
export default function ProductPreview({ p }: { p: Product }) {
  const ready = useModels(m => !p.model || !!m.ready[p.model])
  const loading = useModels(m => m.wanted > m.done)
  return (
    <>
      <div className={s.stage}>
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0.95, 0.68, 1.55], fov: 36 }}
          fallback={<p>Previzualizarea necesită WebGL.</p>}
        >
          <hemisphereLight intensity={2} groundColor="#e0d7cd" />
          <directionalLight position={[3, 5, 4]} intensity={2} />
          <ObjectView p={p} />
        </Canvas>
      </div>
      {!ready && <small>{loading ? 'Se încarcă modelul…' : 'Model indisponibil · volum simplificat'}</small>}
    </>
  )
}
