import { chromium, webkit } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const dev = process.argv[2]
const url = dev || 'https://studio.test/titan-studio/'
async function test(mobile) {
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] })
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 750 } : { width: 1366, height: 850 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    const errors = []
    p.on('pageerror', e => {
      errors.push(e.message)
      console.error(e.message.slice(0, 120))
    })
    p.setDefaultTimeout(15000)
    if (!dev)
      await p.route(/^https?:/, r =>
        r.request().url() === url ? r.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' }) : r.abort(),
      )
    await p.addInitScript(() => {
      if (localStorage.getItem('titan-studio.v3')) return
      const items = [
        { product: 'desk-lift', x: 5100, y: 1400 },
        { product: 'chair', x: 5100, y: 2600 },
        { product: 'arm', x: 5350, y: 4150 },
      ]
      localStorage.setItem('titan-studio.v2', JSON.stringify({ seed: 3, variants: [{ id: 'one', name: 'Test', design: { items } }] }))
    })
    async function open() {
      await p.goto(url)
      if (!dev) {
        await p.locator('input[type=password]').fill(process.env.STUDIO_PASSWORD ?? readFileSync('private/password.txt', 'utf8').trim())
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector('#root header')
    }
    const button = name => p.getByRole('button', { name, exact: true })
    const view = name => p.getByRole('radio', { name, exact: true })
    const item = id => p.locator('svg [data-product=' + id + ']')
    const hit = locator => (mobile ? locator.tap() : locator.click())
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items)
    await open()
    await hit(view('Plan'))
    await hit(button('Verifică'))
    await hit(button('Circulație'))
    await p.locator('svg path[fill="#169e76"][d^="M"]').waitFor()
    if (process.env.SHOTS) await p.screenshot({ path: 'private/heat' + mobile + '.jpg' })
    await hit(button('Verifică'))
    await hit(button('Selectează prin dreptunghi'))
    await p.waitForTimeout(350)
    const desk = await item('desk-lift').boundingBox(),
      chair = await item('chair').boundingBox()
    await p.mouse.move(desk.x - 5, desk.y - 5)
    await p.mouse.down()
    await p.mouse.move(desk.x + desk.width + 5, chair.y + chair.height + 6, { steps: 5 })
    await p.mouse.up()
    if (process.env.SHOTS) await p.screenshot({ path: 'private/box' + mobile + '.jpg' })
    await hit(button('Grupează'))
    await hit(button('Deselectează tot'))
    await open()
    await hit(item('chair'))
    await button('Degrupează').waitFor()
    if (mobile) {
      await hit(button('Copiază'))
      await hit(button('Deselectează tot'))
      await hit(button('Obiecte'))
      await hit(button('Lipește · 2'))
    } else {
      await p.keyboard.press('Control+c')
      await p.keyboard.press('Control+v')
    }
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items.length === 5)
    const copies = await saved()
    assert.equal(copies[3].group, copies[4].group)
    assert.notEqual(copies[0].group, copies[3].group)
    await p.keyboard.press('Control+z')
    await p.keyboard.press('Escape')
    if (!mobile) await hit(button('Obiecte'))
    await hit(button('În proiect'))
    await p.getByLabel('Caută în proiect').fill('fotoliu')
    await hit(button('Ascunde Fotoliu'))
    await item('arm').waitFor({ state: 'detached' })
    await hit(button('Arată Fotoliu'))
    await hit(button('Obiecte'))
    await hit(item('arm'))
    if (mobile) await hit(button('Detalii'))
    await hit(view('3D'))
    await hit(button('Axe 3D'))
    const z = button('Mută pe axa Z')
    await z.waitFor()
    await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
    await p.waitForTimeout(450)
    if (process.env.SHOTS) await p.screenshot({ path: 'private/axes' + mobile + '.jpg' })
    const b = await z.boundingBox()
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await p.mouse.down()
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - 18, { steps: 6 })
    await p.mouse.up()
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items[2].z > 0)
    await hit(button('Privește'))
    await button('Ridică-te').waitFor()
    assert.equal(await p.evaluate(() => window.__walker().seated), true)
    await hit(button('Ridică-te'))
    assert.equal(await p.evaluate(() => window.__walker().seated), false)
    assert.deepEqual(errors, [])
    console.log(
      mobile ? 'WebKit touch' : 'Edge',
      '✓ circulation, rectangle, grouping, refresh, copy, paste, visibility, Z axis and seated tour',
    )
  } finally {
    await browser.close()
  }
}
await test(false)
await test(true)
