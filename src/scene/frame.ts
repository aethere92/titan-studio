import type { Object3D } from 'three'
/** Anything that changes the picture without moving the camera calls touch(). */
export const frame = { version: 0, wake: () => {}, /** Prepares shaders without blocking the page. */ compile: async (_: Object3D): Promise<unknown> => undefined }
export function touch() { frame.version++; frame.wake() }
