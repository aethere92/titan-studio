import { Dialog as D, Tooltip } from 'radix-ui'
import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { cm, parseCm } from '../model/units'
import { stepMm } from '../state/keyboard'
import { wheelKind } from '../state/wheel'
import s from './kit.module.css'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type BtnProps = ComponentProps<'button'> & { tone?: 'plain' | 'primary' | 'soft' | 'danger'; icon?: boolean }
export function Btn({ tone = 'plain', icon, className, ...p }: BtnProps) {
  return <button type="button" className={cx(s.btn, s[tone], icon && s.icon, className)} {...p} />
}
/** Icon button with a visible tooltip on hover and a name for screen readers. */
export function IconBtn({ label, children, ...p }: BtnProps & { label: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild><Btn icon aria-label={label} {...p}>{children}</Btn></Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content className={s.tip} sideOffset={6}>{label}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  )
}
export function Dialog({ open, onClose, title, children, wide, className }: { className?: string; open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <D.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <D.Portal>
        <D.Overlay className={s.overlay} />
        <D.Content className={cx(s.dialog, wide && s.wide, className)} aria-describedby={undefined}>
          <div className={s.dialogHead}><D.Title asChild><h2>{title}</h2></D.Title><D.Close asChild><Btn icon aria-label="Închide"><X /></Btn></D.Close></div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
/** Every option stays in sight: wrapped buttons, or the system picker on a phone. */
export function Chips<K extends string>({ label, value, options, onChange }: { label: string; value: K; options: (readonly [K, string])[]; onChange: (k: K) => void }) {
  return (
    <div className={s.chips}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as K)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      <div role="group" aria-label={label}>{options.map(([k, t]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{t}</button>)}</div>
    </div>
  )
}
/**
 * Centimetre field that keeps the millimetre. Commits on Enter or blur, Escape restores.
 * With `onStep`, scrolling over the focused input or the up and down arrows change the value directly.
 */
export function CmField({ label, value, onCommit, onStep, disabled, unit = 'cm', hideLabel, min = 0 }: {
  label: string; value: number; onCommit: (mm: number) => void; onStep?: (mm: number) => void; disabled?: boolean; unit?: string; hideLabel?: boolean; min?: number
}) {
  const [text, setText] = useState<string | null>(null), skip = useRef(false)
  useEffect(() => setText(null), [value])
  const show = unit === '°' ? String(Math.round(value)) : cm(value).replace(/\s|\.(?=\d{3})/g, '')
  const commit = () => {
    if (text !== null && !skip.current) {
      const v = unit === '°' ? Number(text.replace(',', '.')) : parseCm(text)
      if (v !== null && Number.isFinite(v) && v >= min && text !== show) onCommit(v)
    }
    skip.current = false; setText(null)
  }
  const box = useRef<HTMLLabelElement>(null), rest = useRef(0), step = (dir: number, e: { shiftKey: boolean; altKey: boolean }) => {
    const by = unit === '°' ? (e.altKey ? 1 : e.shiftKey ? 15 : 5) : stepMm(e)
    const v = Math.max(min, dir > 0 ? (Math.floor(value / by + 1e-6) + 1) * by : (Math.ceil(value / by - 1e-6) - 1) * by)
    setText(null); if (v !== value) onStep?.(v)
  }
  const live = useRef(step); live.current = step
  useEffect(() => {
    const el = box.current; if (!el || !onStep || disabled) return
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !el.matches(':focus-within')) return
      e.preventDefault(); e.stopPropagation()
      const d = e.deltaY || e.deltaX // Shift turns the wheel sideways
      if (wheelKind(e) === 'wheel') return live.current(d < 0 ? 1 : -1, e)
      rest.current += d; if (Math.abs(rest.current) >= 30) { live.current(rest.current < 0 ? 1 : -1, e); rest.current = 0 }
    }
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel)
  }, [!!onStep, disabled]) // eslint-disable-line
  return (
    <label ref={box} className={cx(s.field, disabled && s.off, onStep && s.steps)}>
      <span className={hideLabel ? s.sr : undefined}>{label}</span>
      <span className={s.input}>
        <input inputMode="decimal" aria-label={label} value={text ?? show} disabled={disabled} onFocus={(e) => { rest.current = 0; e.target.select() }} onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (onStep && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); step(e.key === 'ArrowUp' ? 1 : -1, e) } if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { skip.current = true; e.currentTarget.blur() } e.stopPropagation() }} />
        <i>{unit}</i>
      </span>
    </label>
  )
}
