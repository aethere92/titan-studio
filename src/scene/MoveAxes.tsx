import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import type { Item } from '../model/types'
import { begin, end, translate } from '../state/store'
import { touch } from './frame'
import { overlay } from './rigs'

const directions = [new Vector3(1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0)]
const colors = ['#d13951', '#008561', '#2761d2']

/** Project world axes to screen space. Keep the hit targets finger-sized
 *  even for a tiny object at the back of a room. */
export function MoveAxes({ item }: { item: Item }) {
  const live = useRef(item)
  live.current = item
  const handles = useRef<HTMLButtonElement[]>([])
  const projected = useRef(directions.map(() => ({ x: 0, y: 0 })))
  useEffect(() => {
    const host = overlay.host
    if (!host) return
    let moving = false
    handles.current = directions.map((_, k) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.axis = 'XYZ'[k]
      button.style.setProperty('--axis', colors[k])
      button.setAttribute('aria-label', 'Mută pe axa ' + 'XYZ'[k])
      const name = document.createElement('strong')
      name.textContent = 'XYZ'[k]
      button.append(name)
      button.onpointerdown = e => {
        if (e.button || moving) return
        e.preventDefault()
        e.stopPropagation()
        const { x, y } = projected.current[k],
          len = x * x + y * y
        if (len < 1e-6) return
        moving = true
        button.setPointerCapture(e.pointerId)
        const i = live.current,
          start = [i.x, i.y, i.z][k]
        let previous = start
        begin()
        button.onpointermove = m => {
          if (m.pointerId !== e.pointerId) return
          const delta = ((m.clientX - e.clientX) * x + (m.clientY - e.clientY) * y) / len
          const step = m.altKey ? 1 : 10
          let value = start + Math.round(delta / step) * step
          if (k === 2) value = Math.min(5000, Math.max(0, value))
          const by = value - previous
          translate([item.id], k === 0 ? by : 0, k === 1 ? by : 0, k === 2 ? by : 0)
          previous = value
        }
      }
      button.onpointerup =
        button.onpointercancel =
        button.onlostpointercapture =
          e => {
            if (!moving) return
            moving = false
            button.onpointermove = null
            end(e.type === 'pointercancel')
          }
      host.append(button)
      return button
    })
    touch()
    return () => {
      if (moving) end()
      handles.current.forEach(b => b.remove())
      handles.current = []
    }
  }, [item.id])
  useFrame(({ camera, size }) => {
    const center = new Vector3(item.x / 1000, (item.z + item.h / 2) / 1000, item.y / 1000)
    const p = center.clone().project(camera)
    handles.current.forEach((b, k) => {
      const q = center.clone().addScaledVector(directions[k], 0.1).project(camera)
      const x = ((q.x - p.x) * size.width) / 200,
        y = ((p.y - q.y) * size.height) / 200
      projected.current[k] = { x, y }
      b.style.display = p.z >= 1 || Math.hypot(x, y) < 0.002 ? 'none' : ''
      const angle = Math.atan2(y, x)
      b.style.transform =
        'translate(' +
        (((p.x + 1) * size.width) / 2 + 68 * Math.cos(angle)) +
        'px,' +
        (((1 - p.y) * size.height) / 2 + 68 * Math.sin(angle)) +
        'px) translate(-50%,-50%) rotate(' +
        angle +
        'rad)'
      b.firstElementChild!.setAttribute('style', 'transform:rotate(' + -angle + 'rad)')
    })
  })
  return null
}
