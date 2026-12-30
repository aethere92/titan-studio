import * as T from 'three'
export function finishes() {
  const texture = (url, color = true) => {
    const t = new T.TextureLoader().load(url, () =>
      window.dispatchEvent(new Event('finishload')),
    )
    if (color) t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
    t.wrapS = t.wrapT = T.RepeatWrapping
    return t
  }
  const blond = texture('PALE_OAK'),
    honey = texture('HONEY_OAK'),
    normal = texture('OAK_NORMAL', false),
    plaster = texture('PLASTER'),
    stone = texture('LIMESTONE')
  const quartz = new T.DataTexture(new Uint8Array(512 * 512 * 4), 512, 512)
  for (let i = 0; i < quartz.image.data.length; i += 4) {
    let a = 181 + Math.random() * 22 - (Math.random() > 0.96 ? 37 : 0)
    quartz.image.data.set([a, a - 6, a - 19, 255], i)
  }
  quartz.wrapS = quartz.wrapT = T.RepeatWrapping
  quartz.minFilter = T.LinearMipMapLinearFilter
  quartz.magFilter = T.LinearFilter
  quartz.generateMipmaps = true
  quartz.needsUpdate = true
  const oak = new T.MeshStandardMaterial({
    map: blond,
    normalMap: normal,
    normalScale: new T.Vector2(0.29, 0.29),
    roughness: 0.43,
  })
  // Use a single world-space texture across worktop sections and their rounded edges.
  oak.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 vec2 st=vec2(p.x+p.y,p.z+.05*p.y)/1.34;
 vMapUv=st;vNormalMapUv=st;`,
    )
  }
  const wall = new T.MeshStandardMaterial({
    map: plaster,
    bumpMap: plaster,
    bumpScale: 0.0005,
    roughness: 0.96,
    color: 0xfff4e3,
  })
  wall.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.rgb *= (vec3(.69,.65,.59)+texture2D(map,vMapUv).rgb*.26);',
    )
  }
  plaster.repeat.set(1.7, 1.35)
  const floor = new T.MeshStandardMaterial({
    map: stone,
    bumpMap: stone,
    bumpScale: 0.001,
    roughness: 0.6,
  })
  stone.repeat.set(1.23, 1.64)
  const brass = new T.MeshStandardMaterial({
    color: 0xcfa26e,
    metalness: 0.69,
    roughness: 0.33,
  })
  function setFinish(i) {
    oak.map = [blond, honey, quartz][i]
    oak.color.setRGB(
      ...[
        [2.1, 2.0, 1.73],
        [1.33, 1.22, 1.13],
        [1, 1, 1],
      ][i],
    )
    oak.normalScale.setScalar(i === 2 ? 0.045 : 0.25)
    oak.needsUpdate = true
  }
  oak.userData.wood = true
  wall.userData.plaster = true
  setFinish(0)
  return { oak, brass, wall, floor, setFinish, blond, stone }
}
