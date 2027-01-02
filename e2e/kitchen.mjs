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
    const modal = p.getByRole('dialog')
    const pick = (label, name) => modal.getByRole('group', { name: label, exact: true }).getByRole('button', { name, exact: true })
    const choose = (label, name) => hit(pick(label, name))
    const checked = async (label, name) => assert.equal(await pick(label, name).getAttribute('aria-pressed'), 'true')
    const preset = name => hit(modal.getByRole('button', { name: new RegExp(name) }))
    const open = async () => {
      await click('Configurează piesa')
      await modal.locator('canvas').waitFor()
    }
    await open()
    await click('Finisaje')
    await checked('Fronturi', 'Original')
    await choose('Fronturi', 'Nuc')
    await choose('Culori simple', 'Salvie')
    assert.equal(await pick('Fronturi', 'Nuc').getAttribute('aria-pressed'), 'false')
    await checked('Culori simple', 'Salvie')
    await click('Stil')
    await preset('Warm Japandi')
    await click('Finisaje')
    await checked('Fronturi', 'Nuc')
    await click('Blat')
    await checked('Material blat', 'Travertin')
    await choose('Material blat', 'Marmură albă')
    await choose('Blat pe lateral', 'Ambele')
    await click('Dotări')
    await choose('Decupaj', 'Chiuvetă')
    await choose('Cuve', '2')
    await choose('Baterie', 'Dreaptă')
    await click('Soclu și LED')
    await choose('LED la soclu', 'Pornit')
    await choose('Temperatură · K', '4000')
    await click('Corp')
    await choose('Profil front', 'Riflat')
    await click('Aplică')
    assert.equal(await drawer.getByText('Aspect și materiale').count(), 0)
    await hit(p.getByRole('radio', { name: '3D', exact: true }))
    await p.locator('main canvas').first().waitFor()
    await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
    await open()
    await click('Dotări')
    await checked('Cuve', '2')
    await choose('Decupaj', 'Plită')
    await choose('Tip plită', 'Gaz')
    await choose('Zone de gătit', '5')
    await click('Stil')
    await preset('Oak & Graphite')
    await click('Dotări')
    await checked('Zone de gătit', '5')
    await click('Blat')
    await checked('Material blat', 'Piatră gri')
    for (const name of ['Nuc închis', 'Stejar auriu', 'Stejar deschis']) {
      await choose('Material blat', name)
      await checked('Material blat', name)
      await choose('Direcția fibrei blatului', 'Față–spate')
      await checked('Direcția fibrei blatului', 'Față–spate')
      if (process.env.SHOTS && !mobile) {
        await p.waitForTimeout(300)
        await modal.screenshot({path:'private/across-'+name+'.png'})
      }
      await choose('Direcția fibrei blatului', 'Stânga–dreapta')
      if (process.env.SHOTS && !mobile) {
        await p.waitForTimeout(300)
        await modal.screenshot({ path: 'private/worktop-' + name + '.png' })
      }
    }
    if (mobile) await p.setViewportSize({ width: 320, height: 680 })
    await p.waitForTimeout(500)
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1))
    if (process.env.SHOTS) await p.screenshot({ path: 'private/config-' + mobile + '.png' })
    if (mobile) {
      await p.setViewportSize({ width: 844, height: 390 })
      await click('Recentrează previzualizarea')
      await choose('Material blat', 'Lemn clasic')
      await checked('Material blat', 'Lemn clasic')
      assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1))
      await p.setViewportSize({ width: 320, height: 680 })
    }
    await click('Anulează')
    await open()
    await click('Blat')
    await checked('Material blat', 'Marmură albă')
    await click('Anulează')
    await click('Duplică')
    await open()
    await modal.getByRole('checkbox', { name: /Aplică stilul în toată camera/ }).check()
    await preset('Walnut & Ivory')
    await hit(modal.getByRole('button', { name: /^Aplică \(/ }))
    await click('Anulează (Ctrl+Z)')
    await open()
    await click('Finisaje')
    await checked('Fronturi', 'Nuc')
    await click('Anulează')
    assert.deepEqual(errors, [])
    console.log(mobile ? 'WebKit' : 'Edge', '✓ kitchen')
  } finally {
    await browser.close()
  }
}
