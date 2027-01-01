import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

for (const mobile of [false, true]) {
  const browser = mobile
    ? await webkit.launch()
    : await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(12000)
    const url = 'https://studio.test/titan-studio/'
    await p.route(/^https?:/, r =>
      r.request().url() === url ? r.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' }) : r.abort(),
    )
    await p.goto(url)
    const button = name => p.getByRole('button', { name, exact: true })
    const hit = locator => (mobile ? locator.tap() : locator.click())
    const click = name => hit(button(name))
    await click('Continuă local')
    await hit(p.getByRole('radio', { name: 'Plan', exact: true }))
    await hit(p.locator('header button').first())
    await hit(p.getByRole('menuitemradio', { name: /Exemplu/ }))
    await click('Obiecte')
    const panel = p.getByRole('complementary', { name: 'Obiecte', exact: true }),
      input = panel.getByRole('searchbox')
    p.on('console', m => {
      if (m.type() === 'error' && /shader|webgl/i.test(m.text())) errors.push(m.text())
    })
    await input.fill('insulă')
    await hit(p.locator('[data-product="k-island"]'))
    const drawer = p.locator('aside[data-drawer][data-level]')
    await drawer.waitFor()
    await click('Warm Japandi')
    const field = name => drawer.getByRole('combobox', { name, exact: true })
    assert.equal(await field('Fronturi').inputValue(), 'walnut')
    assert.equal(await field('Material blat').inputValue(), 'travertine')
    await field('Decupaj').selectOption('sink')
    await field('Cuve').selectOption('2')
    await field('Baterie').selectOption('straight')
    await field('LED la soclu').selectOption('on')
    await field('Temperatură · K').selectOption('4000')
    await field('Profil front').selectOption('fluted')
    await field('Blat pe lateral').selectOption('both')
    await hit(p.getByRole('radio', { name: '3D', exact: true }))
    await p.locator('main canvas').first().waitFor()
    await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
    await field('Decupaj').selectOption('hob')
    await field('Tip plită').selectOption('gas')
    await field('Zone de gătit').selectOption('5')
    await click('Oak & Graphite')
    assert.equal(await field('Material blat').inputValue(), 'graphite')
    assert.equal(await field('Zone de gătit').inputValue(), '5')
    if (mobile) await p.setViewportSize({ width: 320, height: 680 })
    await p.waitForTimeout(300)
    assert.ok(await drawer.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    if (process.env.SHOTS) await p.screenshot({ path: 'private/kitchen-' + mobile + '.png' })
    await click('Duplică')
    const scope = drawer.getByRole('checkbox', { name: /Aplică stilul în toată camera/ })
    await scope.check()
    await click('Walnut & Ivory')
    assert.equal(await field('Fronturi').inputValue(), 'dark')
    await click('Anulează (Ctrl+Z)')
    assert.equal(await field('Fronturi').inputValue(), 'oak')
    assert.deepEqual(errors, [])
    console.log(mobile ? 'WebKit' : 'Edge', '✓ kitchen')
  } finally {
    await browser.close()
  }
}
