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
    // A canvas can be mounted before the first mesh reaches the screen.
    await p.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype
      for (const key of ['drawElements', 'drawArrays']) {
        const original = proto[key]
        proto[key] = function (...args) {
          const result = original.apply(this, args)
          if (this.canvas instanceof HTMLCanvasElement) this.canvas.dataset.rendered = 'true'
          return result
        }
      }
    })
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
    await input.fill('măsuță ovală')
    await hit(p.locator('[data-product="l-oval"]'))
    const drawer = p.locator('aside[data-drawer][data-level]')
    await drawer.waitFor()
    const modal = p.getByRole('dialog')
    const pick = (label, name) => modal.getByRole('group', { name: label, exact: true }).getByRole('button', { name, exact: true })
    const choose = (label, name) => hit(pick(label, name))
    const checked = async (label, name) => assert.equal(await pick(label, name).getAttribute('aria-pressed'), 'true')
    const open = async () => {
      await click('Configurează piesa')
      await modal.locator('canvas[data-rendered]').waitFor()
    }
    await open()
    await checked('Formă', 'Ovală')
    await choose('Formă', 'Organică')
    await choose('Material blat', 'Nuc')
    await click('Aplică')
    await open()
    await checked('Formă', 'Organică')
    await checked('Material blat', 'Nuc')
    await modal.getByText('Măsuță organică · nuc', { exact: true }).waitFor()
    await choose('Formă', 'Duo')
    await click('Anulează')
    await open()
    await checked('Formă', 'Organică')
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    if (process.env.SHOTS) await p.screenshot({ path: 'private/living-' + (mobile ? 'mobile' : 'desktop') + '.png' })
    await click('Anulează')
    assert.deepEqual(errors, [])
    console.log(mobile ? 'WebKit' : 'Edge', '✓ living')
  } finally {
    await browser.close()
  }
}
