import { useEffect, useRef, useState } from 'react'
import { LayoutDashboard } from 'lucide-react'
import { ItemShapes, Openings } from '../plan/PlanView'
import { getHouse } from '../model/house'
import { floors } from '../model/finishes'
import type { Design } from '../model/types'
import { api, type Project } from '../cloud/api'
import { deserialize } from '../cloud/document'
import s from './Projects.module.css'

// This lightweight plan uses the same dimensions, openings and object transforms as the editor.
function FloorPlan({ design }: { design: Design }) {
  const house = getHouse(design.house)
  const { rooms, bounds: b, walls, solids } = house
  return (
    <svg className={s.plan} viewBox={`${b.x - 110} ${b.y - 110} ${b.w + 220} ${b.d + 220}`} aria-hidden="true">
      {rooms.map(r => (
        <g key={r.id}>
          <rect x={r.x} y={r.y} width={r.w} height={r.d} fill="#fff" />
          <rect
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.d}
            fill={floors.find(f => f.id === design.finishes[r.id].floor)?.color ?? '#eae2d4'}
            opacity=".54"
          />
        </g>
      ))}
      {design.items
        .filter(i => !i.hidden && i.z < 1250)
        .sort((a, b) => a.z - b.z || b.w * b.d - a.w * a.d)
        .map(i => (
          <g key={i.id} transform={`translate(${i.x} ${i.y}) rotate(${i.rot})`} stroke="#493f51" strokeWidth="14" strokeOpacity=".58">
            <ItemShapes item={i} />
          </g>
        ))}
      {[...walls, ...solids].map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.d} fill="#493f51" stroke="#493f51" strokeWidth={28} />
      ))}
      <Openings house={house} />
    </svg>
  )
}

export function ProjectPreview({ design, project }: { design?: Design; project?: Project }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [remote, setRemote] = useState<Design>()
  useEffect(() => {
    if (!project || design) return
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      observer.disconnect()
      void api
        .read(project.id)
        .then(result => {
          if (active) setRemote(deserialize(project.id, result.data).design)
        })
        .catch(() => {
          /* The project can still be opened from its card. */
        })
    })
    observer.observe(ref.current!)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [project, design])
  const preview = design ?? remote
  return (
    <span className={s.preview} ref={ref}>
      {preview ? <FloorPlan design={preview} /> : <LayoutDashboard />}
    </span>
  )
}
