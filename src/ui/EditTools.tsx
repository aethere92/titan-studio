import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Columns3,
  Copy,
  Group,
  Rows3,
  Ungroup,
} from 'lucide-react'
import type { Item } from '../model/types'
import { useState } from 'react'
import { productById } from '../catalog/products'
import { useViewQuarter, viewAlignment } from '../state/keyboard'
import { arrange, copySelection, groupSelection, unitsFor, useStore } from '../state/store'
import { Btn, IconBtn } from './kit'
import s from './Workspace.module.css'

export function EditTools({ items }: { items: Item[] }) {
  const turns = useViewQuarter(useStore(s => s.view))
  const [reference, setReference] = useState('')
  const units = unitsFor(items),
    count = units.length
  const anchor = units.some(u => u[0].id === reference) ? reference : ''
  const locked = items.some(i => i.locked)
  return (
    <>
      <div className={s.pair}>
        {count > 1 && (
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
            <label>
              Aliniază față de
              <select className={s.anchor} value={anchor} onChange={e => setReference(e.target.value)}>
                <option value="">Întreaga selecție</option>
                {units.map(([i, ...rest], index) => (
                  <option key={i.id} value={i.id}>
                    {index + 1}. {productById(i.product)?.name}
                    {rest.length ? ' + ' + rest.length : ''}
                  </option>
                ))}
              </select>
            </label>
            {(['x', 'y'] as const).map((axis, n) => (
              <div key={axis} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{viewAlignment(axis, 'center', turns)[0].toUpperCase()}</strong>
                {(['start', 'center', 'end', 'space'] as const).map((how, k) => {
                  const Icon = [
                    [AlignStartVertical, AlignCenterVertical, AlignEndVertical, Columns3],
                    [AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal, Rows3],
                  ][n][k]
                  const [direction, edge] = viewAlignment(axis, how === 'space' ? 'center' : how, turns)
                  const label = [
                    ['Stânga', 'Centrează pe X', 'Dreapta', 'Spațiere egală pe X'],
                    ['Sus', 'Centrează pe Y', 'Jos', 'Spațiere egală pe Y'],
                  ][n][k].replace(/pe [XY]/, 'pe ' + direction.toUpperCase())
                  return (
                    <IconBtn
                      key={how}
                      label={label}
                      disabled={how === 'space' && count < 3}
                      onClick={() => arrange(direction, how === 'space' ? how : edge, anchor)}
                    >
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
