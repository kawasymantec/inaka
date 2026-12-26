import test from 'node:test'
import assert from 'node:assert/strict'
import { shots, cues, duration, cutAt, firstVisit } from './cuts.js'

test('fresh starts and explicit replays only', () => {
  const store = (value) => ({ getItem: () => value })
  assert.equal(firstVisit('k', '', store(null)), true)
  assert.equal(firstVisit('k', '', store('bad-json')), true)
  assert.equal(firstVisit('k', '', null), true)
  assert.equal(firstVisit('k', '', store('{"step":0}')), false)
  assert.equal(firstVisit('k', '#prologue', store('{"step":4}')), true)
  for (const hash of [
    '#home',
    '#yomise',
    '#summer',
    '#farm',
    '#river',
    '#anything',
  ]) {
    assert.equal(firstVisit('k', hash, store(null)), false)
  }
})
test('all five shots have time to breathe, dialogue is audible within captions', () => {
  assert.ok(duration >= 20 && duration <= 25)
  assert.deepEqual(
    shots.map((s) => s.id),
    ['street', 'bell', 'mill', 'paper', 'greeting'],
  )
  for (const { start, id } of shots) {
    assert.equal(cutAt(start).id, id)
    assert.equal(cutAt(start).shade, 1)
    assert.equal(cutAt(start + 0.8).shade, 0)
  }
  assert.deepEqual(
    cues.filter((s) => s.bell).map((s) => +cutAt(s.at).seconds.toFixed(2)),
    [0.9, 3.7],
  )
  const haru = cues.find((s) => s.line === 'haru-wish').at
  const gen = cues.find((s) => s.line === 'gen').at
  assert.match(cutAt(haru).subtitle, /晴れてくんしゃい/)
  assert.match(cutAt(haru + 3.98).subtitle, /祭りの晩/)
  assert.match(cutAt(gen).subtitle, /ハルさん/)
  assert.equal(cutAt(gen + 2.86).subtitle, '')
  assert.match(cutAt(gen + 3.2).subtitle, /暑か/)
  assert.match(cutAt(gen + 5.55).subtitle, /暑か/)
})
test('seamless first handover, replay returns via a fade', () => {
  for (let i = 0; i < duration * 60; i++) {
    const cut = cutAt(i / 60)
    for (const item of [
      cut.progress,
      cut.shade,
      cut.opacity,
      cut.title,
      cut.bars,
    ])
      assert.ok(Number.isFinite(item) && item >= 0 && item <= 1)
  }
  assert.equal(cutAt(duration, false).shade, 0)
  assert.equal(cutAt(duration, false).bars, 0)
  assert.equal(cutAt(duration, true).shade, 1)
})
