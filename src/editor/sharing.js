const prefix = '#proiect='
const maxBytes = 100000
const journalKey = 'titan.shared.bases.v1'
const encoder = new TextEncoder()
const keyData =
  typeof __TITAN_PROJECT_KEY__ === 'string' ? __TITAN_PROJECT_KEY__ : ''
function key() {
  if (keyData.length !== 44)
    throw new Error('Partajarea este disponibilă în versiunea criptată.')
  return crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(keyData), (c) => c.charCodeAt(0)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
}
const encode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const decode = (s) =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
function journal() {
  try {
    const rows = JSON.parse(localStorage.getItem(journalKey) || '[]')
    if (Array.isArray(rows)) return rows.slice(0, 20)
  } catch {}
  return []
}
export async function makeLink({ name, data, active, replyTo }) {
  const token = crypto.randomUUID()
  const raw = encoder.encode(
    JSON.stringify({ version: 1, name, data, token, replyTo }),
  )
  const tooLarge = 'Proiect prea mare pentru link. Folosește Export JSON.'
  if (raw.length > maxBytes) throw new Error(tooLarge)
  const stream = new Blob([raw])
    .stream()
    .pipeThrough(new CompressionStream('gzip'))
  const compressed = await new Response(stream).arrayBuffer()
  if (compressed.byteLength > 5600) throw new Error(tooLarge)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await key(),
    compressed,
  )
  const link = new URL(
    location.protocol === 'file:'
      ? 'https://aethere92.github.io/titan-studio/'
      : location.href,
  )
  link.search = ''
  link.hash =
    prefix + encode(new Uint8Array([...iv, ...new Uint8Array(ciphertext)]))
  // Only the sender needs the baseline. Never include a history or local IDs in a URL.
  let recorded = false
  try {
    localStorage.setItem(
      journalKey,
      JSON.stringify([
        { token, active, name, data },
        ...journal().slice(0, 19),
      ]),
    )
    recorded = true
  } catch {}
  return { url: link.href, recorded }
}
export async function openLink(fragment, valid) {
  if (!fragment.startsWith(prefix) || fragment.length > 8000) throw Error()
  const bytes = decode(fragment.slice(prefix.length))
  const compressed = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12) },
    await key(),
    bytes.subarray(12),
  )
  const reader = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
    .getReader()
  const chunks = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxBytes) {
      await reader.cancel()
      throw Error()
    }
    chunks.push(value)
  }
  const v = JSON.parse(await new Blob(chunks).text())
  if (
    v.version !== 1 ||
    typeof v.name !== 'string' ||
    v.name.length > 60 ||
    typeof v.token !== 'string' ||
    v.token.length !== 36 ||
    !valid(v.data)
  )
    throw Error()
  const parent =
    v.replyTo && journal().find((e) => e?.token === v.replyTo && valid(e.data))
  return { name: v.name, data: v.data, token: v.token, parent }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const labels = {
  japandi: 'Amenajare bucătărie',
  lift: 'Înălțime birou',
  forever: 'Colecție WoW',
  width: 'Corpuri bucătărie',
  finish: 'Blat bucătărie',
}
export function compare(base, local, remote, label) {
  // Furniture offsets are relative to the original layout. Don't combine
  // incompatible geometries or guess which of two edits to a piece should win.
  if (
    ['layout', 'door', 'three'].some(
      (k) => base[k] !== local[k] || base[k] !== remote[k],
    )
  )
    return null
  const changes = []
  function diff(field, a, b, c, keys) {
    for (const k of keys) {
      if (same(a[k], c[k]) || same(b[k], c[k])) continue
      changes.push({
        field,
        key: k,
        label:
          field === 'moves' ? label(k) : field === 'surfaces' ? k : labels[k],
        conflict: !same(a[k], b[k]),
        value: c[k],
      })
    }
  }
  diff('', base, local, remote, Object.keys(labels))
  for (const field of ['moves', 'surfaces']) {
    const a = base[field] || {},
      b = local[field] || {},
      c = remote[field] || {}
    diff(field, a, b, c, new Set([...Object.keys(a), ...Object.keys(c)]))
  }
  return changes
}
export function combine(local, changes, accepted) {
  const next = structuredClone(local)
  next.surfaces ??= {}
  changes.forEach((change, i) => {
    if (!accepted.includes(i)) return
    const dest = change.field ? next[change.field] : next
    if (change.value === undefined) delete dest[change.key]
    else dest[change.key] = change.value
  })
  return next
}
