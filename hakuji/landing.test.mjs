import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createLift } from './lift.js'
import { createMecha } from './models.js'

test('白磁一号は両足で接地し、膝と腰で受けてから戦闘開始時の構えにつなぐ', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 780 })
  t.after(() => {
    delete globalThis.innerWidth
    delete globalThis.innerHeight
  })
  let ended = false
  const sounds = []
  const clip = createLift({
    mode: 'up',
    sfx: (name) => sounds.push(name),
    finish() {
      ended = true
    },
  })
  t.after(() => clip.dispose())
  const machine = clip.scene.getObjectByName('白磁一号')
  const pelvis = machine.getObjectByName('白磁一号／腰部')
  const feet = ['左', '右'].map((side) =>
    machine.getObjectByName('白磁一号／' + side + '足'),
  )
  const soles = () =>
    feet.map((foot) => foot.localToWorld(new T.Vector3(0, -0.664, 0)))
  const knees = () => feet.map((foot) => foot.parent.rotation.x)
  const pose = () => {
    machine.updateMatrixWorld(true)
    const frames = []
    machine.traverse((o) => {
      if (o.isGroup) frames.push(o.matrixWorld.clone())
    })
    return frames
  }
  const cage = clip.scene.getObjectByName('白磁一号／射出台')
  clip.update(6)
  assert.equal(machine.position.y, -140)
  let y = -140
  for (let i = 1; i <= 18; i++) {
    clip.update(0.25)
    assert.ok(machine.position.y > y)
    assert.equal(cage.position.y, machine.position.y)
    y = machine.position.y
  }
  assert.equal(y, -14)
  clip.update(1.05)
  assert.ok(machine.position.y > 0 && cage.position.y < 0)
  clip.update(1.44)
  assert.ok(soles().every((p) => p.y > 0.05))
  assert.ok(!sounds.includes('touchdown'))
  clip.update(0.01)
  assert.equal(sounds.at(-1), 'touchdown')
  const contact = soles(),
    standing = pelvis.position.y,
    extended = knees()
  assert.ok(contact.every((p) => Math.abs(p.y) < 1e-6))
  let prior = pose()
  for (let i = 1; i <= 120; i++) {
    clip.update(1 / 60)
    for (const [j, p] of soles().entries()) {
      assert.ok(p.distanceTo(contact[j]) < 1e-6, '接地した足が滑らない')
      for (const [x, z] of [
        [0, 1.3],
        [0.61, -0.72],
      ]) {
        const tip = feet[j].localToWorld(new T.Vector3(x, -0.664, z))
        assert.ok(Math.abs(tip.y) < 1e-6, 'つま先と踵が地面に沿う')
      }
    }
    const frames = pose()
    for (const [j, m] of frames.entries()) {
      assert.ok(
        new T.Vector3()
          .setFromMatrixPosition(m)
          .distanceTo(new T.Vector3().setFromMatrixPosition(prior[j])) < 0.34,
        '着地後に機体の姿勢が飛ばない',
      )
    }
    prior = frames
    if (i === 23) {
      assert.ok(pelvis.position.y < standing - 0.9)
      assert.ok(knees().every((k, j) => k > extended[j] + 0.75))
    }
  }
  clip.update(1e-6)
  assert.ok(ended)
  assert.deepEqual(sounds.slice(-3), ['touchdown', 'servo', 'lock'])
  assert.equal(sounds.filter((s) => s === 'touchdown').length, 1)
  const idle = createMecha(null)
  idle.root.position.set(0, 0, 12)
  idle.root.rotation.y = Math.PI
  idle.root.updateMatrixWorld(true)
  let i = 0
  idle.root.traverse((o) => {
    if (!o.isGroup) return
    const previous = prior[i++].elements
    assert.ok(
      o.matrixWorld.elements.every((v, j) => Math.abs(previous[j] - v) < 1e-5),
      '戦闘開始と同じ姿勢',
    )
  })
})
