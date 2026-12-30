// Where the time goes when a furnished variant opens. node e2e/load.mjs [url] [cpuSlowdown]
import { chromium } from 'playwright-core'
const url = process.argv[2] ?? 'http://127.0.0.1:4179/', rate = Number(process.argv[3] ?? 1)
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-features=CalculateNativeWinOcclusion'] })
const c = await b.newContext({ viewport: { width: 1536, height: 900 }, deviceScaleFactor: 2.5 }), p = await c.newPage(), cdp = await c.newCDPSession(p)
if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate })
await p.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true }) })
const timed = async (name, fn) => { await p.evaluate(() => { if (window.__long) window.__long.length = 0 }); const t = Date.now(); await fn(); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); const d = Date.now() - t; await p.waitForTimeout(1500); console.log(name.padEnd(30), d + ' ms', 'blocaje:', JSON.stringify((await p.evaluate(() => window.__long)).map((x) => x[1]))) }
const pick = async (re) => { await p.locator('header button').first().click(); await p.getByRole('menuitemradio', { name: re }).click() }
await timed('pornire', async () => { await p.goto(url); await p.getByRole('radio', { name: 'Plan', exact: true }).click(); await p.waitForSelector('[data-item]') })
await timed('exemplu, în plan', () => pick(/Exemplu/))
await timed('înapoi la schiță', () => pick(/Ca pe/))
await timed('prima deschidere 3D', async () => { await p.getByRole('radio', { name: '3D', exact: true }).click(); await p.waitForSelector('canvas') })
await timed('exemplu, în 3D', () => pick(/Exemplu/))
await timed('tur', () => p.getByRole('radio', { name: 'Tur', exact: true }).click())
await b.close()
