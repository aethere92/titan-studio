import type { Lighting } from '../light/settings'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { frame } from './frame'
import { levels } from './gi'
import { mirrorRoom } from './reflect'
import { coarse } from './quality'

/**
 * Editing: one antialiased image at the full drawing-buffer resolution.
 * Only camera navigation uses the adaptive pixel budget.
 * Standing still: the same view is averaged over a few slightly shifted frames (sub-pixel, shading pattern, sun position),
 * which gives smooth edges and soft shadows. Then nothing is drawn until something changes.
 */
const FRAMES = coarse ? 10 : 18
const STILL = coarse ? 1.6e6 : 3.4e6, MOVING = coarse ? 1.1e6 : 2.1e6, LEAST = coarse ? 0.45e6 : 0.8e6
/** Where the sun stands now; frames at rest move it slightly around this place, which softens the shadows. */
export const sunAt = new T.Vector3(3.4, 9.6, 12.6)

const vertexShader = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const shading = /* glsl */ `
uniform sampler2D colorTex, depthTex; uniform mat4 inv; uniform vec2 res; uniform float phase, weight, reach, moving; uniform vec3 exposure; uniform float contrast; uniform int taps; uniform vec3 bgA, bgB; varying vec2 v;
vec3 at(vec2 p){ vec4 a = inv * vec4(p*2.-1., texture2D(depthTex, p).r*2.-1., 1.); return a.xyz/a.w; }
/** Film-like response: deep shadows, soft highlights. */
vec3 film(vec3 x){ x = max(x * exposure, vec3(0.)); x *= pow(max(.001, dot(x, vec3(.2126,.7152,.0722))) / .22, contrast); return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec4 c = texture2D(colorTex, v);
  float depth = texture2D(depthTex, v).r;
  float ao = 0.;
  if (depth < 1.) {
    vec2 px = 1. / res;
    // Neighbours on the same surface: the closer of the two on each axis, so edges stay clean.
    vec3 p = at(v), l = at(v - vec2(px.x, 0.)), r1 = at(v + vec2(px.x, 0.)), b = at(v - vec2(0., px.y)), t = at(v + vec2(0., px.y));
    vec3 n = normalize(cross(abs(l.z - p.z) < abs(r1.z - p.z) ? p - l : r1 - p, abs(b.z - p.z) < abs(t.z - p.z) ? p - b : t - p));
    // Every pixel in a 4 × 4 block looks in other directions. One shared pattern would repeat outlines as ghost copies.
    ivec2 cell = ivec2(gl_FragCoord.xy) % 4; int order = cell.x ^ cell.y;
    float spot = float(((order & 1) << 3) | ((cell.y & 1) << 2) | (order & 2) | ((cell.y & 2) >> 1)) / 16.;
    float turn = phase + spot * 6.28319, shift = fract(spot * 7. + phase * .37);
    vec2 dir = vec2(cos(turn), sin(turn));
    for (int i = 0; i < TAPS; i++) {
      if (i >= taps) break;
      float r = reach * (.012 + pow((float(i) + shift) / float(taps), 1.6));
      dir = mat2(-.737, .676, -.676, -.737) * dir;
      vec3 d = at(v + dir * r * vec2(res.y/res.x, 1.) / max(.5, -p.z)) - p;
      float l = length(d);
      ao += max(0., dot(n, d)/(l + .0001) - .08) * max(0., 1. - l * 1.75);
    }
    ao /= float(taps);
    // A gap thinner than a few pixels is hit by some pixels and missed by others: shaded, it would turn into a dotted line.
    if (moving > .5) {
      vec2 q = px * 3.; float e = p.z + .006;
      if ((at(v - vec2(q.x, 0.)).z > e && at(v + vec2(q.x, 0.)).z > e) || (at(v - vec2(0., q.y)).z > e && at(v + vec2(0., q.y)).z > e)) ao = 0.;
      ao = min(ao, .24);
    }
  }
  vec3 rgb = film(c.rgb) * (moving > .5 ? 1. : max(.3, 1. - ao * 2.65));
  vec3 bg = mix(bgA, bgB, smoothstep(.1, 1., distance(v, vec2(.5, .75))));
  gl_FragColor = vec4(rgb + bg * (1. - c.a), moving > .5 ? ao : weight);
}`
const output = /* glsl */ `
uniform sampler2D map, depthTex; uniform vec2 res, range; uniform float moving; varying vec2 v;
float far(vec2 p){ return range.x * range.y / (range.y - texture2D(depthTex, p).r * (range.y - range.x)); }
void main(){
  vec3 c = texture2D(map, v).rgb;
  if (moving > .5) {
    // Averaging one whole block removes the pattern; other surfaces are left out so edges stay clean.
    float here = far(v), sum = 0., n = .0001;
    for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
      vec2 p = v + (vec2(float(i), float(j)) - 1.5) / res; float w = max(0., 1. - abs(far(p) - here) / (.02 + here * .03));
      sum += texture2D(map, p).a * w; n += w;
    }
    c *= max(.3, 1. - sum / n * 2.65);
  }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`

/** The eye adapts to the room it is in, but not fully: a hall still feels darker than a sunny room. */
function exposure(p: T.Vector3, out: T.Vector3, walking: boolean) {
  let mean = 0, near = 1, tint = [1, 1, 1]
  for (const r of levels.rooms) { const d = Math.max(r.min[0] - p.x, p.x - r.max[0], r.min[2] - p.z, p.z - r.max[2], p.y - r.max[1]); if (d < near) { near = d; mean = r.mean; tint = r.tint } }
  const k = mean ? walking ? Math.min(7, 1.06 * Math.pow(mean, -0.59)) : 1.3 * Math.pow(mean, -0.72) : 0.62
  // Like a camera, it also takes out part of the colour of the light.
  const balance = walking ? -0.47 : -0.78
  out.set(k * tint[0] ** balance, k, k * tint[2] ** balance)
}
export function Renderer({ sun, daylight, lighting, walking }: { sun: T.DirectionalLight; daylight: number; lighting: Lighting; walking: boolean }) {
  const { gl, scene, camera, invalidate } = useThree(), size = useThree((s) => s.size)
  const r = useMemo(() => {
    const target = (samples: number) => ({ color: new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, depthTexture: new T.DepthTexture(4, 4) }), sum: new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }) })
    const plane = new T.PlaneGeometry(2, 2)
    const shade = new T.ShaderMaterial({ vertexShader, fragmentShader: shading, defines: { TAPS: coarse ? 12 : 20 }, transparent: true, depthTest: false, depthWrite: false, uniforms: {
      colorTex: { value: null }, depthTex: { value: null }, inv: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, phase: { value: 0 }, weight: { value: 1 }, reach: { value: 0.3 }, exposure: { value: new T.Vector3(1, 1, 1) }, moving: { value: 0 }, taps: { value: 12 },
      contrast: { value: 0 }, bgA: { value: new T.Color('#fbfafd') }, bgB: { value: new T.Color('#dcd8e6') },
    } })
    const show = new T.ShaderMaterial({ vertexShader, fragmentShader: output, uniforms: { map: { value: null }, depthTex: { value: null }, res: { value: new T.Vector2() }, range: { value: new T.Vector2() }, moving: { value: 0 } }, depthTest: false, depthWrite: false })
    return {
      move: target(coarse ? 2 : 4), still: target(0), shade, show, flat: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), a: new T.Mesh(plane, shade), b: new T.Mesh(plane, show),
      view: new T.Matrix4(), proj: new T.Matrix4(), seen: -1, n: 0, last: 0, at: 0, avg: 12, budget: MOVING, timer: 0, eye: new T.Vector3(), goal: new T.Vector3(),
    }
  }, [])
  useEffect(() => {
    // Programs depend on the target they draw into, so they are prepared against ours.
    frame.compile = (o) => { gl.setRenderTarget(r.move.color); const p = gl.compileAsync(o, camera, scene); gl.setRenderTarget(null); return p }
    return () => { frame.compile = async () => {}; clearTimeout(r.timer); for (const t of [r.move, r.still]) { t.color.dispose(); t.sum.dispose() } r.shade.dispose(); r.show.dispose(); r.seen = -1 }
  }, [r, gl, camera, scene])
  useEffect(() => { gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(STILL / Math.max(1, size.width * size.height)))); gl.setSize(size.width, size.height); r.seen = -1; invalidate() }, [gl, size, r, invalidate])

  useFrame(() => {
    if (size.width < 2 || size.height < 2) return
    const now = performance.now(); camera.updateMatrixWorld()
    const navigating = !r.view.equals(camera.matrixWorld) || !r.proj.equals(camera.projectionMatrix)
    const changed = r.seen !== frame.version || navigating
    exposure(camera.position, r.goal, walking); if (!r.eye.x) r.eye.copy(r.goal)
    const adapting = r.eye.distanceTo(r.goal) > 0.01 * r.goal.y; if (adapting) { r.eye.lerp(r.goal, 0.12); invalidate() }
    if (changed || adapting) {
      const gap = now - r.last; r.last = now
      if (navigating && gap < 120) {
        r.avg += (gap - r.avg) * 0.12
        if (r.avg > 21) { r.budget = Math.max(LEAST, r.budget * 0.75); r.avg = 14 } else if (r.avg < 13) r.budget = Math.min(MOVING, r.budget * 1.01)
      }
      r.seen = frame.version; r.view.copy(camera.matrixWorld); r.proj.copy(camera.projectionMatrix)
      if (r.n > 0) { sun.position.copy(sunAt); gl.shadowMap.needsUpdate = true }
      r.n = 0
      draw(r.move, navigating ? r.budget : STILL, 0)
      clearTimeout(r.timer); r.timer = window.setTimeout(() => invalidate(), 130)
    } else if (now - r.last >= 120 && r.n < FRAMES) {
      if (r.n === 0 && scene.background) mirrorRoom.update(gl, scene, camera.position)
      const k = r.n * 2.399963, d = Math.sqrt((r.n + 0.5) / FRAMES) * (1.15 - .48 * lighting.sun / 100)
      sun.position.set(sunAt.x + Math.cos(k) * d * 0.8, sunAt.y + Math.sin(k) * d * 0.6, sunAt.z); gl.shadowMap.needsUpdate = true
      draw(r.still, STILL, r.n++)
      if (r.n < FRAMES) invalidate()
    }
  }, 1)

  function draw(t: typeof r.move, budget: number, n: number) {
    const full = gl.getDrawingBufferSize(new T.Vector2()), k = Math.min(1, Math.sqrt(budget / (full.x * full.y)))
    // Sizes move in steps, so buffers are not reallocated on every frame.
    const w = Math.max(2, Math.min(full.x, Math.ceil((full.x * k) / 64) * 64)), h = Math.max(2, Math.round((w * full.y) / full.x)), still = t === r.still
    if (t.color.width !== w || t.color.height !== h) { t.color.setSize(w, h); t.sum.setSize(w, h) }
    const cam = camera as T.PerspectiveCamera, u = r.shade.uniforms
    // Limit automatic gain and white balance after sunset, even in rooms with lamps.
    const dusk = 1 - Math.min(1, daylight)
    u.contrast.value = lighting.contrast / 100
    u.exposure.value.copy(r.eye).multiplyScalar(2 ** lighting.exposure)
    u.exposure.value.x *= 2 ** (lighting.warmth / 120)
    u.exposure.value.z *= 2 ** (-lighting.warmth / 85)
    u.exposure.value.x *= 1 - 0.43 * dusk
    u.exposure.value.y *= 1 - 0.56 * dusk
    u.exposure.value.z *= 1 - 0.64 * dusk
    if (still) cam.setViewOffset(w, h, ((n * 0.7548777) % 1) - 0.5, ((n * 0.5698403) % 1) - 0.5, w, h)
    gl.setClearColor(0, 0); gl.setRenderTarget(t.color); gl.clear(); gl.render(scene, cam)
    u.colorTex.value = t.color.texture; u.depthTex.value = t.color.depthTexture; u.inv.value.copy(cam.projectionMatrixInverse); u.res.value.set(w, h)
    // The shading radius is about 30 cm in the room, whatever the lens.
    u.reach.value = 0.38 * cam.projectionMatrix.elements[5] * 0.5; u.phase.value = n * 1.41; u.weight.value = 1 / (n + 1)
    const m = r.show.uniforms; u.moving.value = m.moving.value = still ? 0 : 1; u.taps.value = coarse ? 8 : still ? 20 : 12; m.res.value.set(w, h); m.range.value.set(cam.near, cam.far); m.depthTex.value = t.color.depthTexture
    r.shade.blending = still ? T.NormalBlending : T.NoBlending
    if (still) cam.clearViewOffset()
    const auto = gl.autoClear; gl.autoClear = false
    gl.setRenderTarget(t.sum); gl.render(r.a, r.flat)
    // The first sharp frames are still noisy: they replace the picture only once they look better.
    if (!still || n >= (coarse ? 4 : 6)) { r.show.uniforms.map.value = t.sum.texture; gl.setRenderTarget(null); gl.render(r.b, r.flat) }
    gl.setRenderTarget(null); gl.autoClear = auto
  }
  return null
}
