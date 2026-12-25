// Follow the OSM centre lines through the same two triangles per metre
// as landscape.js. A downhill channel profile alone cannot catch a crest
// or a backwards flow vector introduced by a bank or a bridge vertex.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
})
try {
  const { ground, osm } = await vite.ssrLoadModule('/terrain.js')
  const { riverMargin, roadMargin } = await vite.ssrLoadModule('/collision.js')
  const { streamVertex, recordStream, readStream } =
    await vite.ssrLoadModule('/riverSurface.js')
  const { watercourses, channelAt } = await vite.ssrLoadModule('/channel.js')
  const ways = osm.water.filter(([, , w]) => w >= 2)
  assert.equal(ways.length, 7)

  const vertices = new Map()
  function vertex(x, z) {
    const key = x * 5000 + z
    if (vertices.has(key)) return vertices.get(key)
    const point = {}
    if (!streamVertex(x, z, ground(x, z), point)) {
      vertices.set(key, null)
      return null
    }
    recordStream(x, z, point)
    // The renderer uploads 32-bit positions and flow attributes.
    for (const k of ['level', 'vx', 'vz', 'depth']) {
      point[k] = Math.fround(point[k])
      assert.ok(Number.isFinite(point[k]), 'invalid ' + k + ' at ' + [x, z])
    }
    vertices.set(key, point)
    return point
  }
  function surface(x, z) {
    const a = Math.floor(x),
      b = Math.floor(z)
    const u = x - a,
      v = z - b,
      upper = u + v <= 1
    const corner = upper ? vertex(a, b) : vertex(a + 1, b + 1)
    const left = vertex(a, b + 1),
      right = vertex(a + 1, b)
    const water = {}
    const drawn = readStream(x, z, water)
    assert.equal(
      drawn,
      Boolean(corner && left && right),
      'triangle coverage at ' + [x, z],
    )
    if (!drawn) return null
    // Check the sparse readback against independent barycentric weights
    // across diagonals and 16 m page boundaries, including negative cells.
    const interpolate = (k) =>
      upper
        ? corner[k] * (1 - u - v) + left[k] * v + right[k] * u
        : corner[k] * (u + v - 1) + left[k] * (1 - u) + right[k] * (1 - v)
    for (const k of ['level', 'depth', 'vx', 'vz'])
      assert.ok(
        Math.abs(water[k] - interpolate(k)) < 0.00001,
        'triangle ' + k + ' at ' + [x, z],
      )
    return water
  }

  let samples = 0,
    drawn = 0,
    leastAlignment = 1
  for (const [id, path] of ways) {
    let prior = Infinity,
      priorSurface = Infinity,
      count = 0
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const length = Math.hypot(X - x, Z - z)
      const dx = (X - x) / length,
        dz = (Z - z) / length
      // Include each actual corner. Never extrapolate through a bend or
      // leave a gap between the last sample on one reach and the next.
      const n = Math.ceil(length / 0.25)
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const u = j === n ? X : x + dx * j * 0.25,
          v = j === n ? Z : z + dz * j * 0.25
        if (u < -785 || u > 585 || v < -1385 || v > 585) {
          prior = priorSurface = Infinity
          continue
        }
        const at = ' on ' + id + ' at ' + [u.toFixed(2), v.toFixed(2)]
        const flow = {}
        assert.ok(riverMargin(u, v, flow) > 0, 'missing river' + at)
        assert.ok(flow.level <= prior + 0.0001, 'channel flows uphill' + at)
        assert.ok(
          flow.speed > 0 && flow.dx * dx + flow.dz * dz > 0,
          'channel reversed' + at,
        )
        prior = flow.level
        samples++
        const water = surface(u, v)
        if (!water) {
          // A short crossing of the southern tributary is covered by a
          // road. Its hidden centreline still has to descend under it.
          assert.ok(
            id === 57822673 &&
              roadMargin(u, v) > 0 &&
              Math.hypot(u + 157.4, v - 521.8) < 2,
            'missing water triangle' + at,
          )
          continue
        }
        assert.ok(
          water.level <= priorSurface + 0.0001,
          'water triangle rises' + at,
        )
        priorSurface = water.level
        const alignment =
          (water.vx * dx + water.vz * dz) / Math.hypot(water.vx, water.vz)
        assert.ok(alignment > 0, 'interpolated flow reversed' + at)
        leastAlignment = Math.min(leastAlignment, alignment)
        count++
      }
    }
    assert.ok(count > 0, 'no rendered samples on ' + id)
    drawn += count
  }

  // Query each arm independently. Looking up just the shared point via
  // riverMargin would always return the same nearest edge and mask seams.
  const knots = watercourses(ways, ground).filter((e) => e.a.incoming.length)
  const joins = knots.filter((e) => e.a.incoming.length > 1)
  assert.deepEqual(
    joins.map((e) => [e.x, e.z]).sort((a, b) => a[0] - b[0]),
    [
      [-492.3, -1017.4],
      [-138.5, 512.2],
      [105.1, -10.6],
    ],
  )
  for (const outlet of knots) {
    const { x, z, a } = outlet,
      at = ' at ' + [x, z]
    const common = {}
    channelAt(common, outlet, 0, x, z, outlet.r)
    if (a.incoming.length > 1) {
      assert.ok(
        common.dx * outlet.ex + common.dz * outlet.ez > 0,
        'flow leaves upstream' + at,
      )
      const water = surface(x, z)
      assert.ok(
        water && Math.abs(common.level - water.level) < 0.00001,
        'crest at confluence' + at,
      )
      assert.ok(
        (water.vx * common.dx + water.vz * common.dz) /
          Math.hypot(water.vx, water.vz) >
          0.999,
        'mesh diverges from outlet' + at,
      )
    }
    for (const edge of a.incoming) {
      const incoming = {}
      channelAt(incoming, edge, 1, x, z, edge.r)
      assert.ok(
        Math.abs(common.level - incoming.level) < 1e-8,
        'waterline seam' + at,
      )
      assert.ok(
        Math.hypot(common.dx - incoming.dx, common.dz - incoming.dz) < 1e-8,
        'heading seam' + at,
      )
      assert.ok(
        Math.abs(common.speed - incoming.speed) < 1e-8,
        'speed seam' + at,
      )
    }
  }
  console.log({
    channels: ways.length,
    samples,
    drawn,
    leastAlignment,
    junctions: knots.length,
    confluences: joins.length,
  })
} finally {
  await vite.close()
}
