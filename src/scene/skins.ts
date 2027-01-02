/** Surfaces known to the scene; the materials are in materials.ts. */
export const skins = ['cane','vintage','geo','sand','dusk','sage','sheer','counterWalnut', 'counterHoney', 'counterPale', 'counterStone', 'counterWood', 'counterMarble', 'matte', 'lacquer', 'wood', 'walnut', 'fabric', 'knit', 'leaf', 'metal', 'chrome', 'mirror', 'ceramic', 'plastic', 'gloss', 'stone', 'marble', 'tile', 'glass', 'tide', 'spines', 'books', 'prints', 'keys', 'screen', 'paper', 'led', 'glow'] as const
export type Skin = (typeof skins)[number]
const covers = ['#2f4a4a', '#8c3f2f', '#c9a25c', '#e9dfca', '#27303f', '#5c6b4d', '#b86f45', '#6d2f36', '#d8cdb8', '#3c5a73', '#24272a', '#a9a08c', '#7d8a86', '#efe9dc', '#45372f', '#c4b08e']
/** Books in the drawn picture of spines: 24 across, 2 rows. */
export const SPINES = 48
export const coverOf = (i: number) => covers[(i * 7 + (i >> 4) * 3) % covers.length]
