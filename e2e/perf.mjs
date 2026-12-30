// Frame times on the real GPU: node e2e/perf.mjs [url]
import { chromium } from 'playwright-core'
const url = process.argv[2] ?? 'http://127.0.0.1:4179/'
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--window-position=0,0', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion'] })
const c = await b.newContext({ viewport: { width: 1536, height: 900 }, deviceScaleFactor: 2.5 }), p = await c.newPage()
const cdp = await c.newCDPSession(p)
await p.addInitScript(() => {
  const g = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { const x = g.call(this, t, ...a); if (x && /webgl/.test(t) && !x.__n) { x.__n = 1; for (const f of ['drawArrays', 'drawElements']) { const o = x[f]; x[f] = function (...z) { window.__draw = (window.__draw ?? 0) + 1; window.__tri = (window.__tri ?? 0) + z[f === 'drawArrays' ? 2 : 1] / 3; return o.apply(this, z) } } } return x }
  window.__rec = () => { const t = []; let on = true, last = performance.now(); const l = () => { const n = performance.now(); t.push(n - last); last = n; if (on) requestAnimationFrame(l) }; requestAnimationFrame(l); window.__draw = window.__tri = 0; return () => { on = false; t.sort((a, b) => a - b); return { cadre: t.length, median: +t[t.length >> 1].toFixed(1), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), max: +t.at(-1).toFixed(1), draw: Math.round(window.__draw / t.length), tri: Math.round(window.__tri / t.length) } } }
})
await p.goto(url); await p.waitForSelector('[data-item]')
console.log(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return { gpu: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL), dpr: devicePixelRatio, load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime) } }))
const view = (t) => p.getByRole('radio', { name: t, exact: true }).click()
const run = async (name, fn) => {
  await p.evaluate(() => { window.__stop = window.__rec() }); const m0 = (await cdp.send('Performance.getMetrics')).metrics; await fn(); const r = await p.evaluate(() => window.__stop()), m1 = (await cdp.send('Performance.getMetrics')).metrics
  const d = (k) => Math.round((m1.find((x) => x.name === k).value - m0.find((x) => x.name === k).value) * 1000)
  console.log(name.padEnd(26), JSON.stringify({ ...r, scriptMs: d('ScriptDuration'), layoutMs: d('LayoutDuration') + d('RecalcStyleDuration'), taskMs: d('TaskDuration') }))
}
await cdp.send('Performance.enable')
const drag = async (x0, y0, dx, dy, n = 60) => { await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(x0 + dx * Math.sin((i / n) * 6.28), y0 + (dy * i) / n); await p.waitForTimeout(8) } await p.mouse.up() }
await p.locator('header button').first().click(); await p.getByRole('menuitemradio', { name: /Exemplu/ }).click(); await p.waitForTimeout(2500)
await run('plan: repaus', () => p.waitForTimeout(800))
await run('plan: deplasare', () => drag(250, 700, 120, 60))
await run('plan: zoom', async () => { await p.mouse.move(800, 450); for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, i < 20 ? -60 : 60); await p.waitForTimeout(12) } })
const box = async (s) => { const r = await p.locator(s).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] }
let [x, y] = await box('[data-product="sofa-3"]'); await run('plan: mută canapeaua', () => drag(x, y, 60, 20))
await p.keyboard.press('Escape'); await run('deschide 3D', async () => { await view('3D'); await p.waitForSelector('canvas'); await p.waitForTimeout(2500) })
await run('3D: repaus', () => p.waitForTimeout(800))
await run('3D: mișcă mouse-ul', async () => { for (let i = 0; i < 60; i++) { await p.mouse.move(400 + i * 12, 300 + i * 5); await p.waitForTimeout(8) } })
await run('3D: rotire', () => drag(1350, 780, 250, 10))
await view('Split'); await p.waitForTimeout(1500); [x, y] = await box('[data-product="sofa-3"]'); await run('split: mută canapeaua', () => drag(x, y, 60, 20)); await p.keyboard.press('Escape')
await view('Tur'); await p.waitForTimeout(1500); await run('tur: privește', () => drag(800, 450, 300, 20)); await run('tur: mergi', async () => { await p.keyboard.down('s'); await p.waitForTimeout(1200); await p.keyboard.up('s') })
await view('Plan'); await run('deschide catalogul', async () => { await p.getByRole('button', { name: 'Obiecte' }).click(); await p.waitForTimeout(2500) })
await run('catalog: derulare', async () => { await p.mouse.move(250, 600); for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 160); await p.waitForTimeout(16) } })
await b.close()
