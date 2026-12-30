const { chromium } = require('playwright-core'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    headless: true,
    args: ['--enable-gpu'],
  })
  try {
    const page = await b.newPage({ viewport: { width: 1170, height: 800 } }),
      errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 200))
    })
    page.setDefaultTimeout(7500)
    const click = (s) => page.locator(s).click(),
      snap = async (name) => {
        await page.waitForTimeout(300)
        await page.screenshot({ path: 'private/' + name + '.jpg' })
      }
    const password =
      process.env.STUDIO_PASSWORD ||
      fs.readFileSync('private/password.txt', 'utf8').trim()
    const path = require('url').pathToFileURL(
      process.cwd() + '/dist/index.html',
    ).href
    await page.goto(path)
    assert(!fs.readFileSync('dist/index.html', 'utf8').includes(password))
    await page.fill('input', 'wrong')
    await click('button')
    await page.waitForSelector('output:not(:empty)')
    assert.equal(await page.locator('#app').count(), 0)
    async function unlock() {
      await page.fill('input[type=password]', password)
      await click('form button')
      await page
        .waitForSelector('body[data-ready]', { timeout: 13500 })
        .catch(async (e) => {
          console.log(
            await page.evaluate(() => [
              location.href,
              document.title,
              document.querySelector('output')?.textContent,
              document.readyState,
              !!document.querySelector('#app'),
            ]),
          )
          throw e
        })
    }
    await unlock()
    assert(await page.isVisible('#walk.active'))
    await snap('home')
    await page.mouse.move(500, 400)
    await page.mouse.wheel(0, -200)
    await page.waitForFunction(
      () => Number(document.querySelector('#fov').value) < 76,
    )
    await click('#finishes')
    await page.selectOption('#surfaceKey', 'Sufragerie · Podea')
    await click('[data-finish=walnut]')
    await click('#backEdit')
    await page.waitForSelector('[data-finish=original][aria-pressed=true]')
    await click('#nextEdit')
    await page.click('#editStage', { position: { x: 165, y: 210 } })
    console.log('picked', await page.inputValue('#surfaceKey'))
    await page.selectOption('#surfaceKey', 'Sufragerie · Perete nord')
    await click('[data-category="Faianță"]')
    await click('[data-finish=jade]')
    await snap('surfaces')
    await click('#endEdit')
    await click('#roomProducts')
    await page.waitForSelector('#roomList a')
    await page.keyboard.press('Escape')
    await click('#addFurniture')
    await snap('catalog')
    assert.equal(
      await page.locator('#productGrid button').count(),
      Object.keys(require('../src/catalog/previews.json')).length,
    )
    await page.fill('#search', 'puf')
    await click('#productGrid button')
    const id = await page.inputValue('#piece')
    assert.match(id, /extra-pouf/)
    await click('#turnRight')
    await page.waitForFunction(
      () => document.querySelector('#angleInput').value === '45',
    )
    await click('#turnRight')
    await click('#hidePiece')
    await click('#backEdit')
    await click('[data-tab=save]')
    await page.fill('#editName', 'Test')
    await click('#saveAs')
    const saved = await page.inputValue('#savedList')
    assert(saved)
    await click('#endEdit')
    await click('#lockStudio')
    await page.waitForSelector('form button')
    await page.waitForLoadState()
    await unlock()
    await page.selectOption('#quickView', 'saved:' + saved)
    await click('#editHome')
    await click('[data-tab=surfaces]')
    await page.waitForSelector('[data-finish=walnut][aria-pressed=true]')
    await click('[data-tab=object]')
    await page.selectOption('#piece', id)
    assert.match(await page.textContent('#pieceSize'), /90°/)
    await click('#deletePiece')
    assert.equal(
      await page.locator('#piece option[value="' + id + '"]').count(),
      0,
    )
    await click('#backEdit')
    await page.selectOption('#piece', id)
    await click('#endEdit')
    await click('#walk')
    await page.selectOption('#quickView', '3')
    for (const i of [4, 1, 2, 0, 3]) {
      await page.selectOption('#livingLayout', String(i))
      assert(await page.isVisible('#walk.active'))
    }
    await click('#addFurniture')
    await page.setViewportSize({ width: 390, height: 820 })
    await snap('mobile')
    assert.deepEqual(errors, [])
    console.log('Access, catalog, undo, save, reload, layouts OK')
  } finally {
    await b.close()
  }
})()
