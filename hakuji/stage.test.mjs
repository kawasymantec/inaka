import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'
import { createLift } from './lift.js'

test('格納庫の床の投光器は順に点灯し、機体を見上げてから搭乗すると消える', (t) => {
  const dimensions = { innerWidth: 390, innerHeight: 780 }
  Object.assign(globalThis, dimensions)
  t.after(() => {
    for (const key of Object.keys(dimensions)) delete globalThis[key]
  })
  const cues = []
  const clip = createLift({
    mode: 'down',
    sfx: (name) => cues.push(name),
    finish() {},
  })
  t.after(() => clip.dispose())
  const { scene, camera } = clip
  const lamps = scene.children.filter((n) => n.isSpotLight)
  assert.equal(lamps.length, 2)
  const on = () => lamps.filter((s) => s.intensity > 0).length
  clip.update(8)
  assert.equal(on(), 0)
  const start = camera.getWorldDirection(new T.Vector3()).y
  clip.update(0.41)
  assert.equal(on(), 1)
  clip.update(0.57)
  assert.equal(on(), 2)
  assert.deepEqual(cues.slice(-2), ['lock', 'lock'])
  assert.ok(lamps.every((l) => l.position.y < 0.55 && l.target.position.y < 5))
  clip.update(2.09)
  assert.ok(lamps.every((l) => l.target.position.y > 7))
  assert.ok(camera.getWorldDirection(new T.Vector3()).y > start)
  assert.ok(camera.position.y < 1.6)
  clip.update(4.1)
  assert.equal(on(), 2)
  const seat = scene.getObjectByName('白磁一号／耐衝撃座席')
  assert.ok(seat.visible && seat.position.z > 3)
  clip.update(1.53)
  assert.ok(seat.position.y < 5.55)
  clip.update(2.6)
  assert.ok(seat.position.z < 0.3)
  assert.ok(seat.visible)
  clip.update(2.4)
  assert.ok(!seat.visible)
  assert.equal(on(), 0)
})
test('町家は田面と稲に影を落とし、破壊判定は一棟ごとに一回だけ', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const scene = new T.Scene()
  const { homes, crops, smash, update, water } = createArena(scene)
  const houses = scene.children.find((o) => o.geometry?.getAttribute('surface'))
  assert.ok(houses.castShadow && houses.receiveShadow)
  assert.ok(scene.children.some((o) => o.material === water && o.receiveShadow))
  assert.equal(crops.receiveShadow, true)
  assert.ok(scene.children.some((o) => o.isDirectionalLight && o.castShadow))
  assert.equal(homes.length, 40)
  const camera = new T.PerspectiveCamera()
  const pos = homes[0]
  const before = houses.instanceMatrix.version
  assert.equal(smash(pos, 1), 1)
  assert.equal(smash(pos, 1), 0)
  update(1, camera)
  assert.equal(pos.age, 1)
  assert.ok(houses.instanceMatrix.version > before)
  assert.equal(smash(pos, 200), homes.length - 1)
  assert.equal(smash(pos, 200), 0)
})
