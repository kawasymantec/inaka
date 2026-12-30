import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { createPhotoLibrary, loadBasisPhotos } from './photoLibrary.js'

function deferredImages(options) {
  const tasks = new Map()
  const loader = {
    load(url, onLoad) {
      assert.equal(tasks.has(url), false, 'duplicate fetch of ' + url)
      const tex = new T.Texture()
      tasks.set(url, (image) => {
        tex.image = image
        tex.needsUpdate = true
        onLoad(tex)
      })
      return tex
    },
  }
  return { tasks, ...createPhotoLibrary({ loader, ...options }) }
}

test('phone downsizes once per source, keeps UVs and reuses CPU data after the episode', (t) => {
  let draws = 0
  const canvas = {
    getContext: () => ({
      drawImage() {
        draws++
      },
      getImageData: (x, y, width, height) => ({ width, height }),
    }),
  }
  globalThis.document = { createElement: () => canvas }
  t.after(() => {
    delete globalThis.document
  })
  const { photo, cachedPhoto, tasks, releasePhotoUploads } = deferredImages({
    mobile: true,
  })
  const view = photo('yama', 2, 1).map
  const base = cachedPhoto('yama')
  const previous = view.version
  view.wrapS = T.MirroredRepeatWrapping
  tasks.get('./yama.webp')({ width: 2172, height: 724 })
  assert.equal(view.source, base.source)
  assert.deepEqual(base.image, { width: 1536, height: 512 })
  assert.equal(view.wrapS, T.MirroredRepeatWrapping)
  assert.equal(view.colorSpace, T.SRGBColorSpace)
  assert.deepEqual(view.repeat.toArray(), [2, 1])
  assert.equal(view.version > previous, true)
  assert.equal(canvas.width, 0)
  let released = 0
  for (const tex of [view, base])
    tex.addEventListener('dispose', () => released++)
  releasePhotoUploads()
  assert.equal(released, 2)
  assert.equal(photo('yama', 2, 1).map, view)
  assert.equal(view.image.width, 1536)
  assert.equal(draws, 1)
})

test('keep full detail on desktop and on phone signs, and handle unavailable canvas', (t) => {
  let attempts = 0
  globalThis.document = {
    createElement: () => ({
      getContext() {
        attempts++
        return null
      },
    }),
  }
  t.after(() => {
    delete globalThis.document
  })
  for (const [mobile, name] of [
    [false, 'peak'],
    [true, 'shop3'],
    [true, 'peak'],
  ]) {
    const { photo, tasks } = deferredImages({ mobile })
    const { map } = photo(name)
    const image = { width: 2172, height: 724 }
    tasks.get('./' + name + '.webp')(image)
    assert.equal(map.image, image)
  }
  assert.equal(attempts, 1)
})

test('KTX2 retains native mipmaps, with WebP fallback and shared linear ORM', async () => {
  const renderer = {}
  const basis = new T.CompressedTexture([{ width: 4, height: 4 }], 4, 4)
  let disposed = false
  const compressed = await loadBasisPhotos(
    renderer,
    {
      setWorkerLimit(n) {
        assert.equal(n, 1)
        return this
      },
      detectSupport(r) {
        assert.equal(r, renderer)
      },
      async loadAsync(url) {
        if (url !== './peak.ktx2') throw new Error('missing')
        return basis
      },
      dispose() {
        disposed = true
      },
    },
    { peak: './peak.ktx2', 'peak.orm': './peak.orm.ktx2' },
  )
  const { photo, orm, tasks } = deferredImages({ mobile: true, compressed })
  const view = photo('peak', 2, 3).map
  assert.equal(disposed, true)
  assert.equal(view.isCompressedTexture, true)
  assert.equal(view.mipmaps[0], basis.mipmaps[0])
  assert.equal(view.flipY, false)
  const mat = new T.MeshStandardMaterial(orm('peak', 2, 3))
  assert.deepEqual([...tasks.keys()], ['./peak.orm.webp'])
  assert.equal(mat.aoMap, mat.roughnessMap)
  assert.equal(mat.aoMap, mat.metalnessMap)
  assert.equal(mat.aoMap.colorSpace, T.NoColorSpace)
  assert.deepEqual(mat.aoMap.repeat.toArray(), [2, 3])
})
