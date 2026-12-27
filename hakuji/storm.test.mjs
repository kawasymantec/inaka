import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createArena } from './arena.js'

test('彗星の落下で曇り、戦闘中は落雷ごとに一度だけ雷鳴が遅れて届く', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 0.52)
  let time = 0
  const sounds = [],
    flashes = []
  const arena = createArena(scene, {
    storm: 0,
    thunder: (strength) => sounds.push({ time, strength }),
  })
  const { discharge, afterglow, stormLevel } = arena.sky.material.uniforms
  const sun = scene.children.find(
    (light) => light.isDirectionalLight && light.castShadow,
  )
  const clear = sun.intensity
  const fog = scene.fog.color.clone()
  const step = 1 / 60
  function advance(seconds) {
    for (let i = 0; i < seconds / step; i++) {
      time += step
      const previous = discharge.value
      arena.update(step, camera)
      if (previous === 0 && discharge.value > 0) {
        flashes.push(time)
        // Neither a pending sound nor the flash may advance while paused.
        const level = discharge.value
        for (let j = 0; j < 120; j++) arena.update(0, camera)
        assert.equal(discharge.value, level)
        assert.equal(sounds.length, flashes.length - 1)
      }
    }
  }
  advance(16)
  arena.setStorm(0.5)
  assert.ok(sun.intensity < clear)
  assert.equal(stormLevel.value, 0.5)
  assert.ok(!scene.fog.color.equals(fog))
  assert.equal(flashes.length, 0)
  assert.equal(sounds.length, 0)

  arena.setStorm(1)
  advance(104)
  assert.ok(flashes.length >= 8)
  assert.equal(sounds.length, flashes.length)
  const delays = sounds.map(({ time }, i) => time - flashes[i])
  for (const [i, { strength }] of sounds.entries()) {
    assert.ok(strength > 0 && strength <= 1)
    assert.ok(delays[i] > 0.6 && delays[i] < 1.55)
    if (i) assert.ok(flashes[i] - flashes[i - 1] > 6)
  }
  const far = delays.indexOf(Math.max(...delays))
  const near = delays.indexOf(Math.min(...delays))
  assert.ok(delays[far] - delays[near] > 0.2)
  assert.ok(sounds[far].strength < sounds[near].strength)

  // A cut back to clear weather also cancels a pending response.
  const count = sounds.length
  arena.setStorm(0)
  arena.setStorm(1)
  advance(1.78)
  assert.ok(afterglow.value > 0)
  arena.setStorm(0)
  advance(12)
  assert.equal(discharge.value, 0)
  assert.equal(afterglow.value, 0)
  assert.equal(sounds.length, count)
  assert.equal(sun.intensity, clear)
  assert.ok(scene.fog.color.equals(fog))
})
