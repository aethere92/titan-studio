const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('fs')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    args: ['--enable-gpu'],
  })
  const p = await b.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  p.setDefaultTimeout(5200)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 120))
  })
  const tap = (sel) => p.tap(sel),
    visible = (sel) => p.isVisible(sel)
  const snap = (name) =>
    p.screenshot({ path: 'private/' + name + '.jpg', scale: 'css' })
  async function menu() {
    if (!(await visible('#quickView'))) await tap('#openMenu')
    await p.waitForSelector('#quickView')
  }
  async function go(v) {
    await menu()
    await p.selectOption('#quickView', v)
    await p.waitForTimeout(300)
  }
  async function tools() {
    await menu()
    if (!(await visible('#invert'))) await tap('#more summary')
    await p.waitForSelector('#invert')
  }
  async function check(ids) {
    for (const id of ids.split(' ')) {
      const loc = p.locator('#' + id)
      assert(await loc.isVisible(), id + ' hidden')
      await loc.evaluate((el) =>
        el.scrollIntoView({ block: 'center', inline: 'nearest' }),
      )
      const result = await loc.evaluate((el) => {
        const { x, y, width: w, height: h } = el.getBoundingClientRect()
        const target = document.elementFromPoint(x + w / 2, y + h / 2)
        return {
          ok:
            x >= -1 &&
            x + w <= innerWidth + 1 &&
            y >= -1 &&
            y + h <= innerHeight + 1 &&
            el.contains(target),
          x,
          y,
          w,
          h,
          top: target?.id || target?.tagName,
        }
      })
      assert(result.ok, id + ' inaccessible ' + JSON.stringify(result))
    }
  }
  try {
    await p.goto(
      require('url').pathToFileURL(process.cwd() + '/dist/index.html').href,
    )
    await p.fill(
      'input',
      fs.readFileSync('private/password.txt', 'utf8').trim(),
    )
    await tap('form button')
    await p.waitForSelector('body[data-ready]', { timeout: 25000 })
    await snap('touchHome')
    await menu()
    await tap('#clickWalk')
    await p.touchscreen.tap(180, 405)
    assert(!(await visible('#studioEdit')))
    await menu()
    await tap('#clickWalk')
    await menu()
    await tap('#ruler')
    await p.touchscreen.tap(110, 380)
    await p.touchscreen.tap(210, 393)
    assert.match(await p.textContent('#distance'), /cm/)
    await snap('phoneRuler')
    await tap('#survey button:last-child')
    await menu()
    await tap('#model')
    await menu()
    await check('wallHeight ruler')
    await tap('#openMenu')
    await p.locator('#wallHeight').fill('45')
    await snap('phoneWalls')
    await menu()
    await tap('#walk')
    await p.waitForTimeout(300)
    await p.touchscreen.tap(180, 405)
    await p.waitForSelector('#piece')
    console.log('direct touch', await p.inputValue('#piece'))
    await tap('#endEdit')
    for (const [w, h] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [768, 1024],
      [390, 844],
    ]) {
      await p.setViewportSize({ width: w, height: h })
      await p.waitForTimeout(250)
      await menu()
      await check(
        'model plan walk ruler clickWalk quickView roomProducts finishes addFurniture editHome projects measure lockStudio photo fov livingLayout overview',
      )
      await tools()
      await check(
        'ikea invert conceptButton showWoW countBilly liftDesk doorSide mapToggle padToggle',
      )
      await snap('tools' + w)
      await tap('#openMenu')
      await menu()
      await tap('#editHome')
      await check('editRegion backEdit nextEdit endEdit piece')
      const row = await p
        .locator('#editRegion,#backEdit,#nextEdit,#endEdit')
        .evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect().toJSON()),
        )
      assert(
        row.every((r, i) => !i || r.x >= row[i - 1].right - 1),
        'Editor header overlap',
      )
      await p.selectOption('#piece', 'sofa')
      await check('hidePiece turnLeft turnRight rotatePiece')
      await tap('#hidePiece')
      assert(!(await visible('#turnRight')))
      await tap('#hidePiece')
      await tap('#precise summary')
      await check('posX posY angleInput snapEdges restorePiece')
      await tap('[data-tab=surfaces]')
      await check('surfaceKey')
      await tap('[data-tab=save]')
      await check('savedList editName saveAs sharePlan')
      if (!(await visible('#downloadPlan'))) await tap('#projectTools summary')
      await check('downloadPlan loadPlan resetEdit')
      await tap('[data-tab=catalog]')
      await check('search')
      await snap('cat' + w)
      await tap('#endEdit')
      console.log(w, h, 'controls OK')
    }
    for (const v of ['kit', 'bed', 'bath', 'wash', 'hall', 'balcony', '3']) {
      await go(v)
      await menu()
      await check('quickView livingLayout measure roomProducts editHome photo')
      if (v === 'kit') await check('livingLayout material kv kd kf kw')
      if (v === 'bed') await check('btv bview bpax bshop')
      if (v === 'bath' || v === 'wash') await check('wetNext wash wetInfo')
      await tools()
      await check('invert')
    }
    console.log('all rooms')
    for (const [v, id] of [
      ['kit', 'kf'],
      ['kit', 'kd'],
      ['kit', 'kw'],
      ['kit', 'material'],
      ['bed', 'bpax'],
      ['bath', 'wetNext'],
    ]) {
      await go(v)
      await menu()
      await tap('#' + id)
    }
    await menu()
    await p.selectOption('#quickView', 'kit')
    await menu()
    await tap('#kd')
    await menu()
    await tap('#kf')
    await go('kit')
    await p.touchscreen.tap(188, 493)
    await p.waitForSelector('#piece')
    assert.equal(await p.inputValue('#piece'), 'cabinets')
    await tap('#endEdit')
    await go('3')
    await tools()
    await tap('#invert')
    assert.equal(await p.getAttribute('#invert', 'aria-pressed'), 'true')
    await tools()
    await tap('#invert')
    assert.equal(await p.getAttribute('#invert', 'aria-pressed'), 'false')
    await tools()
    await tap('#mapToggle')
    await p.waitForSelector('#map')
    await tools()
    await tap('#padToggle')
    assert(!(await visible('#pad')))
    await tools()
    await tap('#padToggle')
    await p.waitForSelector('#pad')
    await menu()
    await tap('#addFurniture')
    await p.selectOption('select[aria-label="Categorie"]', 'Colțar')
    await p.selectOption('select[aria-label="Magazin"]', 'JYSK')
    await p.fill('[aria-label="Lățime maximă în cm"]', '230')
    await p.fill('#search', 'egense')
    await snap('mobileEgense')
    assert.equal(await p.locator('#productGrid button').count(), 1)
    await tap('#productGrid button')
    await p.waitForSelector('.productLink')
    assert.match(await p.inputValue('#piece'), /j-coltar-egense/)
    await snap('placedEgense')
    await tap('#turnRight')
    await tap('[data-tab=catalog]')
    await tap('button:text-is("Resetează")')
    await p.fill('#search', 'BILLY 237')
    assert((await p.locator('#productGrid button').count()) >= 2)
    await tap('#productGrid button')
    assert.match(await p.inputValue('#piece'), /extra-i-/)
    for (const id of [
      'tub',
      'vanity',
      'toilet',
      'fridge',
      'kitchenRun',
      'cabinets',
      'bed',
      'pax',
      'sofa',
      'media',
      'office',
      'laundry',
    ]) {
      await p.selectOption('#piece', id)
      assert.equal(await p.inputValue('#piece'), id)
    }
    await tap('[data-tab=save]')
    await p.fill('#editName', 'Mobil')
    await tap('#saveAs')
    const saved = await p.inputValue('#savedList')
    assert(saved)
    await tap('#endEdit')
    await menu()
    await p.selectOption('#livingLayout', saved)
    await menu()
    await tap('#editHome')
    assert(await p.locator('#piece option[value*="egense"]').count())
    await tap('[data-tab=surfaces]')
    await p.selectOption('#surfaceKey', 'Sufragerie · Podea')
    await tap('[data-finish=walnut]')
    await p.waitForSelector('[data-finish=walnut][aria-pressed=true]')
    await tap('#endEdit')
    for (const [v, dialog] of [
      ['kit', 'kplan'],
      ['bed', 'bedplan'],
      ['bath', 'wetPlan'],
      ['3', 'measurements'],
    ]) {
      await go(v)
      await menu()
      await tap('#measure')
      await p.waitForSelector('#' + dialog + '[open]')
      await tap('#' + dialog + ' .row button')
    }
    await menu()
    await tap('#photo')
    await p.waitForSelector('#source[open]')
    await tap('#source .row button')
    for (const id of ['model', 'plan']) {
      await menu()
      await tap('#' + id)
      await menu()
      await check('minus plus left right tag home')
      await tap('#plus')
      await tap('#minus')
      await tap('#home')
    }
    await menu()
    await tap('#walk')
    await p.waitForSelector('#pad')
    assert.deepEqual(errors, [])
    console.log('touch selection, items, projects and materials OK')
  } catch (e) {
    await snap('phoneError')
    throw e
  } finally {
    await b.close()
  }
})()
