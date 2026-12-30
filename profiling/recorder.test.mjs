import { test } from 'node:test'
import assert from 'node:assert/strict'
import { record, keys, windowMs } from './recorder.js'
import { summarize, csv, report, gpuLabel } from './report.js'
import { history } from './history.js'

function fake({ auto = true, timer = null } = {}) {
  let ms = 0,
    ratio = 1.5,
    serial = 0
  const tick = (n) => (ms += n)
  const events = []
  const info = {
    autoReset: auto,
    render: { calls: 600, triangles: 1022 },
    memory: { geometries: 40, textures: 62 },
    programs: [{}],
    reset() {
      this.render.calls = this.render.triangles = 0
    },
  }
  function draw(n) {
    info.render.calls += n
    info.render.triangles += n * 32
  }
  const shadowMap = {
    enabled: true,
    autoUpdate: true,
    render(lights) {
      if (this.autoUpdate && lights[0]?.shadow.needsUpdate) {
        tick(3)
        draw(4)
      }
    },
  }
  const original = shadowMap.render
  const renderer = {
    info,
    shadowMap,
    getContext() {},
    getPixelRatio() {
      return ratio
    },
    domElement: Object.assign(new EventTarget(), { width: 585, height: 1266 }),
  }
  const rec = record(
    renderer,
    (r) =>
      Object.assign(r, {
        x: ++serial,
        z: -10,
        heading: 0.23,
        pitch: 0.07,
        place: '窯元通り',
        time: '09:30',
        mode: '徒歩',
        weather: '晴れ',
        quality: '自動',
      }),
    (v) => events.push(v),
    { now: () => ms },
    () => timer,
  )
  function frame({
    shadow = true,
    mirror = true,
    stall = 0,
    manual = false,
  } = {}) {
    rec.frame((_, trace) => {
      if (manual) {
        ratio = 0.86
        trace.change = '画質変更'
      }
      trace.part('motion')
      tick(1)
      trace.part('actors')
      tick(1)
      trace.part('motion')
      tick(1)
      trace.draw()
      shadowMap.autoUpdate = false
      if (mirror) {
        trace.reflection = '窓'
        tick(1)
        draw(2)
        shadowMap.render([{ shadow: { needsUpdate: true } }])
      }
      shadowMap.autoUpdate = true
      trace.part('scene')
      tick(2 + stall)
      shadowMap.render([{ shadow: { needsUpdate: shadow } }])
      draw(17)
      tick(1)
      trace.part('finish')
      shadowMap.render([])
      tick(1)
      draw(1)
    }, 0.014)
    assert.equal(info.autoReset, auto)
    assert.equal(shadowMap.render, original)
    return ms
  }
  return { rec, frame, events, tick, renderer }
}

test('shadow time is exclusive and all draw counts survive multiple renders and substeps', () => {
  for (const auto of [true, false]) {
    const { rec, frame, tick } = fake({ auto })
    frame()
    tick(5)
    frame({ shadow: false, mirror: false })
    rec.suspend()
    const [a, b] = rec.samples()
    assert.equal(a.cpu, 11)
    assert.equal(a.interval, 16)
    assert.equal(a.calls, 24)
    assert.equal(a.triangles, 24 * 32)
    assert.equal(a.times[keys.indexOf('motion')], 2)
    assert.equal(a.times[keys.indexOf('scene')], 3)
    assert.equal(a.times[keys.indexOf('shadow')], 3)
    assert.equal(a.draws[keys.indexOf('shadow')], 4)
    assert.equal(a.draws[keys.indexOf('mirrors')], 2)
    assert.equal(b.interval, null)
    assert.equal(b.reflection, '')
    const [windows] = summarize(rec.samples()).captures
    assert.equal(windows.surface, '窓')
    assert.equal(windows.n, 1)
    assert.equal(windows.mean, 1)
    assert.equal(b.calls, 18)
    assert.equal(b.cpu, 7)
    assert.equal(b.draws[keys.indexOf('shadow')], 0)
    for (const f of [a, b]) {
      assert.equal(
        f.times.reduce((a, b) => a + b),
        f.cpu,
      )
      assert.equal(
        f.draws.reduce((a, b) => a + b),
        f.calls,
      )
    }
  }
})

test('30 s rolling window ignores pauses, keeps long callbacks and pairs gaps with the preceding picture', () => {
  const { rec, frame, tick, events } = fake()
  for (let i = 0; i < 5500; i++) {
    frame()
    tick(9)
  }
  rec.suspend()
  assert.equal(rec.samples().length, 1500)
  tick(240000)
  frame({ stall: 210 })
  tick(18)
  frame({ manual: true })
  rec.stop()
  const frames = rec.samples(),
    s = summarize(frames)
  assert.ok(frames.length < 1550)
  assert.ok(s.last.at - s.start <= windowMs)
  assert.equal(s.interval.p95, 20)
  assert.equal(s.slow, 1)
  assert.equal(s.interval.max, 239)
  assert.equal(s.cpu.max, 221)
  assert.equal(s.peak.x, 5501)
  assert.equal(s.longest, s.peak)
  assert.equal(s.changes[0].change, '画質変更')
  assert.equal(s.ratio.min, 0.86)
  assert.equal(s.ratio.max, 1.5)
  assert.equal(s.breakdown[0].key, 'scene')
  assert.ok(events.some((v) => v?.fps === 50))
  assert.equal(events.at(-1), null)
  assert.equal(rec.active, false)
  assert.match(history(frames, s.start), /画質変更/)
  assert.match(report(s, false), /GPU平均 非対応/)
  const rows = csv(frames).trim().split('\r\n')
  assert.equal(rows.length, frames.length + 1)
  assert.match(rows.at(-1), /画質変更/)
  assert.equal(rows[0].split(',').length, rows.at(-1).split(',').length)
})

test('a long initial render is evicted as soon as its start leaves the time window', () => {
  const { rec, frame, tick } = fake()
  frame({ stall: 12000 })
  tick(100)
  frame()
  tick(24000)
  frame()
  rec.stop()
  const s = summarize(rec.samples())
  assert.equal(s.n, 2)
  assert.equal(s.cpu.max, 11)
  assert.ok(s.last.at - s.start <= windowMs)
})

test('an interrupted first frame has CPU data without fabricating an interval', () => {
  const { rec, tick } = fake()
  assert.equal(summarize(rec.samples()), null)
  rec.frame((dt, t) => {
    t.part('actors')
    tick(21)
    rec.suspend()
  })
  rec.suspend()
  const s = summarize(rec.samples())
  assert.equal(s.interval, null)
  assert.equal(s.fps, null)
  assert.equal(s.cpu.mean, 21)
  assert.doesNotMatch(report(s, true), /NaN|undefined|Infinity/)
  assert.doesNotMatch(history(rec.samples(), s.start), /NaN|undefined|Infinity/)
})

test('GPU samples stay separate, and failed draws restore Three and close the query', () => {
  let began = 0,
    ended = 0,
    released = 0
  const timer = {
    begin() {
      began++
    },
    end() {
      ended++
    },
    poll() {
      return 7
    },
    dispose() {
      released++
    },
  }
  const { rec, renderer, frame } = fake({ timer })
  const render = renderer.shadowMap.render
  assert.throws(
    () =>
      rec.frame((dt, t) => {
        t.draw()
        throw Error('render failed')
      }),
    /render failed/,
  )
  assert.equal(renderer.shadowMap.render, render)
  assert.equal(renderer.info.autoReset, true)
  assert.equal(ended, 1)
  assert.equal(began, 1)
  frame()
  rec.suspend()
  const s = summarize(rec.samples())
  assert.equal(s.gpu.mean, 7)
  assert.equal(s.cpu.mean, 11)
  assert.match(gpuLabel(s, rec.supported), /7.0 ms/)
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
  assert.equal(released, 1)
  rec.stop()
  assert.equal(released, 2)
})
