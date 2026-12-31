import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3 } from 'three'
import { itemPolys } from '../model/placement'
import { design, selectMany, useStore } from '../state/store'
import { overlay } from './rigs'

/** One-shot selection. This layer captures only the rectangle gesture,
 *  so orbit controls never receive an unmatched down/up event. */
export function Marquee() {
  const active = useStore(s => s.marquee && !s.preview && !s.incoming && !s.replacing)
  const camera = useThree(s => s.camera)
  useEffect(() => {
    const host = overlay.host
    if (!active || !host) return
    const layer = document.createElement('div'),
      rect = document.createElement('div')
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:crosshair'
    rect.style.cssText = 'position:absolute;background:rgb(105 69 202 / .16);border:2px solid var(--accent);display:none'
    layer.append(rect)
    host.append(layer)
    layer.onpointerdown = e => {
      if (e.button || !e.isPrimary) return
      layer.setPointerCapture(e.pointerId)
      const bounds = layer.getBoundingClientRect()
      const box = (m: PointerEvent) => ({
        left: Math.min(e.clientX, m.clientX) - bounds.left,
        top: Math.min(e.clientY, m.clientY) - bounds.top,
        width: Math.abs(m.clientX - e.clientX),
        height: Math.abs(m.clientY - e.clientY),
      })
      layer.onpointermove = m => {
        if (m.pointerId !== e.pointerId) return
        const { left, top, width, height } = box(m)
        Object.assign(rect.style, { display: 'block', left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' })
      }
      layer.onpointerup = m => {
        if (m.pointerId !== e.pointerId) return
        const { left, top, width, height } = box(m)
        const ids = design()
          .items.filter(
            i =>
              !i.hidden &&
              itemPolys(i)
                .flat()
                .every(p =>
                  [i.z, i.z + i.h].every(z => {
                    const v = new Vector3(p.x / 1000, z / 1000, p.y / 1000).project(camera)
                    const x = ((v.x + 1) * bounds.width) / 2,
                      y = ((1 - v.y) * bounds.height) / 2
                    return v.z < 1 && v.z >= -1 && x >= left && x <= left + width && y >= top && y <= top + height
                  }),
                ),
          )
          .map(i => i.id)
        selectMany(e.shiftKey ? [...useStore.getState().selection, ...ids] : ids)
        useStore.setState({ marquee: false })
      }
      layer.onpointercancel = () => useStore.setState({ marquee: false })
    }
    return () => layer.remove()
  }, [active, camera])
  return null
}
