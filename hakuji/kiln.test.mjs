import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { cannon } from './battleRules.js'
import { createMecha } from './models.js'

const aim = new Vector3(0, 9.2, -24)
const at = (bone) => bone.getWorldPosition(new Vector3())
const frame = (machine, t, sustain = 0, release = 0) =>
  machine.update(1 / 60, {
    action: 'shoot',
    progress: t / cannon.end,
    aim,
    sustain,
    release,
  })

function suit() {
  const m = createMecha(null)
  m.root.position.z = 12
  m.root.rotation.y = Math.PI
  return m
}

test('二段展開した窯砲は、反動を受けて押し返す間も標的と足元を外さない', () => {
  const m = suit()
  const { gun, feet } = m.anchors
  const waist = m.root.getObjectByName('白磁一号／腰部')
  m.update(0, { action: 'charge', progress: 1, aim })
  const axis = m.root.getObjectByName('白磁一号／窯砲')
  const marks = feet.map(at)
  const charged = at(gun),
    standing = at(waist)
  const reach = []
  let start, back, push
  for (let i = 0; i <= Math.round(cannon.end * 60); i++) {
    const time = i / 60
    frame(m, time)
    const muzzle = at(gun)
    const line = aim.clone().sub(muzzle).normalize()
    assert.ok(gun.getWorldDirection(new Vector3()).dot(line) > 0.999999)
    assert.ok(axis.getWorldDirection(new Vector3()).dot(line) > 0.999999)
    for (const [j, foot] of feet.entries()) {
      assert.ok(at(foot).distanceTo(marks[j]) < 1e-6)
      for (const z of [-0.72, 1.3]) {
        assert.ok(
          Math.abs(foot.localToWorld(new Vector3(0, -0.664, z)).y) < 1e-6,
        )
      }
    }
    if (i === 0) assert.ok(charged.distanceTo(muzzle) < 1e-6)
    if (i === 0 || i === 65 || i === 99) reach.push(muzzle.distanceTo(at(axis)))
    if (i === Math.round(cannon.blast * 60)) {
      start = muzzle
      assert.ok(at(waist).y < standing.y - 0.4)
    }
    if (i === Math.round((cannon.blast + 0.19) * 60)) back = muzzle
    if (i === Math.round((cannon.blast + 0.85) * 60)) push = muzzle
  }
  assert.ok(reach[1] > reach[0] + 0.75 && reach[2] > reach[1] + 0.85)
  assert.ok(back.z > start.z + 1.2 && back.z > push.z + 1.6)
})

test('決着カットが発射の最終姿勢を引き継ぎ、消光後に砲身を格納する', () => {
  const player = suit(),
    movie = suit()
  frame(player, cannon.end)
  frame(movie, cannon.end, 0)
  const pose = (m) => {
    m.root.updateMatrixWorld(true)
    const bones = []
    m.root.traverse((o) => {
      if (o.isGroup) bones.push(o.matrixWorld.elements)
    })
    return bones
  }
  assert.deepEqual(pose(player), pose(movie))
  const barrel = movie.root.getObjectByName('白磁一号／窯砲')
  const gun = movie.anchors.gun
  const reach = () => at(gun).distanceTo(at(barrel))
  frame(movie, cannon.end, 4.68, 0)
  assert.ok(barrel.visible && reach() > 2)
  frame(movie, cannon.end, 5.38, 0.5)
  assert.ok(barrel.visible && reach() < 1.1)
  frame(movie, cannon.end, 6.08, 1)
  assert.ok(!barrel.visible)
  movie.update(0, { action: 'idle' })
  assert.deepEqual(gun.position, new Vector3(0, 2.978, 1.66))
  frame(movie, 2.4)
  assert.ok(barrel.visible && reach() > 2)
})
