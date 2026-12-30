// Shrinks product models for the web: node scripts/models.mjs <folder with .glb files>
// Simplified meshes, 1024 px WebP textures, Meshopt compression. Output: public/models
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, flatten, join as merge, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const from = resolve(process.argv[2]), out = resolve('public/models')
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
mkdirSync(out, { recursive: true })
for (const f of readdirSync(from).filter((f) => f.endsWith('.glb'))) {
  const doc = await io.read(join(from, f))
  const tris = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0)
  await doc.transform(dedup(), flatten(), merge(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, 36000 / tris), error: 0.003 }), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await io.write(join(out, f), doc)
  const now = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0)
  console.log(f, Math.round(tris), '→', Math.round(now), 'triunghiuri,', Math.round(statSync(join(out, f)).size / 1024), 'KB')
}
