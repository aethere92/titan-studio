export const maxBytes = 8 * 1024 * 1024
// Inspect the JSON chunk before letting Three allocate geometry or request resources.
export function checkGlb(bytes: ArrayBuffer) {
  const view = new DataView(bytes)
  const bad = () => {
    throw new Error('Alege un fișier GLB 2.0 valid, cu geometria și texturile incluse.')
  }
  if (
    bytes.byteLength < 28 ||
    bytes.byteLength > maxBytes ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== bytes.byteLength ||
    view.getUint32(16, true) !== 0x4e4f534a
  )
    bad()
  const size = view.getUint32(12, true)
  if (
    size > bytes.byteLength - 28 ||
    view.getUint32(24 + size, true) !== 0x004e4942 ||
    view.getUint32(20 + size, true) !== bytes.byteLength - 28 - size
  )
    bad()
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, size)), (key, value) => {
    if (key === 'uri') bad()
    if (
      key === 'extensions' &&
      value &&
      Object.keys(value).some(
        k =>
          ![
            'EXT_meshopt_compression',
            'EXT_texture_webp',
            'KHR_materials_unlit',
            'KHR_texture_transform',
            'KHR_mesh_quantization',
            'KHR_materials_emissive_strength',
          ].includes(k),
      )
    )
      throw new Error('Extensie GLB neacceptată. Exportă un model static, simplu sau cu Meshopt.')
    return value
  })
  if (
    doc.asset?.version !== '2.0' ||
    !doc.buffers?.length ||
    doc.buffers.length > 2 ||
    !doc.meshes?.length ||
    doc.animations?.length ||
    doc.skins?.length ||
    doc.cameras?.length
  )
    bad()
  if (
    doc.nodes?.length > 1000 ||
    doc.meshes.length > 500 ||
    doc.images?.length > 16 ||
    doc.accessors?.some((a: { count: number; sparse?: unknown }) => a.sparse || a.count > 900000)
  )
    throw new Error('Model prea complex. Simplifică geometria sau texturile.')
  let decoded = 0
  for (const buffer of doc.buffers) {
    if (!Number.isSafeInteger(buffer.byteLength) || buffer.byteLength < 1) bad()
    decoded += buffer.byteLength
  }
  let expanded = 0
  for (const view of doc.bufferViews ?? []) {
    const ext = view.extensions?.EXT_meshopt_compression
    if (ext) {
      const length = ext.count * ext.byteStride
      if (!Number.isSafeInteger(length) || length < 1 || length !== view.byteLength) bad()
      expanded += length
    }
  }
  if (decoded > 48 * 1024 * 1024 || expanded > 40 * 1024 * 1024) throw new Error('Model prea mare după decompresie.')
  let vertices = 0
  for (const node of doc.nodes ?? []) {
    if (node.mesh == null) continue
    for (const primitive of doc.meshes[node.mesh].primitives) {
      if ((primitive.mode ?? 4) !== 4 || primitive.targets) bad()
      vertices += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count
    }
  }
  if (!vertices || vertices > 900000) throw new Error('Modelul trebuie să conțină cel mult 300.000 de triunghiuri.')
}
