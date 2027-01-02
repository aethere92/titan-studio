import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const pages = !process.argv[2], url = process.argv[2] ?? 'https://studio.test/titan-studio/'

async function test(browser, mobile) {
  try {
    const p = await browser.newPage({ viewport: mobile ? { width: 402, height: 754 } : { width: 1440, height: 900 }, hasTouch: mobile, isMobile: mobile })
    const errors = []
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0, 100)) })
    p.setDefaultTimeout(12000)
    if (pages) await p.route(/^https?:/, route => route.request().url() === url
      ? route.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' })
      : route.abort())
    await p.addInitScript(() => {
      if (localStorage.getItem('titan-studio.v3')) return
      const items = [{ product: 'arm', x: 4450, y: 1800, rot: 45, z: 120 }, { product: 'coffee-r', x: 5980, y: 2400 }, { product: 'stool', x: 5500, y: 3900 }]
      localStorage.setItem('titan-studio.v2', JSON.stringify({ seed: 3, variants: [{ id: 'one', name: 'Test', design: { items } }] }))
    })
    const load = async (initial = false) => {
      if (initial) await p.goto(url)
      else await p.reload()
      if (pages) {
        await p.getByRole('button',{name:'Continuă local'}).click()
      }
      await p.waitForSelector('#root header')
    }
    const items = () => p.evaluate(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items)
    const button = name => p.getByRole('button', { name, exact: true })
    const view = name => p.getByRole('radio', { name, exact: true })
    const arm = p.locator('svg [data-product=arm]'), table = p.locator('svg [data-product=coffee-r]')
    await load(true)
    await view('Plan').click()
    await p.waitForFunction(() => document.querySelector('svg [data-product=arm]')?.getBoundingClientRect().width > 5)
    if (mobile) {
      await arm.tap()
      await button('Opțiuni obiect').tap()
      await p.getByRole('menuitem', { name: 'Selectare multiplă' }).tap()
      await table.tap()
    } else {
      await arm.click()
      await table.click({ modifiers: ['Shift'] })
    }
    await p.getByText('2 obiecte selectate').waitFor()
    const before = await items()
    await p.keyboard.press('Alt+ArrowRight')
    await load()
    await p.getByText('2 obiecte selectate').waitFor()
    const moved = await items()
    assert.deepEqual(moved.map(i => i.x), before.map((i, k) => i.x + Number(k < 2)))
    await p.keyboard.press('Control+z')
    await p.waitForFunction(x => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items[0].x === x, before[0].x)
    assert.deepEqual((await items()).map(i => i.x), before.map(i => i.x))
    if (!mobile) {
      const { x, y, width, height } = await table.boundingBox()
      await p.mouse.move(x + width / 2, y + height / 2)
      await p.mouse.down()
      await p.mouse.move(x + width / 2 + 26, y + height / 2 + 38, { steps: 4 })
      await p.mouse.up()
      await p.waitForFunction(x => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items[0].x !== x, before[0].x)
      const after = await items()
      for (const axis of ['x', 'y']) {
        assert.notEqual(after[1][axis], before[1][axis])
        assert.equal(after[1][axis] - before[1][axis], after[0][axis] - before[0][axis])
        assert.equal(after[2][axis], before[2][axis])
      }
      await p.keyboard.press('Control+z')
    }
    await button('Deselectează tot').click()
    await arm.click()
    await button('Înlocuiește').click()
    await p.getByRole('searchbox').fill('Puf')
    await load()
    assert.equal(await p.getByRole('searchbox').inputValue(), 'Puf')
    await p.locator('aside [data-product=pouf]').click()
    await p.getByRole('heading', { name: 'Puf', exact: true }).waitFor()
    await load()
    await p.getByRole('heading', { name: 'Puf', exact: true }).waitFor()
    const replaced = await items()
    assert.equal(replaced.length, 3)
    const { x, y, z, rot, w, product } = replaced[0]
    assert.deepEqual({ x, y, z, rot, w, product }, { x: 4450, y: 1800, z: 120, rot: 45, w: 550, product: 'pouf' })
    await p.keyboard.press('Control+z')
    await p.getByRole('heading', { name: 'Fotoliu', exact: true }).waitFor()
    await button('Deselectează').click()
    await view('Tur').click()
    await p.waitForSelector('canvas')
    await button('Ora zilei, 10:00').click()
    const light = p.getByRole('dialog', { name: 'Lumina în apartament' })
    const preset = name => light.getByRole('button', { name: new RegExp(name) })
    for (const name of ['Morning Light','Golden Hour','Warm Evening','Moody Interior','Architectural','Soft Daylight']) {
      const tile = preset(name)
      if (mobile) await tile.tap()
      else await tile.click()
      assert.equal(await tile.getAttribute('aria-pressed'),'true')
    }
    if (process.env.SHOTS) await p.screenshot({path:'private/presets-'+(mobile?'mobile':'desktop')+'.png'})
    assert.ok(await light.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await button('Reglaje').click()
    const slider = name => light.getByRole('slider',{ name, exact:true })
    assert.equal(await slider('Soare direct').inputValue(), '0')
    assert.equal(await slider('Lumini artificiale').inputValue(), '0')
    await button('Resetează').click()
    assert.equal(await slider('Soare direct').inputValue(), '100')
    await slider('Expunere').press('ArrowRight')
    assert.equal(await slider('Expunere').inputValue(), '0.05')
    if (process.env.SHOTS) await p.screenshot({path:'private/controls-'+(mobile?'mobile':'desktop')+'.png'})
    await button('Preseturi').click()
    await button('Noapte').click()
    const time = p.getByRole('slider', { name: 'Ora zilei' })
    await time.press('ArrowLeft')
    assert.equal(await time.inputValue(), '1305')
    await p.keyboard.press('Escape')
    await p.evaluate(() => window.__stand({ x: 5001, y: 3309, yaw: 1.24, pitch: -0.5 }))
    await load()
    await p.waitForSelector('canvas')
    assert.deepEqual(await p.evaluate(() => { const { x, y, yaw, pitch } = window.__walker(); return [x, y, yaw, pitch] }), [5001, 3309, 1.24, -0.5])
    await button('Ora zilei, 21:45').click()
    await button('Reglaje').click()
    assert.equal(await slider('Expunere').inputValue(),'0.05')
    await p.keyboard.press('Escape')
    if (!mobile) {
      // Fixed test room and viewport. Select and drag in the tour itself.
      await button('Selectează obiecte cu click').click()
      await p.evaluate(() => window.__stand({ x: 5150, y: 500, yaw: 0, pitch: -0.58 }))
      await p.waitForTimeout(1000)
      const c = await p.locator('canvas').boundingBox()
      const cx = c.x + c.width / 2, cy = c.y + c.height / 2
      await p.mouse.click(cx + 260, cy + 60)
      await p.keyboard.down('Shift')
      await p.mouse.click(cx - 222, cy + 34)
      await p.keyboard.up('Shift')
      await p.getByText('2 obiecte selectate').waitFor()
      await p.mouse.move(cx - 222, cy + 34)
      await p.mouse.down()
      await p.mouse.move(cx - 182, cy + 61, { steps: 5 })
      await p.mouse.up()
      await p.waitForFunction(x => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0].design.items[0].x !== x, before[0].x)
      const after = await items()
      for (const axis of ['x', 'y']) {
        assert.notEqual(after[1][axis], before[1][axis])
        assert.equal(after[1][axis] - before[1][axis], after[0][axis] - before[0][axis])
        assert.equal(after[2][axis], before[2][axis])
      }
    }
    await button('Finisaje').click()
    await button(/Calacatta/).click()
    await button('Podeaua').click()
    await button(/Concept bej mat/).click()
    await load()
    assert.equal(await button(/Concept bej mat/).getAttribute('aria-pressed'), 'true')
    await button('Toți pereții').click()
    assert.equal(await button(/Calacatta/).getAttribute('aria-pressed'), 'true')
    await view('Plan').click()
    await button('Obiecte').click()
    const equipment = 'skywatcher-200p swing-egg guitars-4 at-lp120 sony-xe370 ps5 df64 lelit-anna samsung-ms23 masterpro-dual bambu-a1'.split(' ')
    for (const id of equipment) {
      const card = p.locator(`aside button[data-product="${id}"]`)
      await card.scrollIntoViewIfNeeded()
      await p.waitForFunction(id => {
        const img = document.querySelector(`aside [data-card="${id}"] img`)
        return img?.complete && img.naturalWidth === 220
      }, id)
      await card.click()
      await button('Deselectează').click()
    }
    await load()
    assert.deepEqual((await items()).slice(3).map(i => i.product), equipment)
    await view('3D').click()
    await p.waitForSelector('canvas')
    await p.waitForTimeout(1000)
    assert.deepEqual(errors, [])
    console.log('✓', mobile ? 'WebKit touch' : 'Edge', 'multi-select, move, replace, undo, time, tiles, 11 objects and reload')
  } finally { await browser.close() }
}

await test(await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] }), false)
await test(await webkit.launch(), true)
