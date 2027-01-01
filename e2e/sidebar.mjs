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
    if (mobile) {
      await hit(p.getByRole('radio', { name: '3D', exact: true }))
      const canvas = p.locator('main canvas').first()
      await canvas.waitFor()
      await p.getByText('Se pregătește vederea 3D…').waitFor({ state: 'hidden' })
      const grip = panel.getByRole('button', { name: /obiectele$/ }).first()
      const buffer = () => canvas.evaluate(el => [el.width, el.height])
      const initial = await buffer()
      const start = await grip.boundingBox()
      await p.mouse.move(start.x + 40, start.y + 15)
      await p.mouse.down()
      await p.mouse.move(start.x + 40, start.y + 65)
      await grip.dispatchEvent('pointercancel')
      await p.mouse.up()
      assert.equal((await grip.boundingBox()).y, start.y)
      for (const [dy, level] of [
        [-130, 2],
        [155, 1],
      ]) {
        const { x, y } = await grip.boundingBox()
        await p.mouse.move(x + 40, y + 15)
        await p.mouse.down()
        await p.mouse.move(x + 40, y + 15 + dy)
        await p.waitForFunction(
          ({ y, dy }) => Math.abs(document.querySelector('[data-object-sheet]').getBoundingClientRect().top - y - dy) < 2,
          { y, dy },
        )
        assert.deepEqual(await buffer(), initial)
        await p.mouse.up()
        await p.waitForFunction(
          level =>
            document.querySelector('[data-object-sheet]').dataset.objectSheet === String(level) &&
            !document.querySelector('[data-panel]').style.getPropertyValue('--drag-height'),
          level,
        )
        assert.deepEqual(await buffer(), initial)
      }
      await hit(p.getByRole('radio', { name: 'Plan', exact: true }))
    }
    const scroll = () =>
      panel
        .locator('[data-card]')
        .first()
        .evaluate(el => el.parentElement.parentElement.scrollTop)
    await panel
      .locator('[data-card]')
      .first()
      .evaluate(el => (el.parentElement.parentElement.scrollTop = 505))
    await p.waitForTimeout(100)
    const top = await scroll()
    assert.ok(top > 400)
    await click('În proiect')
    await click('Catalog')
    assert.equal(await scroll(), top)
    await input.fill('80 cm')
    const first = panel.locator('[data-card="billy-80-oak"]')
    await first.waitFor()
    await input.fill('80x28')
    if (mobile) {
      await p.evaluate(() => {
        Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 420 })
        window.visualViewport.dispatchEvent(new Event('resize'))
      })
      await p.waitForFunction(() => document.documentElement.hasAttribute('data-keyboard'))
      assert.ok(await first.evaluate(el => el.parentElement.parentElement.clientHeight >= el.clientHeight * 2))
      await p.evaluate(() => {
        Reflect.deleteProperty(window.visualViewport, 'height')
        window.visualViewport.dispatchEvent(new Event('resize'))
      })
    }
    await click('În proiect')
    await click('Catalog')
    assert.equal(await input.inputValue(), '80x28')
    await hit(first.getByRole('button', { name: /Adaugă la favorite/ }))
    await click('Favorite')
    await p.waitForFunction(() => document.querySelectorAll('[data-card]').length === 1)
    await hit(first.getByRole('button', { name: /Previzualizează/ }))
    const dialog = p.getByRole('dialog')
    await dialog.locator('canvas').waitFor()
    await p.waitForTimeout(700)
    if (process.env.SHOTS) await dialog.screenshot({ path: 'private/preview' + mobile + '.png' })
    await click('Închide')
    await click('Adaugă mai multe')
    await hit(first.locator('[data-product]'))
    await hit(first.locator('[data-product]'))
    await first.getByText('×4').waitFor()
    await click('Adaugă mai multe')
    await click('Recente')
    await first.waitFor()
    await click('Resetează')
    await click('Filtre')
    await dialog.getByRole('textbox', { name: 'Lățime' }).fill('40')
    await hit(dialog.getByRole('button', { name: /Vezi rezultate/ }))
    await input.fill('billy')
    await p.waitForFunction(
      () =>
        document.querySelectorAll('[data-card]').length > 0 &&
        [...document.querySelectorAll('[data-card]')].every(el => el.innerText.includes('40 ×')),
    )
    await click('În proiect')
    const options = panel.getByRole('button', { name: /Opțiuni BILLY 80/ }).first()
    await hit(options)
    await hit(p.getByRole('menuitem', { name: 'Redenumește' }))
    await dialog.getByLabel('Nume').fill('Raft stânga')
    await click('Salvează')
    await click('Localizează Raft stânga')
    await p.getByRole('heading', { name: 'Raft stânga' }).waitFor()
    await click('Deselectează')
    await click('Selectare multiplă')
    await click('Raft stânga')
    await hit(panel.getByRole('button', { name: /^BILLY 80/ }).first())
    await click('Încheie selectarea')
    await click('Grupează')
    await click('Deselectează tot')
    await click('Opțiuni Grup')
    await hit(p.getByRole('menuitem', { name: 'Redenumește' }))
    await dialog.getByLabel('Nume').fill('Biblioteca mare')
    await click('Salvează')
    await click('Opțiuni Biblioteca mare')
    await hit(p.getByRole('menuitem', { name: 'Ascunde grupul' }))
    await panel.getByLabel('Stare obiecte').selectOption('hidden')
    await button('Arată Raft stânga').waitFor({ state: 'attached' })
    if (mobile) {
      await p.setViewportSize({ width: 320, height: 568 })
      await p.waitForFunction(() => innerWidth === 320)
      await click('Catalog')
      await click('Resetează')
      assert.ok(
        await panel.evaluate(el =>
          [el, ...el.querySelectorAll('select,article')].every(node => node.scrollWidth <= node.clientWidth + 1),
        ),
      )
      await p.setViewportSize({ width: 844, height: 390 })
      await p.waitForFunction(() => innerWidth > innerHeight)
      assert.ok(await panel.evaluate(el => el.scrollHeight <= el.clientHeight + 1))
    }
    assert.deepEqual(errors, [])
    console.log(mobile ? 'WebKit' : 'Edge', '✓ sidebar')
  } finally {
    await browser.close()
  }
}
