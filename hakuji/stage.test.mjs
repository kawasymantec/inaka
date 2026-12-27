import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena, warmValley } from './arena.js'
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
  const shutter = scene.getObjectByName('白磁一号／内隔壁')
  const leaves = ['＋', '−'].map((side) =>
    scene.getObjectByName('白磁一号／外装' + side),
  )
  const opening = leaves.map((leaf) => leaf.rotation.y)
  assert.ok(opening[0] > Math.PI / 2 && opening[0] === -opening[1])
  assert.ok(!shutter.visible)
  clip.update(4.1)
  assert.equal(on(), 2)
  const seat = scene.getObjectByName('白磁一号／耐衝撃座席')
  assert.ok(seat.visible && seat.position.z > 3)
  clip.update(1.53)
  assert.ok(seat.position.y < 5.55)
  clip.update(2.6)
  assert.ok(seat.position.z < 0.3)
  assert.ok(seat.visible)
  // 19.3 s. The chair has parked and the yokes are down. The inner
  // shutter passes the seat before either hinge is allowed to rotate.
  const bounds = new T.Box3().setFromObject(seat, true)
  assert.ok(bounds.max.x < 0.51 && bounds.min.x > -0.51)
  assert.ok(bounds.max.y < 4.41 + 2.31 && bounds.min.y > 4.41 + 0.67)
  const hingePoints = leaves.map((leaf) => leaf.position.clone())
  clip.update(0.45)
  assert.ok(
    shutter.visible && shutter.position.y > 0.1 && shutter.position.y < 1.7,
  )
  assert.deepEqual(
    leaves.map((leaf) => leaf.rotation.y),
    opening,
  )
  clip.update(0.5)
  assert.equal(shutter.position.y, 0)
  const shield = new T.Box3().setFromObject(shutter, true)
  assert.ok(shield.min.z > bounds.max.z)
  assert.ok(shield.max.x < 0.54 && shield.min.x > -0.54)
  assert.deepEqual(
    leaves.map((leaf) => leaf.rotation.y),
    opening,
  )
  clip.update(0.6)
  assert.ok(leaves[0].rotation.y > 0 && leaves[0].rotation.y < opening[0])
  assert.equal(leaves[0].rotation.y, -leaves[1].rotation.y)
  assert.deepEqual(
    leaves.map((leaf) => leaf.position),
    hingePoints,
  )
  clip.update(0.85)
  assert.ok(leaves.every((leaf) => leaf.rotation.y === 0))
  assert.ok(!shutter.parent.visible)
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

test('発進、戦闘、決着の三場面で山と家並みを保ち、破壊を引き継いでから修復する', (t) => {
  const loads = t.mock.method(
    T.TextureLoader.prototype,
    'load',
    () => new T.Texture({ width: 40, height: 40 }),
  )
  const valley = warmValley()
  const damaged = new Set(['10,-5'])
  function stage(launch) {
    const scene = new T.Scene()
    const field = createArena(scene, { valley, launch, damaged })
    const blocks = scene.children.find((o) =>
      o.geometry?.hasAttribute('surface'),
    )
    return { ...field, blocks }
  }
  const lift = stage(true),
    battle = stage(false)
  assert.equal(lift.homes.filter((h) => h.age === 1).length, 1)
  assert.deepEqual(lift.homes, battle.homes)
  assert.equal(battle.smash({ x: 10, z: -5 }, 1), 0)
  const home = battle.homes[1]
  assert.equal(battle.smash(home, 1), 1)
  const final = stage(true)
  assert.equal(loads.mock.callCount(), 5)
  assert.equal(final.homes[1].age, 1)
  const matrices = (stage) =>
    stage.blocks.instanceMatrix.array.slice(home.start * 16, home.end * 16)
  const before = matrices(lift)
  assert.notDeepEqual(matrices(final), before)
  for (let i = 0; i <= 50; i++) final.restore(final.homes[1], i / 50)
  assert.deepEqual(matrices(final), before)
})
