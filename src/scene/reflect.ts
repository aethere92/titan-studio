import * as T from 'three'
import { gi, levels } from './gi'
import { coarse } from './quality'

/**
 * Reflections of the room the visitor stands in: a small picture taken all around from its middle, when the view rests.
 * Screens, glass, lacquer and tiles show the real window instead of a studio.
 */
const SIZE = coarse ? 64 : 128
let studio: T.Texture | null = null, of = '', shot: T.WebGLRenderTarget | null = null, cube: T.CubeCamera | null = null, blur: T.PMREMGenerator | null = null
export function plainReflections(scene: T.Scene, t: T.Texture) { studio = t; of = ''; scene.environment = t; gi.boxOn.value = 0 }
export const mirrorRoom = {
  off(scene: T.Scene) { if (of) { of = ''; scene.environment = studio; gi.boxOn.value = 0 } },
  update(gl: T.WebGLRenderer, scene: T.Scene, eye: T.Vector3) {
    if (!studio || gi.giOn.value < 2) return
    const room = levels.rooms.findIndex((r) => eye.x > r.min[0] - 0.1 && eye.x < r.max[0] + 0.1 && eye.z > r.min[2] - 0.1 && eye.z < r.max[2] + 0.1 && eye.y < r.max[1])
    const key = `${room} ${gi.giMap.value.id}`; if (room < 0 || key === of) return
    const { min, max } = levels.rooms[room]; of = key
    cube ??= new T.CubeCamera(0.05, 60, new T.WebGLCubeRenderTarget(SIZE, { type: T.HalfFloatType, generateMipmaps: false })); blur ??= new T.PMREMGenerator(gl)
    cube.position.set((min[0] + max[0]) / 2, 1.45, (min[2] + max[2]) / 2)
    scene.environment = studio; gi.boxOn.value = 0
    cube.update(gl, scene)
    const next = blur.fromCubemap(cube.renderTarget.texture); shot?.dispose(); shot = next
    scene.environment = next.texture; gi.boxMin.value.fromArray(min); gi.boxMax.value.fromArray(max); gi.boxAt.value.copy(cube.position); gi.boxOn.value = 1
  },
}
