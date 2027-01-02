import { useState } from 'react'
import { Popover as P } from 'radix-ui'
import { Sun, Sunrise, Sunset, Moon, Check, X } from 'lucide-react'
import { defaults, presets, ranges, type Lighting } from '../light/settings'
import { useStore } from '../state/store'
import { Btn } from './kit'
import s from './StageTools.module.css'
const periods = [
  [7, 'Dimineață', Sunrise],
  [13, 'Prânz', Sun],
  [19, 'Apus', Sunset],
  [22, 'Noapte', Moon],
] as const
const fields: Record<keyof Lighting, string> = {
  sun: 'Soare direct',
  lamps: 'Lumini artificiale',
  exposure: 'Expunere',
  warmth: 'Rece / cald',
  contrast: 'Contrast',
}
const tones: Record<keyof typeof presets, string> = {
  'Morning Light': '#ffedcb, #d6aa78, #836147',
  'Soft Daylight': '#fffdf4, #d0dbe1, #8595a3',
  'Golden Hour': '#ffe6a9, #ee9946, #753923',
  'Warm Evening': '#ffd593, #b76031, #382a3d',
  'Moody Interior': '#d18a4a, #54423d, #202535',
  Architectural: '#fcfcf7, #ccc8bf, #686763',
}
const clock = (minutes: number) => [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':')

export function DayTime() {
  const [adjust, setAdjust] = useState(false)
  const minutes = useStore(v => v.minutes),
    lighting = useStore(v => v.lighting)
  const time = clock(minutes),
    hour = minutes / 60
  const Icon = hour < 6 || hour >= 21 ? Moon : hour < 10 ? Sunrise : hour < 17 ? Sun : Sunset
  const keys = Object.keys(fields) as (keyof Lighting)[]
  return (
    <P.Root onOpenChange={open => { if (open) setAdjust(false) }}>
      <P.Trigger asChild>
        <Btn className={s.clock} title="Lumină și ora zilei" aria-label={`Ora zilei, ${time}`}>
          <Icon />
          <span>{time}</span>
        </Btn>
      </P.Trigger>
      <P.Portal>
        <P.Content aria-label="Lumina în apartament" className={s.light} align="start" sideOffset={8} collisionPadding={8}>
          <div className={s.heading}>
            <strong>Lumină{adjust && ' · ' + time}</strong>
            <button onClick={() => useStore.setState({ lighting: defaults, minutes: 600 })}>Resetează</button>
            <P.Close aria-label="Închide panoul de lumină">
              <X />
            </P.Close>
          </div>
          <div className={s.tabs}>
            {['Preseturi', 'Reglaje'].map((name, i) => (
              <button key={name} aria-pressed={adjust === !!i} onClick={() => setAdjust(!!i)}>
                {name}
              </button>
            ))}
          </div>
          {!adjust && (
            <>
              <div className={s.row}>
                <span>Ora zilei</span>
                <output>{time}</output>
              </div>
              <input
                type="range"
                min={0}
                max={1425}
                step={15}
                value={minutes}
                aria-label="Ora zilei"
                aria-valuetext={time}
                onChange={e => useStore.setState({ minutes: e.target.valueAsNumber })}
              />
              <div className={s.periods}>
                {periods.map(([h, label, Symbol]) => (
                  <button
                    type="button"
                    key={h}
                    aria-pressed={minutes === h * 60}
                    onClick={() => useStore.setState({ minutes: h * 60 })}
                  >
                    <Symbol />
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          {adjust ? (
            <div className={s.sliders}>
              {keys.map(key => {
                const [min, max] = ranges[key],
                  value = lighting[key]
                const display =
                  key === 'exposure'
                    ? value.toLocaleString('ro-RO', { signDisplay: 'exceptZero' }) + ' EV'
                    : value + (key === 'warmth' ? '' : '%')
                return (
                  <label key={key}>
                    <span className={s.row}>
                      {fields[key]}
                      <output>{display}</output>
                    </span>
                    <input
                      type="range"
                      aria-label={fields[key]}
                      aria-valuetext={display}
                      min={min}
                      max={max}
                      step={key === 'exposure' ? 0.05 : 1}
                      value={value}
                      onChange={e => useStore.setState({ lighting: { ...lighting, [key]: e.target.valueAsNumber } })}
                    />
                  </label>
                )
              })}
            </div>
          ) : (
            <div className={s.presets}>
              {(Object.keys(presets) as (keyof typeof presets)[]).map(name => {
                const { minutes: start, ...values } = presets[name]
                const active = minutes === start && keys.every(k => lighting[k] === values[k])
                return (
                  <button key={name} aria-pressed={active} onClick={() => useStore.setState({ minutes: start, lighting: values })}>
                    <i style={{ background: 'linear-gradient(115deg,' + tones[name] + ')' }} />
                    {name}
                    <small>
                      {clock(start)}
                      {active && <Check />}
                    </small>
                  </button>
                )
              })}
            </div>
          )}
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}
