import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createFutureRules,
  futureSites,
  rings,
  leaves,
  look,
  aim,
  period,
  width,
} from './futureRules.js'

function begin(i, fps = 30) {
  const advances = [],
    sounds = []
  let time = 0
  const state = createFutureRules((q) => {
    advances.push(q)
    i = q
  })
  const record = () => {
    sounds.push(...state.cues)
  }
  const tick = (duration, p = futureSites[i], yaw = p?.yaw, active = true) => {
    for (let j = 0; j < Math.round(duration * fps); j++) {
      time += 1 / fps
      state.update(p, yaw, time, i, active)
      record()
    }
  }
  function select() {
    const done = state.interact()
    record()
    return done
  }
  return { state, tick, select, advances, sounds }
}

test('two strikes play before the first clue, and pausing cannot skip one', () => {
  const { state, tick, select, advances, sounds } = begin(0)
  tick(0.4)
  assert.equal(state.action, '試作の音を聴く')
  assert.ok(select())
  tick(0.74)
  tick(24, futureSites[0], 0, false)
  assert.deepEqual(sounds, ['chime'])
  assert.equal(state.action, '')
  tick(1)
  assert.deepEqual(sounds, ['chime', 'chime'])
  tick(2)
  assert.deepEqual(advances, [1])
})

test('only walking along the railing and looking towards the rings uncovers the date', () => {
  const { state, tick, select, advances } = begin(1)
  const site = futureSites[1]
  tick(2)
  assert.equal(state.action, '')
  assert.match(state.label, /右へ/)
  const onMark = { ...site, z: rings.z + 0.133 }
  tick(1, onMark, site.yaw + Math.PI)
  assert.equal(state.action, '')
  tick(0.2, onMark)
  assert.equal(state.action, '')
  tick(0.5, onMark)
  assert.equal(state.action, '音を拾う')
  select()
  tick(4, onMark)
  assert.deepEqual(advances, [2])
})

test('the missing leaf can only be aligned from the bank, across an angle wrap', () => {
  const { state, tick, select, advances } = begin(2)
  const p = futureSites[2]
  const target = look(p, leaves)
  assert.ok(aim(p, leaves, p.yaw) < -0.1)
  tick(1)
  assert.match(state.label, /右を/)
  tick(1, { x: p.x, z: p.z + 4 }, target)
  assert.equal(state.action, '')
  tick(1, p, target + 6 * Math.PI)
  assert.equal(state.action, '音を拾う')
  select()
  tick(4, p, target)
  assert.deepEqual(advances, [3])
})

for (const fps of [12, 30, 60]) {
  test(
    'the faster dial requires two separate successful inputs at ' +
      fps +
      ' fps',
    () => {
      const { state, tick, select, advances, sounds } = begin(3, fps)
      const align = () => {
        for (let j = 0; j < fps * 4 && !state.aligned; j++) tick(1 / fps)
        assert.ok(state.aligned)
        assert.ok(
          Math.abs(state.beat * period(state.count)) <= width(state.count),
        )
        tick(0.14)
      }
      tick(0.6)
      assert.ok(state.ready)
      assert.equal(select(), true)
      assert.equal(state.count, 0)
      assert.equal(select(), false)
      align()
      assert.ok(select())
      assert.equal(state.count, 1)
      tick(0.24)
      assert.equal(select(), false)
      tick(0.58)
      assert.equal(select(), true)
      assert.equal(state.count, 1)
      align()
      assert.ok(select())
      assert.equal(state.count, 2)
      tick(4.8)
      assert.ok(!sounds.includes('whisper'))
      tick(8, futureSites[3], 0.02, false)
      tick(0.7)
      assert.equal(sounds.filter((a) => a === 'whisper').length, 1)
      assert.equal(sounds.filter((a) => a === 'chime').length, 4)
      tick(4)
      assert.deepEqual(advances, [4])
    },
  )
}
