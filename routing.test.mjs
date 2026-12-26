// node routing.test.mjs — query the actual OSM and elevation data without
// opening a port or starting a browser. Include the flagpole by the mailbox,
// an obstruction around a bend and the bridge railing.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  plugins: [
    {
      name: 'barn-coordinates-only',
      load(id) {
        // Use the real doors and grades without starting a WebGL renderer.
        if (id.endsWith('/engine.js'))
          return "export * as T from 'three'\nexport {ground} from './terrain.js'"
      },
    },
  ],
})
try {
  const { path, guide, dismount } = await vite.ssrLoadModule('/routing.js')
  const { ground, streetSections, nearest } =
    await vite.ssrLoadModule('/terrain.js')
  const { carBlocked, vehicleBody, block, collides, overlaps, roadMargin } =
    await vite.ssrLoadModule('/collision.js')
  const point = (x, z) => ({ x, z })
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const street = streetSections.filter(([, , k, w]) => w >= 3 && k !== 'track')
  const origin = point(88.4, 64.1)
  block(40.91, 215.2, 0.19, 0.19, false, 0, 2)
  block(87.688, 52.462, 0.08, 0.08, false, 0, 3.7)
  block(71.87, 18.2, 0.12, 0.12, false, 0, 1.1)
  const parked = vehicleBody(origin.x, origin.z, -2.72)
  function checkWalk(start, target, line, truck = parked) {
    let prev = start
    for (const q of line) {
      const d = gap(prev, q)
      assert.ok(d < 4.9, 'line skipped a footpath connection')
      const n = Math.ceil(d / 0.125)
      for (let i = 1; i <= n; i++) {
        const x = prev.x + ((q.x - prev.x) * i) / n,
          z = prev.z + ((q.z - prev.z) * i) / n
        assert.ok(
          !collides(x, z, 0.33) && !overlaps(x, z, truck, 0.33),
          'blocked pedestrian route',
        )
      }
      prev = q
    }
    assert.ok(gap(prev, target) < 1.65, 'walk stopped short of the destination')
  }
  // Starting a few millimetres short of the rice field viewpoint used to
  // exhaust the entire grid-search budget before reaching the chimney.
  const field = point(68.0000291438067, -38.991820425940276)
  for (const ridge of [point(101, 177), point(102.76, 177.14)]) {
    checkWalk(field, ridge, path(field, ridge, 38000, parked))
    checkWalk(field, ridge, guide(field, ridge, -1, parked))
  }
  const sidewalk = point(72.8, 24.3),
    fields = point(-168, -365)
  checkWalk(sidewalk, fields, guide(sidewalk, fields, -1, parked))
  const mailbox = point(86.97, 49.48),
    schoolRoad = point(150, 85)
  checkWalk(mailbox, schoolRoad, path(mailbox, schoolRoad, 38000, parked))
  const isolatedTrail = point(481.4, -1221),
    town = point(68.28, 62.82)
  checkWalk(isolatedTrail, town, guide(isolatedTrail, town, -1, parked))
  function drive(p, target, job = -1) {
    const line = guide(p, target, job, null)
    assert.ok(line.length, 'missing driving route')
    assert.equal(guide(p, target, job, null), line, 'route should be reused')
    let prev = p
    for (const q of line) {
      const d = gap(prev, q)
      assert.ok(
        street.some(([, path, , w]) => nearest(q.x, q.z, path) < w / 2 - 0.65),
        'off carriageway',
      )
      if (d < 0.01) continue
      const n = Math.ceil(d / 0.15),
        angle = Math.atan2(prev.x - q.x, prev.z - q.z)
      let h = ground(prev.x, prev.z)
      for (let i = 1; i <= n; i++) {
        const x = prev.x + ((q.x - prev.x) * i) / n,
          z = prev.z + ((q.z - prev.z) * i) / n
        assert.ok(!carBlocked(vehicleBody(x, z, angle)), 'truck blocked')
        const y = ground(x, z)
        assert.ok(Math.abs(y - h) < (0.47 * d) / n + 0.015, 'too steep')
        h = y
      }
      prev = q
    }
    if (job >= 0) assert.equal(dismount(target), null)
    else {
      assert.deepEqual(dismount(target), line.at(-1))
      assert.ok(
        roadMargin(prev.x, prev.z, true) < -1.89,
        'stopping on a bridge',
      )
    }
    return line
  }
  const mill = point(46.3, 192.9),
    cat = point(13, 258),
    kiln = point(6, 234)
  const truckRoute = drive(origin, mill)
  const stop = truckRoute.at(-1)
  assert.ok(stop.x < 43 && gap(stop, mill) < 9)
  const body = vehicleBody(stop.x, stop.z, 0)
  const exit = point(stop.x + 1.325, stop.z - 0.167)
  const walk = guide(exit, mill, -1, body)
  assert.equal(dismount(mill), null)
  assert.ok(gap(walk.at(-1), mill) < 1.65)
  assert.ok(gap(drive(stop, cat).at(-1), cat) < 25)
  assert.ok(gap(drive(origin, kiln).at(-1), kiln) < 39)
  const bridge = point(55.14, 195.68)
  const bank = drive(origin, bridge).at(-1)
  assert.ok(bank.x < 43, 'stop on the west bank, not on the narrow footbridge')
  const north = point(-211, -550)
  const longDrive = drive(origin, north)
  assert.ok(gap(longDrive.at(-1), north) < 6)
  assert.ok(
    longDrive.some((p) => gap(p, point(-168.3, -364.9)) < 2),
    'missed the main road junction',
  )
  const arrival = longDrive.at(-1)
  for (const q of longDrive.slice()) {
    assert.equal(
      guide(q, north, -1, null),
      longDrive,
      'unexpected new search en route',
    )
  }
  assert.ok(longDrive.length < 2, 'passed turns still on map')
  assert.equal(
    dismount(north),
    arrival,
    'lost arrival prompt after passing the final turn',
  )
  assert.notEqual(
    guide(origin, north, -1, null),
    longDrive,
    'reused line after leaving route',
  )

  // The ridge runs back alongside the road but only joins it at the ends.
  // Drive to the entrance, leave space at the junction, and follow the
  // footpath even after braking slightly early or late.
  const { hunter, tracks, huntSite } = await vite.ssrLoadModule('/hunt/site.js')
  const trail = streetSections.find(([id]) => id === 1219538282)[1]
  const east = point(-487.6, -136.65),
    west = point(-706.17, -151.1)
  const pin = point(hunter.x, hunter.z)
  const standard = guide(origin, pin)
  const special = drive(origin, hunter)
  assert.ok(gap(standard.at(-1), east) > 150)
  assert.ok(gap(special.at(-1), east) < 2.4)
  assert.deepEqual(guide(origin, pin), standard, 'regular map pin at hunter')
  assert.deepEqual(
    guide(origin, { ...pin, kind: 'track' }),
    standard,
    'unrelated marker',
  )
  assert.deepEqual(guide(origin, hunter, 1), guide(origin, pin, 1))
  assert.equal(dismount(pin), null)
  for (const target of [hunter, ...tracks, huntSite]) {
    const route = guide(origin, target)
    assert.ok(gap(route.at(-1), east) < 2.4)
    const end = route.at(-1),
      penultimate = route.at(-2)
    const angle = Math.atan2(penultimate.x - end.x, penultimate.z - end.z)
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (const offset of [-3, -0.25, 0, 1.5]) {
      const car = vehicleBody(end.x + s * offset, end.z + c * offset, angle)
      const door = point(
        car.x + c * 1.325 - s * 0.167,
        car.z - s * 1.325 - c * 0.167,
      )
      const line = guide(door, target, -1, car)
      checkWalk(door, target, line, car)
      assert.ok(line.slice(20).every((q) => nearest(q.x, q.z, trail) < 1))
      const length = line.reduce(
        (d, q, i) => d + gap(q, i ? line[i - 1] : door),
        0,
      )
      assert.ok(length < 550, 'unnecessary detour on the mountain')
    }
    const reached = point(-480.6, -71.9)
    assert.deepEqual(guide(reached, target), [], 'already on the footpath')
    assert.deepEqual(dismount(target), reached)
  }
  const fromWest = drive(point(-693.3, -151.3), hunter)
  assert.ok(gap(fromWest.at(-1), west) < 2.4)
  const remote = point(-534, -674)
  const longWalk = guide(
    point(84.7, 61),
    remote,
    -1,
    vehicleBody(origin.x, origin.z, -2.72),
  )
  assert.ok(gap(longWalk.at(-1), remote) < 1.65)
  assert.ok(
    longWalk.every((p, i) => !i || gap(p, longWalk[i - 1]) < 5),
    'map line skipped a connection',
  )
  const hill = point(517.5, 478.5)
  const hiker = guide(
    point(84.7, 61),
    hill,
    -1,
    vehicleBody(origin.x, origin.z, -2.72),
  )
  assert.ok(
    gap(hiker.at(-1), hill) < 1.65,
    'off-road arrival missed a fractional pin',
  )
  const driving = drive(origin, kiln)
  const walking = guide(origin, kiln, -1, vehicleBody(20, 105, 0))
  assert.notEqual(walking, driving, 'mode switch reused the truck route')
  assert.equal(dismount(kiln), null)
  assert.ok(gap(walking.at(-1), kiln) < 1.65)
  assert.equal(guide(origin, kiln, -1, vehicleBody(20, 105, 0)), walking)
  assert.notEqual(
    guide(origin, kiln, -1, vehicleBody(14, 103, 0)),
    walking,
    'parked truck moved',
  )
  const depot = point(73, 8)
  assert.ok(gap(drive(origin, depot, 0).at(-1), depot) < 5)
  assert.deepEqual(guide(origin, null, -1, null), [])
  assert.equal(dismount(depot), null)

  // The two southern sheds face parallel roads. Joining only the nearest
  // four points used to send walkers back about 30 metres to a junction.
  const { barnDoors, gradeFarmyards } =
    await vite.ssrLoadModule('/farmyards.js')
  const { fitDwellings, gradeDwellings } = await vite.ssrLoadModule(
    '/residentialLots.js',
  )
  const { irrigate, paddyLevel } = await vite.ssrLoadModule('/irrigation.js')
  const layout = fitDwellings(
    (await vite.ssrLoadModule('/data/layout.json')).default,
  )
  const mask = gradeDwellings(layout)
  gradeFarmyards(mask)
  irrigate(mask, layout.trees)
  for (const [, x, z, r, w, d] of layout.houses) block(x, z, w, d, true, r)
  // Rebuild the graph after adding the houses. Edges cache their clearance.
  const { guide: farmGuide } = await vite.ssrLoadModule('/routing.js?barns')
  function farmWalk(from, to, limit, garden) {
    const line = farmGuide(from, to, -1, parked)
    checkWalk(from, to, line)
    let prev = from,
      length = 0
    for (const p of line) {
      const d = gap(prev, p)
      for (let i = 0; i < d && length + i < 25; i += 0.09) {
        const x = prev.x + ((p.x - prev.x) * i) / d,
          z = prev.z + ((p.z - prev.z) * i) / d
        for (const dx of [-0.33, 0.33])
          for (const dz of [-0.33, 0.33])
            assert.equal(
              paddyLevel(x + dx, z + dz),
              undefined,
              'shortcut through a paddy',
            )
        if (garden)
          assert.ok(!overlaps(x, z, garden, 0.33), 'cut across a private yard')
      }
      length += d
      prev = p
    }
    assert.ok(length < limit, 'detour from farm gate: ' + length)
  }
  const [a, b, c, d] = barnDoors
  farmWalk(point(84.7, 61), a, 275)
  farmWalk(a, b, 335)
  farmWalk(b, c, 195)
  farmWalk(c, d, 820)
  // A join near the northern fields saves two metres but crosses four
  // metres of flooded ground. Take the dry shoulder alongside it.
  farmWalk(point(-261, -910), a, 915)
  // An open front yard beside the first shed narrows the direct approach.
  // The physical wall misses the shortcut, but the yard does not.
  const cottage = block(-5.3, -160.5, 4.5, 3.7, true, Math.PI / 2)
  farmWalk(a, b, 335, {
    ...cottage,
    x: cottage.x + 1.36,
    w: cottage.w + 2.76,
    d: cottage.d + 3.96,
  })
  console.log('Routing checks passed')
} finally {
  await vite.close()
}
