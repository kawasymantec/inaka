import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { battleAudio } from './battleAudio.js'
import { createCombat, takedown } from './battleRules.js'

function stage() {
  const camera = new PerspectiveCamera()
  const notes = []
  const sim = createCombat((name) => audio.event(name))
  const audio = battleAudio(
    sim,
    (name, level, pan) =>
      notes.push({
        name,
        level,
        pan,
        action: sim.enemy.action,
        time: sim.time,
      }),
    () => camera,
  )
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      sim.step(1 / 60)
      audio.tick()
    }
  }
  return { sim, audio, notes, advance }
}

test('投げの接地音と地鳴りが同時に鳴り、踏み直した後で一度だけ吠える', () => {
  const { sim, notes, advance } = stage()
  sim.enemy.z = sim.player.z - 7
  sim.ready = true
  assert.ok(sim.press('special'))
  advance(Math.ceil(takedown.end * 60))
  const beats = notes.filter((n) =>
    ['land', 'rumble', 'snarl', 'stomp', 'roar'].includes(n.name),
  )
  assert.deepEqual(
    beats.map((n) => n.name),
    ['land', 'rumble', 'snarl', 'stomp', 'stomp', 'roar'],
  )
  assert.equal(beats[0].time, beats[1].time)
  assert.ok(Math.abs(beats[0].time - takedown.impact) < 1 / 60)
  assert.ok(Math.abs(beats.at(-1).time - takedown.roar) < 1 / 60)
})

test('各攻撃の予兆、風切り、被弾はこの順で一度ずつ鳴る', () => {
  const { notes, advance } = stage()
  advance(15 * 60)
  for (const act of ['punch', 'sweep', 'slam', 'rush']) {
    const cues = notes.filter((n) => n.action === act && n.name !== 'stomp')
    assert.deepEqual(
      cues.map((n) => n.name),
      act === 'slam'
        ? ['snarl', 'swipe', 'land', 'armor']
        : ['snarl', 'swipe', 'armor'],
    )
    assert.ok(cues[1].time > cues[0].time + 0.4)
  }
  assert.equal(
    notes.filter((n) => n.name === 'stomp' && n.action === 'punch').length,
    2,
  )
})

test('空振りでは被弾音を鳴らさず、蹴り戻しと回避の接地は一度だけ', () => {
  const { sim, notes, advance } = stage()
  sim.press('punch')
  advance(30)
  assert.deepEqual(
    notes.map((n) => n.name),
    ['strain'],
  )
  sim.enemy.z = sim.player.z - 11.45
  sim.press('kick')
  advance(42)
  sim.press('dodge', 1)
  advance(26)
  assert.deepEqual(
    notes.map((n) => n.name),
    ['strain', 'strain', 'wound', 'step', 'strain', 'step'],
  )
})

test('横歩きの足は左右に定位し、連続した建物接触はまとめる', () => {
  const { audio, sim, notes, advance } = stage()
  const leftFoot = new Group(),
    rightFoot = new Group()
  leftFoot.position.x = 2
  rightFoot.position.x = -2
  sim.enemy.speed = 0.48
  audio.stride(sim.enemy, { leftFoot, rightFoot, stride: 1 })
  advance(33)
  sim.enemy.speed = 0.48
  audio.stride(sim.enemy, { leftFoot, rightFoot, stride: 2 })
  assert.deepEqual(
    notes.map((n) => n.name),
    ['stomp', 'stomp'],
  )
  assert.ok(notes[0].pan > 0 && notes[1].pan < 0)
  audio.collapse(sim.enemy, 3)
  advance(6)
  audio.collapse(sim.enemy, 1)
  advance(10)
  audio.collapse(sim.enemy, 1)
  const crashes = notes.filter((n) => n.name === 'smash')
  assert.equal(crashes.length, 2)
  assert.ok(crashes[0].level > crashes[1].level)
})

test('ひるみで中断した攻撃は、再生中の唸りの先の打撃音を残さない', () => {
  const { sim, notes, advance } = stage()
  advance(191)
  assert.equal(sim.enemy.action, 'punch')
  sim.stagger = 90
  assert.ok(sim.press('punch'))
  advance(78)
  assert.equal(sim.enemy.action, 'stun')
  assert.deepEqual(
    notes.map((note) => note.name),
    ['snarl', 'strain', 'wound', 'bell'],
  )
})
