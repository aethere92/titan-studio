import type { Design } from '../model/types'
import { emptyDesign } from './design'
import { place, setupById, withSetup } from './setups'

/** The fixtures drawn on the sketch. */
export const sketchDesign = (): Design => ({ ...emptyDesign(), items: place([
  ['tub', 350, 800, 270], ['basin', 1010, 1370, 180], ['wc', 1560, 1275, 180],
  ['k-sink', 7380, 4400, 270], ['k-drawers', 7380, 5100, 270], ['k-stove', 7380, 5700, 270], ['k-base', 7380, 6300, 270], ['fridge', 8955, 4040, 0],
  ['dining-s', 8940, 5900, 90], ['stool', 8400, 5650], ['stool', 8400, 6150],
]) })
/** The whole apartment furnished: one setup for each room. */
export const exampleDesign = (): Design =>
  ['l-nisa', 'd-japandi', 'b-stejar', 'w-cada', 'h-cuier', 'c-cafea'].reduce((d, id) => withSetup(d, setupById(id)), emptyDesign())
