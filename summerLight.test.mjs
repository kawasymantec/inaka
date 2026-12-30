import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { castsOnBank, summerLight } from './summerLight.js'
import { releaseVillageBuffers } from './hakuji/villageBuffers.js'

test('高DPRのスマホは軽量・画質優先でも1.5倍以下。負荷が続くと縮小し、余裕が続けば戻す', async () => {
  const globals = {
    devicePixelRatio: 3,
    innerWidth: 390,
    innerHeight: 844,
    matchMedia: () => ({ matches: true }),
    localStorage: {
      getItem() {
        return '0'
      },
      setItem() {},
    },
  }
  const restore = Object.keys(globals).map((k) => [
    k,
    Object.getOwnPropertyDescriptor(globalThis, k),
  ])
  try {
    Object.assign(globalThis, globals)
    const q = await import('./quality.js?phone')
    assert.equal(q.mobileGPU, true)
    let ratio = q.maxRatio()
    assert.equal(ratio, 1.5)
    const renderer = {
      getPixelRatio: () => ratio,
      setPixelRatio: (x) => (ratio = x),
    }
    const step = (n, dt) => {
      for (let i = 0; i < n; i++) q.tune(renderer, dt)
    }
    step(1, 0.1)
    assert.equal(ratio, 1.5)
    step(100, 0.025)
    assert.ok(ratio < 1.2)
    const reduced = ratio
    step(90, 1 / 60)
    assert.equal(ratio, reduced)
    step(400, 1 / 60)
    assert.ok(ratio > reduced && ratio <= 1.5)
    q.nextPicture()
    step(50, 0.04)
    assert.equal(ratio, 1.5)
    q.nextPicture()
    step(1, 0.01)
    assert.ok(ratio <= 0.86)
  } finally {
    for (const [k, desc] of restore) {
      if (desc) Object.defineProperty(globalThis, k, desc)
      else delete globalThis[k]
    }
  }
})

test('浮動小数点バッファがない端末でも視線を追う日影を保ち、影用のメモリを解放する', () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    camera = new T.PerspectiveCamera()
  const sky = new T.Mesh(new T.SphereGeometry(400), new T.MeshBasicMaterial())
  const solar = { sunRay: { value: new T.Vector3(1, 3, 2).normalize() } }
  const light = summerLight(
    { extensions: { has: () => false } },
    scene,
    sun,
    sky,
    solar,
  )
  const dest = new T.Vector3()
  for (const yaw of [0, Math.PI / 2, Math.PI]) {
    camera.rotation.y = yaw
    camera.position.addScalar(25)
    light.update(camera, 1)
    camera.getWorldDirection(dest).multiplyScalar(5).add(camera.position)
    assert.ok(dest.distanceTo(sun.target.position) < 0.02)
    assert.equal(scene.environment, null)
    assert.equal(sun.shadow.needsUpdate, true)
  }
  let freed = 0
  sun.shadow.map = {
    dispose() {
      freed++
    },
  }
  light.release()
  light.release()
  assert.equal(freed, 1)
  assert.equal(sun.shadow.map, null)
})

test('本編を離れたら共有テクスチャを一度だけ解放し、終了時だけシェーダーも解放する', () => {
  const scene = new T.Scene(),
    map = new T.Texture(),
    target = new T.WebGLRenderTarget(4, 4)
  const material = new T.ShaderMaterial({
    uniforms: { atlas: { value: map }, list: { value: [map, target.texture] } },
  })
  const mesh = new T.Mesh(new T.BoxGeometry(), material)
  scene.add(mesh, mesh.clone())
  const released = [map, target.texture, material, mesh.geometry].map(
    (asset) => {
      const count = { n: 0 }
      asset.addEventListener('dispose', () => count.n++)
      return count
    },
  )
  releaseVillageBuffers(scene)
  assert.deepEqual(
    released.map((c) => c.n),
    [1, 0, 0, 1],
  )
  releaseVillageBuffers(scene, { final: true })
  assert.deepEqual(
    released.map((c) => c.n),
    [2, 0, 1, 2],
  )
})

test('川岸の画面外の岩は影が画面に届く場合だけ投影する', () => {
  const camera = new T.PerspectiveCamera(55, 0.48, 0.05, 150)
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const bank = new T.Box3(new T.Vector3(6, 0, -9), new T.Vector3(7, 2, -8))
  const original = bank.clone()
  assert.ok(!view.intersectsBox(bank))
  assert.ok(castsOnBank(bank, new T.Vector3(1, 0.4, 0).normalize(), view))
  assert.ok(!castsOnBank(bank, new T.Vector3(-1, 0.4, 0).normalize(), view))
  assert.ok(!castsOnBank(bank, new T.Vector3(0, 1, 0), view))
  assert.ok(bank.equals(original))
})
