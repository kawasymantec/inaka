import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { traceShot } from './roamingTrace.js'

function model(x, z, height = 1.7) {
  const g = new T.Group()
  const body = new T.Mesh(
    new T.BoxGeometry(0.5, height, 0.5),
    new T.MeshBasicMaterial(),
  )
  body.position.y = height * 0.5
  g.add(body)
  g.position.set(x, 0, z)
  g.updateMatrixWorld()
  return { g, p: g.position }
}

function setup() {
  const camera = new T.PerspectiveCamera(62, 1, 0.05, 470)
  camera.position.set(0, 1.35, 0)
  const world = {
    ground: () => 0,
    footLevel: () => 0,
    waterAt: () => undefined,
    breakables: [model(0, -10, 0.59), model(0, -6, 0.59)],
    blocks: [],
    car: model(8, -6).g,
    crowd: { cast: [] },
    cyclist: model(60, 50),
  }
  return { camera, world, fire: () => traceShot(camera, world) }
}

test('visible ceramic cargo intercepts the ray in depth order, at both lenses', () => {
  const { camera, world, fire } = setup()
  const [back, front] = world.breakables
  camera.lookAt(0, 0.28, -6)
  assert.ok(fire().target === front)
  assert.equal(fire().severity, 1)
  camera.fov = 21
  front.g.visible = false
  camera.lookAt(0, 0.28, -10)
  assert.ok(fire().target === back)
  back.g.visible = false
  camera.lookAt(0, 2, -10)
  assert.equal(fire().kind, 'air')
  assert.equal(fire().severity, 0)
  camera.lookAt(8, 1, -6)
  assert.equal(fire().kind, 'truck')
})

test('a narrow rotated wall shields residents and cargo, a roof can be walked under', () => {
  const { camera, world, fire } = setup()
  const actor = model(0, -4)
  world.crowd.cast.push({ actor, p: actor.p })
  const wall = {
    x: 0,
    z: -2,
    w: 0.012,
    d: 0.73,
    c: Math.SQRT1_2,
    s: Math.SQRT1_2,
    height: 2,
  }
  world.blocks.push(wall)
  assert.equal(fire().kind, 'wall')
  assert.equal(fire().severity, 1)
  Object.assign(wall, { underside: 2.6, top: 4 })
  assert.equal(fire().kind, 'person')
  assert.equal(fire().target, actor.p)
  assert.equal(fire().severity, 2)
  actor.g.visible = false
  camera.lookAt(0, 0.28, -6)
  assert.equal(fire().kind, 'cargo')
  world.cyclist = model(0, -3)
  assert.equal(fire().target, world.cyclist.p)
})

test('surface follows the cut channel under the DEM and cannot pass through the bank', () => {
  const { camera, world, fire } = setup()
  camera.lookAt(0, 0.25, -4)
  world.ground = () => 1.2
  world.footLevel = () => -0.16
  world.waterAt = () => 0.25
  const hit = fire()
  assert.equal(hit.kind, 'water')
  assert.ok(Math.abs(hit.location.z + 4) < 0.004)
  world.footLevel = () => 0.8
  assert.equal(fire().kind, 'earth')
  assert.ok(Math.abs(fire().location.z + 2) < 0.004)
  assert.equal(fire().severity, 0)
})

test('firing into open sky is a disturbance near a house or passerby', () => {
  const { camera, world, fire } = setup()
  camera.lookAt(0, 6, -8)
  assert.equal(fire().severity, 0)
  world.blocks.push({
    x: 5,
    z: 0,
    w: 1,
    d: 1,
    c: 1,
    s: 0,
    height: 4,
    house: true,
  })
  assert.equal(fire().kind, 'air')
  assert.equal(fire().severity, 1)
  world.blocks.length = 0
  world.cyclist = model(7, 4)
  assert.equal(fire().severity, 1)
})

test('shelf contents can sit just behind the walking proxy but never behind a solid wall', () => {
  const { world, fire } = setup()
  const proxy = {
    x: 0,
    z: -4,
    w: 1,
    d: 0.1,
    c: 1,
    s: 0,
    height: 2,
    display: true,
  }
  world.blocks.push(proxy)
  let pane = true
  world.fragileHit = (p, d, far) => {
    const distance = (pane ? 4.15 : 4.35) + p.z
    return distance > far
      ? null
      : { kind: pane ? 'glass' : 'pottery', distance }
  }
  assert.equal(fire().kind, 'glass')
  assert.equal(fire().severity, 1)
  pane = false
  assert.equal(fire().kind, 'pottery')
  proxy.display = false
  assert.equal(fire().kind, 'wall')
})

test('shoulder fire uses the centre ray and the position of the player for witnesses', () => {
  const { world, camera } = setup()
  world.cyclist = model(0.1, 27)
  camera.position.set(0.49, 1.59, 2.36)
  const target = new T.Vector3(0, 1.35, -12)
  camera.lookAt(target)
  const eye = new T.Vector3(0, 1.35, 0)
  world.wildlife = {
    hit(p, d, limit) {
      const dist = target.distanceTo(p)
      assert.ok(
        d.clone().multiplyScalar(dist).add(p).distanceTo(target) < 0.0001,
      )
      if (dist < limit) return { distance: dist }
    },
  }
  const shot = traceShot(camera, world, eye)
  assert.equal(shot.kind, 'wildlife')
  assert.equal(shot.severity, 0)
  assert.ok(shot.location.distanceTo(target) < 0.0001)
})
