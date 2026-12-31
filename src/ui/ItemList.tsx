import { Boxes, ClipboardPaste, Eye, EyeOff, Group, LockKeyhole, LockKeyholeOpen, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { productById } from '../catalog/products'
import { roomAt } from '../model/house'
import { additive, pasteSelection, patchItem, pickItem, toggleHidden, unitsFor, useDesign, useHouse, useStore } from '../state/store'
import { CatalogPanel } from './CatalogPanel'
import { Btn, cx, IconBtn } from './kit'
import s from './Workspace.module.css'

export function ObjectsPanel() {
  const list = useStore(v => v.list),
    copied = useStore(v => v.copied)
  return (
    <>
      <div className={cx(s.pair, s.tabs)} data-paste={!!copied || undefined}>
        <Btn tone="soft" aria-pressed={!list} onClick={() => useStore.setState({ list: false })}>
          <ShoppingBag />
          Catalog
        </Btn>
        <Btn tone="soft" aria-pressed={list} onClick={() => useStore.setState({ list: true })}>
          <Boxes />
          În proiect
        </Btn>
        {copied > 0 && (
          <IconBtn label={'Lipește · ' + copied} tone="soft" onClick={pasteSelection}>
            <ClipboardPaste />
          </IconBtn>
        )}
      </div>
      {list ? <ItemList /> : <CatalogPanel />}
    </>
  )
}

const simple = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
function ItemList() {
  const items = useDesign().items,
    house = useHouse(),
    room = useStore(v => v.room)
  const selection = useStore(v => v.selection),
    [q, query] = useState('')
  const rooms = [...house.rooms].sort((a, b) => Number(b.id === room) - Number(a.id === room))
  const found = items.filter(i => {
    const p = productById(i.product)!
    return simple([p.name, p.brand, p.type].join(' ')).includes(simple(q.trim()))
  })
  return (
    <div className={s.body}>
      <input
        className={s.search}
        type="search"
        aria-label="Caută în proiect"
        placeholder="Caută în proiect"
        value={q}
        onChange={e => query(e.target.value)}
      />
      {!found.length && <p>Niciun obiect găsit.</p>}
      {[...rooms, undefined].map(r => {
        const group = found.filter(i => roomAt(house, i.x, i.y) === r)
        if (!group.length) return null
        return (
          <details key={(r?.id ?? '-') + !!q} open={!!q || !room || room === r?.id}>
            <summary>
              {r?.name ?? 'În afara camerelor'} · {group.length}
            </summary>
            {unitsFor(group).map(unit => (
              <div key={unit[0].id}>
                {unit[0].group && (
                  <p>
                    <Group /> Grup · {unit.length}
                  </p>
                )}
                {unit.map(i => {
                  const name = productById(i.product)!.name
                  return (
                    <div className={s.item} key={i.id}>
                      <button
                        className={s.row}
                        disabled={i.hidden}
                        aria-pressed={selection.includes(i.id)}
                        onClick={e => pickItem(i.id, additive(e))}
                      >
                        {name}
                      </button>
                      <IconBtn
                        label={(i.locked ? 'Deblochează ' : 'Blochează ') + name}
                        onClick={() => patchItem(i.id, { locked: !i.locked })}
                      >
                        {i.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
                      </IconBtn>
                      <IconBtn label={(i.hidden ? 'Arată ' : 'Ascunde ') + name} onClick={() => toggleHidden(i)}>
                        {i.hidden ? <EyeOff /> : <Eye />}
                      </IconBtn>
                    </div>
                  )
                })}
              </div>
            ))}
          </details>
        )
      })}
    </div>
  )
}
