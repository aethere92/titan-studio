// The same few places every time, to compare how the rooms look: node e2e/peek.mjs <url> <outDir> [name ...]
import { chromium } from 'playwright-core'
const [url, out, ...only] = process.argv.slice(2)
// setups to apply first, position in mm, direction in degrees (0 = balcony, 180 = north), pitch
const places = {
  desk: [['l-nisa'], 5250, 2750, 180, -8], sofa: [['l-nisa'], 6500, 1500, 340, -10], tv: [['l-nisa'], 4500, 2300, 35, -9], window: [['l-nisa'], 5100, 1700, 0, -8],
  cinema: [['l-cinema'], 5800, 4300, 200, -8], simetric: [['l-simetric'], 6500, 2700, 215, -8],
  bed: [['d-japandi'], 2900, 2900, 325, -14], bed2: [['d-japandi'], 2900, 5000, 235, -10], kitchen: [['b-stejar'], 8250, 3950, 350, -10], kitchen2: [['b-stejar'], 8450, 6300, 200, -8],
  bath: [['w-cada'], 2050, 350, 300, -16], shower: [['w-dus'], 2050, 400, 290, -14], hall: [['h-cuier'], 8000, 3300, 185, -8], balcony: [['c-gradina'], 6600, 5900, 280, -10],
}
const rooms = { l: 'Camera de zi', d: 'Dormitor', b: 'Bucătărie', w: 'Baie', h: 'Hol', c: 'Balcon' }
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion'] })
const p = await (await b.newContext({ viewport: { width: 1500, height: 860 }, deviceScaleFactor: 1.25 })).newPage()
const said = new Set()
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !said.has(m.text().slice(0, 60)) && said.add(m.text().slice(0, 60)) && console.log(m.type(), m.text().slice(0, 900)))
await p.goto(url); await p.waitForSelector('canvas'); await p.waitForTimeout(3500); await p.getByRole('button', { name: 'Închide ajutorul' }).click()
let now = ''
for (const [k, [ids, x, y, deg, pitch]] of Object.entries(places)) {
  if (only.length && !only.includes(k)) continue
  if (now !== ids.join()) {
    now = ids.join(); await p.getByRole('button', { name: 'Amenajări' }).click()
    for (const id of ids) { await p.getByRole('group', { name: 'Camera' }).getByRole('button', { name: rooms[id[0]] }).click(); await p.locator(`[data-setup=${id}]`).click() }
    await p.getByRole('button', { name: 'Amenajări' }).click(); await p.waitForTimeout(1800)
  }
  await p.evaluate(([x, y, a, t]) => window.__stand({ x, y, yaw: (a * Math.PI) / 180, pitch: (t * Math.PI) / 180, path: [] }), [x, y, deg, pitch])
  await p.waitForTimeout(2600); await p.locator('canvas').screenshot({ path: `${out}/peek-${k}.png` })
}
if (!only.length || only.includes('3d')) { await p.getByRole('radio', { name: '3D', exact: true }).click(); await p.waitForTimeout(4000); await p.locator('canvas').screenshot({ path: `${out}/peek-3d.png` }) }
await b.close()
