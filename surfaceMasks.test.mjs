// Test the actual asset shipped with the game and the older-phone path.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { decodeSurface, loadSurface } from './surfaceMasks.js'

const raw = await readFile(new URL('./public/surface.bin', import.meta.url))
const maps = await decodeSurface(new Response(raw))
const layers = [
  ['surf', T.RGFormat, 2800, 4000, 0],
  ['stonePatch', T.RedFormat, 512, 1024, 22400000],
  ['distantStone', T.RedFormat, 700, 1000, 22924288],
]
for (const [name, format, width, height, offset] of layers) {
  const t = maps[name]
  const { data } = t.image
  assert.equal(t.format, format)
  assert.equal(t.flipY, false)
  assert.equal(t.colorSpace, T.NoColorSpace)
  assert.equal(t.generateMipmaps, true)
  assert.equal(t.minFilter, T.LinearMipmapLinearFilter)
  assert.equal(t.anisotropy, 4)
  assert.equal(t.image.width, width)
  assert.equal(t.image.height, height)
  assert.equal(data.buffer, maps.surf.image.data.buffer)
  assert.equal(data.byteOffset, offset)
  assert.equal(data.length, width * height * (format === T.RGFormat ? 2 : 1))
  assert.ok(data.includes(255) && data.includes(0))
}
await assert.rejects(
  decodeSurface(new Response(gzipSync('short'))),
  /Truncated/,
)
await assert.rejects(decodeSurface(new Response(raw.subarray(0, -2))))
await assert.rejects(decodeSurface(new Response(null, { status: 404 })))

// Make the mock PNG finish asynchronously. The loading indicator must not
// disappear between an unsuccessful packed request and the fallback load.
const manager = T.DefaultLoadingManager
const loader = T.TextureLoader.prototype
const { fetch, DecompressionStream } = globalThis
const { load } = loader,
  { onLoad } = manager
async function check(mode) {
  const requests = []
  const done = new Promise((resolve) => {
    manager.onLoad = () => resolve(requests.slice())
  })
  globalThis.DecompressionStream =
    mode === 'legacy' ? undefined : DecompressionStream
  globalThis.fetch = async (url) => {
    requests.push(url)
    return new Response(mode === 'corrupt' ? gzipSync('truncated') : raw)
  }
  loader.load = function (url) {
    this.manager.itemStart(url)
    queueMicrotask(() => {
      requests.push(url)
      this.manager.itemEnd(url)
    })
    return new T.Texture()
  }
  const textures = loadSurface(mode === 'small' ? 2048 : 4096)
  const log = await done
  const packed = mode === 'normal'
  const expected =
    mode === 'legacy' || mode === 'small' ? [] : ['./surface.bin']
  if (!packed) expected.push('./surface.png')
  assert.deepEqual(log, expected)
  assert.equal(textures.splitSurface.value, packed)
  assert.equal(textures.surf.value.anisotropy, 4)
  assert.equal(Boolean(textures.stonePatch.value), packed)
  assert.equal(Boolean(textures.distantStone.value), packed)
}
try {
  for (const mode of ['normal', 'legacy', 'small', 'corrupt']) await check(mode)
} finally {
  Object.assign(globalThis, { fetch, DecompressionStream })
  loader.load = load
  manager.onLoad = onLoad
}
console.log('Surface textures and PNG fallback passed')
