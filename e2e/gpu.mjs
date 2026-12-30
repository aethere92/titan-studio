// Worst case: the 3D view redrawn on every frame. node e2e/gpu.mjs [url] [--soft]
import { chromium } from 'playwright-core'
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://127.0.0.1:4179/', soft = process.argv.includes('--soft')
const b = await chromium.launch({ channel: 'msedge', headless: soft, args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion', ...(soft ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [])] })
const p = await (await b.newContext({ viewport: { width: 1536, height: 900 }, deviceScaleFactor: 2.5 })).newPage()
await p.goto(url); await p.getByRole('radio', { name: 'Plan', exact: true }).click(); await p.waitForSelector('[data-item]')
await p.locator('header button').first().click(); await p.getByRole('menuitemradio', { name: /Exemplu/ }).click()
for (const v of ['3D', 'Tur', 'Split']) {
  await p.getByRole('radio', { name: v, exact: true }).click(); await p.waitForSelector('canvas'); await p.waitForTimeout(soft ? 4000 : 2000)
  const r = await p.evaluate(() => new Promise((done) => {
    const c = document.querySelector('canvas'), q = c.getBoundingClientRect(), t = [], o = { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 }
    const at = (i) => ({ clientX: q.left + q.width * 0.9 + 60 * Math.sin(i / 12), clientY: q.top + q.height * 0.93 })
    c.setPointerCapture = c.releasePointerCapture = () => {}
    c.dispatchEvent(new PointerEvent('pointerdown', { ...o, ...at(0) })); let last = performance.now(), i = 0
    const start = last
    const f = () => { const n = performance.now(); t.push(n - last); last = n; c.dispatchEvent(new PointerEvent('pointermove', { ...o, ...at(++i) })); if (n - start < 3000) requestAnimationFrame(f); else { c.dispatchEvent(new PointerEvent('pointerup', { ...o, ...at(i) })); t.sort((a, b) => a - b); done({ fps: Math.round(t.length / ((n - start) / 1000)), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), pixeli: `${c.width}×${c.height}` }) } }
    requestAnimationFrame(f)
  }))
  console.log(soft ? 'procesor' : 'gpu', v.padEnd(6), JSON.stringify(r))
}
await b.close()
