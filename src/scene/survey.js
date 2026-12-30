import * as T from 'three'
import { route } from './route.js'
import { publish, commands } from '../ui/state'

export function survey({
  scene,
  stage,
  camera,
  position,
  move,
  valid,
  exclude,
  prepare,
  refresh,
}) {
  const $ = (id) => document.getElementById(id)
  let a,
    b,
    preview,
    measuring = false,
    walking = false,
    path = [],
    timer,
    pending,
    frame
  const ray = new T.Raycaster(),
    cursor = new T.Vector2()
  const line = $('surveyLine'),
    dots = line.querySelectorAll('circle'),
    segments = line.querySelectorAll('line')
  const status = $('walkStatus'),
    target = $('walkTarget'),
    result = $('distance')
  const blocked = new Set(exclude)
  let w, h
  function hit(e) {
    const rect = stage.getBoundingClientRect()
    cursor.set(
      (2 * (e.clientX - rect.left)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top)) / rect.height,
    )
    ray.setFromCamera(cursor, camera())
    const meshes = []
    scene.traverseVisible((o) => {
      if (o.isMesh && !blocked.has(o) && o.material?.depthWrite !== false)
        meshes.push(o)
    })
    return ray.intersectObjects(meshes, false)[0]?.point
  }
  function message(text) {
    clearTimeout(timer)
    status.hidden = !text
    status.textContent = text
    if (text) timer = setTimeout(() => (status.hidden = true), 2300)
  }
  function project(p) {
    const v = p.clone().project(camera())
    return v.z >= -1 && v.z <= 1
      ? [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2]
      : null
  }
  function render() {
    if (!measuring && !path.length) return
    w = stage.clientWidth
    h = stage.clientHeight
    const destination = path.at(-1)
    if (destination) {
      const p = project(new T.Vector3(destination.x, 0.02, destination.z))
      target.hidden = !p
      if (p) {
        target.style.left = p[0] + 'px'
        target.style.top = p[1] + 'px'
      }
    }
    if (!measuring) return
    const end = b || preview
    const first = a && project(a),
      last = end && project(end)
    line.style.display = first ? 'block' : 'none'
    if (!first) return
    const [x, y] = first,
      [u, v] = last || first
    for (const s of segments) {
      for (const [k, value] of Object.entries({ x1: x, y1: y, x2: u, y2: v }))
        s.setAttribute(k, value)
    }
    dots.forEach((dot, i) => {
      dot.setAttribute('cx', i ? u : x)
      dot.setAttribute('cy', i ? v : y)
    })
  }
  const cm = (d) =>
    (d * 100).toLocaleString('ro-RO', { maximumFractionDigits: 1 }) + ' cm'
  function readout() {
    const p = b || preview
    result.replaceChildren()
    if (!a || !p)
      result.textContent = a ? 'Alege al doilea punct' : 'Alege primul punct'
    else {
      const detail = document.createElement('small')
      detail.textContent =
        'Plan ' +
        cm(Math.hypot(a.x - p.x, a.z - p.z)) +
        ' · ΔH ' +
        cm(Math.abs(a.y - p.y))
      result.append(cm(a.distanceTo(p)), detail)
    }
    render()
  }
  function clear() {
    cancelAnimationFrame(frame)
    frame = null
    a = b = preview = null
    line.style.display = 'none'
    readout()
  }
  function stop() {
    path = []
    target.hidden = true
    message('')
  }
  function reset() {
    stop()
    measuring = false
    clear()
    publish({ measuring })
    $('app').classList.remove('measuring')
    refresh()
  }
  commands.ruler = () => {
    if (measuring) return reset()
    prepare()
    stop()
    measuring = true
    publish({ measuring })
    $('app').classList.add('measuring')
    clear()
    refresh()
  }
  commands.clearRuler = clear
  commands.walkToggle = () => {
    reset()
    prepare()
    walking = !walking
    publish({ clickWalk: walking })
    $('app').classList.toggle('clickWalk', walking)
    if (walking) message('Alege un loc liber pe podea')
  }
  function tap(e) {
    const point = hit(e)
    if (measuring) {
      if (!point) {
        message('Alege un punct pe o suprafață')
        return
      }
      if (!a || b) {
        clear()
        a = point
      } else b = point
      readout()
      return
    }
    stop()
    if (!point || point.y > 0.055 || point.y < 0)
      return message('Alege un loc liber pe podea')
    path = route(position(), point, valid)
    if (!path.length)
      return message('Loc inaccesibil. Alege un punct liber mai aproape.')
    render()
  }
  function hover(e) {
    if (!a || b || !measuring) return
    pending = e
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = null
      if (!a || b || !measuring) return
      preview = hit(pending)
      readout()
    })
  }
  function step(dt) {
    if (!path.length) return
    const p = position(),
      n = path[0],
      distance = Math.hypot(n.x - p.x, n.z - p.z)
    const t = distance ? Math.min((dt * 2.15) / distance, 1) : 1
    const x = p.x + (n.x - p.x) * t,
      z = p.z + (n.z - p.z) * t
    if (!valid(x, z)) return stop()
    move(x, z)
    if (t === 1) path.shift()
    if (!path.length) stop()
  }
  return {
    get measuring() {
      return measuring
    },
    get walking() {
      return walking
    },
    get moving() {
      return !!path.length
    },
    get placing() {
      return !!a && !b
    },
    render,
    step,
    tap,
    hover,
    reset,
    stop,
  }
}
