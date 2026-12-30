const fs = require('fs'),
  read = (p) => fs.readFileSync(p, 'utf8'),
  data = (p, t) =>
    'data:' +
    t +
    ';base64,' +
    fs
      .readFileSync(p.startsWith('node_modules') ? p : 'assets/' + p)
      .toString('base64')
// The link key stays inside the password-protected bundle and survives republishing.
const crypto = require('node:crypto')
let projectKey = '',
  pass
if (!process.argv.includes('--local')) {
  const file = 'private/password.txt'
  if (process.env.GITHUB_ACTIONS && !process.env.STUDIO_PASSWORD?.trim())
    throw Error('Configurează secretul STUDIO_PASSWORD în GitHub Actions.')
  fs.mkdirSync('private', { recursive: true })
  if (!process.env.STUDIO_PASSWORD && !fs.existsSync(file))
    fs.writeFileSync(file, crypto.randomBytes(20).toString('base64url'), {
      flag: 'wx',
      mode: 0o600,
    })
  pass = process.env.STUDIO_PASSWORD || read(file).trim()
  if (pass.length < 16) throw Error('Folosește cel puțin 16 caractere.')
  projectKey = require('node:crypto')
    .pbkdf2Sync(pass, 'titan-studio/links/v1', 600000, 32, 'sha256')
    .toString('base64')
}
const bundle = require('esbuild').buildSync({
  define: { __TITAN_PROJECT_KEY__: JSON.stringify(projectKey) },
  entryPoints: ['src/main.js'],
  bundle: true,
  outdir: 'virtual',
  jsx: 'automatic',
  minify: true,
  write: false,
}).outputFiles
const js = bundle.find((f) => f.path.endsWith('.js')).text
const styles = bundle.find((f) => f.path.endsWith('.css')).text
const html = read('src/ui/shell.html')
  .replace(
    'STUDIO_CSS',
    read('src/ui/base.css') +
      read('src/ui/studio.css') +
      read('src/ui/workspace.css').replaceAll('\ufeff', '') +
      styles,
  )
  .replace(
    'FONT',
    data(
      'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
      'font/woff2',
    ),
  )
  .replace('STILLIMAGE', data('Concept-aliniat.webp', 'image/webp'))
  .replace('PHOTO', data('plan.jpg', 'image/jpeg'))
  .replace('APPJS', () =>
    js
      .replace('WOW_SPINES', data('spine-source.jpg', 'image/jpeg'))
      .replace('BED_ART', data('tide.jpg', 'image/jpeg'))
      .replace('BED_OAK', data('oak_veneer_01_diff_1k.jpg', 'image/jpeg'))
      .replace('PALE_OAK', data('white_oak_veneer_diff_1k.jpg', 'image/jpeg'))
      .replace('HONEY_OAK', data('oak_veneer_01_diff_1k.jpg', 'image/jpeg'))
      .replace(
        'OAK_NORMAL',
        data('white_oak_veneer_nor_gl_1k.jpg', 'image/jpeg'),
      )
      .replace('PLASTER', data('white_plaster_02_diff_1k.jpg', 'image/jpeg'))
      .replace('LIMESTONE', data('marble_01_diff_1k.jpg', 'image/jpeg'))
      .replace('WOOD_IMAGE', data('herringbone_parquet.jpg', 'image/jpeg'))
      .replace('TIMBER_IMAGE', data('wood_table_001.jpg', 'image/jpeg'))
      .replace('VISTA_JPEG', data('vista.jpg', 'image/jpeg')),
  )
const content = html.replace('660px', '100dvh')
fs.mkdirSync('private', { recursive: true })
if (process.argv.includes('--local')) {
  fs.writeFileSync('private/studio.html', content)
  console.log('Private preview: private/studio.html')
  process.exit()
}
const salt = crypto.randomBytes(16),
  iv = crypto.randomBytes(12)
const key = crypto.pbkdf2Sync(pass, salt, 600000, 32, 'sha256')
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
const gzip = require('node:zlib').gzipSync(content)
const payload = Buffer.concat([
  salt,
  iv,
  cipher.update(gzip),
  cipher.final(),
  cipher.getAuthTag(),
])
fs.mkdirSync('dist', { recursive: true })
if (fs.readdirSync('dist').some((f) => f !== 'index.html'))
  throw Error('Fișiere neașteptate în dist')
fs.writeFileSync(
  'dist/index.html',
  read('access/index.html').replace('PAYLOAD', payload.toString('base64')),
)
console.log('Public output: dist/index.html')
