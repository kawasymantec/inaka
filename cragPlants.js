// The ledges east of the waterfall use the same terrain samples as walking
// and the same branching leaf sprays as the roadside brambles.
import { T, ground, scene } from './engine.js'
import { roadMargin, riverMargin, collides, block } from './collision.js'
import { plantRoom } from './planting.js'
import { brush, vines, vineDepth } from './vergeShrubs.js'
import layout from './data/layout.json'

// [east, south, canopy radius] in metres, consumed by the ground shade pass.
export const cragCrowns = []
const { abs, min, max, sin, cos, hypot, floor, PI } = Math
const span = 2 * PI
const steep = (x, z, w) =>
  hypot(
    ground(x + w, z) - ground(x - w, z),
    ground(x, z + w) - ground(x, z - w),
  ) /
  (2 * w)

// On the distant hill the 4 m tiles keep their centre and edge midpoints.
// Reject shelves with a different height on that fan. The damp root collar
// then meets both levels of the ground even while the LOD changes.
function distantGround(x, z) {
  const i = floor(x / 4) * 4 + 2,
    j = floor(z / 4) * 4 + 2
  const dx = x - i,
    dz = z - j
  const alongX = abs(dx) > abs(dz)
  const major = alongX ? dx : dz
  const minor = alongX ? dz : dx
  const b = abs(major) * 0.5,
    c = abs(minor) * 0.5
  const u = alongX ? i + Math.sign(major) * 2 : i
  const v = alongX ? j : j + Math.sign(major) * 2
  const edge = ground(u, v)
  const corner = ground(
    u + (alongX ? 0 : Math.sign(minor) * 2),
    v + (alongX ? Math.sign(minor) * 2 : 0),
  )
  return ground(i, j) * (1 - b) + (b - c) * edge + c * corner
}
function sitsOnRock(x, z, y, r) {
  return abs(y - distantGround(x, z)) < min(0.12, 0.088 * r)
}

// A short, twisted bole forks below three or four crowns. The crown centres
// follow real branch tips, and the lower bough reaches out over the valley.
function wood() {
  const positions = [],
    colors = [],
    tri = []
  const p = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  function limb(from, to, r, R) {
    n.fromArray(to).sub(p.fromArray(from)).normalize()
    q.setFromUnitVectors(up, n)
    const first = positions.length / 3
    for (const [a, d] of [
      [from, r],
      [to, R],
    ]) {
      for (let i = 0; i < 5; i++) {
        const t = (i * span) / 5
        p.set(d * sin(t), 0, d * cos(t)).applyQuaternion(q)
        positions.push(p.x + a[0], p.y + a[1], p.z + a[2])
        const c = 0.75 + 0.22 * sin(t * 2 + a[0])
        colors.push(0.096 * c, 0.071 * c, 0.042 * c)
        if (a === to) {
          const k = first + i,
            l = first + ((i + 1) % 5)
          tri.push(k, l, k + 5, k + 5, l, l + 5)
        }
      }
    }
  }
  return { limb, positions, colors, tri }
}

function fronds() {
  const positions = [],
    colors = [],
    tri = []
  for (let j = 0; j < 5; j++) {
    const a = j * 2.39996,
      c = cos(a),
      s = sin(a)
    const h = 0.37 + 0.17 * cos(j * 7.55),
      r = 0.29 + 0.12 * sin(j * 8.4)
    const point = (t, u, dy, lum) => {
      positions.push(
        r * t * c + u * s,
        h * (1.91 * t - 1.17 * t * t) + dy,
        r * t * s - u * c,
      )
      colors.push(0.082 * lum, 0.214 * lum, 0.024 * lum)
      return positions.length / 3 - 1
    }
    let prev = point(0, -0.006, -0.08, 0.32)
    point(0, 0.006, -0.08, 0.4)
    for (let k = 1; k <= 7; k++) {
      const t = k / 7,
        w = 0.086 * sin(t * PI),
        v = 0.54 + 0.41 * t
      const i = point(t, -0.004, 0, v)
      point(t, 0.004, 0, v)
      tri.push(prev, prev + 1, i, i, prev + 1, i + 1)
      prev = i
      if (k < 2 || k === 7) continue
      for (const dir of [-1, 1]) {
        const p = point(t + 0.053, w * dir, -w * 0.23, v + 0.15)
        tri.push(i, p, point(t - 0.078, w * dir * 0.31, 0.005, v - 0.12))
      }
    }
  }
  return { positions, colors, tri }
}
function geometry({ positions, colors, tri }) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
export function buildCragPlants() {
  if (cragCrowns.length) return
  let seed = 936105
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const point = new T.Object3D(),
    tone = new T.Color()
  const existing = layout.trees.filter(
    ([x, z]) => x >= -137 && x < 47 && z > 471 && z < 609,
  )
  const roots = existing.map(([x, z, h]) => [x, z, min(1.5, h * 0.147)])
  const stems = wood(),
    leaves = [],
    ferns = []
  // The nearest trunk meshes end inside the detailed slope. On a few
  // exposed pinnacles the distant triangle fan cuts across the root flare.
  // Continue those roots into the lower of the two surfaces.
  for (const [x, z, height] of existing) {
    if (x < -130 || x > 40 || z < 480 || z > 599) continue
    const y = ground(x, z),
      far = distantGround(x, z)
    const h = height * 0.55
    if (y - far < 0.03 * h || roadMargin(x, z) > -1 || riverMargin(x, z) > -1.9)
      continue
    const neck = [x, y + h * 0.083, z]
    stems.limb([x, far - 0.11, z], neck, 0.036 * h, 0.014 * h)
    for (let i = 0; i < 3; i++) {
      const a = (span * i) / 3 + x
      const u = x + 0.059 * h * sin(a),
        v = z + 0.059 * h * cos(a)
      const root = min(y, ground(u, v), distantGround(u, v))
      stems.limb(
        [u, root - 0.07, v],
        [x, y + 0.034 * h, z],
        h * 0.013,
        h * 0.017,
      )
    }
  }
  function spray(x, y, z, d, h, a, tilt, bank, lum) {
    point.position.set(x, y, z)
    point.rotation.set(tilt, a, bank, 'YXZ')
    point.scale.set(d, h, 0.848 * d)
    point.updateMatrix()
    tone.setRGB(
      lum * (0.47 + rand() * 0.29),
      lum * 0.515,
      lum * (0.337 + rand() * 0.153),
    )
    leaves.push([point.matrix.clone(), tone.clone()])
  }
  function sapling(x, y, z, d, dx, dz) {
    const a = rand() * span,
      h = d * (0.897 + 0.41 * rand())
    const turn = Math.atan2(-dx, -dz)
    const root = [x, y - h * 0.09, z]
    const mid = [
      x + 0.123 * h * sin(turn),
      y + h * 0.221,
      z + 0.123 * h * cos(turn),
    ]
    stems.limb(root, mid, h * 0.032, h * 0.017)
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        r = d * (0.39 - 0.35 * t * t),
        b = i ? a + 2.4 * i : turn
      const joint = [
        mid[0] + r * 0.58 * sin(b + 0.22),
        y + (0.26 + 0.37 * t) * h,
        mid[2] + r * 0.58 * cos(b + 0.22),
      ]
      const tip = [
        mid[0] + r * sin(b),
        y + (0.287 + 0.49 * t) * h,
        mid[2] + r * cos(b),
      ]
      stems.limb(mid, joint, h * (0.013 - 0.004 * t), 0.009 * h)
      stems.limb(joint, tip, 0.009 * h, 0.005 * h)
      const w = d * (0.54 + 0.31 * rand())
      spray(
        tip[0],
        tip[1] + w * 0.092,
        tip[2],
        w,
        w * (0.56 + 0.32 * rand()),
        b,
        0.18 * cos(b),
        0.24 * sin(b),
        0.41 + 0.46 * t + 0.18 * rand(),
      )
    }
    block(x, z, 0.052 * h, 0.052 * h, false, 0, h * 0.62)
  }
  function bush(x, z, d, tree) {
    if (x < -130 || x > 39 || z < 480 || z > 598) return
    const r = d * (tree ? 0.83 : 0.57)
    if (
      roadMargin(x, z) > -r - 0.95 ||
      riverMargin(x, z) > -r - 1.9 ||
      plantRoom(x, z) < r + 0.34 ||
      collides(x, z, 0.31)
    )
      return
    for (const neighbour of roots)
      if (
        (neighbour[0] - x) ** 2 + (neighbour[1] - z) ** 2 <
        ((tree ? 0.692 : 0.412) * (r + neighbour[2])) ** 2
      )
        return
    const y = ground(x, z)
    if (!sitsOnRock(x, z, y, r)) return
    const k = r * 0.68,
      dx = (ground(x + k, z) - ground(x - k, z)) / (2 * k),
      dz = (ground(x, z + k) - ground(x, z - k)) / (2 * k)
    const slope = hypot(dx, dz)
    if (slope > (tree ? 0.98 : 1.49) || (!tree && steep(x, z, r * 0.29) > 1.68))
      return
    roots.push([x, z, r])
    cragCrowns.push([x, z, r])
    if (tree) sapling(x, y, z, d, dx, dz)
    else {
      const a = rand() * span,
        h = d * (0.335 + 0.316 * rand())
      const tilt = -Math.atan(dx * sin(a) + dz * cos(a)) * 0.88
      const side = Math.atan(dx * cos(a) - dz * sin(a)) * 0.82
      spray(
        x,
        y + h * (0.161 - 0.048 * slope),
        z,
        d,
        h,
        a,
        tilt,
        side,
        0.421 + 0.61 * rand(),
      )
    }
    if (d > 1.78 && rand() < 0.31) {
      const a = rand() * span
      const X = x + r * cos(a),
        Z = z + r * sin(a)
      const H = ground(X, Z)
      if (
        steep(X, Z, 0.35) < 0.77 &&
        roadMargin(X, Z) < -0.83 &&
        sitsOnRock(X, Z, H, 0.6)
      ) {
        point.position.set(X, H - 0.021, Z)
        point.rotation.set(0, a, 0)
        point.scale.setScalar(0.72 + 0.61 * rand())
        point.updateMatrix()
        ferns.push(point.matrix.clone())
      }
    }
    return true
  }
  // Follow the dip in the rock and thicken the undergrowth below existing
  // trees. Gaps between patches let shafts of sun reach the grass.
  // Each tuple is an approximate centre and two stand radii. Most plants
  // are placed on the shoulders, with only a few in cracks on the rock.
  for (const [cx, cz, u, v, n, canopy] of [
    [-115, 541, 5, 2, 11, 0],
    [-101, 546, 5, 3, 16, 1],
    [-107, 555, 5, 4, 15, 1],
    [-109, 561, 3, 3, 11, 0],
    [-97, 551, 5, 3, 12, 0],
    [-115, 575, 4, 5, 14, 1],
    [-104, 565, 4, 3, 11, 1],
    [-97, 582, 6, 4, 16, 1],
    [-85, 565, 6, 4, 11, 0],
    [-91, 539, 7, 5, 6, 0],
    [-84, 537, 7, 6, 4, 0],
    [-84, 559, 9, 6, 8, 0],
    [-68, 544, 9, 8, 7, 1],
    [-52, 556, 17, 9, 11, 1],
    [-30, 543, 15, 7, 11, 1],
    [-13, 524, 10, 6, 5, 0],
    [-57, 525, 10, 5, 5, 0],
    [-42, 514, 8, 6, 4, 0],
    [-29, 503, 10, 7, 7, 0],
    [0, 497, 9, 6, 9, 0],
    [20, 530, 12, 9, 12, 1],
    [-79, 519, 7, 4, 11, 0],
    [-98, 521, 4, 3, 11, 1],
    [-119, 518, 6, 5, 11, 1],
  ]) {
    let accepted = 0
    for (let j = 0; j < n * 6 && accepted < n; j++) {
      const t = span * rand(),
        m = Math.sqrt(rand())
      const x = cx + u * m * cos(t),
        z = cz + v * m * sin(t)
      const tree = accepted < canopy && j < n * 2
      const d = tree ? 3.56 + rand() * 1.49 : 1.31 + 3.04 * rand()
      if (bush(x, z, d, tree)) accepted++
    }
  }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  // Omit these small plants from reflection captures. The ground shade
  // pass keeps the soft traces well beyond the sun shadow map.
  const extent = [-56, 542, 267]
  function install(batch, nearOnly = false) {
    batch.receiveShadow = true
    batch.computeBoundingSphere()
    const sphere = batch.boundingSphere
    batch.userData.tile = nearOnly
      ? [sphere.center.x, sphere.center.z, 53 + sphere.radius]
      : extent
    batch.layers.set(1)
    scene.add(batch)
  }
  if (leaves.length) {
    const batch = new T.InstancedMesh(brush, vines, leaves.length)
    for (const [i, [matrix, colour]] of leaves.entries()) {
      batch.setMatrixAt(i, matrix)
      batch.setColorAt(i, colour)
    }
    batch.customDepthMaterial = vineDepth
    batch.castShadow = true
    install(batch)
  }
  if (stems.tri.length) {
    const batch = new T.InstancedMesh(geometry(stems), material, 1)
    batch.setMatrixAt(0, new T.Matrix4())
    batch.castShadow = true
    install(batch)
  }
  if (ferns.length) {
    const batch = new T.InstancedMesh(
      geometry(fronds()),
      material,
      ferns.length,
    )
    for (const [i, matrix] of ferns.entries()) batch.setMatrixAt(i, matrix)
    install(batch, true)
  }
}
