import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { build, loadEnv } from 'vite'

const env = loadEnv('production', process.cwd())
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(env.VITE_SUPABASE_URL) || !env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'))
  throw new Error('Configurează VITE_SUPABASE_URL și VITE_SUPABASE_PUBLISHABLE_KEY pentru Pages.')

const output = await build({
  build: {
    write: false,
    copyPublicDir: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = [output].flat().flatMap(result => result.output)
const js = files.find(file => file.type === 'chunk' && file.isEntry)
const css = files.find(file => file.fileName.endsWith('.css'))
const index = files.find(file => file.fileName === 'index.html')
if (!index || !css || !js || files.length !== 3) {
  throw new Error('Fișiere Vite neașteptate: ' + files.map(f => f.fileName).join(', '))
}

const assets = {}
for (const dir of ['models', 'thumbs']) {
  for (const file of readdirSync('public/' + dir)) {
    if (!/^[\w.-]+\.(glb|webp)$/.test(file)) throw new Error('Resursă necunoscută: ' + file)
    const path = dir + '/' + file
    assets[path] = readFileSync('public/' + path).toString('base64')
  }
}
let html = index.source.toString()
if (!html.includes(js.fileName) || !html.includes(css.fileName)) throw new Error('Referințe Vite lipsă')
html = html
  .replace(/<link [^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
  .replace(
    /<script [^>]*src="[^"]+"[^>]*><\/script>/,
    () =>
      '<script type="application/json" id="titan-files">' +
      JSON.stringify(assets) +
      '</script>' +
      '<script type="module">' +
      js.code.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
if (html.includes(js.fileName) || html.includes(css.fileName)) throw new Error('Pachetul are dependențe externe')

const dir = 'private/pages-build'
mkdirSync(dir, { recursive: true })
if (readdirSync(dir).some(f => f !== 'index.html')) throw new Error('Director de publicare necurat')
writeFileSync(dir + '/index.html', html)
console.log('Pages: ' + Object.keys(assets).length + ' resurse incluse.')
