// Renders the catalog pictures into public/thumbs. Run after changing products or models: npm run thumbs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 4188 }, logLevel: 'error' }); await server.listen()
const b = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] }), p = await b.newPage()
await p.goto('http://127.0.0.1:4188/')
const ids = process.argv.slice(2)
const all = await p.evaluate(async ids => (await import('/src/scene/thumbnails.ts')).renderAll(ids), ids)
if (!ids.length) rmSync('public/thumbs', { recursive: true, force: true })
mkdirSync('public/thumbs', { recursive: true })
let bytes = 0
for (const [id, url] of Object.entries(all)) { const f = Buffer.from(url.split(',')[1], 'base64'); bytes += f.length; writeFileSync(`public/thumbs/${id}.webp`, f) }
console.log(Object.keys(all).length, 'imagini,', Math.round(bytes / 1024), 'KB')
await b.close(); await server.close()
