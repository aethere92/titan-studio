import { makeLink, openLink, compare, combine } from './sharing.js'
import { snapOffset } from './snap.js'
import { tab, commands, publish } from '../ui/state'
import { nearestSpace } from '../catalog/catalog.js'
import * as T from 'three'
export function setupEditor({
  onReceive,
  anchor,
  frameAdded,
  materials,
  movable,
  walls,
  items,
  settings,
  restore,
  refresh,
  scene,
  camera,
  enter,
  focus,
  orbit,
  scale,
  exit,
}) {
  const $ = (id) => document.getElementById(id),
    dialog = $('studioEdit'),
    surface = $('editStage')
  const key = 'titan.user.layouts.v1',
    groups = new Map(movable.map((p) => [p.id, p])),
    clone = (o) => JSON.parse(JSON.stringify(o))
  let chosen = false
  let saved = [],
    active = '',
    moves = {},
    undo = [],
    redo = [],
    current = 'sofa',
    drag = null,
    editing = false
  let draftName = '',
    replyTo = '',
    incoming = '',
    review = null,
    baseline = null
  const note = (message) => publish({ message })
  const selected = () => groups.get(current)
  const cm = (n) => Math.round(n * 1000) / 10
  const bounds = (rs) => {
    let x = Math.min(...rs.map((r) => r.x)),
      z = Math.min(...rs.map((r) => r.z))
    return {
      x,
      z,
      w: Math.max(...rs.map((r) => r.x + r.w)) - x,
      d: Math.max(...rs.map((r) => r.z + r.d)) - z,
    }
  }
  function capture() {
    for (const p of movable) {
      p.base = p.rects.map((r) => ({ ...r }))
      p.center = bounds(p.base)
      p.visibility = p.nodes.map((o) => p.product || o.visible)
      p.transforms = p.nodes.map((o) => {
        o.updateMatrix()
        return o.matrix.clone()
      })
    }
  }
  function place(p) {
    if (p.product) {
      if (!moves[p.id]) {
        if (!p.nodes.length) return
        p.nodes[0].visible = false
        p.rects.forEach((r, i) => Object.assign(r, p.base[i], { hidden: true }))
        return
      }
      p.build()
    }
    const [dx, dz, t, hidden = 0] = moves[p.id] || [0, 0, 0],
      { x, z, w, d } = p.center,
      X = x + w / 2,
      Z = z + d / 2
    const angle = (t * Math.PI) / 2,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const tx = X + dx / 100 - X * c - Z * s,
      tz = Z + dz / 100 + X * s - Z * c
    const m = new T.Matrix4().makeRotationY(angle).setPosition(tx, 0, tz)
    p.nodes.forEach((o, i) => {
      o.visible = !hidden && p.visibility[i]
      o.matrix.multiplyMatrices(m, p.transforms[i])
      o.matrix.decompose(o.position, o.quaternion, o.scale)
      o.matrixWorldNeedsUpdate = true
      o.userData.syncDoor?.()
    })
    p.base.forEach((r, i) => {
      const w = Math.abs(c * r.w) + Math.abs(s * r.d),
        d = Math.abs(c * r.d) + Math.abs(s * r.w)
      const x = r.x + r.w / 2,
        z = r.z + r.d / 2
      Object.assign(p.rects[i], {
        hidden: !!hidden,
        x: tx + x * c + z * s - w / 2,
        z: tz - x * s + z * c - d / 2,
        w,
        d,
      })
    })
  }
  function resetTransforms() {
    moves = {}
    for (const p of movable) if (p.base) place(p)
  }
  function apply() {
    for (const p of movable) place(p)
    refresh()
    if (!dialog.hidden) draw()
  }
  function change(p, data) {
    const prev = moves[p.id]
    if (prev?.[3]) data.push(1)
    moves[p.id] = data
    place(p)
    let snapped = []
    if (drag?.prev && $('snapEdges').checked && !drag.free) {
      const neighbors = [...walls, ...items.filter((r) => !p.rects.includes(r))]
      for (const axis of ['x', 'z']) {
        if (['x', 'z'].includes(drag.axis) && drag.axis !== axis) continue
        const delta = snapOffset(bounds(p.rects), neighbors, axis)
        if (delta !== null) {
          data[axis === 'x' ? 0 : 1] += 100 * delta
          place(p)
          snapped.push(axis === 'x' ? 'X' : 'Y')
        }
      }
    }
    $('snapHint').textContent = snapped.length
      ? 'Aliniat pe ' + snapped.join(' + ')
      : ''
    const b = bounds(p.rects)
    if (
      b.x < -0.001 ||
      b.z < -0.001 ||
      b.x + b.w > 9.281 ||
      b.z + b.d > 6.901
    ) {
      if (prev) moves[p.id] = prev
      else delete moves[p.id]
      place(p)
      return false
    }
    if (!p.product && data.every((v) => v === 0)) delete moves[p.id]
    refresh()
    draw()
    return true
  }
  const frame = () => ({ moves: clone(moves), surfaces: materials.get() })
  const snapshot = () => ({ version: 1, ...settings(), ...frame() })
  const changed = () =>
    baseline !== null && JSON.stringify(snapshot()) !== baseline
  const allowChange = () =>
    !changed() ||
    window.confirm(
      'Ai modificări nesalvate. Schimbi amenajarea și renunți la ele?',
    )
  function valid(d) {
    return (
      d &&
      d.version === 1 &&
      materials.valid(d.surfaces) &&
      Number.isInteger(d.layout) &&
      d.layout >= 0 &&
      d.layout < 5 &&
      ['three', 'door', 'lift', 'forever'].every(
        (k) => typeof d[k] === 'boolean',
      ) &&
      [60, 80].includes(d.width) &&
      [0, 1, 2].includes(d.finish) &&
      (d.japandi === undefined || typeof d.japandi === 'boolean') &&
      d.moves &&
      typeof d.moves === 'object' &&
      (!d.surfaces || typeof d.surfaces === 'object') &&
      !Array.isArray(d.moves) &&
      Object.entries(d.moves).every(
        ([id, a]) =>
          groups.has(id) &&
          Array.isArray(a) &&
          (a.length === 3 || (a.length === 4 && a[3] === 1)) &&
          a.every((v) => Number.isFinite(v) && Math.abs(v) < 1000) &&
          a[2] >= 0 &&
          a[2] < 4,
      )
    )
  }
  function load(d) {
    if (!valid(d)) throw Error('Fișier incompatibil')
    const before = snapshot()
    function install(o) {
      editing = true
      resetTransforms()
      try {
        restore(o)
        capture()
        moves = clone(o.moves)
        materials.set(o.surfaces || {})
        apply()
      } finally {
        editing = false
      }
    }
    try {
      install(d)
    } catch (error) {
      install(before)
      throw error
    }
    if (
      movable.some((p) => {
        const b = bounds(p.rects)
        return (
          b.x < -0.001 || b.z < -0.001 || b.x + b.w > 9.281 || b.z + b.d > 6.901
        )
      })
    ) {
      install(before)
      throw Error('Obiect în afara planului')
    }
  }
  let drafts = {}
  function before() {
    if (editing) return
    drafts[settings().layout] = {
      ...frame(),
      active,
      undo,
      redo,
      draftName,
      replyTo,
      incoming,
      review,
      baseline,
    }
    resetTransforms()
  }
  function after() {
    if (editing) return
    capture()
    const d = drafts[settings().layout] || {}
    moves = clone(d.moves || {})
    materials.set(d.surfaces || {})
    active = d.active || ''
    draftName = d.draftName || ''
    incoming = d.incoming || ''
    replyTo = d.replyTo || ''
    review = d.review || null
    baseline = d.baseline ?? JSON.stringify(snapshot())
    undo = d.undo || []
    redo = d.redo || []
    apply()
    options()
  }
  function history(prev) {
    if (JSON.stringify(prev) === JSON.stringify(frame())) return
    undo.push(prev)
    if (undo.length > 80) undo.shift()
    redo = []
    note('Modificări nesalvate')
    draw()
  }
  function update(dx = 0, dz = 0, r = 0) {
    const prev = frame(),
      a = moves[current] || [0, 0, 0]
    if (!change(selected(), [a[0] + dx, a[1] + dz, (a[2] + r + 4) % 4]))
      note('Mutarea depășește planul.')
    history(prev)
  }
  function overlap(a, b) {
    return (
      Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.002 &&
      Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z) > 0.002
    )
  }
  // Optional fourth component in a saved move marks a hidden group.
  const isHidden = (id) => moves[id]?.[3] === 1
  function visibility(ids, hide) {
    const prev = frame()
    for (const id of ids) {
      const data = (moves[id] || [0, 0, 0]).slice(0, 3)
      if (hide) data.push(1)
      if (groups.get(id).product || data.some(Boolean)) moves[id] = data
      else delete moves[id]
      place(groups.get(id))
    }
    history(prev)
    surface.focus({ preventScroll: true })
  }
  $('hidePiece').onclick = () => {
    chosen = true
    visibility([current], !isHidden(current))
  }
  $('showAllPieces').onclick = () =>
    visibility(
      movable.filter((p) => isHidden(p.id)).map((p) => p.id),
      false,
    )
  commands.hide = (id) => visibility([id], true)
  commands.reveal = (id) => {
    current = id
    chosen = true
    visibility([id], false)
  }
  const exists = (p) => !p.product || !!moves[p.id]
  function draw() {
    if (!exists(selected())) {
      current = 'sofa'
      chosen = false
    }
    const s = settings()
    const match = saved.find((entry) => entry.id === active)
    if (match)
      $('userPlan').textContent =
        match.name +
        (JSON.stringify(match.data) !== JSON.stringify(snapshot()) ? ' *' : '')
    publish({ dirty: changed() })
    const danger = new Set()
    for (const p of movable)
      if (
        exists(p) &&
        !p.soft &&
        !isHidden(p.id) &&
        p.rects.some(
          (r) =>
            walls.some((w) => overlap(w, r)) ||
            items.some(
              (o) => !o.hidden && !p.rects.includes(o) && overlap(o, r),
            ),
        )
      )
        danger.add(p.id)
    if (!dialog.hidden) {
      const box = outline.box.makeEmpty()
      for (const root of selected().nodes) {
        root.updateWorldMatrix(true, true)
        root.traverseVisible((o) => {
          if (!o.isMesh) return
          if (o.isInstancedMesh) {
            if (!o.boundingBox) o.computeBoundingBox()
            box.union(temp.copy(o.boundingBox).applyMatrix4(o.matrixWorld))
            return
          }
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
          box.union(
            temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld),
          )
        })
      }
      outline.visible = chosen && !box.isEmpty()
      outline.material.color.set(danger.has(current) ? 0xdf4327 : 0x007864)
      refresh()
    }
    const b = bounds(selected().rects)
    const dimensions =
      cm(b.w) +
      ' × ' +
      cm(b.d) +
      ' cm · ' +
      Math.round(90 * (moves[current]?.[2] || 0)) +
      '°'
    $('angleInput').value = Math.round((moves[current]?.[2] || 0) * 90)
    $('posX').value = cm(b.x)
    $('posY').value = cm(b.z)
    publish({
      current,
      chosen,
      nearby: movable
        .filter(
          (p) =>
            exists(p) &&
            ($('editRegion').value === 'all' ||
              regionOf(p) === $('editRegion').value),
        )
        .map((p) => ({ id: p.id, name: p.name })),
      pieces: movable.filter(exists),
      hidden: movable.filter((p) => isHidden(p.id)),
      custom: !!selected().product,
      undo: !!undo.length,
      redo: !!redo.length,
      dimensions,
      collisions: danger.has(current)
        ? movable.filter(
            (p) =>
              p.id !== current &&
              danger.has(p.id) &&
              p.rects.some((r) => selected().rects.some((a) => overlap(a, r))),
          )
        : [],
      conflict: danger.size
        ? 'Suprapuneri · ' +
          [...danger].map((k) => groups.get(k).name).join(', ')
        : '',
    })
  }
  const outline = new T.Box3Helper(new T.Box3()),
    temp = new T.Box3()
  outline.material.depthTest = false
  outline.material.transparent = true
  outline.renderOrder = 999
  outline.frustumCulled = false
  const ray = new T.Raycaster(),
    plane = new T.Plane(),
    uv = new T.Vector2(),
    point = new T.Vector3()
  function aim(e) {
    const b = (surface.hidden ? $('stage') : surface).getBoundingClientRect()
    uv.set(
      ((e.clientX - b.left) * 2) / b.width - 1,
      1 - ((e.clientY - b.top) * 2) / b.height,
    )
    ray.setFromCamera(uv, camera())
  }
  function pick(e) {
    aim(e)
    const owners = new Map()
    for (const p of movable.filter(exists))
      for (const root of p.nodes) {
        let visible = true
        for (let o = root; o; o = o.parent) if (!o.visible) visible = false
        if (visible)
          root.traverseVisible((o) => {
            if (o.isMesh) owners.set(o, p)
          })
      }
    const hit = ray.intersectObjects([...owners.keys()], false)[0]
    if (hit) {
      ray.far = hit.distance
      const blocked = ray.intersectObjects(
        walls.filter((w) => w.o.visible).map((w) => w.o),
        false,
      ).length
      ray.far = Infinity
      if (blocked) return
    }
    if (hit) return { piece: owners.get(hit.object), from: hit.point }
  }
  const gizmo = $('gizmo'),
    axes = { x: new T.Vector3(1, 0, 0), z: new T.Vector3(0, 0, 1) },
    vectors = {}
  function project(cam) {
    gizmo.hidden = true
    if (
      !outline.visible ||
      dialog.hidden ||
      document.querySelector('[data-pane="object"]').hidden
    )
      return
    const origin = outline.box.getCenter(new T.Vector3())
    origin.y = Math.min(origin.y, 1.08)
    const p = origin.clone().project(cam),
      w = surface.clientWidth / 2,
      h = surface.clientHeight / 2
    if (Math.abs(p.z) > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return
    gizmo.hidden = false
    gizmo.style.left = (1 + p.x) * w + 'px'
    gizmo.style.top = (1 - p.y) * h + 'px'
    for (const [k, v] of Object.entries(axes)) {
      const q = origin.clone().addScaledVector(v, 0.01).project(cam)
      const dx = (q.x - p.x) * w,
        dy = (p.y - q.y) * h,
        n = Math.hypot(dx, dy)
      vectors[k] = { dx, dy }
      const button = gizmo.querySelector('[data-axis=' + k + ']')
      button.style.transform =
        'rotate(' + Math.atan2(dy, dx) + 'rad) translateX(52px)'
    }
  }
  surface.oncontextmenu = (e) => e.preventDefault()
  surface.onwheel = (e) => {
    e.preventDefault()
    if (!drag) scale(Math.exp(-e.deltaY * 0.0012))
  }
  const touches = new Map()
  const distance = () => {
    const [a, b] = touches.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  const painting = () =>
    !document.querySelector('[data-pane="surfaces"]').hidden
  commands.surface = (id) => materials.pick(id)
  commands.finish = (value, all) => {
    const prev = frame()
    materials.apply(value, all)
    history(prev)
    refresh()
  }
  surface.onpointerdown = (e) => {
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, e)
      surface.setPointerCapture(e.pointerId)
      if (touches.size > 1) {
        finish()
        return
      }
    }
    if (drag) return
    surface.focus({ preventScroll: true })
    surface.setPointerCapture(e.pointerId)
    const handle = e.target.closest('#gizmo button')
    if (handle?.id === 'turnHandle') {
      update(0, 0, 0.5)
      return
    }
    const axis = handle?.dataset.axis
    if (axis) {
      drag = {
        axis,
        ...vectors[axis],
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        a: moves[current] || [0, 0, 0],
        prev: frame(),
      }
      return
    }
    const hit =
      !document.querySelector('[data-pane="object"]').hidden &&
      e.button === 0 &&
      !e.shiftKey &&
      pick(e)
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      paint: painting() && e.button === 0,
      pan: e.shiftKey || e.button === 1,
    }
    if (e.pointerType === 'touch' && (!chosen || hit?.piece.id !== current)) {
      drag.pending = hit?.piece.id
      return
    }
    if (hit) {
      $('editRegion').value = regionOf(hit.piece)
      chosen = true
      current = hit.piece.id
      tab('object')
      plane.normal.set(0, 1, 0)
      plane.constant = -hit.from.y
      if (camera().isPerspectiveCamera) {
        plane.constant = -Math.min(1.05, hit.from.y)
        if (
          !ray.ray.intersectPlane(plane, hit.from) ||
          Math.abs(ray.ray.direction.y) < 0.08
        ) {
          drag.axis = 'screen'
          drag.prev = frame()
          drag.a = moves[current] || [0, 0, 0]
          draw()
          return
        }
      }
      Object.assign(drag, {
        from: hit.from,
        prev: frame(),
        a: moves[current] || [0, 0, 0],
      })
      draw()
    }
    surface.style.cursor = 'grabbing'
  }
  surface.onpointermove = (e) => {
    if (touches.size === 2 && touches.has(e.pointerId)) {
      const prev = distance()
      touches.set(e.pointerId, e)
      if (prev) scale(distance() / prev)
      return
    }
    if (!drag) {
      surface.style.cursor = e.target.closest('button') ? 'pointer' : 'grab'
      return
    }
    if (drag.id !== e.pointerId) return
    if (e.pointerType === 'touch' && !drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return
      drag.moved = true
      drag.pending = null
    }
    drag.free = e.altKey
    const { a, from, x, y, pan } = drag
    if (drag.axis) {
      const { axis, dx, dy } = drag,
        mx = e.clientX - x,
        my = e.clientY - y
      if (axis === 'screen') {
        const right = new T.Vector3().setFromMatrixColumn(
          camera().matrixWorld,
          0,
        )
        change(selected(), [
          a[0] + Math.round(mx * right.x - my * right.z),
          a[1] + Math.round(mx * right.z + my * right.x),
          a[2],
        ])
      } else {
        const delta = Math.round(
          (mx * dx + my * dy) / Math.max(0.09, dx * dx + dy * dy),
        )
        change(selected(), [
          a[0] + (axis === 'x' ? delta : 0),
          a[1] + (axis === 'z' ? delta : 0),
          a[2],
        ])
      }
      return
    }
    if (!from) {
      orbit(e.clientX - x, e.clientY - y, pan, e.pointerType === 'touch')
      drag.x = e.clientX
      drag.y = e.clientY
      return
    }
    aim(e)
    if (ray.ray.intersectPlane(plane, point))
      change(selected(), [
        a[0] + Math.round((point.x - from.x) * 100),
        a[1] + Math.round((point.z - from.z) * 100),
        a[2],
      ])
  }
  function finish() {
    if (drag?.prev) history(drag.prev)
    drag = null
    $('snapHint').textContent = ''
    surface.style.cursor = 'grab'
  }
  surface.onlostpointercapture =
    surface.onpointercancel =
    surface.onpointerup =
      (e) => {
        touches.delete(e.pointerId)
        if (drag?.id === e.pointerId) {
          if (drag.pending && e.type === 'pointerup') {
            commands.select(drag.pending)
            tab('object')
          }
          if (
            drag.paint &&
            e.type === 'pointerup' &&
            Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6
          ) {
            aim(e)
            if (materials.hit(ray)) tab('surfaces')
          }
          finish()
        }
      }
  $('turnLeft').onclick = () => update(0, 0, -0.5)
  $('turnRight').onclick = () => update(0, 0, 0.5)
  $('angleInput').onchange = (e) => {
    const n = e.target.valueAsNumber
    if (Number.isFinite(n))
      update(0, 0, (((n % 360) + 360) % 360) / 90 - (moves[current]?.[2] || 0))
    draw()
  }
  $('rotatePiece').onclick = () => update(0, 0, 1)
  $('restorePiece').onclick = () => {
    const p = frame()
    change(selected(), [0, 0, 0])
    history(p)
  }
  $('resetEdit').onclick = () => {
    const p = frame()
    resetTransforms()
    materials.set({})
    apply()
    history(p)
  }
  for (let [id, list, other] of [
    ['backEdit', () => undo, () => redo],
    ['nextEdit', () => redo, () => undo],
  ])
    $(id).onclick = () => {
      if (!list().length) return
      other().push(frame())
      const state = list().pop()
      moves = state.moves
      materials.set(state.surfaces)
      apply()
      note('Modificări nesalvate')
    }
  for (let [id, c] of [
    ['posX', 'x'],
    ['posY', 'z'],
  ])
    $(id).onchange = () => {
      const v = $(id).valueAsNumber
      if (Number.isFinite(v)) {
        let delta = v - cm(bounds(selected().rects)[c])
        update(c === 'x' ? delta : 0, c === 'z' ? delta : 0)
      }
      draw()
    }
  function keydown(e) {
    const k = e.key.toLowerCase(),
      ctrl = e.ctrlKey || e.metaKey
    if (k === 'escape') {
      e.preventDefault()
      close()
      return true
    }
    if (ctrl && k === 's') {
      e.preventDefault()
      fold(false)
      tab('save')
      save(!active)
      $('saveMsg').scrollIntoView({ block: 'nearest' })
      return true
    }
    if (e.target.matches('input,select')) return false
    if (drag) return true
    if (ctrl) {
      if (k === 'z' || k === 'y') {
        e.preventDefault()
        $(k === 'y' || e.shiftKey ? 'nextEdit' : 'backEdit').click()
        return true
      }
      return false
    }
    if (document.querySelector('[data-pane="object"]').hidden) return false
    if (k === 'h' && chosen && !e.repeat) {
      $('hidePiece').click()
      return true
    }
    if (isHidden(current)) return false
    if (k === 'r' && chosen) {
      update(0, 0, 0.5)
      return true
    }
    const a = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    }[e.key]
    if (a && chosen) {
      e.preventDefault()
      update(...a.map((v) => v * (e.shiftKey ? 10 : 1)))
      return true
    }
    return false
  }
  function options() {
    publish({
      saved,
      active,
      draftName,
      received: incoming,
      review: review?.summary || null,
      dirty: changed(),
    })
    const title = saved.find((item) => item.id === active)?.name
    $('userPlan').hidden = !title
    $('userPlan').textContent = title || ''
  }
  function persist(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      saved = next
      return true
    } catch {
      note('Stocare locală indisponibilă. Folosește Export JSON.')
      return false
    }
  }
  function save(copy) {
    let name = copy
      ? $('editName').value.trim()
      : saved.find((o) => o.id === active)?.name
    if (!name) {
      note('Scrie un nume pentru configurație.')
      $('editName').focus()
      return
    }
    if (
      copy &&
      saved.some((o) => o.name.toLowerCase() === name.toLowerCase())
    ) {
      note('Nume deja folosit. Alege alt nume sau apasă Salvează.')
      return
    }
    let id = copy ? crypto.randomUUID() : active,
      entry = { name, id, data: snapshot(), replyTo }
    if (persist([entry, ...saved.filter((o) => o.id !== id)])) {
      active = id
      baseline = JSON.stringify(entry.data)
      draftName = ''
      options()
      $('editName').value = ''
      note('Salvat local · ' + name)
    }
  }
  $('saveAs').onclick = () => save(true)
  commands.save = () => save(false)
  function activate(d, id, name = '', token = '', proposal = null) {
    load(d)
    active = id
    draftName = name
    incoming = token && !id ? name : ''
    replyTo = token
    review = proposal
    baseline = JSON.stringify(snapshot())
    undo = []
    redo = []
    chosen = false
    options()
    draw()
    $('editName').value = name
  }
  commands.load = (id) => {
    const item = saved.find((o) => o.id === id)
    if (!item || !allowChange()) return
    try {
      activate(item.data, item.id, '', item.replyTo)
      note('Încărcat · ' + item.name)
    } catch {
      note('Configurația nu poate fi încărcată.')
    }
  }
  commands.preset = (layout) => {
    const next = snapshot()
    // Only the built-in living-room groups depend on this preset.
    const reset = movable.filter(
      (p) =>
        !p.product &&
        next.moves[p.id] &&
        regionOf({ rects: p.base }) === 'living',
    )
    if (
      reset.length &&
      !window.confirm(
        'Înlocuiești pozițiile personalizate din sufragerie? Celelalte camere se păstrează.',
      )
    )
      return
    for (const p of reset) delete next.moves[p.id]
    next.layout = layout
    const savedState = baseline
    activate(next, active, draftName, replyTo, review)
    baseline = savedState
    options()
    note('Sufragerie actualizată. Celelalte camere s-au păstrat.')
  }
  commands.rename = () => {
    const item = saved.find((o) => o.id === active)
    if (!item) return
    const name = window.prompt('Noul nume al amenajării', item.name)?.trim()
    if (!name) return
    if (
      name.length > 60 ||
      saved.some(
        (o) => o.id !== active && o.name.toLowerCase() === name.toLowerCase(),
      )
    )
      return note('Alege un nume unic de maximum 60 de caractere.')
    if (persist(saved.map((o) => (o.id === active ? { ...o, name } : o)))) {
      options()
      note('Nume actualizat.')
    }
  }
  commands.remove = () => {
    const item = saved.find((o) => o.id === active)
    if (
      !item ||
      !window.confirm(
        'Ștergi „' +
          item.name +
          '” din acest browser? Amenajarea rămâne deschisă până alegi alta.',
      )
    )
      return
    if (persist(saved.filter((o) => o.id !== active))) {
      active = ''
      draftName = item.name
      baseline = ''
      $('editName').value = item.name
      options()
      note('Salvarea a fost ștearsă din acest browser.')
    }
  }
  commands.share = () =>
    makeLink({
      name:
        $('editName').value.trim() ||
        saved.find((o) => o.id === active)?.name ||
        draftName ||
        'Apartament',
      active,
      data: snapshot(),
      replyTo,
    })
  commands.merge = (accepted) => {
    if (!review?.changes || !accepted.length || !allowChange()) return
    const { local, changes } = review
    try {
      activate(
        combine(local.data, changes, accepted),
        '',
        local.name.slice(0, 47) + ' · împreună',
        replyTo,
      )
      baseline = ''
      options()
      note('Am combinat variantele. Salvează rezultatul ca amenajare nouă.')
      tab('save')
    } catch {
      note('Combinația iese din plan. Încearcă mai puține modificări.')
    }
  }
  async function receive(fragment) {
    if (!fragment.startsWith('#proiect=')) return
    try {
      const v = await openLink(fragment, valid)
      if (!allowChange()) return
      let proposal = null
      if (v.parent) {
        const local = saved.find((o) => o.id === v.parent.active) || v.parent
        const changes = compare(
          v.parent.data,
          local.data,
          v.data,
          (k) => groups.get(k)?.name || k,
        )
        proposal = { local, changes, summary: { name: local.name, changes } }
      }
      const name = v.name || 'Apartament'
      activate(v.data, '', name, v.token, proposal)
      $('editName').value = saved.some((o) => o.name === name)
        ? name.slice(0, 49) + ' · copie'
        : name
      onReceive()
      note('Copie primită · ' + name)
    } catch {
      onReceive()
      note('Link invalid sau creat cu altă parolă. Cere un link nou.')
    }
  }
  $('downloadPlan').onclick = () => {
    const name =
      $('editName').value.trim() ||
      saved.find((o) => o.id === active)?.name ||
      'Apartament'
    const link = document.createElement('a')
    link.download = name + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ name, data: snapshot() }, null, 2)], {
        type: 'application/json',
      }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  $('loadPlan').onclick = () => $('readPlan').click()
  $('readPlan').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    try {
      if (f.size > 100000) throw Error()
      const v = JSON.parse(await f.text())
      if (!allowChange()) return
      activate(v.data, '', String(v.name || 'Import').slice(0, 60))
      note('Importat. Folosește Salvează ca… pentru a păstra copia.')
    } catch {
      note('Fișier JSON invalid sau incompatibil.')
    } finally {
      e.target.value = ''
    }
  }
  function regionOf(p) {
    const b = bounds(p.rects),
      x = b.x + b.w / 2,
      z = b.z + b.d / 2
    return x > 7
      ? z > 3.7
        ? 'kitchen'
        : 'hall'
      : z > 5.5
        ? 'balcony'
        : x > 3.4
          ? 'living'
          : z > 1.905
            ? 'bed'
            : 'bath'
  }
  function selectRegion(zone) {
    $('editRegion').value = zone
    if (zone !== 'all' && regionOf(selected()) !== zone)
      current =
        movable.find((p) => exists(p) && regionOf(p) === zone)?.id || current
  }
  $('editRegion').onchange = () => {
    selectRegion($('editRegion').value)
    chosen = false
    focus($('editRegion').value)
    draw()
    surface.focus()
  }
  commands.deselect = () => {
    chosen = false
    draw()
    tab('object')
  }
  commands.select = (id) => {
    $('precise').open = false
    tab('object')
    current = id
    $('editRegion').value = regionOf(selected())
    chosen = true
    draw()
    surface.focus()
  }
  commands.add = (product) => {
    const p = movable.find((o) => o.product === product && !moves[o.id])
    const spot = nearestSpace(product, anchor(), walls, items)
    if (!p || !spot) {
      publish({
        catalogNote: p
          ? 'Spațiu insuficient aici. Încearcă altă poziție sau vederea de sus.'
          : 'Maximum 8 exemplare pe model.',
      })
      return
    }
    if ($('app').classList.contains('browsing')) $('editHome').click()
    publish({ catalogNote: '' })
    const prev = frame()
    current = p.id
    chosen = true
    moves[current] = [spot.x * 100, spot.z * 100, spot.turn]
    place(p)
    $('editRegion').value = regionOf(p)
    frameAdded(spot.x + product.w / 2, product.h / 2, spot.z + product.d / 2)
    history(prev)
    tab('object')
    surface.focus()
  }
  $('deletePiece').onclick = () => {
    if (!selected().product) return
    const prev = frame()
    delete moves[current]
    place(selected())
    history(prev)
  }
  function readSaved() {
    try {
      const a = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(a))
        saved = a.filter(
          (o) =>
            o &&
            typeof o.name === 'string' &&
            typeof o.id === 'string' &&
            valid(o.data),
        )
    } catch {}
  }
  readSaved()
  window.addEventListener('storage', (e) => {
    if (e.key !== key) return
    readSaved()
    if (active && !saved.some((o) => o.id === active)) active = ''
    options()
  })
  function fold(value) {
    $('app').classList.toggle('folded', value)
    refresh()
    $('foldEdit').setAttribute('aria-expanded', String(!value))
    $('foldEdit').setAttribute(
      'aria-label',
      value ? 'Deschide panoul' : 'Restrânge panoul',
    )
  }
  $('foldEdit').onclick = () => fold(!$('app').classList.contains('folded'))
  function close() {
    touches.clear()
    finish()
    scene.remove(outline)
    dialog.hidden = surface.hidden = $('foldEdit').hidden = true
    exit()
  }
  dialog.addEventListener('change', (e) => {
    if (e.target.matches('select')) e.target.blur()
  })
  commands.tool = (name, room) => {
    if (name === 'surfaces') materials.pick(room + ' · Podea')
    tab(name)
    draw()
    if (name !== 'object') gizmo.hidden = true
  }
  $('endEdit').onclick = close
  return {
    receive,
    hitId(e) {
      return pick(e)?.piece.id
    },
    before,
    after,
    catalog() {
      fold(false)
      tab('catalog')
    },
    inspect() {
      fold(false)
      tab('object')
      $('posX').focus()
      $('posX').select()
    },
    close,
    keydown,
    project,
    get dragging() {
      return !!drag
    },
    settingsChanged: options,
    choose(id) {
      commands.load(id)
    },
    open() {
      dialog.hidden = surface.hidden = $('foldEdit').hidden = false
      chosen = false
      fold(false)
      tab('object')
      scene.add(outline)
      selectRegion(enter())
      options()
      draw()
      surface.focus()
    },
    get changed() {
      return Object.keys(moves).length > 0
    },
    map(id, x, z, heading) {
      const p = groups.get(id),
        [dx, dz, t] = moves[id] || [0, 0, 0],
        b = p.center,
        X = b.x + b.w / 2,
        Z = b.z + b.d / 2,
        a = (t * Math.PI) / 2
      return [
        X + dx / 100 + Math.cos(a) * (x - X) + Math.sin(a) * (z - Z),
        Z + dz / 100 + Math.cos(a) * (z - Z) - Math.sin(a) * (x - X),
        heading + a,
      ]
    },
  }
}
