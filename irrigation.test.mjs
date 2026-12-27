// Survey the same mapped plots, roads and trunk locations used by WebGL.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// A triangle is flat. When only one vertex lies on a given side of the
// waterline, the two cut fractions give the area ratio at that vertex.
function wetFraction(a, b, c) {
  const [lo, mid, hi] = [a, b, c].sort((u, v) => u - v)
  if (hi <= 0) return 0
  if (lo >= 0) return 1
  return mid <= 0
    ? (hi * hi) / ((hi - mid) * (hi - lo))
    : 1 - (lo * lo) / ((lo - mid) * (lo - hi))
}

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
})
try {
  const {
    irrigate,
    paddyLevel,
    bedDepth,
    waterDepth,
    floodedBlock,
    riceCover,
    riceMask,
    paddyRadius,
    paddyHorizon,
  } = await vite.ssrLoadModule('/irrigation.js')
  const { ground, streetSections } = await vite.ssrLoadModule('/terrain.js')
  const { riverMargin, roadMargin } = await vite.ssrLoadModule('/collision.js')
  const { gradeDwellings, fitDwellings, treeSite } = await vite.ssrLoadModule(
    '/residentialLots.js',
  )
  const layout = fitDwellings(
    (await vite.ssrLoadModule('/data/layout.json')).default,
  )
  const lots = gradeDwellings(layout)
  const saved = []
  const save = (x, z) => saved.push([x, z, ground(x, z)])
  for (const tree of layout.trees) save(...treeSite(tree))
  for (const [, path, , width] of streetSections) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const length = Math.hypot(X - x, Z - z)
      if (!length) continue
      const u = (X - x) / length,
        v = (Z - z) / length
      for (let step = 0; step <= length; step += 0.65) {
        for (const s of [-0.5, 0, 0.5])
          save(x + u * step + s * v * width, z + v * step - s * u * width)
      }
    }
  }
  const { tiles, count, area, squares, strips } = irrigate(lots, layout.trees)
  assert.ok(area > 100000 && count > 150, 'missing irrigated fields')
  for (const [x, z, y] of saved)
    assert.ok(
      Math.abs(y - ground(x, z)) < 0.001,
      'moved road or tree at ' + [x, z],
    )
  assert.equal(paddyLevel(84.7, 61), undefined)
  assert.equal(bedDepth(84.7, 61, 0), -1)
  assert.equal(bedDepth(0, 0, 0), -1)
  const h = paddyLevel(59.61, -46.51)
  assert.ok(h > ground(59.61, -46.51))
  // The roadside terrace has both diagonal directions. Sample between
  // vertices too: every metre-wide stair used to pass a grid-only check.
  for (const [start, z0, length, slope, inward] of [
    [-325, -959.06, 19, 1 / 3, -1],
    [-318, -962.94, 11, 1 / 3, 1],
    [-326, -961.46, 5, -0.5, 1],
  ]) {
    const level = paddyLevel(start, z0 + 0.3 * inward)
    for (let s = 0; s <= length; s += 0.125) {
      const x = start + s,
        z = z0 + s * slope
      const inside = z + 0.18 * inward,
        outside = z - 0.18 * inward
      assert.equal(paddyLevel(x, inside), level)
      assert.ok(bedDepth(x, inside, ground(x, inside)) > 0)
      assert.ok(bedDepth(x, outside, ground(x, outside)) < 0)
      assert.ok(riceCover(x, outside) < 0.57)
    }
  }
  // The bund between two levels, the roadside edge, and a long northern
  // terrace used to all have rice. Check roots, not just group centres.
  for (const [x, z] of [
    [60, -55.5],
    [63.55, -51],
    [-325, -986.5],
    [-324, -958.6], // dry bank despite 60% interpolated planting coverage
  ]) {
    assert.ok(riceCover(x, z) < 0.57)
    assert.equal(riceMask(x, z, 1, 0) & (1 << 7), 0)
  }
  assert.equal(riceMask(59.61, -46.51, 1, 0), 0x7fff)
  assert.equal(riceMask(-265.55, -315.18, 0, 1), 0x7fff)
  let covered = 0,
    flooded = 0,
    wetArea = 0,
    rimEdges = 0,
    clearance = Infinity
  function rim(x, z, y, a, b) {
    if (paddyLevel(x, z) === y) return
    // Both ends must be buried. Otherwise an exposed square edge is
    // visible as a straight cut, even when the midpoint looks correct.
    const gap = -Math.max(a, b)
    assert.ok(gap > 0.005, 'uncovered edge beside ' + [x, z] + ' at level ' + y)
    clearance = Math.min(clearance, gap)
    rimEdges++
  }
  // Even the corner facing a moving player must be beyond the fade before
  // either the flooded mesh or its corresponding ground tile can be culled.
  const reach = paddyHorizon + 6.42 + 4
  const radius32 = paddyRadius(32) - reach
  const radius100 = paddyRadius(100) - reach
  for (const { points, axes, x: cx, z: cz } of tiles.values()) {
    assert.equal(axes.length, points.length)
    for (let k = 0; k < points.length; k += 12) {
      const [x, y, z] = points.slice(k, k + 3)
      for (let corner = k; corner < k + 12; corner += 3)
        assert.ok(
          Math.hypot(points[corner] - cx, points[corner + 2] - cz) < radius32,
        )
      assert.ok(Math.abs(Math.hypot(axes[k], axes[k + 1]) - 1) < 1e-6)
      assert.equal(points[k + 4], y)
      assert.equal(points[k + 7], y)
      assert.equal(points[k + 10], y)
      for (let i = x; i < points[k + 6]; i++) {
        const a = i + 0.5,
          b = z + 0.5
        covered++
        assert.equal(paddyLevel(a, b), y)
        assert.ok(floodedBlock(i, z))
        const farX = Math.abs(a - 100 * Math.floor(a / 100) - 50) + 0.5
        const farZ = Math.abs(b - 100 * Math.floor(b / 100) - 50) + 0.5
        assert.ok(Math.hypot(farX, farZ) < radius100)
        assert.ok(roadMargin(a, b) < 0 && riverMargin(a, b) < 0)
        const nw = y - ground(i, z),
          ne = y - ground(i + 1, z)
        const sw = y - ground(i, z + 1),
          se = y - ground(i + 1, z + 1)
        // The soil shader must see the same signed depth as the walking
        // surface, including the last grid point on the far edge of a sheet.
        assert.equal(bedDepth(i, z, ground(i, z)), nw)
        assert.equal(bedDepth(i + 1, z + 1, ground(i + 1, z + 1)), se)
        // No vertex in the raised rim can be used for rice, including
        // isolated corners along a diagonal.
        if (nw <= 0) assert.equal(riceCover(i, z), 0)
        if (ne <= 0) assert.equal(riceCover(i + 1, z), 0)
        if (sw <= 0) assert.equal(riceCover(i, z + 1), 0)
        if (se <= 0) assert.equal(riceCover(i + 1, z + 1), 0)
        rim(a, b - 1, y, nw, ne)
        rim(a, b + 1, y, sw, se)
        rim(a - 1, b, y, nw, sw)
        rim(a + 1, b, y, ne, se)
        wetArea += (wetFraction(nw, ne, sw) + wetFraction(ne, sw, se)) * 0.5
        const depth = y - ground(a, b)
        assert.equal(bedDepth(a, b, ground(a, b)), depth)
        if (depth > 0) flooded++
        assert.ok(depth <= waterDepth + 0.001, 'deep water at ' + [a, b])
      }
    }
  }
  assert.equal(covered, area)
  assert.ok(flooded > 0.56 * covered)
  assert.ok(rimEdges > 0)
  assert.ok(wetArea > 0.8 * covered, 'water displaced by high banks')
  console.log({
    count,
    squares,
    strips,
    area,
    flooded,
    wetArea: Math.round(wetArea),
    rimEdges,
    minLipMm: Math.round(clearance * 1000),
    protected: saved.length,
  })
} finally {
  await vite.close()
}
