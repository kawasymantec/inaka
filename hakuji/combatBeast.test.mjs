import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createBeast } from './modelBeast.js'
import { takedown } from './battleRules.js'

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

test('投げで左側を下に横転し、腹ばいから両手で体を起こして吠え、構えに戻る', () => {
  const { root, update, rig } = createBeast()
  const { impact, rise, unroll, brace, roar, end } = takedown
  const { skull, torso, jaw, limbs, body } = rig
  let last = 0
  const frame = (t) => {
    update(t - last, {
      thrown: t,
      phase: t < impact ? 1 : 2,
      action: t < impact ? 'stun' : t < rise ? 'fall' : 'roar',
    })
    last = t
    root.updateMatrixWorld(true)
    const ground = low(root)
    assert.ok(ground > -0.001, `at ${t}s below ground by ${-ground}m`)
    if (t >= impact && t <= brace) assert.ok(ground < 0.15)
    return world(skull).y
  }
  const [lower, upper] = limbs
  const bank = () => new Vector3(1, 0, 0).applyQuaternion(body.quaternion).y
  frame(impact - 0.26)
  assert.ok(bank() > 0.55 && bank() < 0.94)
  for (const t of [impact, rise + 0.15, unroll]) {
    frame(t)
    assert.ok(bank() > 0.98)
    assert.ok(
      low(skull) < 0.04 && low(lower.arm) < 0.04 && low(lower.ankle) < 0.04,
    )
    assert.ok(world(upper.arm).y > world(lower.arm).y + 3)
    assert.ok(world(upper.ankle).y > world(lower.ankle).y + 3)
  }
  for (let t = unroll + 0.05; t < brace; t += 0.05) frame(t)
  assert.ok(frame(brace) < 1.75 && Math.abs(bank()) < 0.04)
  const chest = torso.children.find((o) => o.isMesh)
  assert.ok(low(chest) < 0.05)
  const contact = limbs.map(({ wrist }) => world(wrist))
  for (let t = brace; t <= brace + 0.44; t += 0.09) {
    frame(t)
    limbs.forEach(({ wrist }, i) => {
      assert.ok(low(wrist) < 0.01)
      assert.ok(world(wrist).distanceTo(contact[i]) < 0.001)
    })
  }
  let height = frame(brace + 0.47)
  assert.ok(height > 2.7 && height < 3.5)
  for (let t = brace + 0.57; t < roar; t += 0.1) {
    const y = frame(t)
    assert.ok(y > height - 0.04 && y < height + 0.7)
    height = y
  }
  assert.ok(frame(roar + 0.27) > 7.4 && jaw.rotation.x > 0.75)
  frame(end)
  const joints = [skull, torso, jaw, ...rig.tail, ...limbs.map((l) => l.wrist)]
  const held = joints.map((node) => node.matrixWorld.clone())
  update(0, { combat: true, phase: 2 })
  root.updateMatrixWorld(true)
  joints.forEach((node, i) => assert.ok(node.matrixWorld.equals(held[i])))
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
