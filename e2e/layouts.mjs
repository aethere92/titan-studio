import { chromium, webkit } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Use the same offline encrypted bundle as test:pages, with isolated browser storage.
const url = 'https://studio.test/titan-studio/'
const password = process.env.STUDIO_PASSWORD ?? readFileSync('private/password.txt', 'utf8').trim()
const legacy = JSON.stringify({ seed: 3, activeId: 'old', variants: [{ id: 'old', name: 'Acasă', design: {
  items: [{ product: 'speaker', x: 4802, y: 1200, owned: true }, { product: 'tv-55', x: 2700, y: 3400 }],
} }] })

async function test(browser, mobile) {
  try {
    const p = await browser.newPage({ viewport: mobile ? { width: 402, height: 735 } : { width: 1350, height: 850 }, hasTouch: mobile, isMobile: mobile })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.route('**/*', route => route.request().url().split('#')[0] === url
      ? route.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' })
      : route.abort())
    p.setDefaultTimeout(12000)
    const click = name => p.getByRole('button', { name, exact: true }).click()
    const menu = async (label, action) => {
      await click('Opțiuni pentru ' + label)
      await p.getByRole('menuitem', { name: action }).click()
    }
    const unlock = async () => {
      await p.locator('input[type=password]').fill(password)
      await p.keyboard.press('Enter')
      await p.getByRole('radio', { name: 'Plan', exact: true }).click()
    }
    const saved = () => p.waitForFunction(() => document.querySelector('aside')?.textContent.includes('Salvată local'))
    const check = () => p.evaluate(() => JSON.parse(localStorage.getItem('titan-studio.v3')).variants[0])
    await p.goto(url)
    await p.evaluate(s => localStorage.setItem('titan-studio.v2', s), legacy)
    await unlock()
    await p.locator('[data-product="speaker"]').click()
    if (mobile) await click('Detalii')
    const lock = p.getByRole('checkbox', { name: 'Blochează poziția' })
    await lock.check()
    assert.ok(await p.getByRole('slider', { name: 'Rotire' }).isDisabled())
    await p.keyboard.press('ArrowRight')
    await lock.uncheck()
    await click('Amenajări')
    await menu('Acasă', 'Creează punct de revenire')
    await p.getByRole('textbox', { name: 'Nume' }).fill('Inițial')
    await click('Salvează')
    await saved()
    await p.locator('[data-setup=l-cinema]').click()
    await p.getByRole('checkbox', { name: 'Păstrează piesele deținute' }).uncheck()
    await click('Salvează ca nouă')
    await click('Salvează')
    if (mobile) await click('Amenajări')
    await saved()
    await menu('Cinema', 'Adaugă la favorite')
    await saved()
    assert.ok((await check()).layouts.some(l => l.active && l.favorite && l.name === 'Cinema'))
    await p.reload()
    await unlock()
    await click('Amenajări')
    await p.locator('aside button[aria-pressed=false]').filter({ hasText: 'Acasă' }).first().click()
    await saved()
    const data = await check()
    assert.equal(data.design.items.length, 2)
    assert.equal(data.design.items.find(i => i.product === 'speaker').x, 4802)
    await menu('Acasă', /Istoric/)
    await p.getByText('Inițial', { exact: true }).waitFor()
    await p.getByRole('button', { name: 'Restaurează' }).first().click()
    await click('Amenajare nouă')
    await p.getByRole('textbox', { name: 'Nume' }).fill('Loc liber')
    await p.getByLabel('Pornește de la').selectOption('empty')
    await click('Creează amenajarea')
    await saved()
    assert.equal((await check()).design.items.length, 1)
    await menu('Loc liber', 'Șterge amenajarea')
    await click('Șterge definitiv')
    await saved()
    assert.equal((await check()).design.items.length, 2)
    await menu('Cinema', 'Trimite camera')
    const link = await p.getByRole('textbox', { name: 'Linkul amenajării' }).inputValue()
    assert.ok(link.startsWith(url + '#plan=v2.'))
    await p.keyboard.press('Escape')
    await p.goto(link)
    await click('Salvează la mine')
    await saved()
    const shared = await check()
    assert.equal(shared.layouts.length, data.layouts.length + 1)
    assert.equal(shared.design.items.filter(i => i.product === 'tv-55').length, 1)
    assert.equal(await p.evaluate(() => localStorage.getItem('titan-studio.v2')), legacy)
    assert.deepEqual(errors, [])
    console.log('✓', mobile ? 'WebKit touch' : 'Edge', 'migration, preview, favorite, reload, history, create, delete, share')
  } finally { await browser.close() }
}
await test(await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), false)
await test(await webkit.launch(), true)
