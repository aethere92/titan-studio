import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const dev = process.argv[2]
const url = dev || 'https://studio.test/titan-studio/'
async function test(mobile) {
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] })
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 750 } : { width: 1366, height: 850 },
      deviceScaleFactor: 2,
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
        await p.getByRole('button',{name:'Continuă local'}).click()
      }
      await p.waitForSelector('#root header')
    }
    const button = name => p.getByRole('button', { name, exact: true })
    const view = name => p.getByRole('radio', { name, exact: true })
    const item = id => p.locator('svg [data-product=' + id + ']')
    const hit = locator => (mobile ? locator.tap() : locator.click())
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items)
    await open()
    if (!mobile) {
      // Keep the camera and first selection fixed. The inspector alone can
      // report the correct count even when the GPU still shows an old frame.
      await hit(view('3D'))
      await hit(button('Obiecte'))
      await hit(button('În proiect'))
      await p.locator('main canvas').waitFor()
      await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
      await p.evaluate(() => {
        const gl = document.querySelector('main canvas').getContext('webgl2')
        const draw = gl.drawArrays
        let boxes = 0
        gl.drawArrays = function (mode, first, count) {
          // A selection box has 12 line segments. Count one render pass at a time.
          if (mode === gl.LINES && count === 24 && ++boxes === 1) {
            queueMicrotask(() => {
              window.drawnOutlines = boxes
              window.lastOutlineDraw = performance.now()
              boxes = 0
            })
          }
          return draw.call(this, mode, first, count)
        }
      })
      const pick = async (name, count, shift = true) => {
        await button(name).click({ modifiers: shift ? ['Shift'] : [] })
        await p.waitForFunction(n => window.drawnOutlines === n && performance.now() - window.lastOutlineDraw > 300, count)
      }
      await pick('Birou reglabil 160', 1, false)
      await pick('Scaun', 2)
      await pick('Fotoliu', 3)
      await pick('Scaun', 2)
      await pick('Fotoliu', 1)
      await p.evaluate(() => { delete document.querySelector('main canvas').getContext('webgl2').drawArrays })
      await hit(button('Deselectează'))
      await hit(button('Obiecte'))
      console.log('✓ 3D outlines update without moving the camera or furniture')
    }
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
    const waitItems = count => p.waitForFunction(n => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items.length === n, count)
    if (mobile) await hit(button('Șterge grupul'))
    else await p.keyboard.press('Delete')
    await waitItems(1)
    assert.equal((await saved())[0].product, 'arm')
    await p.keyboard.press('Control+z')
    await waitItems(3)
    await hit(item('chair'))
    const floor = p.getByRole('textbox', {name:'De la podea'})
    await floor.fill('12,5')
    await floor.press('Enter')
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items.slice(0, 2).every(i => i.z === 125))
    await p.keyboard.press('Control+z')
    assert.equal(await floor.inputValue(), '0')
    await hit(view('3D'))
    await hit(button('Axe 3D'))
    const groupZ = button('Mută pe axa Z')
    await groupZ.waitFor()
    await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
    await p.waitForTimeout(500)
    // Inspect both the canvas (software renderer) and the internal scene viewport (GPU).
    const resolution = await p.locator('canvas').evaluate(canvas => {
      const gl = canvas.getContext('webgl2')
      const draw = gl.drawArrays
      const { width, height } = canvas
      const sizes = []
      gl.drawArrays = function(mode, first, count) {
        if (mode === gl.LINES && count === 24) sizes.push(Array.from(gl.getParameter(gl.VIEWPORT)).slice(2))
        return draw.call(this, mode, first, count)
      }
      window.endProbe = () => {
        gl.drawArrays = draw
        return { sizes, canvas: [canvas.width, canvas.height] }
      }
      return [width, height]
    })
    const handle = await groupZ.boundingBox()
    await p.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
    await p.mouse.down()
    await p.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2 - 20, { steps: 6 })
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const during = await p.evaluate(() => window.endProbe())
    assert.deepEqual(during.canvas, resolution)
    assert.ok(during.sizes.length > 0, 'No selection outlines drawn during drag')
    for (const size of during.sizes) assert.deepEqual(size, resolution)
    console.log('✓ Z drag at', resolution.join(' × '))
    await p.mouse.up()
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items[0].z > 0)
    const raised = await saved()
    assert.equal(raised[0].z, raised[1].z)
    assert.equal(raised[2].z, 0)
    await p.keyboard.press('Control+z')
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items.every(i => !i.z))
    await hit(button('Axe 3D'))
    await hit(view('Plan'))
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
    await hit(button('Opțiuni obiect'))
    await hit(p.getByRole('menuitem', { name: 'Privește' }))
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
