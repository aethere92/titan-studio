// Screens for visual review: node e2e/shots.mjs <url> <outDir>
import { chromium } from 'playwright-core'
const [url, out] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
for (const [n, o] of [['desk', { viewport: { width: 1440, height: 900 } }], ['mob', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext(o), p = await c.newPage()
  p.on('pageerror', (e) => console.log(n, 'ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log(n, m.type(), m.text().slice(0, 300)))
  await p.goto(url); await p.getByRole('radio', { name: 'Plan', exact: true }).click(); await p.waitForSelector('[data-item]')
  const shot = async (k, ms = 700) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/${n}-${k}.png` }) }
  const view = (t) => p.getByRole('radio', { name: t, exact: true }).click()
  await shot('1plan')
  await p.locator('header button').first().click(); await p.getByRole('menuitemradio', { name: /Exemplu/ }).click()
  await view('Split'); await p.waitForSelector('canvas'); await shot('2split', 3500)
  await view('3D'); await shot('3d', 2500)
  await p.getByRole('button', { name: /Toată casa/ }).click(); await shot('3rooms', 300); await p.getByRole('menuitemradio', { name: /Camera de zi/ }).click(); await shot('4room3d', 2500)
  await view('Tur'); await shot('5walk', 3000)
  await view('Split'); await p.getByRole('button', { name: 'Obiecte' }).click(); await shot('6catalog', 4500)
  await p.locator('[data-product="arm"]').first().click(); await shot('7added', 2000)
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Deselectează' }).click({ timeout: 500 }).catch(() => {})
  await p.getByRole('button', { name: 'Finisaje' }).click(); await shot('8finish', 800)
  await p.getByRole('button', { name: 'Dimensiuni', exact: true }).click(); await shot('9dims', 800)
  await c.close()
}
await b.close()
