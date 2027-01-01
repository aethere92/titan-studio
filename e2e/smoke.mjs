// End-to-end check of the real app: node e2e/smoke.mjs [url]
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const pages = process.argv[2] === '--pages'
const url = pages ? 'https://studio.test/titan-studio/' : process.argv[2] ?? 'http://127.0.0.1:4179/'
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const errors = []
async function unlock(p) {
  await p.getByRole('button',{name:'Continuă local'}).or(p.locator('#root header')).first().waitFor()
  if(await p.getByRole('button',{name:'Continuă local'}).count())await p.getByRole('button',{name:'Continuă local'}).click()
  await p.waitForSelector('#root header')
}
const open = async (o, at = url) => {
  const c = await b.newContext(o), p = await c.newPage()
  p.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0, 130)) })
  if (pages) {
    await c.route(/^https?:/, route => {
      if (route.request().url().split('#')[0] === url) return route.fulfill({ path: 'private/pages-build/index.html', contentType: 'text/html' })
      errors.push('Resursă externă neașteptată')
      return route.abort()
    })
  }
  await p.goto(at)
  await unlock(p)
  await plan(p)
  return p
}
const plan = async (p) => { await p.getByRole('radio', { name: 'Plan', exact: true }).click(); await p.waitForSelector('[data-item]') }
const step = async (name, fn) => { await fn(); console.log('✓', name) }
const view = (p, t) => p.getByRole('radio', { name: t, exact: true }).click()
const variant = async (p, re) => { await p.locator('header button').first().click(); await p.getByRole('menuitemradio', { name: re }).click() }
const saved = (p) => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('titan-studio.v3')); return s.variants.find((v) => v.id === s.activeId) })
const field = (p, n) => p.getByRole('textbox', { name: n, exact: true })
const centre = async (l) => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] }

const p = await open({ viewport: { width: 1440, height: 900 } })
await step('mutare în 2D cu lipire de perete', async () => {
  await variant(p, /Exemplu/)
  const [x, y] = await centre(p.locator('[data-product="media-hung"]'))
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 60, y - 30, { steps: 6 }); await p.mouse.move(x - 3, y - 40, { steps: 6 }); await p.mouse.up()
  await p.waitForTimeout(500)
  const it = (await saved(p)).design.items.find((i) => i.product === 'media-hung'); assert.equal(it.x, 3220); assert.ok(it.y < 4020)
})
await step('distanță exactă, la milimetru', async () => {
  await p.getByRole('button', {name:'Poziție și distanțe'}).click()
  await field(p, 'Sus').fill('80,7'); await p.keyboard.press('Enter'); await p.waitForTimeout(500)
  assert.equal(await field(p, 'Sus').inputValue(), '80,7')
})
await step('derularea schimbă doar câmpul activ; un singur undo', async () => {
  const gap = field(p, 'Sus')
  await gap.hover()
  await p.mouse.wheel(0, -120)
  await p.waitForTimeout(300)
  assert.equal(await gap.inputValue(), '80,7')
  await gap.focus()
  const box = await gap.boundingBox(); await p.mouse.move(box.x + 10, box.y + 8)
  for (let i = 0; i < 3; i++) await p.mouse.wheel(0, -120); await p.waitForTimeout(300); assert.equal(await field(p, 'Sus').inputValue(), '83'); await p.waitForTimeout(500)
  await p.keyboard.down('Alt'); await p.mouse.wheel(0, -120); await p.keyboard.up('Alt'); await p.waitForTimeout(700); assert.equal(await field(p, 'Sus').inputValue(), '83,1')
  for (const v of ['83', '80,7']) { await p.getByRole('button', { name: /Anulează/ }).click(); await p.waitForTimeout(300); assert.equal(await field(p, 'Sus').inputValue(), v) }
})
await step('plan: săgeți, pași exacți, un singur undo și protecția câmpurilor', async () => {
  const pos = async () => (await saved(p)).design.items.find(i => i.product === 'media-hung')
  const before = await pos()
  await field(p, 'Sus').focus()
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.press('Enter')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Alt+ArrowLeft')
  await p.keyboard.press('Shift+ArrowUp')
  await p.waitForTimeout(600)
  assert.deepEqual(await pos(), { ...before, x: before.x + 9, y: before.y - 100 })
  await p.keyboard.press('Control+z')
  await p.waitForTimeout(450)
  assert.deepEqual(await pos(), before)
})
await step('panoul obiectului nu are derulare orizontală', async () => {
  const c = p.getByRole('complementary', { name: /Obiect selectat/ }); assert.equal(await c.evaluate((e) => e.scrollWidth - e.clientWidth), 0)
})
await step('rotire din cursor și din mânerul de pe plan', async () => {
  const id = (await saved(p)).design.items.findIndex((i) => i.product === 'media-hung'), rot = async () => { await p.waitForTimeout(800); return (await saved(p)).design.items[id].rot }
  await field(p,'Unghi').fill('35'); await p.keyboard.press('Enter'); assert.equal(await rot(), 35)
  const [hx, hy] = await centre(p.locator('[data-rotate]')), [cx, cy] = await centre(p.locator('[data-product="media-hung"]'))
  await p.mouse.move(hx, hy); await p.mouse.down(); await p.mouse.move(cx + 80, cy + 30, { steps: 5 }); await p.mouse.up(); assert.equal((await rot()) % 5, 0)
  for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: /Anulează/ }).first().click(); await p.waitForTimeout(100) } assert.equal(await rot(), 90)
})
await step('undo / redo din tastatură', async () => {
  const before = JSON.stringify((await saved(p)).design.items); await p.locator('header').click({ position: { x: 400, y: 5 } })
  await p.keyboard.press('Control+z'); await p.waitForTimeout(450); assert.notEqual(JSON.stringify((await saved(p)).design.items), before)
  await p.keyboard.press('Control+y'); await p.waitForTimeout(450); assert.equal(JSON.stringify((await saved(p)).design.items), before)
})
await step('tragere din catalog în plan', async () => {
  const n = (await saved(p)).design.items.length
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Obiecte' }).click(); await p.getByRole('searchbox').fill('noptiera hemme'); await p.waitForTimeout(500)
  const [x, y] = await centre(p.locator('button[data-product]').first()), r = await p.getByRole('application').boundingBox()
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60, y + 10, { steps: 4 }); await p.mouse.move(r.x + r.width * 0.56, r.y + r.height * 0.3, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(500)
  assert.equal((await saved(p)).design.items.length, n + 1)
  await p.keyboard.press('Delete'); await p.waitForTimeout(450); assert.equal((await saved(p)).design.items.length, n)
})
await step('mutare în 3D, sincronizată cu planul', async () => {
  await p.getByRole('searchbox').fill(''); await p.getByRole('button', { name: 'Obiecte' }).click(); await view(p, 'Split'); await p.waitForSelector('canvas'); await p.waitForTimeout(2500)
  const c = await p.locator('canvas').boundingBox(), get = async () => (await saved(p)).design.items
  const before = await get(); let hit = false
  for (const [fx, fy] of [[0.45, 0.52], [0.42, 0.5], [0.48, 0.55], [0.5, 0.5], [0.4, 0.55]]) {
    const x = c.x + c.width * fx, y = c.y + c.height * fy
    await p.mouse.click(x, y); await p.waitForTimeout(300); if (!(await p.getByRole('complementary', { name: /Obiect selectat/ }).count())) continue
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 14, y + 4, { steps: 3 }); await p.mouse.move(x + 26, y + 8, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(600)
    const after = await get(), moved = after.filter((i, k) => i.x !== before[k].x || i.y !== before[k].y)
    if (moved.length) { assert.equal(moved.length, 1); const t = await p.locator(`[data-item="${await p.evaluate((q) => [...document.querySelectorAll('[data-item]')].find((e) => e.getAttribute('transform').startsWith(`translate(${q.x} ${q.y})`))?.dataset.item, moved[0])}"]`).count(); assert.equal(t, 1); hit = true; break }
  }
  assert.ok(hit, 'niciun obiect mutat în 3D')
})
await step('schimbarea vederii cu mouse-ul păstrează săgețile pentru selecție', async () => {
  const before = (await saved(p)).design.items
  await view(p, '3D')
  await p.keyboard.press('ArrowRight')
  await p.waitForTimeout(600)
  const moved = (await saved(p)).design.items.filter((item, i) => item.x === before[i].x + 10)
  assert.equal(moved.length, 1)
  await view(p, 'Split')
  await p.keyboard.press('ArrowLeft')
  await p.waitForTimeout(600)
  assert.deepEqual((await saved(p)).design.items, before)
})
let link
await step('link de partajare', async () => {
  await p.getByRole('button', { name: 'Trimite configurația' }).click(); link = await p.getByRole('textbox', { name: 'Linkul configurației' }).inputValue(); console.log('  lungime link:', link.length)
  assert.ok(link.includes('#plan=')); await p.keyboard.press('Escape')
})
await step('cealaltă persoană vede, salvează și editează', async () => {
  const q = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, link)
  await q.getByRole('button', { name: 'Salvează la mine' }).click()
  const strip = (v) => v.design.items.map(({ id, ...i }) => i)
  assert.deepEqual(strip(await saved(q)), strip(await saved(p)))
  await q.reload(); await unlock(q); await plan(q); assert.equal((await saved(q)).name, 'Exemplu mobilat'); await q.context().close()
})
await step('cotă măsurată + ușă de balcon', async () => {
  await view(p, 'Plan'); await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Dimensiuni', exact: true }).click()
  const dimension = async (label, text, key, mm) => {
    await field(p, label).fill(text)
    await p.keyboard.press('Enter')
    await p.waitForFunction(({ key, mm }) => {
      const s = JSON.parse(localStorage.getItem('titan-studio.v3'))
      return s.variants.find(v => v.id === s.activeId).design.house[key] === mm
    }, { key, mm }, { timeout: 5000 })
  }
  await dimension('Camera de zi: cât e de lată ușa de balcon?', '75', 'balconyDoorW', 750)
  await dimension('Cât e de la podea la tavan?', '255,3', 'ceiling', 2553)
  await p.locator('[data-dim=entryX]').hover(); await p.getByText('38 cm', { exact: true }).waitFor()
})
await step('mers din tastatură în tur', async () => {
  await p.getByRole('button', { name: 'Dimensiuni', exact: true }).click(); await view(p, 'Tur'); await p.waitForTimeout(1500)
  const a = await p.locator('canvas').screenshot(); await p.keyboard.down('w'); await p.waitForTimeout(900); await p.keyboard.up('w'); const z = await p.locator('canvas').screenshot(); assert.ok(!a.equals(z))
})
const tour = () => p.evaluate(() => window.__walker())
await step('tur: săgețile mută doar obiectul selectat, apoi camera după Esc', async () => {
  const tv = async () => (await saved(p)).design.items.find(i => i.product === 'tv-55')
  const before = await tv(), restore = await tour()
  await p.getByRole('button', { name: 'Selectează obiecte cu click' }).click()
  await p.evaluate(({ x, y }) => window.__stand({ x: x - 900, y, yaw: Math.PI / 2, pitch: -0.4, path: [] }), before)
  await p.waitForTimeout(400)
  await p.mouse.click(...await centre(p.locator('canvas')))
  await p.getByRole('complementary', { name: /Obiect selectat: Televizor 55/ }).waitFor()
  const stationary = await tour()
  const top = field(p, 'Sus')
  const gap = await top.inputValue()
  await p.evaluate(() => window.__stand({yaw:Math.PI}))
  assert.equal(await field(p, 'Dreapta').inputValue(), gap)
  await p.evaluate(() => window.__stand({yaw:Math.PI/2}))
  await top.fill(String(Number(gap.replace(',', '.')) + 1))
  await top.press('Enter')
  await p.waitForTimeout(500)
  assert.equal((await tv()).x, before.x - 10)
  assert.equal((await tv()).y, before.y)
  await p.keyboard.press('Control+z')
  await p.waitForTimeout(500)
  await p.keyboard.down('ArrowRight')
  await p.waitForTimeout(200)
  await p.keyboard.up('ArrowRight')
  await p.keyboard.press('Alt+ArrowDown')
  await p.waitForTimeout(600)
  assert.deepEqual(await tour(), stationary)
  assert.deepEqual(await tv(), { ...before, x: before.x - 1, y: before.y + 10 })
  await p.keyboard.press('Control+z')
  await p.keyboard.press('Escape')
  await p.keyboard.down('ArrowLeft')
  await p.waitForFunction(yaw => window.__walker().yaw > yaw, stationary.yaw)
  await p.keyboard.up('ArrowLeft')
  await p.getByRole('button', { name: /Click-ul selectează obiecte/ }).click()
  await p.evaluate(state => window.__stand(state), restore)
  await p.waitForTimeout(450)
  assert.deepEqual(await tv(), before)
})
await step('tur: tasta și click-ul dreapta „pierdute” nu mai blochează nimic', async () => {
  await p.keyboard.down('w'); await p.waitForTimeout(200)
  const prevented = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector('canvas').dispatchEvent(e); return e.defaultPrevented }); assert.ok(prevented)
  await p.waitForTimeout(150); const a = await tour(); await p.waitForTimeout(600); const z = await tour(); assert.deepEqual(z, a); await p.keyboard.up('w')
  const c = await p.locator('canvas').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2
  await p.mouse.move(x, y); await p.mouse.down({ button: 'right' }); await p.mouse.move(x + 120, y, { steps: 5 }); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(200)
  const r = await tour(); assert.ok(r.yaw < z.yaw, 'mouse spre dreapta = privire spre dreapta'); await p.mouse.move(x - 100, y, { steps: 5 }); assert.equal((await tour()).yaw, r.yaw)
})
await step('tur: click-urile merg, nu selectează; orice tastă oprește mersul', async () => {
  const c = await p.locator('canvas').boundingBox()
  for (const [fx, fy] of [[0.3, 0.6], [0.5, 0.5], [0.7, 0.6], [0.5, 0.85], [0.35, 0.8], [0.65, 0.8]]) {
    await p.mouse.click(c.x + c.width * fx, c.y + c.height * fy); await p.waitForTimeout(150); assert.equal(await p.getByRole('complementary', { name: /Obiect selectat/ }).count(), 0)
  }
  await p.waitForTimeout(4000); const a = await tour(); assert.equal(a.path.length, 0, 'drumul s-a terminat')
  await p.keyboard.press('q'); await p.waitForTimeout(100); await p.mouse.move(c.x + 200, c.y + 200); await p.mouse.wheel(30, 7); await p.waitForTimeout(200); assert.notEqual((await tour()).yaw, a.yaw)
})
await step('zbor liber: prin pereți, în sus, apoi înapoi pe podea', async () => {
  await p.getByRole('button', { name: 'Zbor' }).click(); const a = await tour(); await p.keyboard.down('w'); await p.waitForTimeout(3000); await p.keyboard.up('w'); await p.keyboard.down('e'); await p.waitForTimeout(700); await p.keyboard.up('e'); const z = await tour()
  assert.ok(Math.hypot(z.x - a.x, z.y - a.y) > 3000 && z.z > a.z, 'a zburat'); await p.keyboard.press('g'); await p.waitForTimeout(200); assert.equal((await tour()).z, 1600); assert.ok(await p.locator('main button').first().innerText().then((t) => !/Alege/.test(t)), 'a aterizat într-o cameră')
})
await step('șabloanele sunt temporare până la salvarea explicită', async () => {
  const before = await saved(p)
  await p.getByRole('button', { name: 'Amenajări' }).click()
  await p.getByRole('combobox', { name: 'Camera' }).selectOption('living')
  await p.locator('[data-setup=l-cinema]').click()
  await p.getByRole('region', { name: 'Previzualizare' }).waitFor()
  assert.equal(await p.locator('[data-setup=l-cinema]').getAttribute('aria-pressed'), 'true')
  await p.getByRole('button', { name: 'Revino', exact: true }).click()
  await p.waitForTimeout(500)
  assert.deepEqual(await saved(p), before)
  await p.getByRole('button', { name: 'Amenajări' }).click()
})
await step('ușile se arată la cerere', async () => {
  const b = p.getByRole('button', { name: 'Uși', exact: true }); assert.equal(await b.getAttribute('aria-pressed'), 'false'); await b.click(); assert.equal(await b.getAttribute('aria-pressed'), 'true'); await b.click()
})
await step('finisaje: alegi camera, apoi un singur perete', async () => {
  await view(p, 'Plan'); await p.getByRole('button', { name: 'Finisaje' }).click(); await p.getByRole('group', { name: 'Camera' }).getByRole('button', { name: 'Dormitor' }).click()
  assert.ok(await p.locator('main button').first().innerText().then((t) => /Dormitor/.test(t))); await p.getByRole('button', { name: 'Peretele cu fereastra' }).click(); await p.getByRole('button', { name: 'Teracotă' }).click(); await p.waitForTimeout(500)
  assert.deepEqual((await saved(p)).design.finishes.dormitor.sides, { e: 'nisip', s: 'teracota' })
})
const m = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await step('mobil: fără depășire laterală, ținte de atingere ≥ 38 px', async () => {
  for (const v of ['Plan', 'Split', '3D', 'Tur']) {
    await view(m, v); await m.waitForTimeout(v === 'Split' ? 2500 : 600)
    const r = await m.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button')].filter((e) => e.offsetParent && Math.min(e.offsetWidth, e.offsetHeight) < 38).map((e) => e.textContent || e.ariaLabel) }))
    assert.equal(r.over, 0); assert.deepEqual(r.small, [])
    const bars = await m.evaluate(() => [...document.querySelectorAll('main > div')].map((e) => e.getBoundingClientRect()).filter((q) => q.width && q.top < innerHeight / 3 && q.height < 60).map((q) => [q.left, q.right]).sort((a, b) => a[0] - b[0])); for (let i = 1; i < bars.length; i++) assert.ok(bars[i][0] >= bars[i - 1][1], v + ': butoanele se suprapun')
  }
})
await step('mobil: joystickul mută vizitatorul', async () => {
  await view(m, 'Tur'); await m.waitForTimeout(800); const j = m.getByRole('application', { name: /Joystick/ }), [x, y] = await centre(j), a = await m.locator('canvas').screenshot()
  const t = await m.context().newCDPSession(m); await t.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 40 }] }); await m.waitForTimeout(900); await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.ok(!a.equals(await m.locator('canvas').screenshot()))
})
await step('mobil: atinge, apoi trage un obiect', async () => {
  await view(m, 'Plan'); await m.waitForTimeout(500); const l = m.locator('[data-product="sofa-low"]'), before = await l.getAttribute('transform')
  let [x, y] = await centre(l); await m.touchscreen.tap(x, y); await m.waitForTimeout(500); [x, y] = await centre(l)
  const t = await m.context().newCDPSession(m); await t.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i < 8; i++) await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 2, y: y - i * 5 }] }); await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.notEqual(await l.getAttribute('transform'), before)
})
await step('mobil: avertismentele nu schimbă înălțimea sertarului sau imaginea', async () => {
  await m.getByRole('button', { name: /Anulează/ }).click()
  for (const v of ['Plan', '3D', 'Tur']) {
    await view(m, v); await m.waitForTimeout(700)
    const size = () => m.evaluate(() => [...document.querySelectorAll('[data-drawer], section canvas, section > div > svg')].map((e) => e.offsetHeight ?? e.clientHeight).join()), a = await size(), card = m.getByRole('complementary', { name: /Obiect selectat/ }), text = () => card.getByRole('status').innerText()
    assert.ok(!/perete|suprapune/.test(await text())); await card.getByRole('button', { name: 'Extinde panoul' }).click(); await m.waitForTimeout(400); const x = field(m, 'De la podea'), was = await x.inputValue(), open = await size()
    await x.fill('300'); await m.keyboard.press('Enter'); await m.waitForTimeout(400); assert.ok(/tavan/.test(await text()), await text()); assert.equal(await size(), open)
    await card.getByRole('button', { name: 'Arată toate proprietățile' }).click()
    await card.getByRole('button', { name: 'Restrânge panoul' }).click(); await m.waitForTimeout(200); assert.equal(await size(), a); await m.getByRole('button', { name: /Anulează/ }).click(); await m.waitForTimeout(300); assert.equal(await size(), a); assert.ok(was)
  }
})
await b.close(); assert.deepEqual(errors, []); console.log('Totul funcționează, fără erori în consolă.')
