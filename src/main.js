import { survey } from './scene/survey.js'
import { surfaces } from './scene/surfaces.js'
import { commands, publish } from './ui/state'
import './ui/App.tsx'
import { registerCatalogue } from './catalog/catalog.js'
import { setupEditor } from './editor/editor.js'
import * as T from 'three'
import {
  createIcons,
  ArrowUpRight,
  SlidersHorizontal,
  ChevronDown,
  Box,
  Cuboid,
  Scan,
  Footprints,
  Image,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Tags,
  Focus,
  LayoutGrid,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  List,
  X,
} from 'lucide'
document.querySelectorAll('button[data-i]').forEach((b) => {
  let i = document.createElement('span')
  i.dataset.i = b.dataset.i
  b.removeAttribute('data-i')
  b.prepend(i)
  b.ariaLabel = b.title || b.textContent || i.dataset.i
})
createIcons({
  icons: {
    ArrowUpRight,
    SlidersHorizontal,
    ChevronDown,
    Box,
    Cuboid,
    Scan,
    Footprints,
    Image,
    Maximize,
    Minus,
    Plus,
    RotateCcw,
    RotateCw,
    Tags,
    Focus,
    LayoutGrid,
    ArrowLeft,
    ArrowRight,
    ArrowDown,
    ArrowUp,
    ArrowLeftRight,
    List,
    X,
  },
  nameAttr: 'data-i',
})
const $ = (id) => document.getElementById(id),
  app = $('app'),
  stage = $('stage'),
  pi = Math.PI
const scene = new T.Scene(),
  ortho = new T.OrthographicCamera(-6, 6, 6, -6, 0.05, 80),
  eye = new T.PerspectiveCamera(73, 1, 0.025, 65),
  r = new T.WebGLRenderer({ antialias: true, alpha: true })
stage.append(r.domElement)
const compact = matchMedia('(pointer:coarse)').matches || innerWidth < 700
r.setPixelRatio(Math.min(compact ? 1.35 : 2, devicePixelRatio))
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFShadowMap
const sun = new T.DirectionalLight(0xffefd7, 2.1)
sun.position.set(1, 6, 12)
sun.target.position.set(4, 0, 3)
scene.add(sun, sun.target, new T.HemisphereLight(0xfffaf1, 0xd4cbbc, 1.46))
sun.castShadow = true
Object.assign(sun.shadow.camera, {
  left: -8,
  right: 8,
  top: 8,
  bottom: -8,
  near: 0.1,
  far: 25,
})
sun.shadow.mapSize.setScalar(compact ? 1024 : 2048)
sun.shadow.bias = -0.0002
sun.shadow.normalBias = 0.012
sun.shadow.radius = 4
import { architecture } from './scene/architecture.js'
let rightDoor = true
const {
  block,
  mat,
  metal,
  white,
  trim,
  H,
  walls,
  tall,
  frames,
  balconyDoor,
  bay,
  sill,
  ceiling,
  extra,
  ground,
  fill,
  sky,
} = architecture(scene, () => (dirty = true))
import { setupDecor } from './scene/decor.js'
import { interiorRender } from './scene/ambient.js'
const renderInside = interiorRender(r)
const {
  movable,
  collection,
  items,
  decor,
  high,
  livingLayout,
  lift,
  remote,
  bedroom,
  kitchen,
  ready,
} = setupDecor({
  scene,
  refresh: () => (dirty = true),
  block,
  mat,
  metal,
  white,
  trim,
})
ready.then(() => {
  document.body.dataset.ready = 'yes'
  dirty = true
})
let furnished = false,
  sense = 1
try {
  if (localStorage.getItem('titan.reverse') === 'yes') sense = -1
} catch {}
function toggleFurniture() {
  furnished = !furnished
  decor.visible = furnished
  if (overview && !furnished) set('model')
  $('ikea').textContent = furnished ? 'Ascunde mobilierul' : 'Arată mobilierul'
  $('ikea').classList.toggle('active', furnished)
  $('ikea').setAttribute('aria-pressed', String(furnished))
  document.querySelector('.brand small').textContent = furnished
    ? 'Japandi · IKEA'
    : '2 camere · Nemobilat'
  if (mode === 'walk' && !valid(px, pz)) {
    px = 7.85
    pz = 0.45
  }
  dirty = true
}
$('ikea').onclick = toggleFurniture
function updateSense() {
  $('invert').setAttribute('aria-pressed', String(sense < 0))
  $('invert').textContent =
    sense < 0 ? 'Revino la privirea normală' : 'Inversează privirea'
  $('invert').classList.toggle('active', sense < 0)
}
updateSense()
$('invert').onclick = () => {
  sense *= -1
  updateSense()
  try {
    localStorage.setItem('titan.reverse', sense < 0 ? 'yes' : 'no')
  } catch {}
}
$('extras').append(
  ...['wetBar', 'kbar', 'bedbar', 'tools', 'more'].map((id) => $(id)),
)
const mobileUI = matchMedia('(max-width:820px),(pointer:coarse)')
function closeMenu() {
  app.classList.remove('controlsOpen')
  $('openMenu').setAttribute('aria-expanded', 'false')
}
$('controls').addEventListener('click', (e) => {
  if (
    mobileUI.matches &&
    e.target.closest('button') &&
    !e.target.closest('#fieldControl,#roomProducts,#variants,#tools')
  )
    closeMenu()
})
$('more').addEventListener('toggle', () => {
  if (mobileUI.matches && $('more').open)
    $('more').scrollIntoView({ block: 'nearest' })
})
$('variants').append(...$('views').children)
$('more').addEventListener('click', (e) => {
  if (e.target.closest('button')) $('more').open = false
})
document.addEventListener('pointerdown', (e) => {
  if (!$('more').contains(e.target)) $('more').open = false
})

const rooms = [
  ['Dormitor', '11,71 m²', 1.72, 3.54, 0],
  ['Camera de zi', '18,19 m²', 5.24, 2.88, 0],
  ['Bucătărie', '≈ 6,47 m²', 8.18, 5.15, 0],
  ['Baie', '≈ 4,14 m²', 1.13, 0.97, 1.57],
  ['Hol', '', 7.82, 1.76, 0],
  ['Balcon', '≈ 9 m²', 4.24, 6.25, 1.57],
  ['Degajament', '', 2.89, 1.18, 0],
  ['Debara 1', '', 8.96, 0.89, 0],
  ['Debara 2', '', 8.96, 2.98, pi],
]
let mode = 'model',
  az = 0.31,
  el = 0.94,
  zoom = 1,
  center = new T.Vector3(4.64, 0.63, 3.38),
  px = 5.1,
  pz = 1,
  heading = 0,
  pitch = -0.12,
  labels = true,
  dirty = true,
  W,
  L,
  keys = new Set()
let wallHeight = 0
commands.height = (cm) => {
  wallHeight = cm
  publish({ wallHeight })
  navigatorTools.reset()
}
const navigatorTools = survey({
  scene,
  stage,
  exclude: [ground, sky],
  valid,
  camera: () => (mode === 'walk' ? eye : ortho),
  position: () => ({ x: px, z: pz }),
  move(x, z) {
    px = x
    pz = z
    dirty = true
  },
  prepare() {
    closeMenu()
    if (showcase) leaveWow()
    if (edit3d || app.classList.contains('browsing')) editor.close()
    keys.clear()
  },
  refresh() {
    dirty = true
  },
})
function go(n) {
  let [, , x, z, a] = rooms[n]
  if (furnished && n === 0) {
    bedView(0)
    return
  }
  if (furnished && n === 1) {
    visit(3)
    return
  }
  if (furnished && (n === 3 || n === 6)) {
    wetView(n === 3 ? 0 : 3)
    return
  }
  if (furnished && n === 4) {
    x = 7.97
    z = 2.92
    a = -2.91
  }
  if (furnished && n === 2) {
    jumpKitchen(japandi ? 5 : 0)
    return
  }
  px = x
  pz = z
  heading = a
  pitch = furnished ? (n === 3 ? -0.43 : -0.19) : -0.14
  set('walk')
}
rooms.forEach(([name, area], n) => {
  let b = document.createElement('button')
  b.innerHTML = name + '<small>' + area + '</small>'
  b.onclick = () => go(n)
  $('rooms').append(b)
  let l = document.createElement('button')
  l.className = 'label'
  l.title = 'Intră în ' + name
  l.onclick = b.onclick
  l.innerHTML = '<span>' + name + '<small>' + area + '</small></span>'
  $('labels').append(l)
})
let edit3d = false,
  priorWow
let showcase = false,
  extended = false,
  overview = false
function set(m) {
  navigatorTools.reset()
  showcase = false
  overview = false
  $('views').hidden = true
  mode = m
  if (m !== 'walk') {
    for (let id of ['pad', 'map']) $(id).style.removeProperty('display')
  }
  let walk = m === 'walk',
    plan = m === 'plan'
  publish({ mode: m })
  app.classList.toggle('walk', walk)
  $('rooms').hidden = true
  $('map').hidden = $('pad').hidden = !walk
  $('tools').hidden = walk
  $('hint').textContent = walk
    ? 'Trage pentru privire · WASD sau săgeți · Esc pentru ieșire'
    : plan
      ? 'Trage pentru deplasare · Apasă pe o cameră pentru tur'
      : 'Trage pentru rotire · Scroll pentru zoom · Apasă pe o cameră'
  if (!walk) {
    az = plan ? 0 : 0.31
    el = plan ? pi / 2 - 0.0001 : 0.94
    zoom = 1
    center.set(4.64, plan ? 0 : 0.63, 3.38)
  }
  dirty = true
}

let wardrobe = 0,
  bedAngle = 0
let wetIndex = 0
function wetView(i) {
  wetIndex = i
  ;[px, pz, heading, pitch] = [
    [2.095, 0.465, -1.01, -0.35],
    [1.97, 0.252, -0.346, -0.51],
    [1.22, 1.205, -2.015, -0.38],
    [2.99, 1.79, 3.084, -0.354],
  ][i]
  set('walk')
}
$('wetNext').onclick = () => wetView((wetIndex + 1) % 3)
$('wash').onclick = () => wetView(wetIndex === 3 ? 0 : 3)
$('wetInfo').onclick = () => $('wetPlan').showModal()
const bedroomCams = [
  [2.917, 4.995, -2.14, -0.207],
  [2.942, 2.29, -0.929, -0.225],
  [0.408, 4.999, 2.59, -0.116],
  [0.33, 2.837, 1.18, -0.116],
  [0.86, 3.93, Math.PI / 2, 0.045],
]
function bedView(i) {
  bedAngle = i
  ;[px, pz, heading, pitch] = bedroomCams[i]
  set('walk')
}
$('btv').onclick = () => bedView(4)
$('bview').onclick = () => bedView((bedAngle + 1) % bedroomCams.length)
$('bpax').onclick = () => {
  wardrobe = (wardrobe + 1) % 3
  bedroom.open(wardrobe)
  $('bpax').textContent = ['Deschide PAX', 'Cealaltă ușă', 'Închide PAX'][
    wardrobe
  ]
  if (wardrobe) bedView(2)
  dirty = true
}
$('bshop').onclick = () => $('bedshop').showModal()
let shadowKey = ''
const localLights = []
decor.updateMatrixWorld(true)
decor.traverse((o) => {
  if (o.isPointLight)
    localLights.push({ o, detail: high.getObjectById(o.id) != null })
})
for (const { o } of localLights) decor.attach(o)
function clipFrame(o, cut) {
  const { bottom, height } = (o.userData.section ??= {
    bottom: o.position.y - o.scale.y / 2,
    height: o.scale.y,
  })
  o.visible = cut === null || cut > bottom + 0.001
  o.scale.y =
    cut === null ? height : Math.max(0.001, Math.min(height, cut - bottom))
  o.position.y = bottom + o.scale.y / 2
}
function draw() {
  const inside = mode === 'walk' && px > 7.08 && pz > 3.71 && furnished
  const bed = mode === 'walk' && furnished && px < 3.4 && pz > 1.905

  $('tools').hidden = overview || mode === 'walk'
  $('hint').hidden = overview
  publish({
    overview,
    showcase,
    room:
      mode !== 'walk'
        ? overview
          ? 'Sufragerie'
          : 'Apartament'
        : px > 7.08 && pz > 3.71
          ? 'Bucătărie'
          : px < 3.4 && pz > 1.905
            ? 'Dormitor'
            : pz > 5.5 && px < 7
              ? 'Balcon'
              : px > 7
                ? 'Hol'
                : px > 3.4
                  ? 'Sufragerie'
                  : px > 2.26
                    ? 'Degajament'
                    : 'Baie',
  })
  $('showControls').hidden = !showcase
  $('padToggle').hidden = $('mapToggle').hidden =
    !mobileUI.matches || mode !== 'walk'
  $('showWoW').textContent = showcase
    ? 'Închide colecția WoW'
    : 'Vezi colecția WoW'
  $('viewDock').hidden = false
  $('livingStyle').hidden = false
  const wet = mode === 'walk' && furnished && px < 3.4 && pz <= 1.905
  app.classList.toggle('wet', wet)
  $('wetBar').hidden = !wet
  $('wash').textContent = wetIndex === 3 ? 'Baie' : 'Degajament'
  app.classList.toggle('bedroom', bed)
  $('bedbar').hidden = !bed
  $('kbar').hidden = !inside
  app.classList.toggle('kitchen', inside)
  let walk = mode === 'walk',
    plan = mode === 'plan',
    cam = walk ? eye : ortho
  if (walk) {
    const eyeY =
      layoutId === 3 && px === 4.85 && pz === 2.26
        ? 1.12
        : bed && bedAngle === 4 && px < 2.13 && pz > 3.055 && pz < 4.805
          ? 1.12
          : 1.58
    eye.position.set(px, eyeY, pz)
    eye.lookAt(
      px + Math.sin(heading),
      eyeY + Math.tan(pitch),
      pz + Math.cos(heading),
    )
    eye.fov = showcase
      ? clamp(((((extended ? 62 : 49) * L) / W) * field) / 76, 31, 115)
      : field
    eye.aspect = W / L
    eye.updateProjectionMatrix()
    mini()
  } else {
    let a = W / L,
      span = overview
        ? Math.max(4.5 / a, (5.75 * L) / Math.max(200, L - 190)) / zoom
        : Math.max(
            (plan ? 10.6 : 13.65) / a,
            ((plan ? 7.95 : 10.2) * L) /
              Math.max(180, L - (W < 640 ? 215 : 160)),
          ) / zoom
    Object.assign(ortho, {
      left: (-span * a) / 2,
      right: (span * a) / 2,
      top: span / 2,
      bottom: -span / 2,
    })
    ortho.position
      .set(
        Math.sin(az) * Math.cos(el),
        Math.sin(el),
        Math.cos(az) * Math.cos(el),
      )
      .multiplyScalar(23)
      .add(center)
    ortho.lookAt(center)
    ortho.updateProjectionMatrix()
  }

  // Keep the focus in the exposed part of the screen when the inspector opens.
  if (edit3d && !app.classList.contains('folded')) {
    const bottom = mobileUI.matches && W <= 640 && (L > 500 || W <= L)
    const panel = $('studioEdit')
    cam.setViewOffset(
      W,
      L,
      bottom ? 0 : panel.offsetWidth / 2,
      bottom ? panel.offsetHeight / 2 : 0,
      W,
      L,
    )
  } else if (cam.view?.enabled) cam.clearViewOffset()
  // Common daylight and shadow frustum for the entire apartment.
  scene.environmentIntensity = 0.32
  sun.castShadow = !plan
  sun.intensity = plan ? 1.45 : 2.1
  fill.visible = false
  ceiling.visible = extra.visible = sky.visible = walk
  sky.position.copy(eye.position)
  ground.visible = !walk
  // The cut height changes the displayed section only.
  const cut = mode === 'model' && wallHeight ? wallHeight / 100 : null
  for (const o of tall) {
    o.visible = walk || cut > 2.1
    o.scale.y = cut ? Math.max(0.001, cut - 2.1) : 0.5
    o.position.y = 2.1 + o.scale.y / 2
  }
  for (const frame of frames) {
    frame.visible = !plan
    for (const o of frame.children) clipFrame(o, cut)
  }
  for (const o of scene.children) if (o.userData.opening) clipFrame(o, cut)
  for (let o of scene.children)
    if (o.userData.jamb)
      ((o.scale.y = walk ? 2.1 : plan ? 0.12 : cut ? Math.min(cut, 2.1) : 0.76),
        (o.position.y = o.scale.y / 2))
  for (let { o, side, height } of walls) {
    let back = {
      N: Math.cos(az),
      S: -Math.cos(az),
      W: Math.sin(az),
      E: -Math.sin(az),
    }[side]
    let h = walk
      ? height
      : plan
        ? 0.14
        : Math.min(height, cut ?? (back > 0.12 ? H : side ? 0.81 : 0.91))
    o.scale.y = h
    o.position.y = h / 2
  }
  high.visible = walk
  for (const { o, detail } of localLights) o.visible = walk || !detail
  const key = [
    revision,
    extended,
    layoutId,
    three,

    mode,
    furnished,
    fridgeOpen,
    dishwasher,
    secondary,
    japandi,
    wardrobe,
    lift.position.y,
    rightDoor,
    document.body.dataset.ready,
  ].join('/')

  r.shadowMap.autoUpdate = !walk
  if (walk && key !== shadowKey) r.shadowMap.needsUpdate = true
  shadowKey = key
  if (walk && !compact && r.extensions.has('EXT_color_buffer_float'))
    renderInside(scene, cam)
  else r.render(scene, cam)
  navigatorTools.render()
  $('labels').hidden = navigatorTools.measuring || overview || walk || !labels
  if (!walk) {
    let boxes = []
    rooms.forEach(([name, area, x, z], i) => {
      let l = $('labels').children[i],
        v = new T.Vector3(x, plan ? 0 : 0.18, z).project(cam)
      let u = ((v.x + 1) * W) / 2,
        b = ((1 - v.y) * L) / 2
      l.querySelector('small').textContent =
        plan && W > 640
          ? [
              '3,40 × 3,445 m',
              '3,40 × 5,35 m',
              '2,20 × 2,94 m',
              '2,26 × 1,835 m',
              '',
              'Adâncime 1,30 m',
            ][i] || area
          : area
      l.hidden = false
      l.style.left = u + 'px'
      l.style.top = b + 'px'
      l.querySelector('small').hidden = !plan && W < 900
      let w = l.offsetWidth / 2 + 3,
        h = l.offsetHeight / 2 + 3
      l.hidden =
        (furnished && !plan && i > 2) ||
        (i > 5 && (!plan || W < 800)) ||
        u < w ||
        u > W - w ||
        b < (W < 640 ? 113 : 70) ||
        b > L - 90 ||
        boxes.some(
          ([X, Y, A, B]) => Math.abs(X - u) < A + w && Math.abs(Y - b) < B + h,
        )
      if (!l.hidden) boxes.push([u, b, w, h])
    })
  }
  if (edit3d) editor.project(cam)
  dirty = false
}
const map = $('map'),
  ctx = map.getContext('2d')
function mini() {
  ctx.setTransform(30, 0, 0, 30, 11, 14)
  ctx.clearRect(-1, -1, 12, 10)
  ctx.fillStyle = '#444e4b'
  for (let { x, z, w, d } of walls) ctx.fillRect(x, z, w, d)
  ctx.fillRect(0, 6.86, 7, 0.05)
  ctx.fillRect(0, 5.5, 0.04, 1.4)
  if (furnished) {
    ctx.fillStyle = '#b89c7e'
    for (let a of items) if (!a.hidden) ctx.fillRect(a.x, a.z, a.w, a.d)
  }
  ctx.save()
  ctx.translate(px, pz)
  ctx.rotate(-heading)
  ctx.fillStyle = '#14756240'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-0.78, 1.3)
  ctx.lineTo(0.78, 1.3)
  ctx.fill()
  ctx.fillStyle = '#086459'
  ctx.beginPath()
  ctx.arc(0, 0, 0.2, 0, 2 * pi)
  ctx.fill()
  ctx.restore()
}
function valid(x, z) {
  return (
    (!furnished ||
      !items.some(
        (a) =>
          !a.hidden &&
          x > a.x - 0.13 &&
          x < a.x + a.w + 0.13 &&
          z > a.z - 0.13 &&
          z < a.z + a.d + 0.13,
      )) &&
    x > 0.13 &&
    x < 9.15 &&
    z > 0.13 &&
    z < (x < 7 ? 6.72 : 6.52) &&
    !walls.some(
      (a) =>
        x > a.x - 0.13 &&
        x < a.x + a.w + 0.13 &&
        z > a.z - 0.13 &&
        z < a.z + a.d + 0.13,
    )
  )
}
map.onclick = (e) => {
  navigatorTools.stop()
  let x = (((e.offsetX - 10) * 300) / (map.clientWidth - 20) - 11) / 30,
    z = (((e.offsetY - 10) * 230) / (map.clientHeight - 20) - 14) / 30
  if (valid(x, z)) {
    px = x
    pz = z
    dirty = true
  }
}
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
let field = 76
function setField(value) {
  field = clamp(value, 38, 108)
  publish({ field: Math.round(field) })
  dirty = true
}
commands.fov = setField
function scale(k) {
  if (mode === 'walk') {
    setField(field / k)
    return
  }
  zoom = clamp(zoom * k, 0.55, 4)
  dirty = true
}
let points = new Map(),
  dist = () => {
    let [a, b] = points.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
let tapStart = null
function look(x, y, touch) {
  const sign = touch ? -sense : sense
  heading -= sign * x * 0.005
  pitch = clamp(pitch - sign * y * 0.005, -1.28, 1.28)
}
function rotateView(x, y, touch) {
  const sign = touch ? -sense : sense
  az += sign * x * 0.007
  el = clamp(el - sign * y * 0.006, 0.23, 1.56)
}
stage.onpointerdown = (e) => {
  tapStart =
    e.button === 0 &&
    (e.pointerType === 'touch' ||
      navigatorTools.measuring ||
      (mode === 'walk' && navigatorTools.walking)) &&
    !points.size &&
    !app.classList.contains('controlsOpen') &&
    !app.classList.contains('browsing')
      ? e
      : null
  stage.setPointerCapture(e.pointerId)
  points.set(e.pointerId, e)
  $('rooms').hidden = true
  closeMenu()
}
stage.onpointermove = (e) => {
  let p = points.get(e.pointerId)
  if (!p) return navigatorTools.hover(e)
  if (
    navigatorTools.placing &&
    points.size === 1 &&
    tapStart &&
    e.pointerType === 'touch'
  ) {
    navigatorTools.hover(e)
    return
  }
  if (tapStart && Math.hypot(e.x - tapStart.x, e.y - tapStart.y) > 8)
    tapStart = null
  let d = points.size === 2 ? dist() : 0
  points.set(e.pointerId, e)
  let x = e.x - p.x,
    y = e.y - p.y
  if (d) scale(dist() / d)
  else if (mode === 'walk') {
    look(x, y, e.pointerType === 'touch')
  } else if (mode === 'plan' || e.shiftKey || e.buttons === 2) {
    let k = (ortho.top * 2) / L
    center.x -= k * (x * Math.cos(az) + y * Math.sin(az))
    center.z -= k * (y * Math.cos(az) - x * Math.sin(az))
  } else {
    rotateView(x, y, e.pointerType === 'touch')
  }
  dirty = true
}
stage.onlostpointercapture =
  stage.onpointercancel =
  stage.onpointerup =
    (e) => {
      points.delete(e.pointerId)
      if (tapStart?.pointerId === e.pointerId) {
        const tap = tapStart
        tapStart = null
        if (
          e.type === 'pointerup' &&
          (navigatorTools.measuring ||
            (mode === 'walk' && navigatorTools.walking && !showcase))
        ) {
          navigatorTools.tap(e)
          return
        }
        if (
          furnished &&
          !showcase &&
          e.type === 'pointerup' &&
          Math.hypot(e.x - tap.x, e.y - tap.y) < 9
        ) {
          const id = editor.hitId(e)
          if (id) {
            $('editHome').click()
            commands.select(id)
          }
        }
      }
    }
stage.oncontextmenu = (e) => e.preventDefault()
stage.onwheel = (e) => {
  e.preventDefault()
  scale(Math.exp(-e.deltaY * 0.0012))
}
$('model').onclick = () => set('model')
$('plan').onclick = () => set('plan')
$('walk').onclick = () => {
  if (mode === 'walk') return
  if (furnished) return visit(3)
  go(1)
}
$('home').onclick = () => set(mode)
$('plus').onclick = () => scale(1.2)
$('minus').onclick = () => scale(1 / 1.2)
for (let id of ['left', 'right'])
  $(id).onclick = () => {
    az += ((id === 'left' ? -1 : 1) * pi) / 4
    dirty = true
  }
$('tag').onclick = () => {
  $('tag').classList.toggle('active', (labels = !labels))
  dirty = true
}
$('choose').onclick = () => {
  $('views').hidden = true
  $('rooms').hidden = !$('rooms').hidden
}
$('photo').onclick = () => $('source').showModal()
if (!document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await app.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
window.onkeydown = (e) => {
  if (document.querySelector('dialog[open]')) return
  if (
    e.key === 'Escape' &&
    (navigatorTools.measuring || navigatorTools.moving)
  ) {
    navigatorTools.reset()
    return
  }
  if (edit3d && !document.querySelector('dialog[open]') && editor.keydown(e))
    return
  if (
    e.target.matches('input,select') ||
    $('wetPlan').open ||
    $('bedshop').open ||
    $('bedplan').open ||
    $('concept').open ||
    $('kplan').open ||
    $('measurements').open ||
    $('source').open ||
    $('products').open
  )
    return
  if (e.key === 'Escape') {
    if (app.classList.contains('browsing')) return editor.close()
    if (showcase) leaveWow()
    else set('model')
    return
  }
  if (mode === 'walk') {
    if (e.key.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
  }
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => keys.clear()
Array.from($('pad').children).forEach((b, i) => {
  let code = ['ArrowLeft', 'KeyW', 'KeyS', 'ArrowRight'][i]
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys.add(code)
  }
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => keys.delete(code)
})
function resizeScene() {
  const host = app
  W = Math.max(1, host.clientWidth)
  L = Math.max(1, host.clientHeight)
  r.setSize(W, L)
  dirty = true
}
const observer = new ResizeObserver(resizeScene)
observer.observe(app)
let last = 0
function loop(now) {
  let dt = Math.min(0.04, (now - last) / 1000)
  last = now
  if (navigatorTools.moving) {
    if (
      mode !== 'walk' ||
      keys.size ||
      edit3d ||
      document.querySelector('dialog[open]')
    )
      navigatorTools.stop()
    else navigatorTools.step(dt)
  }
  if (mode === 'walk' && keys.size && !showcase && !editor.dragging) {
    let k = (a) => Number(keys.has(a))
    heading += (k('ArrowLeft') - k('ArrowRight')) * dt * 1.7
    let f = (k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown')) * dt * 1.85,
      s = (k('KeyD') - k('KeyA')) * dt * 1.85
    if ((f || s) && bedAngle === 4 && px === 0.86 && pz === 3.93) {
      px = 2.53
      pitch = -0.12
    }
    let x = px + Math.sin(heading) * f - Math.cos(heading) * s,
      z = pz + Math.cos(heading) * f + Math.sin(heading) * s
    if (valid(x, pz)) px = x
    if (valid(px, z)) pz = z
    dirty = true
  }
  if (dirty && W) draw()
  requestAnimationFrame(loop)
}

let layoutId = 0,
  three = true,
  revision = 0
function rememberView() {
  return {
    mode,
    px,
    pz,
    heading,
    pitch,
    az,
    el,
    zoom,
    center: center.clone(),
    overview,
    bedAngle,
  }
}
function returnView(v) {
  set(v.mode)
  ;({ px, pz, heading, pitch, az, el, zoom, overview, bedAngle } = v)
  center.copy(v.center)
}
function leaveWow() {
  if (showcase) returnView(priorWow)
}
function exhibit() {
  if (showcase) return leaveWow()
  keys.clear()
  priorWow = rememberView()
  if (!furnished) toggleFurniture()
  const points = [
    [5.24, 2.1, Math.PI, 0.264],
    [6.09, 2.1, Math.PI, 0.264],
    [4.83, 1.19, Math.PI / 2, 0.264],
    [5.65, 4.145, -Math.PI / 2, 0.264],
    [5.24, 2.1, Math.PI, 0.264],
  ]
  ;[px, pz, heading, pitch] = points[layoutId]
  ;[px, pz, heading] = editor.map('office', px, pz, heading)
  set('walk')
  showcase = true
}
$('showWoW').onclick = exhibit
$('normalView').onclick = leaveWow
$('forever').onclick = () => {
  extended = !extended
  collection.arrange(extended)
  $('forever').textContent = extended ? 'Fără Forever' : '+ Forever'
  $('shelfSize').textContent = extended
    ? '14 cutii · 160 × 47 cm'
    : '13 cutii · 160 × 32 cm'
  dirty = true
}
$('editionNames').textContent = collection.names.join(' · ')
function switchLayout(id) {
  if (showcase && !restoring) leaveWow()
  editor.before()
  layoutId = id
  const {
    desk,
    seat,
    towers,
    narrowBounds,
    sofaRects,
    consoleRect,
    soundBounds,
    tx,
    tz,
  } = livingLayout(id, three)
  publish({ layout: id, three })
  $('countBilly').textContent = three
    ? 'Mută BILLY îngust pe hol'
    : 'Mută BILLY în sufragerie'
  $('layoutNote').textContent = [
    'Simetric · Centrul biroului coincide cu axa camerei. Rămân patru rosturi de 5 cm.',
    'Grupat · Cărțile stau împreună în stânga. Biroul din dreapta are 5 cm până la perete și 8 cm până la bibliotecă.',
    'În L · Biroul privește spre peretele lateral, iar cărțile formează un singur front. Verifică tocul ușii din hol, aflat la 11 cm de blat.',
    'Cinema · Birou în spatele canapelei, spre peretele dormitorului. Culoar de 71,5 cm pe dreapta. Recomandat cu ușa balconului spre bucătărie. Pe stânga, biroul ocupă 39,5 cm din dreptul golului și lasă doar 40,5 cm până la peretele balconului.',
    'Insulă · TV pe peretele dormitorului. În spatele canapelei rămân 95 cm spre balcon. Ușa din hol are doar 5 cm rezervă la deschidere. Verifică mânerul.',
  ][id]
  $('airyNotes').textContent =
    'BILLY îngust între ușa degajamentului și zona de relaxare. Rămân 14 cm spre ușă și ' +
    (id === 4 ? '9 cm până la măsuța boxei.' : '15 cm până la canapea.')
  $('audioFit').textContent =
    id === 3
      ? 'Cinema · Ansamblul ocupă 240 cm. Rămân 11 cm în stânga și 89 cm în dreapta.'
      : id === 4
        ? 'Insulă · 240 cm pe peretele dormitorului. Măsuța începe la 9 cm de poziția bibliotecii înguste.'
        : 'Nu încape între toc și balcon. Chiar fără rosturi, 240 cm depășesc peretele de 235 cm. Cu 2 cm rezervați la balcon, măsuța intră 7 cm în dreptul ușii din hol.'
  $('audioWarning').hidden = id === 4 || (id === 3 && rightDoor)
  $('audioWarning').textContent =
    id === 3
      ? 'Biroul limitează accesul la balcon · vezi Cote'
      : 'Măsuța intră 7 cm în golul ușii · vezi Cote'
  $('sound0').setAttribute('fill', id < 3 ? '#ffc9a9' : '#e1ebe4')
  if (id === 3)
    $('airyNotes').textContent =
      'BILLY îngust continuă cele două biblioteci de pe peretele din dreapta, după intrarea din hol.'
  $('airyNotes').hidden = !three || id === 2
  $('fullNotes').hidden = three
  function rect(el, r) {
    for (const [k, v] of Object.entries({
      x: r.x - 3.54,
      y: r.z,
      width: r.w,
      height: r.d,
    }))
      el.setAttribute(k, 100 * v)
  }
  function label(k, r, turn = false) {
    $(k).setAttribute(
      'transform',
      'translate(' +
        (r.x + r.w / 2 - 3.54) * 100 +
        ' ' +
        (r.z + r.d / 2) * 100 +
        ') rotate(' +
        (turn ? -90 : 0) +
        ')',
    )
    $(k).setAttribute('x', 0)
    $(k).setAttribute('y', 4)
  }
  towers.forEach(({ rect: r }, i) => {
    rect($('tower' + i), r)
    label('label' + i, r, id === 3)
  })
  sofaRects.forEach((v, i) => rect($('sofa' + i), v))
  soundBounds.forEach((v, i) => rect($('sound' + i), v))
  rect($('mediaRect'), consoleRect)
  label('mediaLabel', consoleRect, id !== 3)
  label('sofaLabel', sofaRects[0], id !== 3)
  for (let el of ['coffee', 'coffeeLabel'])
    $(el).setAttribute(
      'transform',
      'translate(' + (tx - 5.09) * 100 + ' ' + (tz - 3.97) * 100 + ')',
    )
  $('passage').hidden = id >= 3
  views[0] =
    id === 3
      ? [6.208, 2.127, -0.97, -0.54]
      : id === 4
        ? [4.22, 1.81, 0.49, -0.41]
        : [5.69, 1.94, -0.559, -0.18]
  views[1] =
    id === 3
      ? [4.85, 2.26, Math.PI, -0.035]
      : id === 4
        ? [4.91, 2.54, -1.03, -0.21]
        : [4.62, 3.47, 1.26, -0.21]
  views[2] =
    id === 4
      ? [5.24, 2.09, Math.PI, -0.25]
      : id === 3
        ? [6.19, 4.145, -Math.PI / 2, -0.075]
        : id === 2
          ? [4.38, 1.57, 1.78, -0.22]
          : [5.24, 2.98, Math.PI, -0.174]
  views[3] =
    id === 3
      ? [5.85, 4.98, -2.89, -0.28]
      : id === 4
        ? [6.4, 5.08, -2.36, -0.43]
        : [5.55, 5.12, -3.11, -0.42]

  rect($('deskPlan'), desk)
  rect($('smallBilly'), narrowBounds)
  $('deskNames').setAttribute(
    'transform',
    [
      '',
      'translate(85 0)',
      'translate(340 -51) rotate(90)',
      'translate(0 584.5) rotate(-90)',
      '',
    ][id],
  )
  $('seatPlan').setAttribute('cx', (seat.x + seat.w / 2 - 3.54) * 100)
  $('seatPlan').setAttribute('cy', (seat.z + seat.d / 2) * 100)
  for (let el of ['sideUnits', 'sideNames'])
    $(el).style.display = three ? '' : 'none'
  $('sideNames').setAttribute(
    'transform',
    id === 2 ? 'translate(192 -190)' : id === 3 ? 'translate(306.5 287)' : '',
  )
  views[6] =
    id === 3 && three
      ? [5.23, 4.615, 1.42, -0.34]
      : !three
        ? [8.33, 2.65, -1.02, -0.35]
        : id === 2
          ? [4.91, 2.27, 2.83, -0.27]
          : [5.02, 2.02, -1.54, -0.345]
  editor.after()
  if (!restoring && mode === 'walk' && !valid(px, pz)) visit(3)
  dirty = true
}
commands.layout = (id) => {
  if (!furnished) toggleFurniture()
  navigatorTools.reset()
  if (showcase) leaveWow()
  commands.preset(id)
  if (mode === 'walk' && !valid(px, pz)) visit(3)
  closeMenu()
}
$('countBilly').onclick = () => {
  three = !three
  switchLayout(layoutId)
}
function showRoom() {
  set('model')
  overview = true
  az = 0
  el = 1.535
  center.set(5.24, 0.52, 2.3)
}
$('overview').onclick = () => {
  if (overview) {
    visit(3)
  } else showRoom()
}
function visit(i) {
  ;[px, pz, heading, pitch] = views[i]
  const id = ['sofa', 'media', 'office', null, 'albert', 'scope', 'small'][i]
  if (id) [px, pz, heading] = editor.map(id, px, pz, heading)
  if (editor.changed && !valid(px, pz)) {
    const x = px,
      z = pz
    search: for (let r = 0.05; r < 10; r += 0.05)
      for (let k = 0; k < 32; k++) {
        const a = x + r * Math.sin((k * Math.PI) / 16),
          b = z + r * Math.cos((k * Math.PI) / 16)
        if (valid(a, b)) {
          px = a
          pz = b
          break search
        }
      }
  }
  set('walk')
}
const views = [
  [5.69, 1.94, -0.559, -0.18],
  [4.62, 3.47, 1.26, -0.21],
  [5.24, 2.98, Math.PI, -0.174],
  [5.85, 4.98, -2.89, -0.139],
  [8.364, 1.13, -1.17, -0.47],
  [5.254, 6.195, 1.456, -0.517],
  [5.02, 2.02, -1.54, -0.345],
]
$('liftDesk').onclick = () => {
  lift.position.y = lift.position.y ? 0 : 0.39
  $('liftDesk').textContent =
    'Birou · ' + (lift.position.y ? 'Coboară la 73 cm' : 'Ridică la 112 cm')
  if (!furnished) toggleFurniture()
  if (!restoring && mode !== 'walk') visit(2)
  dirty = true
}
let fridgeOpen = false,
  dishwasher = false,
  secondary = 80,
  angleIndex = 0
const kitchenViews = [
  [7.935, 4.817, 1.068, -0.488],
  [8.204, 3.87, -0.218, -0.285],
  [8.155, 6.36, 3.08, -0.41],
  [8.474, 4.969, -1.34, -0.46],
  [8.164, 4.56, -0.54, -0.437],
  [8.39, 3.94, -0.69, -0.12],
]
function jumpKitchen(i) {
  if (dishwasher && [0, 3, 4].includes(i)) i = 1
  if (fridgeOpen && (i === 1 || i === 5)) i = 2
  angleIndex = i
  ;[px, pz, heading, pitch] = kitchenViews[i]
  set('walk')
}
$('kv').onclick = () => jumpKitchen((angleIndex + 1) % kitchenViews.length)
$('kp').onclick = () => $('kplan').showModal()
$('kw').onclick = () => {
  if (!restoring) editor.before()
  secondary = secondary === 80 ? 60 : 80
  kitchen.changeWidth(secondary)
  $('kw').textContent = 'Corpuri · 2 × ' + secondary + ' cm'
  $('krect').setAttribute('height', secondary)
  $('kfirst').setAttribute('y', 172 - secondary)
  $('kfirst').setAttribute('height', secondary)
  $('firstLabel').textContent =
    $('kwlabel').textContent =
    $('kwtext').textContent =
      secondary
  $('kremain').textContent = 122 - secondary
  if (!restoring) {
    editor.after()
    if (!valid(px, pz)) jumpKitchen(1)
  }
  dirty = true
}
$('kf').onclick = () => {
  fridgeOpen = !fridgeOpen
  kitchen.fridge(fridgeOpen)
  if (fridgeOpen && (angleIndex === 1 || angleIndex === 5 || !valid(px, pz)))
    jumpKitchen(2)
  $('kf').classList.toggle('active', fridgeOpen)
  $('kf').textContent = fridgeOpen
    ? 'Închide frigiderul'
    : 'Deschide frigiderul'
  $('lgClear').textContent = fridgeOpen ? '≈ 30' : '83,1'
  $('lgClear').setAttribute('x', fridgeOpen ? 78 : 105)
  $('lgClear').setAttribute('y', fridgeOpen ? 78 : 60)
  $('lgArc').setAttribute('visibility', fridgeOpen ? 'visible' : 'hidden')

  dirty = true
}
$('kd').onclick = () => {
  dishwasher = !dishwasher
  kitchen.open(dishwasher)
  if (dishwasher && !valid(px, pz)) jumpKitchen(2)
  $('kd').textContent = dishwasher ? 'Închide MSV' : 'Deschide MSV'
  $('kdoor').setAttribute('visibility', dishwasher ? 'visible' : 'hidden')
  $('kclear').textContent = dishwasher ? '≈ 24' : '93'

  dirty = true
}

$('measure').onclick = () =>
  $(
    (mode !== 'walk' && !overview) ||
      (mode === 'walk' && ((pz > 5.5 && px < 7) || (px > 7 && pz <= 3.71)))
      ? 'roomDimensions'
      : mode === 'walk' && px < 3.4
        ? pz <= 1.905
          ? 'wetPlan'
          : 'bedplan'
        : mode === 'walk' && px > 7.08 && pz > 3.71
          ? 'kplan'
          : 'measurements',
  ).showModal()
$('doorSide').onclick = () => {
  const dx = rightDoor ? 0.8 : -0.8
  for (const part of balconyDoor) part.position.x -= dx * 2
  for (const part of bay) part.position.x += dx
  sill.x += dx
  rightDoor = !rightDoor
  if (layoutId === 3 && !restoring) switchLayout(3)
  $('doorMark').setAttribute('d', rightDoor ? 'M202 535H282' : 'M42 535H122')
  $('doorSide').textContent = rightDoor
    ? 'Balcon · mută ușa spre dormitor'
    : 'Balcon · mută ușa spre bucătărie'
  if (mode === 'walk' && !valid(px, pz)) {
    px = rightDoor ? 5.96 : 4.36
    pz = 5.78
  }
  dirty = true
}
$('conceptButton').onclick = () => $('concept').showModal()
for (const [id, name, flag, initial] of [
  ['pad', 'Deplasare', 'noPad', true],
  ['map', 'Hartă', 'showMap', false],
]) {
  const b = document.createElement('button')
  b.id = id + 'Toggle'
  function sync() {
    const shown = app.classList.contains(flag) !== initial
    b.textContent = name + (shown ? ' · activă' : ' · oprită')
    b.setAttribute('aria-pressed', String(shown))
  }
  b.onclick = () => {
    app.classList.toggle(flag)
    sync()
    closeMenu()
  }
  sync()
  $('variants').append(b)
}
let finishIndex = 0,
  japandi = false
window.addEventListener('finishload', () => (dirty = true))
$('material').onclick = () => changeFinish((finishIndex + 1) % 3)
function changeFinish(value) {
  finishIndex = value
  kitchen.setFinish(finishIndex)
  $('material').textContent =
    'Blat · ' + ['Stejar deschis', 'Stejar miere', 'Fildeș'][finishIndex]
  dirty = true
}
function styleKitchen(on) {
  japandi = on
  kitchen.style(on)
  publish({ japandi: on })
  dirty = true
}
commands.kitchenStyle = (on) => {
  if (!furnished) toggleFurniture()
  navigatorTools.reset()
  styleKitchen(on)
  changeFinish(japandi ? 2 : 0)
  editor.settingsChanged()
  if (mode === 'walk' && !edit3d && angleIndex === 0 && on) jumpKitchen(5)
  closeMenu()
}
let restoring = false
function captureSettings() {
  return {
    layout: layoutId,
    three,
    door: rightDoor,
    lift: !!lift.position.y,
    forever: extended,
    width: secondary,
    finish: finishIndex,
    japandi,
  }
}
function restoreSettings(o) {
  restoring = true
  try {
    if (o.door !== rightDoor) $('doorSide').click()
    if (o.width !== secondary) $('kw').click()
    if (o.forever !== extended) $('forever').click()
    if (o.lift !== !!lift.position.y) $('liftDesk').click()
    if (!!o.japandi !== japandi) styleKitchen(!!o.japandi)
    changeFinish(o.finish)
    three = o.three
    switchLayout(o.layout)
  } finally {
    restoring = false
  }
}
registerCatalogue(decor, items, movable)
$('lockStudio').onclick = () => location.reload()
$('addFurniture').onclick = () => {
  navigatorTools.reset()
  if (edit3d) return editor.catalog()
  closeMenu()
  $('app').classList.add('browsing')
  $('studioEdit').hidden = false
  editor.catalog()
}
const materials = surfaces(scene, walls, tall)
const editor = setupEditor({
  onReceive() {
    if (!furnished) toggleFurniture()
    visit(3)
    $('projects').click()
  },
  materials,
  scene,
  frameAdded(x, y, z) {
    if (mode !== 'walk' || !compact) return
    heading = Math.atan2(x - px, z - pz)
    pitch = Math.atan2(y - 1.58, Math.max(0.4, Math.hypot(x - px, z - pz)))
    dirty = true
  },
  anchor() {
    if (mode === 'walk')
      return {
        px,
        pz,
        x: px + Math.sin(heading) * 1.6,
        z: pz + Math.cos(heading) * 1.6,
      }
    return { x: center.x, z: center.z }
  },
  camera: () => (mode === 'walk' ? eye : ortho),
  focus(zone) {
    if (zone === 'kitchen') go(2)
    else if (zone === 'all') set('model')
    else go({ living: 1, bed: 0, hall: 4, bath: 3, balcony: 5 }[zone])
  },
  enter() {
    navigatorTools.reset()
    edit3d = true
    closeMenu()
    app.classList.add('editing')
    $('editAction').textContent = 'Gata'
    return overview
      ? 'living'
      : mode !== 'walk'
        ? 'all'
        : pz > 5.5 && px < 7
          ? 'balcony'
          : px > 7
            ? pz > 3.7
              ? 'kitchen'
              : 'hall'
            : px > 3.4
              ? 'living'
              : pz > 1.905
                ? 'bed'
                : 'bath'
  },
  orbit(x, y, pan, touch) {
    if (mode === 'walk') {
      look(x, y, touch)
      dirty = true
      return
    }

    if (pan || mode === 'plan') {
      const k = (ortho.top * 2) / L
      center.x -= k * (x * Math.cos(az) + (y * Math.sin(az)) / Math.sin(el))
      center.z -= k * ((y * Math.cos(az)) / Math.sin(el) - x * Math.sin(az))
    } else {
      rotateView(x, y, touch)
    }
    dirty = true
  },
  scale,
  movable,
  walls,
  items,
  settings: captureSettings,
  restore: restoreSettings,
  refresh() {
    revision++
    dirty = true
  },
  exit() {
    edit3d = false
    app.classList.remove('editing', 'folded', 'browsing')
    $('editAction').textContent = 'Editează'
    keys.clear()
    dirty = true
  },
})
$('editHome').onclick = () => {
  if (edit3d) return editor.close()
  app.classList.remove('browsing')
  if (!furnished) toggleFurniture()
  keys.clear()
  $('rooms').hidden = $('views').hidden = true
  editor.open()
}
commands.perspective = (v) => {
  closeMenu()
  if (!v) return
  if (v.startsWith('saved:')) {
    navigatorTools.reset()
    if (!furnished) toggleFurniture()
    leaveWow()
    editor.choose(v.slice(6))
    if (mode === 'walk' && !valid(px, pz)) visit(3)
    return
  }
  if (v === 'apt' || v === 'plan') {
    set(v === 'apt' ? 'model' : 'plan')
    return
  }
  if (!furnished) toggleFurniture()
  if (v === 'wow') exhibit()
  else if (v === 'top') showRoom()
  else if (v === 'bed' || v === 'kit' || v === 'bath')
    go({ bed: 0, kit: 2, bath: 3 }[v])
  else if (v === 'hall' || v === 'balcony' || v === 'wash')
    go({ hall: 4, balcony: 5, wash: 6 }[v])
  else visit(Number(v))
}
switchLayout(3)
set('model')
if (location.hash !== '#gol') {
  toggleFurniture()
  visit(3)
}
loop(0)
function readSharedProject() {
  if (!location.hash.startsWith('#proiect=')) return
  const fragment = location.hash
  try {
    history.replaceState(null, '', location.pathname + location.search)
  } catch {}
  editor.receive(fragment)
}
window.addEventListener('hashchange', readSharedProject)
readSharedProject()
