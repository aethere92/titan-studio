// Exercise the encrypted entry point, including the transition out of the password form.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'

const url = 'https://studio.test/titan-studio/'
const password = process.env.STUDIO_PASSWORD ?? readFileSync('private/password.txt', 'utf8').trim()

// Desktop WebKit has no iOS browser bars. Change only the visible area, leaving
// innerHeight, CSS media queries and the layout viewport at their original size.
async function visibleArea(page, height, top = 0) {
  await page.evaluate(({ height, top }) => {
    const viewport = window.visualViewport
    for (const [key, value] of Object.entries({ height, offsetTop: top })) {
      if (height) Object.defineProperty(viewport, key, { configurable: true, value })
      else Reflect.deleteProperty(viewport, key)
    }
    viewport.dispatchEvent(new Event('resize'))
  }, { height, top })
}

async function checkBounds(page) {
  const clipped = await page.evaluate(() => {
    const { width, height, offsetTop } = window.visualViewport
    return ['#root', 'header', 'main', 'nav', 'aside'].filter(selector => {
      const el = document.querySelector(selector)
      if (!el && selector === 'aside') return false
      const box = el.getBoundingClientRect()
      return box.left < -1 || box.right > width + 1 || box.top < offsetTop - 1 ||
        box.bottom > offsetTop + height + 1 || !box.height || el.scrollWidth > el.clientWidth + 1
    })
  })
  assert.deepEqual(clipped, [], 'Studio outside the visible viewport')
}

async function rotate(page) {
  const card = page.locator('aside')
  const initial = await card.boundingBox()
  for (const angle of [45, 90, 135, 0]) {
    await card.getByRole('slider', { name: 'Rotire' }).fill(String(angle))
    if (angle === 45) assert.match(await card.getByRole('status').textContent(), /Intră în perete.*Riflaj/)
    assert.deepEqual(await card.boundingBox(), initial, 'Inspector moved during rotation')
    await checkBounds(page)
  }
}

async function test(browser, mobile) {
  try {
    const page = await browser.newPage({
      viewport: mobile ? { width: 402, height: 874 } : { width: 1400, height: 840 },
      hasTouch: mobile, isMobile: mobile,
    })
    await page.route(/^https?:/, route => route.request().url() === url
      ? route.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' })
      : route.abort())
    await page.addInitScript(() => {
      const items = [{ product: 'speaker', x: 4800, y: 230 }, { product: 'slats', x: 4800, y: 15 }]
      localStorage.setItem('titan-studio.v2', JSON.stringify({
        seed: 3, variants: [{ id: 'one', name: 'Boxă', design: { items } }],
      }))
    })
    await page.goto(url)
    const input = page.locator('input[type=password]')
    if (mobile) {
      assert.ok(await input.evaluate(el => !el.matches(':focus') && parseFloat(getComputedStyle(el).fontSize) >= 16))
    }
    await input.fill(password)
    if (mobile) await visibleArea(page, 416, 62)
    await page.keyboard.press('Enter')
    await page.waitForSelector('#root header')
    await checkBounds(page)
    if (mobile) {
      for (const height of [754, 824, 630]) {
        await visibleArea(page, height)
        assert.equal(await page.evaluate(() => innerHeight), 874)
        await checkBounds(page)
      }
    }
    await page.getByRole('radio', { name: 'Plan', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('[data-product="speaker"]')?.getBoundingClientRect().width > 5)
    await page.locator('[data-product="speaker"]').click()
    await page.locator('aside').waitFor()
    if (mobile) await page.getByRole('button', { name: 'Detalii' }).click()
    await rotate(page)
    if (mobile) {
      await visibleArea(page, 408, 76)
      await checkBounds(page)
      await visibleArea(page, null)
      await page.setViewportSize({ width: 874, height: 354 })
      await page.waitForFunction(() => innerWidth > innerHeight)
      await rotate(page)
    }
    console.log(mobile ? '✓ WebKit touch, password, browser bars, keyboard, portrait and landscape' : '✓ Edge desktop, rotation and overlapping objects')
  } finally {
    await browser.close()
  }
}

await test(await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), false)
await test(await webkit.launch(), true)
