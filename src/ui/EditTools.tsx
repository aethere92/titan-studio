import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Axis3D,
  Columns3,
  Copy,
  Eye,
  EyeOff,
  Group,
  Rows3,
  Ungroup,
} from 'lucide-react'
import type { Item } from '../model/types'
import { arrange, copySelection, groupSelection, toggleHidden, unitsFor, useStore } from '../state/store'
import { canSit, viewpoint } from '../state/teleport'
import { Btn, IconBtn } from './kit'
import s from './Workspace.module.css'

export function EditTools({ items }: { items: Item[] }) {
  const axes = useStore(v => v.axes),
    scene = useStore(v => v.view !== 'plan')
  const count = unitsFor(items).length,
    one = items.length === 1,
    first = items[0]
  const locked = items.some(i => i.locked)
  return (
    <>
      <div className={s.pair}>
        {!one && count > 1 && (
          <Btn tone="soft" onClick={() => groupSelection(true)}>
            <Group />
            Grupează
          </Btn>
        )}
        {items.some(i => i.group) && (
          <Btn tone="soft" onClick={() => groupSelection(false)}>
            <Ungroup />
            Degrupează
          </Btn>
        )}
        <Btn tone="soft" title="Ctrl/Cmd+C · Lipește din Obiecte" onClick={copySelection}>
          <Copy />
          Copiază
        </Btn>
        {one && (
          <Btn tone="soft" onClick={() => toggleHidden(first)}>
            <EyeOff />
            Ascunde
          </Btn>
        )}
        {one && scene && (
          <Btn tone="soft" aria-pressed={axes} disabled={locked} onClick={() => useStore.setState({ axes: !axes })}>
            <Axis3D />
            Axe 3D
          </Btn>
        )}
        {one && canSit(first) && (
          <Btn tone="soft" onClick={() => viewpoint(first)}>
            <Eye />
            Privește
          </Btn>
        )}
      </div>
      {!locked &&
        (count === 1 ? (
          <div className={s.pair}>
            <Btn onClick={() => arrange('x', 'center')}>
              <AlignCenterVertical />
              Centru X
            </Btn>
            <Btn onClick={() => arrange('y', 'center')}>
              <AlignCenterHorizontal />
              Centru Y
            </Btn>
          </div>
        ) : (
          <div>
            <h3>Aliniază pe plan</h3>
            {(['x', 'y'] as const).map((axis, n) => (
              <div key={axis} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{axis.toUpperCase()}</strong>
                {(['start', 'center', 'end', 'space'] as const).map((how, k) => {
                  const Icon = [
                    [AlignStartVertical, AlignCenterVertical, AlignEndVertical, Columns3],
                    [AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal, Rows3],
                  ][n][k]
                  const label = [
                    ['Stânga', 'Centrează pe X', 'Dreapta', 'Spațiere egală pe X'],
                    ['Sus', 'Centrează pe Y', 'Jos', 'Spațiere egală pe Y'],
                  ][n][k]
                  return (
                    <IconBtn key={how} label={label} disabled={how === 'space' && count < 3} onClick={() => arrange(axis, how)}>
                      <Icon />
                    </IconBtn>
                  )
                })}
              </div>
            ))}
          </div>
        ))}
    </>
  )
}
