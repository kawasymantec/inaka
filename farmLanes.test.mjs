// Drive both wheel lines of the short unsealed road below the prefectural
// road. The gap between the mapped road widths starts at only a few cm.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { tracks, trackAt } from './farmLanes.js'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
})
try {
  const { ground, gradeStep, streetSections } =
    await vite.ssrLoadModule('/terrain.js')
  const lanes = tracks(streetSections)
  const road = (id) => streetSections.find((r) => r[0] === id)
  const [, main, , width] = road(420909935)
  const [x, z] = road(1219538241)[1][0]
  const [u, v] = main[main.findIndex(([a, b]) => a === x && b === z) - 1]
  const l = Math.hypot(u - x, v - z),
    dx = (u - x) / l,
    dz = (v - z) / l
  const at = (t, w) => [x + t * dx - w * dz, z + t * dz + w * dx]
  const local = ([a, b]) => [
    (a - x) * dx + (b - z) * dz,
    (b - z) * dx - (a - x) * dz,
  ]
  const [[a, b], [c, d]] = road(1219538160)[1].map(local)
  let maxSlope = 0
  const out = {}
  for (let t = 2; t < c - 1.3; t += 0.1) {
    const w = b + ((d - b) * (t - a)) / (c - a)
    for (const across of [width / 2 - 0.4, w - 0.84, w, w + 0.84]) {
      const slope =
        Math.abs(
          ground(...at(t, across - 0.08)) - ground(...at(t, across + 0.08)),
        ) / 0.16
      assert.ok(slope < 0.05, 'excess crossfall at ' + at(t, across))
      maxSlope = Math.max(slope, maxSlope)
    }
    if (t < 6) continue
    const [p, q] = at(t, w)
    assert.equal(gradeStep(p, q), 0.25)
    assert.ok(trackAt(p, q, out) && Math.abs(out.across) < 0.001)
    assert.equal(trackAt(...at(t, width / 2), out), false)
    const data = lanes.markers([p, 0, q])
    assert.equal(data[0], 0)
    assert.ok(data[1] > 95)
  }
  console.log('Maximum wheel or white line crossfall', maxSlope)
} finally {
  await vite.close()
}

// The marker follows the track through a crossing but the grass must stop
// at the edge of a sealed road. Negative markers denote a paved track.
const span = (x, z, dx, dz) => [
  [x, z],
  [x + dx, z + dz],
]
const grid = tracks([
  [1, span(-12, 0, 24, 0), 'track', 2.6, '', ''],
  [2, span(0, -12, 0, 24), 'secondary', 6, '', 'asphalt'],
  [3, span(-12, -7, 24, 0), 'track', 2.6, '', 'concrete'],
])
const out = {}
assert.equal(trackAt(3.15, 0, out), false)
assert.equal(trackAt(3.5, 0, out), true)
assert.equal(trackAt(6, -7, out), false)
const marks = grid.markers([3, 0, 0, 6, 0, -7])
assert.ok(marks[1] > 0 && marks[3] === -marks[1])
assert.equal(grid.markers([122, 0, 134]), undefined)
