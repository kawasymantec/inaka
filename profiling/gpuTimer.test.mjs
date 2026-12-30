import assert from 'node:assert/strict'
import test from 'node:test'
import { createGpuTimer } from './gpuTimer.js'

function context() {
  const ext = {
    TIME_ELAPSED_EXT: 1,
    GPU_DISJOINT_EXT: 2,
    QUERY_COUNTER_BITS_EXT: 3,
  }
  return {
    QUERY_RESULT_AVAILABLE: 4,
    QUERY_RESULT: 5,
    CURRENT_QUERY: 6,
    active: null,
    created: [],
    deleted: [],
    reads: [],
    getExtension: (name) =>
      name === 'EXT_disjoint_timer_query_webgl2' ? ext : null,
    isContextLost() {
      return !!this.lost
    },
    getQuery(target, name) {
      if (target !== ext.TIME_ELAPSED_EXT) return null
      return name === this.CURRENT_QUERY ? this.active : 64
    },
    getParameter(key) {
      const bad = this.disjoint
      this.disjoint = false
      return key === ext.GPU_DISJOINT_EXT && !!bad
    },
    createQuery() {
      const q = { ready: false }
      this.created.push(q)
      return q
    },
    beginQuery(target, query) {
      this.active = query
    },
    endQuery() {
      this.active = null
    },
    getQueryParameter(q, name) {
      if (name === this.QUERY_RESULT_AVAILABLE) return q.ready
      this.reads.push(q)
      if (name === this.QUERY_RESULT) return q.ns
    },
    deleteQuery(q) {
      this.deleted.push(q)
    },
  }
}

test('unavailable extension, missing counters or blocked contexts return null', () => {
  const gl = context()
  assert.equal(createGpuTimer(null), null)
  assert.equal(createGpuTimer({ ...gl, getExtension: () => null }), null)
  assert.equal(createGpuTimer({ ...gl, getQuery: () => 0 }), null)
  assert.equal(createGpuTimer({ ...gl, lost: true }), null)
})

test('never reads an unavailable result and returns GPU milliseconds in order', () => {
  const gl = context(),
    t = createGpuTimer(gl)
  t.begin()
  t.begin()
  t.end()
  t.end()
  t.begin()
  t.end()
  assert.equal(gl.created.length, 2)
  const [a, b] = gl.created
  Object.assign(b, { ready: true, ns: 3400000 })
  assert.equal(t.poll(), null)
  assert.deepEqual(gl.reads, [])
  Object.assign(a, { ready: true, ns: 1250000 })
  assert.equal(t.poll(), 1.25)
  assert.deepEqual(gl.deleted, [a])
  assert.equal(t.poll(), 3.4)
  assert.equal(t.poll(), null)
  assert.deepEqual(gl.deleted, [a, b])
})

test('a disjoint invalidates even unfinished samples and later queries work', () => {
  const gl = context(),
    t = createGpuTimer(gl)
  for (let i = 0; i < 8; i++) {
    t.begin()
    t.end()
  }
  assert.equal(gl.created.length, 4)
  gl.disjoint = true
  assert.equal(t.poll(), null)
  assert.deepEqual(gl.deleted, gl.created)
  for (const ns of [NaN, -1, 990000]) {
    t.begin()
    Object.assign(gl.active, { ready: true, ns })
    t.end()
  }
  assert.equal(t.poll(), 0.99)
  assert.deepEqual(gl.deleted, gl.created)
})

test('respects other queries and frees active and pending timers on exit', () => {
  const gl = context(),
    t = createGpuTimer(gl)
  const other = {}
  gl.active = other
  t.begin()
  t.end()
  assert.equal(gl.active, other)
  gl.active = null
  t.begin()
  t.end()
  t.begin()
  t.dispose()
  t.dispose()
  t.begin()
  assert.equal(gl.active, null)
  assert.equal(gl.created.length, 2)
  assert.equal(new Set(gl.deleted).size, 2)
  assert.equal(gl.deleted.length, 2)
  assert.equal(t.poll(), null)
})

test('context loss and exceptions stop sampling without interrupting gameplay', () => {
  for (const failure of [
    'lost',
    'getQueryParameter',
    'endQuery',
    'beginQuery',
  ]) {
    const gl = context(),
      t = createGpuTimer(gl)
    t.begin()
    t.end()
    gl[failure] =
      failure === 'lost'
        ? true
        : () => {
            throw Error(failure)
          }
    t.begin()
    t.end()
    assert.equal(t.poll(), null)
    assert.deepEqual(new Set(gl.deleted), new Set(gl.created))
    const count = gl.created.length
    t.begin()
    assert.equal(gl.created.length, count)
  }
})
