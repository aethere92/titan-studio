const fs = require('node:fs'),
  { chromium } = require('playwright-core')
;(async () => {
  const js = await require('esbuild').build({
    stdin: {
      contents:
        "import {previews} from './src/catalog/catalog.js';import {products} from './src/catalog/models.js';window.render=()=>{previews();return Object.fromEntries(products.map(p=>[p.id,p.image]))}",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  })
  const b = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] })
  try {
    const p = await b.newPage()
    await p.addScriptTag({ content: js.outputFiles[0].text })
    const result = await p.evaluate(() => window.render())
    if (Object.values(result).some((v) => v.length < 180))
      throw Error('Empty image')
    fs.writeFileSync('src/catalog/previews.json', JSON.stringify(result))
    console.log(Object.keys(result).length, 'images')
  } finally {
    await b.close()
  }
})()
