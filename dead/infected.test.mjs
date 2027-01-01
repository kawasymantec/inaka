import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createInfected } from './infected.js'
import { JOINTS, JAW, HEAD, arm, leg } from './infectedGeometry.js'
import { actorScale, animate } from './infectedMotion.js'
import { mutants } from './records.js'

function enemy(id, type = 'walker', variant = 0) {
  return {
    id,
    type,
    variant,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    speed: 0,
    phase: 'idle',
    progress: 0,
    hit: 0,
    weak: false,
  }
}
function pose(a, t = 0, stage = 0, ground = null) {
  const data = new Float32Array(JOINTS * 12)
  const state = { step: stage, walk: a.phase === 'chase' ? 1 : 0 }
  animate(a, state, t, 0, ground, data, 0)
  return data
}
function at(data, joint, axis, x, y, z) {
  const i = 12 * joint + 4 * axis
  return x * data[i] + y * data[i + 1] + z * data[i + 2] + data[i + 3]
}
function knuckles(pose, s, axis) {
  return at(pose, arm(s) + 2, axis, 0.183 * s, 0.754, 0)
}
function maxReach(data) {
  return Math.max(knuckles(data, 1, 2), knuckles(data, -1, 2))
}
test('A shared skeleton and a single atlas render a mixed horde, then unload', async () => {
  const group = new T.Group()
  const unrelated = new T.Object3D()
  group.add(unrelated)
  const camera = new T.PerspectiveCamera(75, 1, 0.02, 140)
  camera.position.set(0, 1.5, 2.94)
  const view = createInfected(group, { ground: () => 0 })
  await view.ready
  const types = Object.keys(mutants)
  const crowd = Array.from({ length: 45 }, (_, i) => ({
    ...enemy(i, types[i % types.length], i % 24),
    x: ((i % 5) - 2) * 0.51,
    z: -Math.floor(i / 5) * 3.5,
  }))
  view.update(crowd, camera, 1, 1 / 60)
  const allocated = new Set(),
    disposed = new Set()
  const lit = new Set(),
    depth = new Set()
  let heads = 0,
    coats = 0,
    draws = 0
  group.traverse((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh)
    allocated.add(o)
    allocated.add(o.geometry)
    allocated.add(o.material)
    if (!o.customDepthMaterial) return
    allocated.add(o.customDepthMaterial)
    allocated.add(o.material.map)
    lit.add(o.material)
    depth.add(o.customDepthMaterial)
    if (o.name.startsWith('face-')) heads += o.count
    if (o.name.startsWith('coat-')) coats += o.count
    draws++
    const { attributes, index } = o.geometry
    const count = attributes.position.count
    assert.ok(index.array.every((n) => n < count))
    for (const a of Object.values(attributes))
      assert.ok(a.array.every(Number.isFinite))
    assert.ok(attributes.actor.isInstancedBufferAttribute)
    const j = attributes.jointPair
    for (let k = 0; k < count; k++) {
      assert.ok(j.getX(k) < JOINTS)
      assert.ok(j.getY(k) < JOINTS)
    }
    assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  })
  assert.equal(lit.size, 1)
  assert.equal(depth.size, 1)
  assert.equal(heads, crowd.length)
  assert.equal(coats, heads)
  assert.ok(draws < crowd.length * 2)
  for (const item of allocated)
    item.addEventListener('dispose', () => disposed.add(item))
  view.update([], camera, 1.5, 0.03)
  group.traverse((o) => {
    if (o.isMesh) assert.equal(o.count, 0)
  })
  view.dispose()
  view.dispose()
  assert.equal(disposed.size, allocated.size)
  assert.deepEqual(group.children, [unrelated])
})

test('Crowd palette keeps row numbers independent of camera culling and list order', () => {
  const parent = new T.Group()
  const camera = new T.PerspectiveCamera(62, 1, 0.03, 130)
  camera.position.set(0, 1, 0)
  const view = createInfected(parent)
  const actors = Array.from({ length: 24 }, (_, k) => ({
    ...enemy(k, 'walker', 1),
    z: k % 2 === 0 ? -4 : 9,
  }))
  function check(count) {
    const group = parent.children[0]
    const active = group.children.filter(
      (m) => m.count && m.customDepthMaterial,
    )
    assert.ok(active.length <= 4)
    for (const prefix of ['coat-', 'face-']) {
      const rows = []
      for (const mesh of active.filter((m) => m.name.startsWith(prefix))) {
        const info = mesh.geometry.attributes.actor
        for (let j = 0; j < mesh.count; j++) rows.push(info.getX(j))
      }
      assert.deepEqual(
        rows.sort((a, b) => a - b),
        Array.from({ length: count }, (_, i) => i),
      )
    }
  }
  view.update(actors, camera, 0, 1 / 60)
  check(12)
  camera.rotation.y = Math.PI
  view.update(actors.reverse(), camera, 0.2, 1 / 60)
  check(12)
  view.dispose()
})

test('The three strikes line up with the soundtrack without clipping through the door', () => {
  const a = { ...enemy(107, 'chime', 3), phase: 'knock' }
  function reach(seconds) {
    return (
      maxReach(pose({ ...a, progress: seconds / 2.66 }, seconds)) *
      actorScale(a)
    )
  }
  for (const beat of [0.44, 1.03, 1.62]) {
    const extension = reach(beat)
    assert.ok(
      extension > 0.684 && extension < 0.865,
      `knock reaches ${extension} m`,
    )
    assert.ok(extension > reach(beat - 0.207) + 0.127)
    assert.ok(extension > reach(beat + 0.246) + 0.132)
  }
})

test('All attacks reach out at the hit frame and the mouth opens independently', () => {
  for (const [type, spec] of Object.entries(mutants)) {
    const a = enemy(12, type, 2)
    const rest = pose(a)
    const peak = pose({ ...a, phase: 'attack', progress: 0.6 })
    const reach = (maxReach(peak) + 0.073) * actorScale(a)
    assert.ok(
      reach > spec[4] - 0.52 && reach < spec[4] + 0.225,
      `${type} reaches ${reach} m`,
    )
    assert.ok(maxReach(peak) > maxReach(rest) + 0.197, type)
    const gap = (data) =>
      at(data, HEAD, 1, 0, 1.52, 0.094) - at(data, JAW, 1, 0, 1.52, 0.094)
    assert.ok(gap(peak) > gap(rest) + 0.009, type)
  }
})

test('A crawler braces itself on alternating wrists on flat ground', () => {
  const a = { ...enemy(17, 'crawler', 0), phase: 'chase', speed: 1.85 }
  for (let step = 0; step < 2; step += 0.0625) {
    const p = pose(a, step * 0.315, step, () => 0)
    const hands = [-1, 1].map((s) => knuckles(p, s, 1))
    assert.ok(Math.min(...hands) >= -0.019, `wrist through floor at ${step}`)
    assert.ok(Math.min(...hands) < 0.076, `no planted hand at ${step}`)
    const eye = at(p, HEAD, 1, 0, 1.59, 0.089)
    assert.ok(eye >= 0.278 && eye < 0.612)
  }
})

test('Every action palette stays finite on an incline, including death and recovery', () => {
  for (const type of Object.keys(mutants)) {
    const a = enemy(19, type, 5)
    const slope = (x, z) => 0.198 * z + 0.094 * x
    for (const phase of [
      'idle',
      'walk',
      'chase',
      'attack',
      'howl',
      'knock',
      'stun',
      'fall',
      'dead',
      'rise',
    ]) {
      for (let n = 0; n <= 10; n++) {
        const p = pose(
          {
            ...a,
            phase,
            skill: phase === 'howl' ? 'quake' : null,
            weak: phase === 'stun',
            progress: n * 0.1,
            speed: mutants[type][2],
          },
          n * 0.153,
          0.249 * n,
          slope,
        )
        assert.ok(p.every(Number.isFinite), `${phase}: ${type}`)
      }
    }
    const dead = pose({ ...a, phase: 'dead' })
    const collapsed = pose({ ...a, phase: 'fall', progress: 1 })
    const recovering = pose({ ...a, phase: 'rise', progress: 0 })
    assert.deepEqual(collapsed, dead)
    assert.deepEqual(recovering, dead)
    assert.deepEqual(pose({ ...a, phase: 'dead' }, 13), dead)
    assert.ok(at(dead, HEAD, 1, 0, 1.57, 0) < 0.324, type)
    for (const s of [-1, 1]) {
      const z = at(dead, leg(s) + 2, 2, 0.096 * s, 0.08, 0)
      assert.ok(Math.abs(z) > 0.53)
    }
  }
})
