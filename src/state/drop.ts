import type { Product } from '../catalog/products'
import type { Point } from '../model/types'
/** Each view says which plan point lies under a screen position, so the catalog can drop anywhere. */
type Resolver = (clientX: number, clientY: number, product: Product) => (Point & {rot?:number}) | null
const targets = new Set<{ el: HTMLElement; at: Resolver }>()
export function registerDrop(el: HTMLElement, at: Resolver) { const t = { el, at }; targets.add(t); return () => { targets.delete(t) } }
// A catalog click uses the same camera projection as a drag to the centre.
export function viewCenter(product: Product, scene: boolean) {
  for (const { el, at } of targets) {
    if ((el instanceof SVGElement) === scene) continue
    const r = el.getBoundingClientRect()
    if (r.width && r.height) return at(r.left + r.width / 2, r.top + r.height / 2, product)
  }
  return null
}
export function dropPoint(x: number, y: number, product:Product) {
  for (const { el, at } of targets) {
    const r = el.getBoundingClientRect()
    // A mobile sheet can clip the canvas without resizing its drawing buffer.
    const pane = el.closest('section')?.getBoundingClientRect()
    if (pane && (y < pane.top || y > pane.bottom)) continue
    if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return at(x, y, product)
  }
  return null
}
