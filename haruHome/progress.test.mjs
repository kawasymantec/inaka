import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readProgress, storeProgress, key } from '../progress.js'
import { collection } from '../shops/catalog.js'
import { defaultDisplay } from './display.js'

test('first homecoming and confirmed shelf piece survive a village save', (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let data = JSON.stringify({ money: 5200 })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(k) {
        assert.equal(k, key)
        return data
      },
      setItem(k, text) {
        assert.equal(k, key)
        data = text
      },
    },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })
  const read = () => readProgress(6, [])
  const save = read()
  assert.equal(save.money, 5200)
  assert.equal(save.visitedHome, false)
  assert.equal(save.hakujiCleared, false)
  assert.equal(save.display, defaultDisplay)
  const piece = collection[0]
  save.visitedHome = true
  save.hakujiCleared = true
  save.display = piece.id
  save.pots = [piece.id]
  assert.ok(storeProgress(save))
  assert.deepEqual(read(), save)
  data = JSON.stringify({ ...save, visitedHome: 'false', pots: [] })
  assert.equal(read().visitedHome, false)
  assert.equal(read().display, defaultDisplay)
  data = JSON.stringify({ ...save, display: 2965, pots: null })
  assert.equal(read().display, 2965)
})
