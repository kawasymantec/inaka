import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createBeast } from './modelBeast.js'
import { novaGate } from './fieldGate.js'
import { createTheft } from './theft.js'
import { theft } from './battleRules.js'

test('保管庫の輪は爪が閉じるまで動かず、手首と一緒に地上に出てから転送門に広がる', () => {
  const scene = new T.Scene(),
    monster = createBeast(),
    gate = novaGate(scene)
  scene.add(monster.root)
  const view = new T.PerspectiveCamera(54, 1, 0.12, 340)
  const hits = [],
    cues = []
  const arena = {
    homes: [],
    smash(p) {
      hits.push(p.clone())
    },
    crops: { count: 0, instanceMatrix: {} },
  }
  for (const s of [-1, 1]) {
    const e = { x: 3, y: 0, z: -16, yaw: 0.31 }
    const sim = { mode: 'gate', enemy: e, player: { x: 3 - 5 * s, z: -20 } }
    const clip = createTheft({
      scene,
      monster,
      gate,
      arena,
      sfx: (k) => cues.push(k),
    })
    monster.root.rotation.y = e.yaw
    monster.root.position.set(e.x, 0, e.z)
    view.layers.set(0)
    if (s === 1) view.layers.enable(1)
    view.aspect = s === 1 ? 16 / 9 : 0.5
    clip.begin(sim)
    const hand = monster.rig.limbs.find((l) => l.s === s)
    const local = new T.Vector3(),
      ndc = new T.Vector3()
    const ring = gate.root
    let floor, closed, attached
    for (let frame = 0; frame <= 570; frame++) {
      const t = (sim.elapsed = frame / 60)
      if (t > theft.end) sim.mode = 'fight'
      monster.update(1 / 60, {
        action: 'roar',
        progress: Math.min(1, t / 2.35),
        phase: 2,
        crystals: 0,
      })
      const cam = clip.frame(sim, view)
      if (t > theft.end) {
        assert.equal(cam, null)
        break
      }
      cam.updateMatrixWorld()
      if (t < theft.below || t >= theft.surface)
        assert.equal(cam.layers.mask, view.layers.mask)
      if (t >= theft.below && t < theft.surface) {
        assert.ok(cam.layers.test(hand.wrist.layers))
        assert.ok(!cam.layers.test(monster.rig.torso.layers))
        ndc.copy(ring.position).project(cam)
        assert.ok(Math.abs(ndc.x) < 0.67 && Math.abs(ndc.y) < 0.94 && ndc.z < 1)
      }
      if (t < theft.lift) {
        floor ??= ring.position.clone()
        assert.ok(floor.y < -3)
        assert.ok(floor.distanceTo(ring.position) < 1e-6)
      }
      if (frame === 89)
        assert.ok(new T.Box3().setFromObject(hand.wrist, true).min.y < 0)
      if (frame === 180) assert.ok(hand.digits[1].rotation.x < 0)
      if (t > 3.81 && t < 6.9) {
        assert.ok(hand.digits[1].rotation.x > 0.66)
        hand.wrist.worldToLocal(local.copy(ring.position))
        closed ??= local.clone()
        assert.ok(local.distanceTo(closed) < 1e-5, '手の中で輪が滑らない')
        const rotation = hand.wrist.getWorldQuaternion(new T.Quaternion())
        assert.ok(rotation.angleTo(ring.quaternion) < 1e-5)
        if (t > 6.4) attached = ring.position.y
      }
    }
    assert.ok(attached > 5)
    assert.ok(ring.visible && ring.scale.x > 0.97 && ring.position.y === 18)
    assert.ok(hand.digits.every((d) => d.rotation.x === 0))
    assert.equal(hits.length, 1)
    assert.equal(cues.filter((k) => k === 'gate').length, 1)
    assert.equal(cues.filter((k) => k === 'smash').length, 1)
    hits.length = cues.length = 0
  }
})
