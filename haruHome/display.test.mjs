import assert from 'node:assert/strict'
import test from 'node:test'
import { readDisplay, defaultDisplay, available } from './display.js'
import { collection } from '../shops/catalog.js'
import { plates } from '../shops/nabeshima/collection.js'

test('the twelve museum reproductions are available on any save', () => {
  assert.equal(defaultDisplay, 2962)
  assert.equal(plates.length, 12)
  assert.deepEqual(available(null), plates)
  for (const { id } of plates) assert.equal(readDisplay(id), id)
})
test('only acquired shop pieces survive a reload', () => {
  const ids = collection.map((item) => item.id)
  for (const id of ids) {
    assert.equal(readDisplay(id, ids), id)
    assert.equal(
      readDisplay(
        id,
        ids.filter((value) => value !== id),
      ),
      defaultDisplay,
    )
    assert.equal(readDisplay(id, null), defaultDisplay)
  }
  assert.deepEqual(available([...ids, ...ids]), [...plates, ...collection])
})
test('bad IDs and old saves fall back to the first reproduction', () => {
  for (const value of [null, 0, '2967', -4, undefined, NaN, {}, []]) {
    assert.equal(readDisplay(value, [value]), defaultDisplay)
  }
})
