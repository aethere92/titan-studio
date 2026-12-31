import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { rectPoly, type Poly } from '../model/geometry'
import { palette } from '../model/validation'
import { useChecks } from '../state/checks'
import { touch } from './frame'

/** One draw call per colour, independent of the number of floor cells. */
export function Checks3D() {
  const { zones, strips } = useChecks()
  const layers = useMemo(() => {
    const positions = [[], [], [], [], []] as number[][]
    function face(layer: number, poly: Poly, z: number, base?: number) {
      const out = positions[layer]
      const vertex = (i: number, height: number) => out.push(poly[i].x / 1000, height / 1000, poly[i].y / 1000)
      for (let i = 1; i < poly.length - 1; i++) {
        vertex(0, z)
        vertex(i, z)
        vertex(i + 1, z)
      }
      if (base === undefined) return
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length
        vertex(i, z)
        vertex(j, z)
        vertex(i, base)
        vertex(i, base)
        vertex(j, z)
        vertex(j, base)
      }
    }
    for (const r of strips) face(r.level, rectPoly(r), 25)
    for (const z of zones) face(z.conflicts.length ? 3 : 4, z.poly, z.top, z.bottom)
    return positions.map(a => new Float32Array(a))
  }, [zones, strips])
  useEffect(() => {
    touch()
  }, [layers])
  return (
    <>
      {layers.map((a, k) =>
        a.length ? (
          <mesh key={k} raycast={() => null} renderOrder={k < 3 ? 1 : 2}>
            <bufferGeometry key={a.length}>
              <bufferAttribute attach="attributes-position" args={[a, 3]} />
            </bufferGeometry>
            <meshBasicMaterial
              side={DoubleSide}
              depthWrite={false}
              transparent
              toneMapped={false}
              opacity={k < 3 ? 0.6 : 0.28}
              color={[...palette, '#ed384b', '#5081e6'][k]}
            />
          </mesh>
        ) : null,
      )}
    </>
  )
}
