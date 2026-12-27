import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createBeast } from './modelBeast.js'

const world = (node) => node.getWorldPosition(new Vector3())
const low = (node) => new Box3().setFromObject(node, true).min.y

test('攻撃の瞬間に足を踏ん張り、爪が左右を薙ぎ、両腕が衝撃波の位置に届く', () => {
  const { update, rig, root } = createBeast()
  for (const side of [-1, 1]) {
    const { wrist, ankle } = rig.limbs.find((limb) => limb.s === side)
    const pose = (action, progress) => {
      update(1 / 60, { combat: true, action, side, progress })
      root.updateMatrixWorld(true)
      return world(wrist)
    }
    pose('punch', 0.31)
    assert.ok(low(ankle) > 0.38)
    pose('punch', 0.43)
    const planted = world(ankle)
    assert.ok(Math.abs(low(ankle)) < 0.001)
    assert.ok(pose('punch', 0.49).z > 5.6)
    pose('punch', 0.66)
    assert.ok(world(ankle).distanceTo(planted) < 0.001)
    assert.ok(pose('sweep', 0.45).x * side > 4)
    assert.ok(pose('sweep', 0.55).z > 4.4)
    assert.ok(pose('sweep', 0.66).x * side < -3.4)
    assert.ok(pose('slam', 0.31).y > 9)
    for (let frame = 50; frame <= 62; frame++) {
      pose('slam', frame / 100)
      for (const paw of rig.limbs) {
        const tip = paw.digits[0].localToWorld(new Vector3(0, -1.145, 0.856))
        assert.ok(Math.abs(tip.z - 4.6) < 0.01)
        assert.ok(Math.abs(low(paw.wrist)) < 0.01)
      }
    }
  }
})

test('突進・光線・怯み・投げの途中でも足裏、爪と尾が地面を貫通しない', () => {
  const { root, update, rig } = createBeast()
  for (const action of [
    'rush',
    'slam',
    'charge',
    'beam',
    'hit',
    'stun',
    'throw',
  ]) {
    for (let i = 0; i <= 30; i++) {
      const t = i / 30
      const thrown = action === 'throw' ? t * 1.57 : undefined
      update(1 / 30, {
        combat: !thrown,
        action: thrown ? 'stun' : action,
        progress: t,
        speed: action === 'rush' && t > 0.35 && t < 0.68 ? 1 : 0,
        thrown,
        phase: 3,
      })
      root.updateMatrixWorld(true)
      assert.ok(low(root) >= -0.001, action)
      if (!thrown) {
        const soles = rig.limbs.map((leg) => low(leg.ankle))
        assert.ok(Math.min(...soles) < 0.001, action)
      }
      if (action === 'beam' && t >= 0.12 && t < 0.92) {
        const sight = rig.skull.getWorldDirection(new Vector3())
        assert.ok(Math.abs(sight.x) < 0.01 && sight.z > 0.95)
      }
    }
  }
})

test('振り上げ中の怯みに手首が連続し、戦闘後は映画用の関節に戻る', () => {
  const { update, rig, root } = createBeast()
  const film = createBeast()
  update(0, { combat: true, action: 'slam', progress: 0.3 })
  const raised = world(rig.limbs[0].wrist)
  update(0, { combat: true, action: 'stun', progress: 0 })
  assert.ok(world(rig.limbs[0].wrist).distanceTo(raised) < 0.001)
  update(0, { combat: true, action: 'sweep', progress: 0.45 })
  const pose = { action: 'roar', progress: 0.33 }
  film.update(0, pose)
  update(0, pose)
  root.updateMatrixWorld(true)
  film.root.updateMatrixWorld(true)
  const frames = []
  film.root.traverse((o) => frames.push(o.matrixWorld))
  let i = 0
  root.traverse((o) => assert.ok(o.matrixWorld.equals(frames[i++])))
})
