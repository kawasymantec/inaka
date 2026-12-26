// Follow every OSM centre line through the metre and half-metre triangles
// used by landscape.js. A downhill channel profile alone cannot catch a crest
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
  const { riverMargin, roadMargin, creekGrid, inRiver } =
    await vite.ssrLoadModule('/collision.js')
  const { streamVertex, recordStream, readStream, streamStep } =
    await vite.ssrLoadModule('/riverSurface.js')
  const { watercourses, channelAt } = await vite.ssrLoadModule('/channel.js')
  const ways = osm.water
  const channels = watercourses(ways, ground, (x, z) => roadMargin(x, z, true))
  assert.deepEqual(
    new Set(channels.map((e) => e.id)),
    new Set(ways.map((w) => w[0])),
  )
  assert.equal(ways.filter(([, , w]) => w < 2).length, 20)

  const vertices = new Map()
  function vertex(x, z) {
    const key = x * 32768 + z * 4
    if (vertices.has(key)) return vertices.get(key)
    const point = {}
    if (!streamVertex(x, z, ground(x, z), point)) {
      vertices.set(key, null)
      return null
    }
    recordStream(x, z, point)
    // The renderer uploads 32-bit positions and flow attributes.
    for (const k of ['level', 'vx', 'vz', 'depth', 'bed', 'bank', 'shade']) {
      point[k] = Math.fround(point[k])
      assert.ok(Number.isFinite(point[k]), 'invalid ' + k + ' at ' + [x, z])
    }
    vertices.set(key, point)
    return point
  }
  function surface(x, z) {
    const step = streamStep(x, z)
    const a = Math.floor(x / step) * step,
      b = Math.floor(z / step) * step
    const u = (x - a) / step,
      v = (z - b) / step,
      upper = u + v <= 1
    const corner = upper ? vertex(a, b) : vertex(a + step, b + step)
    const left = vertex(a, b + step),
      right = vertex(a + step, b)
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
    for (const k of ['level', 'depth', 'vx', 'vz', 'bed'])
      assert.ok(
        Math.abs(water[k] - interpolate(k)) < 0.00001,
        'triangle ' + k + ' at ' + [x, z],
      )
    water.shade = interpolate('shade')
    const d = upper ? step : -step
    assert.ok(
      Math.abs(
        water.gradX - ((upper ? right : left).level - corner.level) / d,
      ) < 1e-6,
    )
    assert.ok(
      Math.abs(
        water.gradZ - ((upper ? left : right).level - corner.level) / d,
      ) < 1e-6,
    )
    return water
  }

  let creekSamples = 0,
    minDepth = Infinity,
    visible = 0
  const bridges = new Set()
  let samples = 0,
    drawn = 0,
    leastAlignment = 1
  for (const [id, path, width] of ways) {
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
      const step = width < 2 ? 0.1 : 0.25
      const n = Math.ceil(length / step)
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const u = j === n ? X : x + dx * j * step,
          v = j === n ? Z : z + dz * j * step
        if (u < -790 || u > 590 || v < -1390 || v > 590) {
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
        assert.ok(water, 'missing water triangle' + at)
        assert.ok(
          water.level <= priorSurface + 0.0001,
          'water triangle rises' + at,
        )
        priorSurface = water.level
        if (width < 2) {
          const road = roadMargin(u, v),
            span = roadMargin(u, v, true)
          assert.ok(creekGrid(u, v), 'coarse stream' + at)
          assert.equal(
            inRiver(u, v),
            road <= 0 && span <= -0.15,
            'river collision' + at,
          )
          if (span > 0 || road < -1.15) {
            // The water mesh alone does not guarantee that the player can
            // see it: the same triangles in the land must be below it.
            const depth = water.level - water.bed
            assert.ok(depth > 0.2, 'blocked creek' + at + ' depth ' + depth)
            assert.ok(water.depth > 0.28, 'missing wake' + at)
            minDepth = Math.min(minDepth, depth)
            creekSamples++
          }
          if (span > 0.8) {
            assert.ok(ground(u, v) - water.level > 0.71, 'low bridge' + at)
            assert.ok(water.shade > 0.96, 'deck light leak' + at)
            for (const [key, p, , , , , bridge] of osm.roads) {
              if (!bridge) continue
              if (p.some(([a, b]) => Math.hypot(a - u, b - v) < 8))
                bridges.add(key)
            }
          } else if (road > 0.5 && span < -1.15) {
            assert.ok(
              Math.abs(water.bed - ground(u, v)) < 0.001,
              'culvert cut through road' + at,
            )
          }
        }
        const alignment =
          (water.vx * dx + water.vz * dz) / Math.hypot(water.vx, water.vz)
        assert.ok(alignment > 0, 'interpolated flow reversed' + at)
        leastAlignment = Math.min(leastAlignment, alignment)
        count++
      }
    }
    if (count > 0) visible++
    else
      assert.ok(
        path.every(([, z]) => z < -1390),
        'no rendered samples on ' + id,
      )
    drawn += count
  }
  assert.equal(visible, 23)
  assert.equal(drawn, samples)
  assert.deepEqual([...bridges].sort(), [1219537865, 1219538357, 1219538361])

  // A path crossing the park brook used to show unbroken turf. Check the
  // channel on both sides of the centre as it emerges from below the deck.
  for (let i = -55; i <= 55; i++)
    for (const offset of [-0.14, 0, 0.14]) {
      const x = -332.07 + 0.0202 * i + 0.979 * offset,
        z = 94.22 - 0.09794 * i + 0.202 * offset
      const brook = surface(x, z)
      assert.ok(
        brook && brook.level > brook.bed + 0.08,
        'park brook obstruction at ' + [x, z],
      )
    }

  // Neither the approach to the southern confluence nor the eastern
  // footpath carries a separate bridge tag. A strip of road used to seal
  // each river. Follow the bed through the opening and out past both ends.
  for (const [x, z, X, Z] of [
    [-163, 522.2, -149.7, 521.2],
    [343, 197, 336.1, 202.2],
  ]) {
    const l = Math.hypot(X - x, Z - z)
    const dx = (X - x) / l,
      dz = (Z - z) / l
    let span = 0
    for (let d = 0; d <= l; d += 0.05)
      for (const u of [-0.42, 0, 0.42]) {
        const a = x + dx * d + dz * u,
          b = z + dz * d - dx * u
        const w = surface(a, b)
        assert.ok(w && w.level - w.bed > 0.22, 'dam at ' + [a, b])
        const margin = roadMargin(a, b, true)
        if (margin > 0.24) {
          assert.ok(ground(a, b) - w.level > 0.65, 'low deck at ' + [a, b])
          if (u === 0) span += 0.05
        }
      }
    assert.ok(span > 1, 'no crossing near ' + [x, z])
  }

  // No perennial channel is mapped under the short bridge in the fields.
  // The deck, both gravel ends and adjacent field elevations are separate.
  const { drain, drainDepth, drainStep } =
    await vite.ssrLoadModule('/crossingWorks.js')
  const { footLevel } = await vite.ssrLoadModule('/wading.js')
  for (const offset of [-4, -2, 0, 2, 4]) {
    const x = drain.x + offset * Math.cos(drain.r)
    const z = drain.z - offset * Math.sin(drain.r)
    const drop = drainDepth(x, z)
    assert.equal(surface(x, z), null)
    if (Math.abs(offset) <= 2) {
      assert.ok(drop > 0.65)
      assert.equal(drainStep(x, z), 0.25)
    } else assert.equal(drop, 0)
    const y = ground(x, z) + (offset === 0 ? 0.033 : -drop)
    assert.ok(Math.abs(footLevel(x, z) - y) < 0.001)
  }

  // The waterfall shares a continuous bed and moving surface with the
  // ordinary stream. Keep both plunge pools and the two narrow lips open,
  // including the wet edges across the finer quarter-metre triangles.
  const { falls, fallsPoint, fallsWidth } =
    await vite.ssrLoadModule('/fallsProfile.js')
  let priorFall = Infinity
  for (let i = -160; i <= 160; i++) {
    const d = i * 0.05,
      { x, z, y } = fallsPoint(d)
    const w = surface(x, z)
    assert.ok(w && w.level <= priorFall + 0.00001, 'waterfall crest at ' + d)
    assert.ok(
      w.level - w.bed > 0.44 && w.vx * falls.dx + w.vz * falls.dz > 0.35,
    )
    priorFall = w.level
    if (Math.abs(d) > 6) continue
    // Rounding the impact of a drop across one cell raises the exact
    // point of impact, without altering the adjoining pool.
    assert.ok(
      w.level > y - 0.045 && w.level < y + 0.154,
      'fall profile at ' + d,
    )
    for (const side of [-1, 1]) {
      const p = fallsPoint(d, side * (fallsWidth(d) * 0.5 - 0.22))
      const edge = surface(p.x, p.z)
      assert.ok(
        edge && edge.level - edge.bed > 0.007,
        'waterfall pinch at ' + [d, side],
      )
    }
  }

  // Query each arm independently. Looking up just the shared point via
  // riverMargin would always return the same nearest edge and mask seams.
  const knots = channels.filter((e) => e.a.incoming.length)
  const joins = knots.filter((e) => e.a.incoming.length > 1)
  assert.deepEqual(
    joins.map((e) => [e.x, e.z]).sort((a, b) => a[0] - b[0]),
    [
      [-492.3, -1017.4],
      [-148.3, -305.3],
      [-147.1, -1491.6],
      [-138.5, 512.2],
      [-7.4, -196.7],
      [105.1, -10.6],
      [336.1, 202.2],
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
    visible,
    creekSamples,
    minDepth,
    samples,
    drawn,
    leastAlignment,
    junctions: knots.length,
    confluences: joins.length,
  })
} finally {
  await vite.close()
}
