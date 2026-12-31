import { chromium, webkit } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Isolated Supabase responses. Never sign in to a real account or write to a deployed project.
process.env.VITE_SUPABASE_URL = 'https://titantest.supabase.co'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
const server = await createServer({ server: { host: '127.0.0.1', port: 5291, hmr: false }, cacheDir: 'node_modules/.vite-project-tests' })
await server.listen()
try {
  await projects(false)
  await projects(true)
} finally {
  await server.close()
}

async function projects(mobile) {
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 750 } : { width: 1400, height: 910 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.setDefaultTimeout(13000)
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'studio@example.invalid' }
    const projects = new Map()
    let offline = false,
      revoked = false
    await p.routeWebSocket('wss://titantest.supabase.co/**', () => {})
    await p.route('https://titantest.supabase.co/**', async route => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      const reply = (json, status = 200) => route.fulfill({ json, status, headers: { 'Access-Control-Allow-Origin': '*' } })
      if (offline) return route.abort('internetdisconnected')
      if (path.endsWith('/recover')) {
        assert.equal(req.postDataJSON().email, user.email)
        assert.equal(new URL(req.url()).searchParams.get('redirect_to'), server.resolvedUrls.local[0])
        return reply({})
      }
      if (path.endsWith('/token') && req.postDataJSON().password === 'bad')
        return reply({ message: 'Invalid login credentials' },400)
      if (path.endsWith('/token'))
        return reply({ user, access_token: 'test-session', refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer' })
      if (path.endsWith('/user')) return reply(user)
      if (path.endsWith('/logout')) return reply({})
      if (path.endsWith('/titan_projects')) return reply([...projects.values()].map(v => v.header))
      const { pid, patch, expected } = req.postDataJSON()
      const existing = projects.get(pid)
      if (path.endsWith('/titan_save')) {
        const id = pid ?? 'project-' + projects.size
        assert.equal(expected, existing?.header.revision ?? 0)
        const data = { ...existing?.data, ...patch }
        const header = { id, owner_id: user.id, name: data.name, revision: expected + 1, updated_at: new Date().toISOString() }
        projects.set(id, { header, data })
        return reply(header)
      }
      if (path.endsWith('/titan_read')) {
        if (revoked) return reply({ code: '42501', message: 'access denied' }, 403)
        return reply({ revision: existing.header.revision, data: existing.data })
      }
      return reply({}, 404)
    })
    const button = name => p.getByRole('button', { name, exact: typeof name === 'string' })
    const dash = () => p.getByRole('heading', { name: 'Proiecte', exact: true }).waitFor()
    const checkFit = async () => assert.ok(await p.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth))
    const state = async () =>
      p.evaluate(async () => {
        const { useSync } = await import('/src/cloud/sync.ts')
        const { design } = await import('/src/state/store.ts')
        return { phase: useSync.getState().phase, count: design().items.length }
      })
    await p.goto(server.resolvedUrls.local[0] + '#error_code=otp_expired&error=access_denied')
    await p.getByText('Link expirat sau invalid').waitFor()
    await button('Înapoi').click()
    await button('Ai uitat parola?').click()
    await p.locator('input[name=email]').fill(user.email)
    await button('Trimite linkul').click()
    await p.getByText(/Dacă adresa este eligibilă/).waitFor()
    await button('Înapoi la conectare').click()
    await p.locator('input[name=email]').fill(user.email)
    await p.locator('input[name=pass]').fill('bad')
    await button('Conectează-te').click()
    await p.getByRole('alert').waitFor()
    await p.locator('input[name=email]').fill(user.email)
    await p.locator('input[name=pass]').fill('fixture')
    await button('Conectează-te').click()
    await dash()
    await p.evaluate(async()=>{(await import('/src/state/store.ts')).useStore.setState({view:'plan'})})
    await button(/Șabloane/).click()
    await checkFit()
    await p.waitForTimeout(300)
    if (process.env.TITAN_SCREENSHOTS) await p.screenshot({ path: mobile ? 'private/mobile-dash.png' : 'private/desktop-dash.png' })
    await button(/Exemplu mobilat/).click()
    const name = p.locator('input[name=name]')
    await name.fill('Acasă')
    await button('Creează proiectul').click()
    await button('Acasă').waitFor()
    assert.equal(projects.size, 1)
    assert.ok((await state()).count > 50)
    const first = projects.get('project-0')
    projects.set('other', {
      header: { ...first.header, id: 'other', name: 'Comun', owner_id: 'another' },
      data: { ...first.data, name: 'Comun' },
    })
    await button('Toate proiectele').click()
    await dash()
    await p.reload()
    await dash()
    await button(/Acasă/).waitFor()
    assert.equal(await button(/Comun/).count(), 0)
    await button(/Partajate cu mine/).click()
    await button(/Comun/).click()
    await button('Comun').waitFor()
    await button('Toate proiectele').click()
    await button(/Pe dispozitiv/).click()
    await checkFit()
    await button('Copiază în cloud').first().click()
    await name.fill('Import')
    await p.getByRole('dialog').getByRole('button', { name: 'Copiază în cloud' }).click()
    await button('Import').waitFor()
    assert.equal(projects.size, 3)
    await button('Toate proiectele').click()
    await button('Proiect nou').click()
    await name.fill('Gol')
    await button('Creează proiectul').click()
    await button('Gol').waitFor()
    assert.equal((await state()).count, 0)
    await p.reload()
    await button('Gol').waitFor()
    offline = true
    await button('Toate proiectele').click()
    await p.getByText(/Ești offline/).waitFor()
    await button(/Gol/).click()
    await button('Nesincronizat').waitFor()
    await p.evaluate(async () => {
      const { addItem } = await import('/src/state/store.ts')
      const { place } = await import('/src/state/setups.ts')
      addItem(place([['arm', 5000, 1500]])[0])
    })
    await button('Nesincronizat').waitFor()
    offline = false
    await p.evaluate(() => window.dispatchEvent(new Event('online')))
    await button('Gol').waitFor()
    assert.equal(projects.get('project-3').header.revision, 2)
    await button('Toate proiectele').click()
    await button(/Gol/).waitFor()
    revoked = true
    await button(/Gol/).click()
    await p.getByRole('alert').filter({ hasText: 'Nu mai ai acces' }).waitFor()
    revoked = false
    await button('Proiect nou').click()
    await name.fill('Doar aici')
    await p.getByRole('checkbox').check()
    await button('Creează local').click()
    await button('Doar aici').waitFor()
    assert.equal(projects.size, 4)
    await button('Doar aici').click()
    await p.getByText('Configurație goală', { exact: true }).click()
    await name.fill('Din editor')
    await button('Creează').click()
    await button('Din editor').waitFor()
    assert.equal(projects.size, 5)
    await button('Toate proiectele').click()
    await button('Contul meu').click()
    await button('Deconectare').click()
    await button('Continuă local').click()
    await button('Doar aici').waitFor()
    assert.deepEqual(errors, [])
    console.log(
      mobile ? 'WebKit touch' : 'Edge',
      '✓ personal and shared projects, templates, import, cloud default, local choice, offline recovery, revoked access, sign out',
    )
  } finally {
    await browser.close()
  }
}
