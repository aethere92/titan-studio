import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { createServer } from 'vite'

process.env.VITE_SUPABASE_URL = 'https://titantest.supabase.co'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5293, hmr: false },
  cacheDir: 'node_modules/.vite-library-tests',
})
await server.listen()
const entries = [],
  files = new Map()
async function test(mobile) {
  const browser = mobile
    ? await webkit.launch()
    : await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 750 } : { width: 1400, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    p.setDefaultTimeout(18000)
    const errors = []
    p.on('pageerror', e => {
      errors.push(e.message)
      console.log(e.message)
    })
    const user = { id: mobile ? 'reader' : 'creator', email: 'studio@example.invalid' }
    await p.routeWebSocket('wss://titantest.supabase.co/**', () => {})
    await p.route('https://titantest.supabase.co/**', async route => {
      const req = route.request(),
        path = new URL(req.url()).pathname
      const reply = json => route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } })
      if (path.endsWith('/token'))
        return reply({ user, access_token: 'test', refresh_token: 'refresh', expires_in: 3600, token_type: 'bearer' })
      if (path.endsWith('/user')) return reply(user)
      if (path.endsWith('/titan_projects')) return reply([])
      if (path.endsWith('/titan_library')) return reply({ publish: !mobile, entries })
      if (path.endsWith('/titan_publish')) {
        assert.ok(!mobile)
        const { asset, title, details, content } = req.postDataJSON()
        entries.push({ id: asset, name: title, metadata: details })
        if (content) files.set(asset, content)
        return reply(null)
      }
      if (path.endsWith('/titan_model')) return reply(files.get(req.postDataJSON().asset))
      return reply({})
    })
    const btn = name => p.getByRole('button', { name, exact: typeof name === 'string' })
    const click = async name => btn(name).click()
    const view = name => p.getByRole('radio', { name, exact: true }).click()
    await p.goto(server.resolvedUrls.local[0])
    await p.locator('input[name=email]').fill(user.email)
    await p.locator('input[name=pass]').fill('fixture')
    await click('Conectează-te')
    await click('Proiect nou')
    await p.locator('input[name=name]').fill('Local')
    await p.getByRole('checkbox').check()
    await click('Creează local')
    await view('Plan')
    const panel = async name => {
      if ((await btn(name).getAttribute('aria-pressed')) !== 'true') await click(name)
    }
    const source = async value => {
      await click('Filtre')
      await p.getByRole('combobox', {name:'Sursă'}).selectOption(value)
      await click(/Vezi rezultate/)
    }
    await panel('Amenajări')
    if (mobile) {
      await p.locator('[data-setup]').filter({ hasText: 'Camera test' }).click()
      await click('Revino')
      await panel('Obiecte')
      await source('device')
      await p.getByText(/Nu ai obiecte salvate în acest browser/).waitFor()
      await source('')
      await p.locator('[data-product^=custom-]').first().click()
      assert.equal(await p.evaluate(async () => (await import('/src/state/store.ts')).design().items.length), 1)
    } else {
      await click('Publică')
      await p.locator('input[name=name]').fill('Camera test')
      await click('Publică pentru toți')
      await p.locator('[data-setup]').filter({ hasText: 'Camera test' }).waitFor()
      await panel('Obiecte')
      await click('Import')
      const file = p.getByRole('dialog').locator('input[type=file]')
      await file.setInputFiles({ name: 'invalid.glb', mimeType: 'model/gltf-binary', buffer: Buffer.from('bad') })
      await p.getByRole('alert').waitFor()
      await file.setInputFiles('public/models/90590490.glb')
      async function rotate() {
        const canvas = p.getByRole('dialog').locator('canvas[data-controls-ready]')
        await canvas.waitFor({ timeout: 18000 }).catch(async e => {
          console.log(await p.getByRole('dialog').innerText())
          throw e
        })
        assert.ok(await btn('Publică pentru toți').isDisabled())
        await canvas.scrollIntoViewIfNeeded()
        const b = await canvas.boundingBox()
        await p.mouse.move(b.x + 80, b.y + 80)
        await p.mouse.down()
        await p.mouse.move(b.x + 150, b.y + 100, { steps: 6 })
        await p.mouse.up()
        await p.getByText('Model verificat în 3D').waitFor()
      }
      await rotate()
      await click('Salvează local și adaugă')
      assert.equal(files.size, 0)
      await p.waitForFunction(async () => (await import('/src/state/store.ts')).design().items.length === 1)
      const size = name => p.locator('aside').getByRole('textbox', {name, exact:true})
      assert.equal(await btn('Păstrează proporțiile').getAttribute('aria-pressed'), 'true')
      const width = await size('Lățime').inputValue(), depth = await size('Adâncime').inputValue()
      await size('Lățime').fill(String(Number(width.replace(',', '.')) * 1.5))
      await size('Lățime').press('Enter')
      assert.notEqual(await size('Adâncime').inputValue(), depth)
      await click('Revino la dimensiunile originale')
      assert.equal(await size('Lățime').inputValue(), width)
      assert.equal(await size('Adâncime').inputValue(), depth)
      await p.waitForTimeout(500)
      await p.reload()
      await view('Plan')
      await panel('Obiecte')
      await source('device')
      const cards = p.locator('article[data-card]')
      await cards.filter({ hasText: '90590490' }).waitFor()
      assert.equal(await cards.count(), 1)
      await p.getByRole('searchbox').fill('absent')
      await p.getByText(/Niciun obiect găsit/).waitFor()
      await click('Șterge căutarea')
      await click('Import')
      await click('Șterge de pe dispozitiv 90590490')
      await click('Anulează')
      await click('90590490')
      const name = p.getByRole('dialog').getByRole('textbox',{name:'Nume'})
      await name.fill('Model personal')
      await click('Salvează pe dispozitiv')
      await click('Opțiuni Model personal')
      await p.getByRole('menuitem',{name:/Redenumește/}).click()
      await name.fill('90590490')
      await rotate()
      await click('Publică pentru toți')
      await p.getByRole('dialog').waitFor({ state: 'hidden' })
      assert.equal(files.size, 1)
      assert.equal(await cards.count(), 1)
      assert.ok(entries.find(e => e.metadata.kind === 'model').metadata.thumbnail.startsWith('data:image/jpeg;base64,'))
      await click('Opțiuni 90590490')
      await p.getByRole('menuitem',{name:'Șterge de pe dispozitiv'}).click()
      await click('Șterge de pe dispozitiv')
      await p.getByText(/Nu ai obiecte salvate în acest browser/).waitFor()
      await p.reload()
      await view('Plan')
      await panel('Obiecte')
      await source('device')
      await p.getByText(/Nu ai obiecte salvate în acest browser/).waitFor()
      await source('')
      await cards.filter({ hasText: '90590490' }).waitFor()
      await view('3D')
      await p.evaluate(async () => {
        window.models = (await import('/src/scene/models.ts')).useModels
      })
      await p.waitForFunction(() => Object.keys(window.models.getState().ready).some(id => id.startsWith('custom-')))
      await view('Tur')
      await p.locator('[data-walking] canvas').waitFor()
      await p.keyboard.down('w')
      await p.locator('canvas[data-moving]').waitFor()
      await p.keyboard.up('w')
      await p.locator('canvas[data-moving]').waitFor({ state: 'detached' })
      await click('Zbor')
      const cursor = () => p.locator('[data-walking] canvas').evaluate(c => getComputedStyle(c).cursor)
      await p.waitForTimeout(250)
      assert.notEqual(await cursor(), 'none')
      await p.keyboard.down('e')
      await p.locator('canvas[data-moving]').waitFor()
      assert.equal(await p.locator('canvas[data-moving]').evaluate(c => getComputedStyle(c).cursor), 'none')
      await p.keyboard.up('e')
      await p.locator('canvas[data-moving]').waitFor({ state: 'detached' })
      assert.notEqual(await cursor(), 'none')
      assert.equal(await btn('Zbor').getAttribute('aria-pressed'), 'true')
      await click('Zbor')
      await panel('Obiecte')
      await p.evaluate(async () => {
        const { useStore } = await import('/src/state/store.ts')
        useStore.setState({ room: 'baie' })
        window.__stand({ x: 5200, y: 1700, z: 1600, yaw: 0, pitch: -Math.PI / 4, path: [] })
      })
      await p.getByRole('searchbox').fill('90590490')
      await cards.filter({ hasText: '90590490' }).locator('button[data-product]').click()
      const added = await p.evaluate(async () => {
        const { design } = await import('/src/state/store.ts')
        const { roomAt, getHouse } = await import('/src/model/house.ts')
        const d = design(),
          item = d.items.at(-1)
        return { room: roomAt(getHouse(d.house), item.x, item.y)?.id, y: item.y }
      })
      assert.equal(added.room, 'living')
      assert.ok(added.y > 1700)
    }
    assert.deepEqual(errors, [])
    console.log(mobile ? 'WebKit reader OK' : 'Edge library, GLB and flight OK')
  } finally {
    await browser.close()
  }
}
try {
  await test(false)
  await test(true)
} finally {
  await server.close()
}
