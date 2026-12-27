import assert from 'node:assert/strict'
import test from 'node:test'
import { createFpsMeter } from './fps.js'

function meter(localStorage = new Map()) {
  const display = { hidden: true }
  let clock = 0
  const fps = createFpsMeter(display, {
    localStorage:
      localStorage instanceof Map
        ? {
            getItem: (key) => localStorage.get(key),
            setItem: (key, value) => localStorage.set(key, value),
          }
        : localStorage,
    performance: { now: () => clock },
  })
  return {
    ...fps,
    display,
    frame(ms) {
      clock = ms
      fps.frame()
      return display.hidden ? '' : display.textContent
    },
  }
}

test('FPS starts off and persists independently of picture and save data', () => {
  const store = new Map([['inaka-picture-v1', '2']])
  const fps = meter(store)
  assert.equal(fps.label(), 'FPS表示　オフ')
  assert.equal(fps.frame(1000), '')
  assert.equal(fps.toggle(), 'FPS表示　オン')
  assert.equal(meter(store).label(), 'FPS表示　オン')
  assert.equal(store.get('inaka-picture-v1'), '2')
  assert.equal(fps.toggle(), 'FPS表示　オフ')
  assert.equal(meter(store).frame(2000), '')
})

test('completed frames use real elapsed time, including long frames', () => {
  const fps = meter()
  fps.toggle()
  assert.equal(fps.frame(0), '— FPS')
  for (let i = 1; i <= 44; i++)
    assert.equal(fps.frame((i * 1000) / 60), '— FPS')
  assert.equal(fps.frame(750), '60 FPS')
  assert.equal(fps.frame(950), '60 FPS')
  assert.equal(fps.frame(1550), '2.5 FPS')
  for (let i = 1; i < 90; i++) fps.frame(1550 + (i * 1000) / 120)
  assert.equal(fps.frame(2300), '120 FPS')
})

test('pausing or hiding the page discards both the sample and elapsed gap', () => {
  const fps = meter()
  fps.toggle()
  fps.frame(0)
  fps.frame(600)
  fps.reset()
  assert.ok(fps.display.hidden)
  assert.equal(fps.frame(90000), '— FPS')
  assert.equal(fps.frame(91000), '1.0 FPS')
  fps.toggle()
  assert.ok(fps.display.hidden)
  assert.equal(fps.frame(92000), '')
})

test('blocked storage does not prevent using the meter', () => {
  const denied = () => {
    throw new Error('Storage unavailable')
  }
  const fps = meter({ getItem: denied, setItem: denied })
  assert.equal(fps.label(), 'FPS表示　オフ')
  fps.toggle()
  assert.equal(fps.frame(0), '— FPS')
  assert.equal(fps.frame(1000), '1.0 FPS')
})
