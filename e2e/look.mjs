// Screens drawn by the real graphics card: node e2e/look.mjs <url> <outDir> [setup id, ...]
import { chromium } from 'playwright-core'
const [url, out, ...ids] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion'] })
const c = await b.newContext({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1.5 }), p = await c.newPage()
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 400)))
await p.goto(url); await p.waitForSelector('canvas'); await p.waitForTimeout(5000)
const shot = async (k, ms = 2500) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/look-${k}.png` }) }
await shot('start', 0); await p.getByRole('button', { name: 'Închide ajutorul' }).click()
const go = async (r) => { await p.locator('main button').first().click(); await p.getByRole('menuitemradio', { name: new RegExp('^' + r) }).click() }
if (ids.length) {
  await p.getByRole('button', { name: 'Amenajări' }).click()
  const rooms = { l: 'Camera de zi', d: 'Dormitor', b: 'Bucătărie', w: 'Baie', h: 'Hol', c: 'Balcon' }
  for (const id of ids) {
    await p.getByRole('group', { name: 'Camera' }).getByRole('button', { name: rooms[id[0]] }).click(); await p.locator(`[data-setup=${id}]`).click(); await shot(id, 3500)
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(1650); await p.keyboard.up('ArrowLeft'); await shot(id + '-b', 1500)
  }
} else {
  for (const r of ['Camera de zi', 'Bucătărie', 'Dormitor', 'Baie', 'Hol', 'Balcon']) { await go(r); await shot(r.replace(/ /g, '-')) }
  // A frame taken while the camera turns, to compare with the same place at rest.
  await go('Bucătărie'); await p.waitForTimeout(1500); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(500); await shot('moving', 0); await p.keyboard.up('ArrowRight'); await shot('rest')
  await p.keyboard.press('g'); await p.keyboard.down('e'); await p.waitForTimeout(1900); await p.keyboard.up('e'); await p.keyboard.down('s'); await p.waitForTimeout(1200); await p.keyboard.up('s'); await shot('fly')
  await p.keyboard.press('g'); console.log(JSON.stringify(await p.evaluate(() => window.__walker())))
  await p.getByRole('radio', { name: '3D', exact: true }).click(); await shot('3d', 3500); await p.getByRole('radio', { name: 'Plan', exact: true }).click(); await shot('plan', 800)
}
await b.close()
