const { chromium } = require('playwright-core'),
  fs = require('fs'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] })
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    })
    p.setDefaultTimeout(7500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      window.draws = 0
      const gl = WebGL2RenderingContext.prototype
      for (const name of [
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
      ]) {
        const draw = gl[name]
        gl[name] = function (...args) {
          window.draws++
          return draw.apply(this, args)
        }
      }
    })
    await p.goto(
      require('url').pathToFileURL(process.cwd() + '/dist/index.html').href,
    )
    await p.fill(
      'input',
      fs.readFileSync('private/password.txt', 'utf8').trim(),
    )
    await p.tap('button')
    await p.waitForSelector('body[data-ready]', { timeout: 25000 })
    const snap = async (n) => {
      await p.waitForTimeout(500)
      await p.screenshot({ path: 'private/' + n + '.jpg', scale: 'css' })
    }
    const checkFold = async (expanded, x, y) => {
      assert.equal(
        await p.getAttribute('#foldEdit', 'aria-expanded'),
        String(expanded),
      )
      await p.waitForFunction(
        ([x, y]) => {
          const svg = document.querySelector('#foldEdit svg')
          if (!svg || !svg.getBoundingClientRect().width) return false
          const m = new DOMMatrix(getComputedStyle(svg).transform)
          return Math.abs(m.a - x) < 0.001 && Math.abs(m.b - y) < 0.001
        },
        [x, y],
      )
    }
    await snap('portrait')
    assert(await p.isVisible('#openMenu .menuIcon'))
    assert(!(await p.isVisible('#openMenu .closeIcon')))
    console.log(
      'viewport and buffer',
      await p.evaluate(() => [
        innerWidth,
        innerHeight,
        document.querySelector('#stage canvas').width,
      ]),
    )
    const c = await p.context().newCDPSession(p)
    const touch = (type, x, y) =>
      c.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      })
    await p.evaluate(() => (window.draws = 0))
    await touch('touchStart', 150, 390)
    await touch('touchMove', 210, 400)
    await touch('touchEnd')
    await p.waitForTimeout(650)
    console.log('draw calls for gesture', await p.evaluate(() => window.draws))
    const menu = async () => {
      if (!(await p.isVisible('#quickView'))) await p.tap('#openMenu')
      if (!(await p.isVisible('#quickView'))) await p.tap('#openMenu')
      await p.waitForSelector('#quickView')
    }
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: 100, y: 400, id: 1 },
        { x: 260, y: 400, id: 2 },
      ],
    })
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: 85, y: 400, id: 1 },
        { x: 275, y: 400, id: 2 },
      ],
    })
    await touch('touchEnd')
    await p.waitForFunction(
      () => Number(document.querySelector('#fov').value) < 76,
    )
    await menu()
    await snap('menu')
    assert(await p.isVisible('#openMenu .closeIcon'))
    assert(!(await p.isVisible('#openMenu .menuIcon')))
    await p.tap('#fieldControl button')
    await p.waitForFunction(
      () => Number(document.querySelector('#fov').value) === 76,
    )
    await p.selectOption('#quickView', 'kit')
    await menu()
    await snap('phoneKitchen')
    await p.tap('#roomProducts')
    if (!(await p.isVisible('#roomList'))) await p.tap('#roomProducts')
    await p.waitForSelector('#roomList a')
    assert.equal(await p.locator('#roomLinks a').count(), 6)
    await p.tap('#roomList button')
    await p.selectOption('#quickView', '3')
    await menu()
    await p.tap('#addFurniture')
    assert(!(await p.isVisible('#editStage')))
    await p.fill('#search', 'puf')
    await p.tap('#productGrid button')
    await snap('phoneEdit')
    await checkFold(true, 0, 1)
    assert.equal(await p.locator('#gizmo button svg').count(), 3)
    await p.tap('#turnHandle')
    assert.equal(await p.inputValue('#angleInput'), '45')
    await p.tap('#turnLeft')
    await p.tap('#turnRight')
    assert.equal(await p.inputValue('#angleInput'), '45')
    await p.tap('#precise summary')
    await p.fill('#angleInput', '33')
    await p.locator('#angleInput').blur()
    assert.equal(await p.inputValue('#angleInput'), '33')
    await p.tap('#foldEdit')
    await snap('fold')
    await checkFold(false, 0, -1)
    await p.setViewportSize({ width: 844, height: 390 })
    await snap('land')
    await checkFold(false, -1, 0)
    await p.tap('#foldEdit')
    await snap('landEdit')
    await checkFold(true, 1, 0)
    await p.tap('#endEdit')
    await menu()
    await p.selectOption('#quickView', 'kit')
    await menu()
    await snap('landKitchen')
    assert.deepEqual(errors, [])
    console.log('mobile OK')
  } finally {
    await b.close()
  }
})()
