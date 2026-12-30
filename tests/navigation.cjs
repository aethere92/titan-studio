const fs = require('node:fs'),
  assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    args: ['--enable-gpu'],
  })
  const { route } = await import('../src/scene/route.js')
  const from = { x: 1, z: 1 },
    to = { x: 3, z: 1 }
  const free = (x, z) =>
    x > 0 && z > 0 && x < 4 && z < 3 && (x < 1.6 || x > 2.4 || z > 2)
  const path = route(from, to, free)
  assert(path.length > 1)
  let prev = from
  for (const next of path) {
    for (let i = 0; i < 100; i++)
      assert(
        free(
          prev.x + ((next.x - prev.x) * i) / 100,
          prev.z + ((next.z - prev.z) * i) / 100,
        ),
      )
    prev = next
  }
  assert.deepEqual(prev, to)
  assert.deepEqual(
    route(from, to, (x, z) => free(x, z) && z < 2),
    [],
  )
  assert.deepEqual(route(from, { x: 2, z: 1 }, free), [])
  const errors = []
  const p = await b.newPage({ viewport: { width: 1170, height: 800 } })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message.slice(0, 120))
  })
  p.setDefaultTimeout(11500)
  const shot = (name) => p.screenshot({ path: 'private/' + name + '.jpg' })
  const click = (id) => p.click('#' + id)
  try {
    const contents =
      fs.readFileSync('src/main.js', 'utf8') +
      `
 window.probe=()=>({px,pz,mode,heights:walls.filter(w=>w.height===H).map(w=>w.o.scale.y),moving:navigatorTools.moving})
 window.pixel=(x,z)=>{
  const v=new T.Vector3(x,.001,z).project(mode==='walk'?eye:ortho)
  return [W*(1+v.x)/2,L*(1-v.y)/2]
 }
 window.empty=()=>{if(furnished)toggleFurniture();px=5.1;pz=3;heading=0;pitch=-.65;set('walk');draw()}
 `
    const bundle = require('esbuild').buildSync({
      stdin: { contents, resolveDir: require('path').resolve('src') },
      bundle: true,
      jsx: 'automatic',
      minify: true,
      outdir: 'virtual',
      write: false,
    }).outputFiles
    const css =
      ['base', 'studio', 'workspace']
        .map((n) => fs.readFileSync('src/ui/' + n + '.css', 'utf8'))
        .join('\n') + bundle.find((f) => f.path.endsWith('.css')).text
    const html = fs
      .readFileSync('src/ui/shell.html', 'utf8')
      .replace('STUDIO_CSS', () => css)
      .replace('660px', '100dvh')
      .replace('APPJS', () => bundle.find((f) => f.path.endsWith('.js')).text)
    await p.setContent(html)
    await p.waitForSelector('body[data-ready]')
    for (const width of [821, 985, 986, 1170, 1331, 1621, 1920]) {
      await p.setViewportSize({ width, height: 800 })
      for (const id of ['model', 'plan', 'walk']) {
        await click(id)
        const rects = await p.evaluate(() =>
          ['header .sceneTools', 'header nav', 'header .bar'].map((k) =>
            document.querySelector(k).getBoundingClientRect().toJSON(),
          ),
        )
        const [l, n, r] = rects
        assert(
          Math.abs(n.x + n.width / 2 - width / 2) < 1 &&
            l.right <= n.left &&
            r.left >= n.right &&
            r.right <= width,
          JSON.stringify({ id, width, l, n, r }),
        )
      }
    }
    console.log('Centered header in three modes, seven widths')
    await p.setViewportSize({ width: 1170, height: 800 })
    for (const value of ['bed', 'bath', 'wash', 'balcony', 'hall', 'kit']) {
      await p.selectOption('#quickView', value)
      await p.waitForTimeout(140)
      assert(
        (await p.isVisible('#livingLayout')) && (await p.isVisible('#measure')),
      )
    }
    await p.selectOption('#livingLayout', 'japandi')
    await p.selectOption('#quickView', '3')
    await p.selectOption('#livingLayout', '0')
    await p.selectOption('#quickView', 'kit')
    await p.waitForFunction(
      () => document.querySelector('#livingLayout').value === 'japandi',
    )
    await p.evaluate(() => window.empty())
    await click('clickWalk')
    const pixel = (x, z) => p.evaluate(([x, z]) => window.pixel(x, z), [x, z])
    const dest = await pixel(5.1, 4.45)
    await p.mouse.click(...dest)
    await p.waitForFunction(() => window.probe().pz > 4.42)
    console.log('Walk reached destination')
    await click('model')
    const setHeight = async (value) => {
      await p.locator('#wallHeight').fill(String(value))
      await p.waitForFunction(
        (v) =>
          window.probe().heights.every((h) => Math.abs(h - v / 100) < 0.001),
        value,
      )
    }
    await setHeight(35)
    await shot('cut')
    await setHeight(245)
    await click('walk')
    await p.waitForFunction(() =>
      window.probe().heights.every((h) => h === 2.6),
    )
    await click('plan')
    await click('ruler')
    await p.waitForTimeout(300)
    const start = await pixel(4, 2),
      end = await pixel(6, 2)
    await p.mouse.click(...start)
    await p.mouse.move(...end)
    await p.waitForFunction(() =>
      document.querySelector('#distance').textContent.includes('cm'),
    )
    const cm = await p.textContent('#distance')
    console.log(cm)
    assert(Math.abs(parseFloat(cm.replace(',', '.')) - 200) < 1)
    await p.mouse.click(...end)
    await shot('measured')
    await p.keyboard.press('Escape')
    assert(!(await p.isVisible('#survey')))
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})()
