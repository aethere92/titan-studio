import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const url = 'https://studio.test/titan-studio/'
const password = process.env.STUDIO_PASSWORD ?? readFileSync('private/password.txt', 'utf8').trim()

async function checkStage(p, touch) {
  await p.waitForFunction(() => {
    const rect = document.querySelector('main canvas')?.getBoundingClientRect()
    const { width, height, offsetTop } = visualViewport
    return rect && Math.abs(rect.width - width) < 2 && Math.abs(rect.height - height) < 2 && Math.abs(rect.top - offsetTop) < 2
  })
  assert.equal(await p.locator('header:visible, nav:visible, aside:visible, [aria-label="Plan 2D"]:visible').count(), 0)
  const controls = await p.locator('main button:visible, [role=application]:visible').evaluateAll(nodes =>
    nodes.map(el => {
      const { left, right, top, bottom, width, height } = el.getBoundingClientRect()
      const v = visualViewport
      return width >= 44 && height >= 44 && left >= 0 && right <= v.width && top >= v.offsetTop && bottom <= v.offsetTop + v.height &&
        el.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
    }))
  assert.deepEqual(controls, touch ? [true, true] : [true])
}

async function test(browser, touch) {
  try {
    const p = await browser.newPage({ viewport: touch ? { width: 402, height: 874 } : { width: 1360, height: 800 }, isMobile: touch, hasTouch: touch })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(15000)
    await p.route(/^https?:/, r => r.request().url() === url
      ? r.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' }) : r.abort())
    if (touch) await p.addInitScript(() => {
      // iPhone-style WebKit without the element fullscreen API.
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
      Object.defineProperty(navigator, 'standalone', { value: sessionStorage.getItem('standalone') === 'yes' })
    })
    await p.goto(url)
    assert.equal(await p.locator('meta[name=apple-mobile-web-app-capable]').getAttribute('content'), 'yes')
    await p.locator('input[type=password]').fill(password)
    await p.keyboard.press('Enter')
    const button = name => p.getByRole('button', { name, exact: true })
    const enter = button('Tur pe ecran complet'), exit = button('Ieși din ecran complet')
    const press = locator => touch ? locator.tap() : locator.click()
    const pose = () => p.evaluate(() => window.__walker())
    await p.waitForSelector('main canvas')
    await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
    await press(button('Obiecte'))
    const before = await pose()
    await press(enter)
    await exit.waitFor()
    if (!touch) await p.waitForFunction(() => document.fullscreenElement === document.documentElement)
    await checkStage(p, touch)
    assert.deepEqual(await pose(), before)
    if (touch) {
      await p.evaluate(() => {
        Object.defineProperty(visualViewport, 'height', { configurable: true, value: 743 })
        Object.defineProperty(visualViewport, 'offsetTop', { configurable: true, value: 42 })
        visualViewport.dispatchEvent(new Event('resize'))
      })
      await checkStage(p, true)
      await p.evaluate(() => {
        Reflect.deleteProperty(visualViewport, 'height')
        Reflect.deleteProperty(visualViewport, 'offsetTop')
        visualViewport.dispatchEvent(new Event('resize'))
      })
      const pad = await p.getByRole('application', { name: 'Joystick pentru mers' }).boundingBox()
      const cx = pad.x + pad.width / 2, cy = pad.y + pad.height / 2
      await p.mouse.move(cx, cy)
      await p.mouse.down()
      await p.mouse.move(cx, cy - 40)
      await p.waitForFunction(({ x, y }) => Math.hypot(window.__walker().x - x, window.__walker().y - y) > 10, before)
      await p.mouse.up()
      await p.setViewportSize({ width: 874, height: 354 })
      await checkStage(p, true)
    }
    await p.keyboard.down('ArrowLeft')
    await p.waitForFunction(yaw => window.__walker().yaw !== yaw, before.yaw)
    await p.keyboard.up('ArrowLeft')
    const rotated = await pose()
    await press(exit)
    await enter.waitFor()
    await p.waitForFunction(() => !document.fullscreenElement)
    await p.locator('aside').waitFor()
    assert.deepEqual(await pose(), rotated)
    await press(button('Obiecte'))

    if (!touch) {
      await press(enter)
      await p.waitForFunction(() => document.fullscreenElement)
      await p.evaluate(() => document.exitFullscreen())
      await enter.waitFor()
      // The browser may implement the API but reject the request.
      await p.evaluate(() => { document.documentElement.requestFullscreen = () => Promise.reject(new Error('Denied')) })
    }
    if (touch) {
      // A new launch from the iPhone Home Screen should not suggest installation.
      await p.evaluate(() => sessionStorage.setItem('standalone', 'yes'))
      await p.reload()
      await p.locator('input[type=password]').fill(password)
      await p.keyboard.press('Enter')
      await enter.waitFor()
      await press(enter)
      await checkStage(p, true)
      assert.equal(await p.getByText(/Pentru tur fără barele Safari/).count(), 0)
      await press(exit)
    }
    await p.getByRole('radio', { name: 'Split', exact: true }).click()
    await press(button('Plimbă-te aici'))
    await press(enter)
    await checkStage(p, touch)
    await p.keyboard.press('Escape')
    await p.locator('[aria-label="Plan 2D"]').waitFor()
    await enter.waitFor()
    assert.deepEqual(errors, [])
    console.log('✓', touch ? 'WebKit touch, visible viewport and rotation' : 'Edge native, browser exit and denied request', '· tour, controls, pose, editor and split')
  } finally { await browser.close() }
}

await test(await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] }), false)
await test(await webkit.launch(), true)
