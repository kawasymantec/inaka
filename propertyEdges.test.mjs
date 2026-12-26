// node propertyEdges.test.mjs — build all fences against the mapped village.
// Use real Three geometry and collision queries, without opening a renderer.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  plugins: [
    {
      name: 'property-geometry-only',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/engine.js'))
          return `
        import * as T from 'three'
        export {T}
        export const scene=new T.Scene()
        export const cladding=()=>new T.MeshLambertMaterial({map:new T.Texture()})
        export function texture(w,h,paint){
          const ctx=new Proxy({}, {get:(obj,k)=>obj[k]??(()=>{})})
          paint(ctx,w,h)
          return new T.Texture()
        }
      `
        if (id.endsWith('/architecture.js'))
          return `
        import {cladding} from './engine.js'
        export const woodwork=cladding,plaster=cladding()
      `
      },
    },
  ],
})
try {
  const { buildPropertyEdges } = await vite.ssrLoadModule('/propertyEdges.js')
  const { scene, T } = await vite.ssrLoadModule('/engine.js')
  const { reserveEntrances } = await vite.ssrLoadModule('/propertyPlots.js')
  const { plantRoom, surfaceAt } = await vite.ssrLoadModule('/planting.js')
  const { ground, streetSections } = await vite.ssrLoadModule('/terrain.js')
  const { fitDwellings, gradeDwellings, treeSite, isPottery } =
    await vite.ssrLoadModule('/residentialLots.js')
  const { irrigate, paddyLevel } = await vite.ssrLoadModule('/irrigation.js')
  const {
    block,
    blocks,
    collides,
    intersects,
    roadMargin,
    riverMargin,
    vehicleBody,
  } = await vite.ssrLoadModule('/collision.js')
  const layout = fitDwellings(
    (await vite.ssrLoadModule('/data/layout.json')).default,
  )
  const mask = gradeDwellings(layout)
  const { min, max, abs, cos, sin, hypot } = Math
  for (const t of layout.trees) {
    const [x, z, h] = treeSite(t)
    const w = min(0.55, h * 0.031)
    if (roadMargin(x, z) < -0.8) block(x, z, w, w, false, 0, 1.9)
  }
  const skip = new Set([
    1219538146, 1219538167, 1219538123, 1219537882, 1219537897,
  ])
  reserveEntrances(layout, skip)
  const houses = [],
    probes = [],
    doors = []
  for (const [id, x, z, r, w, d, , wing] of layout.houses) {
    // Reserve the entire shell of a shop, including its walkable display area.
    const rect = block(x, z, w, d, true, r)
    houses.push(rect)
    if (wing) houses.push(block(wing.x, wing.z, wing.w, wing.d, true, r))
    const { c, s } = rect
    const a = x + s * d * 0.5,
      b = z + c * d * 0.5
    if (isPottery(id, a, b, w, z))
      doors.push({ x: a + s * 2, z: b + c * 2, c, s, w: 1.77, d: 2 })
    else {
      // A parking shutter bay needs turning clearance on both sides.
      const bays = max(1, Math.round((w - 0.2) / 2.92)),
        span = (w - 0.2) / bays
      for (let i = 0; i < bays; i++) {
        const offset = (i - (bays - 1) * 0.5) * span
        // Snapshot the actual room for plants before the fence builder
        // can reserve stone. Sample all bays independently of the chosen
        // front door so a later change in bay selection cannot mask a gap.
        for (const side of [-0.57, 0, 0.57]) {
          for (let v = 0.61; v < 9.7; v += 0.34) {
            const x = a + c * (offset + side) + s * v,
              z = b - s * (offset + side) + c * v
            assert.equal(
              surfaceAt(x, z),
              undefined,
              'reservation marked unlaid stone',
            )
            probes.push({ x, z, id, clear: plantRoom(x, z) === 0 })
          }
        }
        if (span <= 2.2 || (id + 5 * i) % 6) continue
        doors.push({
          x: a + c * offset + s * 2.45,
          z: b - s * offset + c * 2.45,
          c,
          s,
          w: 1.64,
          d: 2.45,
        })
      }
    }
  }
  irrigate(mask, layout.trees)
  const before = blocks.length
  const runs = buildPropertyEdges(layout, skip)
  const added = blocks.slice(before)
  // Sweep the physical truck continuously along each mapped vehicle
  // segment. Include the front and rear bumpers beyond the end points.
  const buildings = houses.concat(added)
  for (const [id, path, kind] of streetSections) {
    if (['footway', 'path', 'steps'].includes(kind)) continue
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const sweep = vehicleBody(
        (X + x) * 0.5,
        (Z + z) * 0.5,
        Math.atan2(X - x, Z - z),
      )
      sweep.d += hypot(X - x, Z - z) * 0.5
      const hit = buildings.find((b) => intersects(sweep, b))
      assert.ok(
        !hit,
        `road ${id} segment ${i} blocked by property at ${hit?.x}, ${hit?.z}`,
      )
    }
  }
  const walks = new Set()
  let grass = 0
  for (const { x, z, id, clear } of probes) {
    if (surfaceAt(x, z) === 'stone') {
      assert.ok(clear, 'walk unprotected during planting at ' + id)
      walks.add(id)
    } else if (clear) grass++
  }
  assert.ok(walks.size > 100, 'missing paved approaches')
  assert.ok(grass > 0, 'unpaved yards must retain their original surface')
  assert.ok(new Set(runs.map((e) => e.id)).size > 150)
  assert.ok(new Set(runs.map((e) => e.style)).size >= 6)
  for (const b of added)
    for (const door of doors)
      assert.ok(!intersects(door, b), 'shop or garage approach blocked')
  for (const e of runs) {
    assert.ok(!skip.has(e.id))
    for (const { u, width, floor } of e.parts) {
      const x = e.x + u * e.c,
        z = e.z - u * e.s
      assert.ok(
        collides(x, z, 0.01, true, ground(x, z) + 0.28),
        'missing camera solid',
      )
      for (let j = 0; j <= 8; j++) {
        const t = u + width * (j / 8 - 0.5),
          a = e.x + t * e.c,
          b = e.z - t * e.s
        assert.equal(paddyLevel(a, b), undefined)
        assert.ok(riverMargin(a, b) < -1.85)
        for (const d of [-0.5, 0.5]) {
          assert.ok(
            ground(a + d * e.s * e.thickness, b + d * e.c * e.thickness) >
              floor,
            'floating foundation',
          )
        }
      }
    }
  }
  // Include protruding leaves, gate caps and the ends of tiled copings.
  const p = new T.Vector3(),
    m = new T.Matrix4()
  let vertices = 0,
    paved = 0,
    closest = Infinity
  for (const o of scene.children) {
    if (o.userData.paving) {
      const pos = o.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        p.fromBufferAttribute(pos, j)
        const gap = p.y - ground(p.x, p.z)
        assert.ok(gap > 0.008 && gap < 0.01, 'paver separated from terrain')
        assert.ok(roadMargin(p.x, p.z) < -0.49)
        assert.equal(surfaceAt(p.x, p.z), 'stone', 'paving edge has turf audio')
      }
      const ix = o.geometry.index
      for (let j = 0; j < ix.count; j += 3) {
        let x = 0,
          z = 0
        for (let k = 0; k < 3; k++) {
          const i = ix.getX(j + k)
          x += pos.getX(i) / 3
          z += pos.getZ(i) / 3
        }
        assert.equal(surfaceAt(x, z), 'stone', 'paving centre has turf audio')
        paved++
      }
      continue
    }
    assert.ok(o.isInstancedMesh && o.userData.tile?.length === 3)
    const { center, radius } = o.boundingSphere
    const near = houses.filter(
      (b) => hypot(b.x - center.x, b.z - center.z) < radius + b.w + b.d + 3,
    )
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      assert.ok(m.determinant() > 0)
      const x = m.elements[12],
        z = m.elements[14]
      const candidates = near.filter(
        (b) => abs(b.x - x) < b.w + b.d + 3 && abs(b.z - z) < b.w + b.d + 3,
      )
      const pos = o.geometry.attributes.position
      for (let k = 0; k < pos.count; k++) {
        p.fromBufferAttribute(pos, k).applyMatrix4(m)
        assert.ok(roadMargin(p.x, p.z) < -0.7, 'overhang above road')
        for (const b of candidates) {
          const dx = p.x - b.x,
            dz = p.z - b.z
          const u = abs(dx * b.c - dz * b.s) - b.w,
            v = abs(dx * b.s + dz * b.c) - b.d
          closest = min(closest, hypot(max(0, u), max(0, v)))
        }
        vertices++
      }
    }
  }
  assert.ok(vertices > 0 && closest > 0.51, 'fence reaches through a facade')
  assert.ok(paved > 0, 'no visible paving tested')
  console.log(
    paved,
    'stone triangles,',
    runs.length,
    'fence runs,',
    added.length,
    'solids,',
    vertices,
    'vertices,',
    closest.toFixed(3),
    'm clear of houses',
  )
} finally {
  await vite.close()
}
