import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Matrix4 } from 'three'

/** True when WebGL runs on the processor (no graphics acceleration): everything must be far cheaper. */
export const software = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|basic render|llvmpipe|software/i.test(name)
  } catch { return false }
})()

export const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
const STILL = 0.9e6, MOVING = 0.22e6, FLOOR = 0.1e6, TARGET = 34

/** Used without graphics acceleration: direct drawing, small while moving, one sharper picture at rest. */
export function AdaptiveResolution() {
  const { gl, invalidate } = useThree(), size = useThree((s) => s.size)
  const previous = useMemo(() => ({ view: new Matrix4(), projection: new Matrix4() }), [])
  const st = useRef({ last: 0, avg: TARGET, budget: MOVING, sharp: false, timer: 0 })
  useEffect(() => { const s = st.current; s.sharp = true; invalidate(); return () => clearTimeout(s.timer) }, [size, invalidate])
  useFrame(({ camera }) => {
    camera.updateMatrixWorld()
    const navigating = !previous.view.equals(camera.matrixWorld) || !previous.projection.equals(camera.projectionMatrix)
    previous.view.copy(camera.matrixWorld)
    previous.projection.copy(camera.projectionMatrix)
    const s = st.current, now = performance.now(), dt = now - s.last; s.last = now
    const sharp = s.sharp || !navigating
    if (dt < 150 && !sharp) {
      s.avg += (dt - s.avg) * 0.15
      if (s.avg > TARGET * 1.6) { s.budget = Math.max(FLOOR, s.budget * 0.8); s.avg = TARGET }
      else if (s.avg < TARGET * 0.8) s.budget = Math.min(MOVING, s.budget * 1.01)
    }
    const limit = Math.min(devicePixelRatio, 2), budget = sharp ? STILL : s.budget
    const ratio = Math.min(limit, Math.sqrt(budget / Math.max(1, size.width * size.height)))
    // Applied right before R3F draws, so the canvas is never shown empty.
    if (Math.abs(gl.getPixelRatio() - ratio) > 0.04) gl.setPixelRatio(ratio)
    clearTimeout(s.timer)
    s.sharp = false
    if (!sharp) s.timer = window.setTimeout(() => { s.sharp = true; invalidate() }, 160)
  })
  return null
}
