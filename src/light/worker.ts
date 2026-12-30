import { bake, type BakeInput } from './bake'
self.onmessage = (e: MessageEvent<{ id: number; input: BakeInput }>) => {
  const out = bake(e.data.input)
  self.postMessage({ id: e.data.id, out }, { transfer: [out.data.buffer as ArrayBuffer] })
}
