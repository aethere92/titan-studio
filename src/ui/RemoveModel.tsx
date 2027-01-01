import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Product } from '../catalog/products'
import { removeDeviceModel, useLibrary } from '../cloud/library'
import { Btn, Dialog } from './kit'
import s from './Panels.module.css'

export function RemoveModel({ product, close }: { product: Product; close?: () => void }) {
  const [open, setOpen] = useState(!!close)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const published = useLibrary(s => s.published.has(product.id))
  async function remove() {
    setBusy(true)
    try {
      await removeDeviceModel(product.id)
      setOpen(false)
      close?.()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      {!close && (
        <Btn
          tone="danger"
          className={s.removeModel}
          aria-label={'Șterge de pe dispozitiv ' + product.name}
          onClick={() => {
            setError(false)
            setOpen(true)
          }}
        >
          <Trash2 />
          Șterge
        </Btn>
      )}
      <Dialog
        open={open}
        title="Ștergi de pe dispozitiv?"
        onClose={() => {
          if (!busy) {
            setOpen(false)
            close?.()
          }
        }}
      >
        <p className={s.removeInfo}>Fișierul „{product.name}” și miniatura lui vor fi șterse din acest browser.</p>
        <p className={s.removeInfo}>
          {published
            ? 'Modelul publicat rămâne în catalogul comun și poate fi descărcat din nou.'
            : 'Piesele din proiecte își păstrează poziția și dimensiunile, dar vor apărea ca volume simple dacă modelul nu este disponibil în cloud.'}
        </p>
        {error && <p role="alert">Ștergerea a eșuat. Încearcă din nou.</p>}
        <Btn
          disabled={busy}
          onClick={() => {
            setOpen(false)
            close?.()
          }}
        >
          Anulează
        </Btn>
        <Btn disabled={busy} tone="danger" onClick={() => void remove()}>
          Șterge de pe dispozitiv
        </Btn>
      </Dialog>
    </>
  )
}
