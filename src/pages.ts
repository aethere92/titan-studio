// GitHub Pages carries the public directory inside the encrypted document.
// Normal Vite builds continue to load individual files from the base URL.
const payload = typeof document === 'undefined' ? null : document.getElementById('titan-files')
const files: Record<string, string> | undefined = payload ? JSON.parse(payload.textContent!) : undefined
payload?.remove()
export function publicFile(path: string) {
  if (!files) return import.meta.env.BASE_URL + path
  const data = files[path]
  if (!data) throw new Error('Fișier lipsă în pachet: ' + path)
  if (data.startsWith('blob:')) return data
  const type = path.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp'
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0))
  return files[path] = URL.createObjectURL(new Blob([bytes], { type }))
}
