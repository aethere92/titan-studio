import type { Kind } from '../../catalog/products'
import * as bath from './bath'
import * as beds from './beds'
import * as decor from './decor'
import type { Draw } from './kit'
import * as kitchen from './kitchen'
import * as seating from './seating'
import * as storage from './storage'
import * as work from './work'

/** The 3D look of every kind of object. The plan keeps using the simple outline from catalog/parts. */
export const draws: Record<Kind, Draw> = {
  sofa: seating.sofa, corner: seating.sofa, armchair: seating.sofa, chair: seating.chair, stool: seating.stool, table: seating.table, round: seating.round,
  bed: beds.bed, shelf: storage.shelf, cabinet: storage.cabinet, upper: storage.upper, collect: storage.collect,
  desk: work.desk, liftdesk: work.liftdesk, screen: work.screen, mount: work.mount, monitor: work.monitor, tv: work.tv,
  kitchen: kitchen.kitchen, kitchensink: kitchen.kitchensink, oven: kitchen.oven, stove: kitchen.stove, fridge: kitchen.fridge, hood: kitchen.hood, panel: kitchen.panel, espresso: kitchen.espresso,
  tub: bath.tub, shower: bath.shower, walkin: bath.walkin, glasspane: bath.glasspane, wc: bath.wc, wchung: bath.wchung, basin: bath.basin, vanity: bath.vanity, washer: bath.washer,
  plant: decor.plant, lamp: decor.lamp, pendant: decor.pendant, lantern: decor.lantern, curtain: decor.curtain, rug: decor.rug, roundrug: decor.roundrug, picture: decor.picture, canvas: decor.canvas, mirror: decor.mirror, roundmirror: decor.roundmirror,
  slats: decor.slats, hooks: decor.hooks, vase: decor.vaseItem, still: decor.still, speaker: decor.speaker, telescope: decor.telescope, block: decor.block,
}
export { bedCover } from './beds'
export { Kit } from './kit'
