const fs = require('fs'),
  { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] })
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 690 } })
    const code =
      fs.readFileSync('src/main.js', 'utf8') +
      `
 window.touchCheck=()=>{
  set('walk');heading=0;pitch=0
  look(30,40,true)
  const drag=[heading,pitch]
  $('invert').click()
  look(30,40,true)
  const reverse=[heading,pitch]
  $('invert').click()
  set('model')
  const a=az,e=el
  rotateView(30,40,true)
  return [drag,reverse,[az-a,el-e]]
 }
 window.check=(z)=>{
  px=7.8;pz=z;pitch=-.18;heading=-2.85;set('walk');draw()
  return {visible:remote.every(g=>g.visible),sun:sun.position.toArray(),light:localLights.map(l=>l.o.visible),fov:eye.fov,env:scene.environmentIntensity,shadow:sun.shadow.camera.right}
 }`
    const js = require('esbuild')
      .buildSync({
        stdin: { contents: code, resolveDir: require('path').resolve('src') },
        bundle: true,
        jsx: 'automatic',
        minify: true,
        outdir: 'virtual',
        write: false,
      })
      .outputFiles.find((f) => f.path.endsWith('.js')).text
    const html = fs
      .readFileSync('src/ui/shell.html', 'utf8')
      .replace('APPJS', () => js)
    await p.goto('about:blank')
    await p.setContent(html)
    await p.waitForSelector('body[data-ready]', { timeout: 10000 })
    const [drag, reverse, orbit] = await p.evaluate(() => window.touchCheck())
    assert(drag[0] > 0 && drag[1] > 0 && orbit[0] < 0 && orbit[1] > 0)
    assert.deepEqual(reverse, [0, 0])
    const results = await p.evaluate(() =>
      [3.5, 3.8, 4.55, 3.5].map(window.check),
    )
    for (const result of results) {
      assert(result.visible)
      assert.deepEqual(result, results[0])
    }
    console.log(results[0])
  } finally {
    await b.close()
  }
})()
