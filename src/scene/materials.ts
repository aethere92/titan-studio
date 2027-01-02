import { cane, artwork, carpet } from './livingTextures'
import * as T from 'three'
import walnutUrl from '../assets/worktop-walnut.webp'
import honeyUrl from '../assets/worktop-honey.webp'
import paleUrl from '../assets/worktop-pale.webp'
import ashUrl from '../assets/ash.webp'
import oakUrl from '../assets/oak.webp'
import plasterUrl from '../assets/plaster.webp'
import screenUrl from '../assets/screen.webp'
import spinesUrl from '../assets/spines.webp'
import stoneUrl from '../assets/stone.webp'
import tideUrl from '../assets/tide.webp'
import { lit } from './gi'
import { software } from './quality'
import type { Skin } from './skins'
import { books, cloth, keyboard, prints, texture, wallTiles } from './textures'

/** Without a graphics card, plain diffuse surfaces cost half as much. */
export const surface = ({ roughness, metalness, bumpMap, bumpScale, ...o }: T.MeshStandardMaterialParameters): T.Material =>
  software ? new T.MeshLambertMaterial(o) : lit(new T.MeshStandardMaterial({ ...o, roughness, ...(metalness ? { metalness } : {}), ...(bumpMap ? { bumpMap, bumpScale } : {}) }))
const std = (o: T.MeshStandardMaterialParameters) => surface({ vertexColors: true, ...o })
const oak = texture(oakUrl, 0.75), ash = texture(ashUrl, 0.8), linen = cloth(4, 5.5, 13, 253), knit = cloth(8, 3.2, 26, 252), plaster = texture(plasterUrl, 0.7, false)
// Aligned cabinets share a single texture projection, including the four sides of a cut-out.
// Project on the GPU so moving a unit never rebuilds or duplicates its geometry.
function continuous(material:T.Material, direction: 'world' | 'along' | 'across' = 'world') {
  const compile=material.onBeforeCompile
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 wpCounter = (modelMatrix * vec4(position, 1.)).xyz;
      vec3 nCounter = abs(mat3(modelMatrix) * normal);
      ${direction === 'world' ? '' : `
        // Project the common world origin onto each unit's axes. Keep real scale in the preview.
        vec3 origin = modelMatrix[3].xyz;
        wpCounter = position + vec3(dot(origin, normalize(modelMatrix[0].xyz)), origin.y, dot(origin, normalize(modelMatrix[2].xyz)));
        nCounter = abs(normal);
      `}
      vec2 uvCounter = nCounter.y > .5 ? wpCounter.xz : (nCounter.x > .5 ? wpCounter.zy : wpCounter.xy);
      ${direction === 'across' ? 'uvCounter = uvCounter.yx;' : ''}
      #ifdef USE_MAP
        vMapUv = (mapTransform * vec3(uvCounter,1.)).xy;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv = (bumpMapTransform * vec3(uvCounter,1.)).xy;
      #endif
    `)
  }
  material.customProgramCacheKey=()=> 'counter-' + direction
  return material
}
const stone=texture(stoneUrl,1.2),marble=texture(stoneUrl,.7)
const perpendicular = new Map<T.Material, T.Material>()
function timber(source: string | T.Texture, roughness: number) {
  const map = typeof source === 'string' ? texture(source) : source
  if (map !== oak) map.repeat.set(1 / 1.6, 1 / .8)
  const make = () => std({ roughness, map, bumpMap: map, bumpScale: map === oak ? .5 : .16 })
  // The legacy oak texture has its grain along V. The new maps run along U.
  const along = continuous(make(), map === oak ? 'across' : 'along')
  perpendicular.set(along, continuous(make(), map === oak ? 'along' : 'across'))
  return along
}
export function itemMaterial(skin: Skin, grain?: string) {
  const main = materials[skin]
  return grain === 'across' ? perpendicular.get(main) ?? main : main
}
export const materials: Record<Skin, T.Material> = {
  cane: std({map:cane(),roughness:.8}),
  sheer: std({map:linen,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide}),
  vintage: std({map:carpet(true),roughness:1}),
  geo: std({map:carpet(false),roughness:1}),
  sand: std({map:artwork('sand'),roughness:1}),
  dusk: std({map:artwork('dusk'),roughness:1}),
  sage: std({map:artwork('sage'),roughness:1}),
  counterWalnut: timber(walnutUrl, .37),
  counterHoney: timber(honeyUrl, .43),
  counterPale: timber(paleUrl, .55),
  counterStone:continuous(std({roughness:.34,map:stone})),
  counterMarble:continuous(std({roughness:.2,map:marble})),
  counterWood: timber(oak, .52),
  matte: Object.assign(std({ roughness: 0.94, bumpMap: plaster, bumpScale: 0.5 }), { shadowSide: T.DoubleSide }),
  lacquer: std({ roughness: 0.42 }),
  wood: std({ color: new T.Color(0.95, 1, 1.15), roughness: 0.52, map: oak, bumpMap: oak, bumpScale: 0.5 }),
  walnut: std({ color: new T.Color(0.97, 1, 1.06), roughness: 0.5, map: ash, bumpMap: ash, bumpScale: 0.6 }),
  fabric: std({ roughness: 1, map: linen, bumpMap: linen, bumpScale: 1.4, side: T.DoubleSide }),
  knit: std({ roughness: 1, map: knit, bumpMap: knit, bumpScale: 3.5, side: T.DoubleSide }),
  leaf: std({ roughness: 0.5, side: T.DoubleSide }),
  metal: std({ roughness: 0.34, metalness: 0.85 }),
  chrome: std({ roughness: 0.12, metalness: 1 }),
  mirror: std({ roughness: 0.03, metalness: 1 }),
  ceramic: std({ roughness: 0.16, side: T.DoubleSide }),
  plastic: std({ roughness: 0.6 }),
  gloss: std({ roughness: 0.08 }),
  stone: std({ roughness: 0.34, map: stone }),
  marble: std({ roughness: 0.2, map: marble }),
  tile: std({ roughness: 0.4, map: wallTiles() }),
  glass: surface({ color: '#d5e6ea', transparent: true, opacity: 0.1, roughness: 0.04, depthWrite: false }),
  tide: std({ roughness: 0.9, map: texture(tideUrl) }),
  spines: std({ roughness: 0.5, map: texture(spinesUrl) }),
  books: std({ roughness: 0.62, map: books() }),
  prints: std({ roughness: 0.8, map: prints() }),
  keys: std({ roughness: 0.6, map: keyboard() }),
  screen: new T.MeshBasicMaterial({ map: texture(screenUrl), color: new T.Color(1.15, 1.15, 1.15) }),
  paper: std({ roughness: 1, emissive: '#ffdcae', emissiveIntensity: 0.9, side: T.DoubleSide }),
  led: new T.MeshBasicMaterial({ color: new T.Color(4.2, 3, 1.75) }),
  glow: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.6, 2.3, 1.8) }),
}
export type { Skin }
