import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const read = path => readFileSync(path, 'utf8')
const password = process.env.STUDIO_PASSWORD || (!process.env.GITHUB_ACTIONS && read('private/password.txt').trim())
if (!password || password.length < 16) throw new Error('Configurează STUDIO_PASSWORD cu minimum 16 caractere.')
const derive = salt => pbkdf2Sync(password, salt, 600000, 32, 'sha256')

// Build in memory, keeping the regular Vite output separate from Pages.
const output = await build({
  define: { __TITAN_LINK_KEY__: JSON.stringify(derive('titan-studio/opus/links/v2').toString('base64')) },
  build: {
    write: false, copyPublicDir: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false, modulePreload: false,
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
  .replace(/<script [^>]*src="[^"]+"[^>]*><\/script>/, () =>
    '<script type="application/json" id="titan-files">' + JSON.stringify(assets) + '</script>' +
    '<script type="module">' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>')
if (html.includes(js.fileName) || html.includes(css.fileName)) throw new Error('Pachetul are dependențe externe')

const salt = randomBytes(16), iv = randomBytes(12)
const cipher = createCipheriv('aes-256-gcm', derive(salt), iv)
const payload = Buffer.concat([salt, iv, cipher.update(gzipSync(html)), cipher.final(), cipher.getAuthTag()])
const dir = 'private/pages-build'
mkdirSync(dir, { recursive: true })
if (readdirSync(dir).some(f => f !== 'index.html')) throw new Error('Director de publicare necurat')
writeFileSync(dir + '/index.html', read('access/index.html').replace('PAYLOAD', payload.toString('base64')))
console.log('Pages: ' + Object.keys(assets).length + ' resurse incluse în aplicația criptată.')
