const { chromium } = require('playwright-core')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const url = 'https://aethere92.github.io/titan-studio/'
const password =
  process.env.STUDIO_PASSWORD ||
  fs.readFileSync('private/password.txt', 'utf8').trim()
;(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    args: ['--enable-gpu'],
  })
  const errors = []
  async function open(ctx, href = url) {
    if (!process.env.LIVE_TEST)
      await ctx.route(url + '**', (route) =>
        route.fulfill({ path: 'dist/index.html', contentType: 'text/html' }),
      )
    const p = await ctx.newPage()
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 100))
    })
    p.setDefaultTimeout(16000)
    await p.goto(href)
    await p.fill('input[type=password]', password)
    await p.click('form button')
    await p.waitForSelector('body[data-ready]', { timeout: 26000 })
    if (href.includes('#')) await p.waitForSelector('#editName')
    return p
  }
  async function share(p) {
    await p.click('#sharePlan')
    const link = await p.inputValue('[aria-label="Link de partajare"]')
    assert(
      link.startsWith(url + '#proiect=') &&
        !link.includes('Mesteacăn') &&
        !link.includes(password),
    )
    return link
  }
  try {
    const owner = await b.newContext({ viewport: { width: 1250, height: 800 } })
    const p = await open(owner)
    await p.selectOption('#quickView', 'kit')
    await p.selectOption('#livingLayout', 'japandi')
    await p.waitForTimeout(1100)
    await p.screenshot({ path: 'private/japandi.jpg' })
    await p.click('#projects')
    await p.fill('#editName', 'Mesteacăn')
    await p.click('#saveAs')
    await p.waitForSelector('#saveActive')
    const saved = await p.inputValue('#savedList')
    const link = await share(p)
    await p.click('#endEdit')
    await p.selectOption('#quickView', 'kit')
    await p.click('#material')
    await p.click('#projects')
    await p.click('#saveActive')
    await p.close()
    console.log('Stored and shared')
    const guest = await b.newContext()
    const q = await open(guest, link)
    assert.equal(await q.inputValue('#editName'), 'Mesteacăn')
    assert.equal(
      await q.getAttribute('#livingStyle', 'data-kitchen'),
      'japandi',
    )
    await q.click('#saveAs')
    await q.waitForSelector('#saveActive')
    await q.click('#endEdit')
    await q.selectOption('#quickView', 'kit')
    await q.selectOption('#livingLayout', 'classic')
    await q.click('#material')
    await q.click('#projects')
    const reply = await share(q)
    await q.close()
    console.log('Opened in independent browser and replied')
    const r = await open(owner, reply)
    await r.waitForSelector('#mergePlan')
    const conflict = r
      .locator('label')
      .filter({ hasText: 'modificat de amândoi' })
      .locator('input')
    assert.equal(await conflict.isChecked(), false)
    await r.click('#mergePlan')
    assert.equal(
      await r.getAttribute('#livingStyle', 'data-kitchen'),
      'classic',
    )
    assert.match(await r.textContent('#material'), /deschis/)
    await r.click('#saveAs')
    assert.notEqual(await r.inputValue('#savedList'), saved)
    await r.click('#endEdit')
    await r.selectOption('#quickView', '3')
    await r.selectOption('#livingLayout', saved)
    assert.equal(
      await r.getAttribute('#livingStyle', 'data-kitchen'),
      'japandi',
    )
    assert.deepEqual(errors, [])
    console.log(
      'Conflict resolution, independent copy and saved arrangement OK',
    )
  } finally {
    await b.close()
  }
})()
