import { ChevronDown, ChevronUp } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useStore } from '../state/store'
import { joystick } from '../state/walker'
import s from './Joystick.module.css'

export function Joystick() {
  const fly = useStore((v) => v.fly), knob = useRef<HTMLSpanElement>(null)
  const set = (x: number, y: number) => {
    joystick.x = x; joystick.y = y
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`
    window.dispatchEvent(new Event('titan:joystick'))
  }
  useEffect(() => () => { joystick.x = joystick.y = joystick.z = 0 }, [])
  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44, n = Math.max(1, Math.hypot(x, y))
    set(x / n, y / n)
  }
  const lift = (z: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); joystick.z = z; window.dispatchEvent(new Event('titan:joystick')) },
    onPointerUp: () => { joystick.z = 0 }, onPointerCancel: () => { joystick.z = 0 },
  })
  return (<>
    {fly && <div className={s.lift}><button type="button" aria-label="Urcă" {...lift(1)}><ChevronUp /></button><button type="button" aria-label="Coboară" {...lift(-1)}><ChevronDown /></button></div>}
    <div className={s.pad} aria-label="Joystick pentru mers" role="application" onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); track(e) }} onPointerMove={track} onPointerUp={() => set(0, 0)} onPointerCancel={() => set(0, 0)}><span ref={knob} /></div>
  </>)
}
