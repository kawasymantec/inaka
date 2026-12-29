import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { releaseSet } from './releaseSet.js'
import { releaseVillageBuffers } from './villageBuffers.js'
import { createArena, prepareValley, warmValley } from './arena.js'
import { sites, support } from './support.js'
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
  const pairs = ['上段', '中段', '下段'].map((level) =>
    ['＋', '−'].map((side) =>
      scene.getObjectByName('白磁一号／外装' + side + level),
    ),
  )
  const leaves = pairs.flat()
  const angles = () =>
    pairs.map(([right, left]) => {
      assert.ok(Math.abs(right.rotation.y + left.rotation.y) < 1e-8)
      return right.rotation.y
    })
  const opening = angles()
  assert.ok(opening.every((angle) => angle > Math.PI / 2))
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
  const hingePoints = leaves.map((leaf) =>
    leaf.getWorldPosition(new T.Vector3()),
  )
  clip.update(0.45)
  assert.ok(
    shutter.visible && shutter.position.y > 0.1 && shutter.position.y < 1.7,
  )
  assert.deepEqual(angles(), opening)
  clip.update(0.5)
  assert.equal(shutter.position.y, 0)
  const shield = new T.Box3().setFromObject(shutter, true)
  assert.ok(shield.min.z > bounds.max.z)
  assert.ok(shield.max.x < 0.54 && shield.min.x > -0.54)
  assert.deepEqual(angles(), opening)
  // Each pair travels for 0.44 seconds. Confirm one pair is moving,
  // the preceding ones are latched, and the following ones are still open.
  clip.update(0.11)
  for (let i = 0; i < pairs.length; i++) {
    clip.update(0.22)
    const now = angles()
    assert.ok(now[i] > 0 && now[i] < opening[i])
    assert.ok(now.slice(0, i).every((angle) => angle < 1e-8))
    assert.deepEqual(now.slice(i + 1), opening.slice(i + 1))
    clip.update(0.22)
    assert.ok(angles()[i] < 1e-8)
  }
  assert.deepEqual(
    leaves.map((leaf) => leaf.getWorldPosition(new T.Vector3())),
    hingePoints,
  )
  clip.update(0.03)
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

test('砲台の民家は移動・衝撃波の範囲外にあり、光線で集落を一掃されても残る', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const damaged = new Set()
  const { batteries, homes, smash } = createArena(new T.Scene(), { damaged })
  assert.equal(batteries.length, 3)
  assert.equal(smash({ x: 0, z: 0 }, 200), homes.length)
  const target = new T.Vector3(0, 6, -4)
  for (const [i, station] of batteries.entries()) {
    assert.ok(!damaged.has(sites[i].x + ',' + sites[i].z))
    const house = station.root.getObjectByName('可動家屋')
    const width = () =>
      new T.Box3().setFromObject(house).getSize(new T.Vector3())
    const before = width()
    for (const u of [0, 0.3, 0.5, 0.75, 1]) {
      station.update(u, target, 0, 0, sites[i].start + u * sites[i].duration)
      const bounds = new T.Box3().setFromObject(house)
      assert.ok(
        bounds.min.x > 42 + 7.85 ||
          bounds.max.x < -42 - 7.85 ||
          bounds.min.z > 36 + 7.85,
      )
      assert.equal(smash(sites[i], 3), 0)
    }
    assert.ok(width().distanceTo(before) > 9.9)
    assert.equal(station.muzzles.length, [2, 1, 12][i])
    const tip = () => station.muzzles[0].getWorldPosition(new T.Vector3())
    const muzzle = tip()
    assert.ok(muzzle.y > sites[i].y + 2.4)
    station.update(1, target, 0, i === 0 ? 1 : 0, support.end)
    if (i === 0) assert.ok(tip().y < muzzle.y - 1.2)
    station.update(0, target, 0, 0, 0)
    assert.ok(width().distanceTo(before) < 0.01)
  }
})

test('特別編は本編の画像を再取得せず、里のテクスチャをカットをまたいで使う', async (t) => {
  const source = new T.Texture({ width: 4, height: 4 })
  source.anisotropy = 8
  const loads = t.mock.method(
    T.TextureLoader.prototype,
    'loadAsync',
    async () => new T.Texture({ width: 4, height: 4 }),
  )
  const valley = await prepareValley((id) =>
    id === 'shop0' ? undefined : source,
  )
  assert.equal(loads.mock.callCount(), 1)
  assert.equal(loads.mock.calls[0].arguments[0], './shop0.webp')
  assert.equal(valley.size, 5)
  for (const id of ['yama', 'peak', 'land3', 'maple']) {
    const copy = valley.get(id)
    assert.notEqual(copy, source)
    assert.equal(copy.source, source.source)
    assert.equal(copy.anisotropy, source.anisotropy)
  }
  const disposed = []
  for (const [id, texture] of valley)
    texture.addEventListener('dispose', () => disposed.push(id))
  for (const launch of [false, true]) {
    const scene = new T.Scene()
    const field = createArena(scene, { valley, launch })
    assert.equal(field.sky.material.uniforms.valley.value, valley.get('yama'))
    assert.equal(field.sky.material.uniforms.peak.value.image, source.image)
    assert.equal(source.wrapS, T.ClampToEdgeWrapping)
    assert.equal(source.repeat.x, 1)
    releaseSet(scene)
    assert.deepEqual(disposed, [])
  }
  for (const texture of valley.values()) texture.dispose()
  assert.equal(disposed.length, 5)
})

test('特別編の開始時に共有する描画資源を一度だけ解放し、本編の復帰に必要なデータを残す', () => {
  const scene = new T.Scene()
  const map = new T.Texture({ width: 16, height: 16 })
  const glass = new T.WebGLRenderTarget(16, 16)
  const geometry = new T.BoxGeometry()
  const material = new T.MeshLambertMaterial({ map, emissiveMap: map })
  const houses = new T.InstancedMesh(geometry, material, 3)
  houses.visible = false
  const pane = new T.Mesh(geometry, [
    material,
    new T.MeshBasicMaterial({ map: glass.texture }),
  ])
  scene.add(houses, pane)
  const { image } = map
  const { array } = geometry.attributes.position
  const matrices = houses.instanceMatrix.array
  const released = []
  for (const r of [map, glass.texture, geometry, houses, material])
    r.addEventListener('dispose', () => released.push(r))
  releaseVillageBuffers(scene)
  assert.equal(released.length, 3)
  for (const r of [geometry, map, houses]) assert.ok(released.includes(r))
  assert.equal(scene.children.length, 2)
  assert.equal(houses.visible, false)
  assert.equal(houses.instanceMatrix.array, matrices)
  assert.equal(geometry.attributes.position.array, array)
  assert.equal(material.map.image, image)
})
