import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import vistaUrl from '../assets/vista.webp'
import { touch } from './frame'

/** Soft studio reflections for metal, glass and lacquer. */
export function reflections(gl: T.WebGLRenderer) {
  const p = new T.PMREMGenerator(gl), room = new RoomEnvironment(), t = p.fromScene(room, 0.04).texture
  p.dispose(); room.dispose(); return t
}
let view: T.Texture | null = null
/** What is seen through the windows. */
export function outside() {
  if (!view) { view = new T.TextureLoader().load(vistaUrl, touch); view.mapping = T.EquirectangularReflectionMapping; view.colorSpace = T.SRGBColorSpace }
  return view
}
