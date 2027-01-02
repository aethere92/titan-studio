import LightWorker from '../light/worker?worker&inline'
import * as T from 'three'
import type { BakeInput, BakeOutput } from '../light/bake'
import { touch } from './frame'

/** Most rooms a home can have; the size of the arrays in the shader. */
const ROOMS = 10
const vecs = () => Array.from({ length: ROOMS }, () => new T.Vector3(1e6, 1e6, 1e6))
const empty = new T.Data3DTexture(new Uint16Array(4), 1, 1, 1); empty.type = T.HalfFloatType; empty.needsUpdate = true
/** Shared by every material of the scene. `giOn`: 0 plain studio light, 1 flat light until the first result, 2 bounced light. */
export const gi = {
  giOn: { value: 0 }, giMap: { value: empty as T.Data3DTexture }, giSize: { value: new T.Vector3(1, 1, 1) }, giMin: { value: vecs() }, giMax: { value: vecs() }, giRes: { value: vecs() }, giX: { value: new Array(ROOMS).fill(0) as number[] },
  giSky: { value: new T.Color(2.2, 2.2, 2.2) }, giGround: { value: new T.Color(1.3, 1.2, 1.1) },
  /** Room whose reflections are in the environment map; walls outside the box are left alone. */
  boxOn: { value: 0 }, boxMin: { value: new T.Vector3() }, boxMax: { value: new T.Vector3() }, boxAt: { value: new T.Vector3() },
}
const head = /* glsl */ `
uniform float giOn; uniform highp sampler3D giMap; uniform vec3 giSize, giSky, giGround; uniform vec3 giMin[${ROOMS}], giMax[${ROOMS}], giRes[${ROOMS}]; uniform float giX[${ROOMS}];
uniform float boxOn; uniform vec3 boxMin, boxMax, boxAt;
vec3 giSide(vec3 at, float side){ return textureLod(giMap, vec3(at.xy, (at.z + side * giSize.z / 6.) / giSize.z), 0.).rgb; }
/** Light reaching a surface from the rest of the room. */
vec3 giLight(vec3 p, vec3 n){
  vec3 flat_ = mix(giGround, giSky, n.y * .5 + .5);
  if (giOn < 1.5) return flat_ * step(.5, giOn);
  vec3 q = p + n * .125; float near = .3; int room = -1;
  for (int i = 0; i < ${ROOMS}; i++) { vec3 o = max(giMin[i] - q, q - giMax[i]); float d = max(o.x, max(o.y, o.z)); if (d < near) { near = d; room = i; } }
  if (room < 0) return flat_;
  vec3 res = giRes[room], c = clamp((q - giMin[room]) / (giMax[room] - giMin[room]) * res, vec3(.5), res - .5);
  vec3 at = vec3((c.x + giX[room]) / giSize.x, c.y / giSize.y, c.z), w = n * n;
  return giSide(at, n.x > 0. ? 0. : 1.) * w.x + giSide(at, n.y > 0. ? 2. : 3.) * w.y + giSide(at, n.z > 0. ? 4. : 5.) * w.z;
}
`
const lum = 'vec3(.3, .59, .11)'
const reflectFrom = 'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );'
/** Teaches a standard material to use the bounced light, and reflections that fit the room. */
export function lit<M extends T.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, gi)
    s.fragmentShader = s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', T.ShaderChunk.envmap_physical_pars_fragment.replace(reflectFrom, `
        if (boxOn > .5) {
          vec3 wp = ((vec4(-vViewPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz;
          if (all(greaterThan(wp, boxMin - .2)) && all(lessThan(wp, boxMax + .2))) { vec3 k = (mix(boxMin, boxMax, step(0., reflectVec)) - wp) / reflectVec; reflectVec = normalize(wp + reflectVec * max(.05, min(k.x, min(k.y, k.z))) - boxAt); }
        }
        ${reflectFrom}`))
      .replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <lights_fragment_maps>', /* glsl */ `
        vec3 giE = giLight(((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz, transformNormalByInverseViewMatrix(geometryNormal, viewMatrix)), giKeep = irradiance + giE;
        irradiance = giKeep;
        #include <lights_fragment_maps>
        if (giOn > .5) {
          #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
            // Reflections are as bright as the light that actually reaches this place.
            float localLight = dot(giE, ${lum});
            float envLight = max(.001, dot(irradiance - giKeep, ${lum}));
            // Preserve a window highlight on polished surfaces. Rough reflections
            // pick up more of the colour of the surrounding walls and floor.
            float gain = clamp(localLight / envLight, 0., 1.6);
            vec3 tint = clamp(giE / max(.001, localLight), vec3(.55), vec3(1.55));
            radiance *= mix(sqrt(gain), gain, material.roughness) * mix(vec3(1.), tint, .32 * material.roughness);
          #endif
          irradiance = giKeep;
        }`)
  }
  m.customProgramCacheKey = () => 'gi'
  return m
}

let worker: Worker | null = null, busy = false, next: { input: BakeInput; done: (o: BakeOutput) => void } | null = null, wanted: ((o: BakeOutput) => void) | null = null
function send() {
  if (busy || !next) return
  worker ??= new LightWorker()
  const job = next; next = null; busy = true; wanted = job.done
  worker.onmessage = (e: MessageEvent<{ out: BakeOutput }>) => { busy = false; if (!next) wanted?.(e.data.out); send() }
  worker.onerror = () => { busy = false } // the flat light stays
  worker.postMessage({ id: 0, input: job.input })
}
/** Average light of each room, in the order of `house.rooms`; sets the exposure. */
export const levels: { rooms: { min: number[]; max: number[]; mean: number; tint: number[] }[] } = { rooms: [] }
/** Asks for new light. While one is worked out, only the latest request is kept. */
export function relight(input: BakeInput, after?: () => void) {
  gi.giSky.value.setRGB(...(input.sky.map((v, i) => (v + input.horizon[i]) * 1.3) as [number, number, number])); gi.giGround.value.setRGB(...(input.ground.map((v) => v * 2.4) as [number, number, number]))
  next = { input, done: (o) => {
    const [x, y, z] = o.size, half = new Uint16Array(o.data.length); for (let i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(o.data[i])
    const t = new T.Data3DTexture(half, x, y, z); t.format = T.RGBAFormat; t.type = T.HalfFloatType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true
    if (gi.giMap.value !== empty) gi.giMap.value.dispose()
    gi.giMap.value = t; gi.giSize.value.set(x, y, z)
    for (let i = 0; i < ROOMS; i++) { const g = o.regions[i]; if (g) { gi.giMin.value[i].set(...g.min); gi.giMax.value[i].set(...g.max); gi.giRes.value[i].set(...g.res); gi.giX.value[i] = g.x } else { gi.giMin.value[i].setScalar(1e6); gi.giMax.value[i].setScalar(1e6) } }
    levels.rooms = o.regions; gi.giOn.value = 2; touch(); after?.()
  } }
  send()
}
