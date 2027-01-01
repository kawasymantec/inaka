// Keep street detail batched. On a hit only the relevant source slots are
// taken out of the draw; camera culling can compact pottery at any time.
import { T, scene, camera } from './engine.js'
import { footing } from './terrain.js'
import { glass } from './reflections.js'
import { tone, hit } from './sound.js'

const grid = new Map()
const cell = (x) => Math.floor(x / 8)
const surfaces = new T.Mesh()
const ray = new T.Raycaster()
const intersections = []
const both = new T.MeshBasicMaterial({ side: T.DoubleSide })
const vector = new T.Vector3()
const matrix = new T.Matrix4()
const axisX = new T.Vector3(),
  axisY = new T.Vector3()
const down = new T.Matrix4().makeTranslation(0, -5000, 0)
const broken = []

export let detailRevision = 0

function register(item) {
  const { center: p, radius: r } = item
  for (let x = cell(p.x - r); x <= cell(p.x + r); x++)
    for (let z = cell(p.z - r); z <= cell(p.z + r); z++) {
      const key = x * 1000 + z
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(item)
    }
}

// Record the transform before the original hierarchy is discarded. Plates
// have separate painted and plain surfaces but a single collision model.
export function bindFragile(list, batch, detail) {
  const { material, geometry } = list[0]
  const pane = material.userData.windowPane
  if (!pane && !list[0].userData.vessel) return
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const dimensions = geometry.boundingBox.getSize(new T.Vector3())
  const middle = geometry.boundingBox.getCenter(new T.Vector3())
  for (let i = 0; i < list.length; i++) {
    const o = list[i],
      world = o.matrixWorld
    const part = { object: batch || o, i, detail }
    const pot = o.userData.vessel
    if (pot) {
      pot.parts.push(part)
      if (!material.depthWrite) continue
      if (pot.center) continue
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      const sphere = geometry.boundingSphere.clone().applyMatrix4(world)
      Object.assign(pot, {
        kind: 'pottery',
        center: sphere.center,
        radius: sphere.radius,
        world: world.clone(),
        base: geometry.boundingBox.clone().applyMatrix4(world).min.y,
      })
      register(pot)
      continue
    }
    if (o.userData.backing) continue
    axisX.setFromMatrixColumn(world, 0)
    axisY.setFromMatrixColumn(world, 1)
    const width = dimensions.x * axisX.length(),
      height = dimensions.y * axisY.length()
    if (width < 0.3 || height < 0.3 || geometry.type === 'SphereGeometry')
      continue
    const normal = new T.Vector3().setFromMatrixColumn(world, 2)
    const depth = dimensions.z * normal.length()
    if (depth > 0.2) continue
    normal.normalize()
    const center = middle
      .clone()
      .applyMatrix4(world)
      .addScaledVector(normal, depth * 0.5)
    axisX.normalize()
    axisY.normalize()
    function glass(x, y, w, h, atlas = false) {
      const p = center
        .clone()
        .addScaledVector(axisX, x)
        .addScaledVector(axisY, y)
      register({
        kind: 'glass',
        center: p,
        normal,
        w,
        h,
        radius: Math.hypot(w, h) * 0.5,
        world: new T.Matrix4().makeBasis(axisX, axisY, normal).setPosition(p),
        parts: atlas ? [] : [part],
        clear: pane === 'pane',
        arch: geometry.type === 'ShapeGeometry',
      })
    }
    if (Array.isArray(pane)) {
      for (const [u, v, U, V] of pane)
        glass(
          (u + U - 1) * width * 0.5,
          (1 - v - V) * height * 0.5,
          (U - u) * width,
          (V - v) * height,
          true,
        )
    } else glass(0, 0, width, height)
  }
}

// Walk cells along the ray instead of testing every cup in the valley.
// A hit on one wall never clears the other instances of the same material.
let sequence = 0
export function fragileHit(origin, direction, maxDistance = 108) {
  const beam = ray.ray
  beam.set(origin, direction)
  ray.near = 0.001
  ray.far = Math.min(maxDistance, 108)
  if (!(ray.far > 0)) return null
  let nearest = null
  sequence++
  let x = cell(origin.x),
    z = cell(origin.z)
  const sx = direction.x > 0 ? 1 : -1,
    sz = direction.z > 0 ? 1 : -1
  const dx = Math.abs(8 / direction.x),
    dz = Math.abs(8 / direction.z)
  let tx = direction.x
    ? ((x + (sx > 0 ? 1 : 0)) * 8 - origin.x) / direction.x
    : Infinity
  let tz = direction.z
    ? ((z + (sz > 0 ? 1 : 0)) * 8 - origin.z) / direction.z
    : Infinity
  for (;;) {
    const list = grid.get(x * 1000 + z)
    if (list)
      for (const item of list) {
        if (item.broken || item.tested === sequence) continue
        item.tested = sequence
        if (beam.distanceSqToPoint(item.center) > item.radius ** 2) continue
        let distance
        if (item.kind === 'glass') {
          const dot = direction.dot(item.normal)
          if (Math.abs(dot) < 0.001) continue
          distance =
            vector.subVectors(item.center, origin).dot(item.normal) / dot
          if (distance < ray.near || distance > ray.far) continue
          matrix.copy(item.world).invert()
          beam.at(distance, vector).applyMatrix4(matrix)
          if (
            Math.abs(vector.x) > item.w * 0.5 ||
            Math.abs(vector.y) > item.h * 0.5
          )
            continue
          if (
            item.arch &&
            Math.hypot(
              vector.x,
              Math.max(0, vector.y - (item.h - item.w) * 0.5),
            ) >
              item.w * 0.5
          )
            continue
        } else {
          // Match the turned profiles and hollow handles of the visible
          // pottery, rather than an approximate sphere around each piece.
          surfaces.matrixWorld.copy(item.world)
          surfaces.material = both
          distance = Infinity
          for (const part of item.parts) {
            if (!part.object.material.depthWrite) continue
            surfaces.geometry = part.object.geometry
            intersections.length = 0
            surfaces.raycast(ray, intersections)
            for (const face of intersections)
              distance = Math.min(distance, face.distance)
          }
          if (distance > ray.far) continue
        }
        ray.far = distance
        nearest = item
      }
    if (Math.min(tx, tz) > ray.far) break
    if (tx < tz) {
      tx += dx
      x += sx
    } else {
      tz += dz
      z += sz
    }
  }
  if (!nearest) return null
  return {
    kind: nearest.kind,
    distance: ray.far,
    point: beam.at(ray.far, new T.Vector3()),
    item: nearest,
  }
}

function hide(part, hidden) {
  const { object, i, detail } = part
  if (detail) {
    detail.hidden ??= new Uint8Array(detail.centers.length / 4)
    detail.hidden[i] = Number(hidden)
    detailRevision++
  } else if (object.isInstancedMesh) {
    if (hidden) {
      part.matrix = new T.Matrix4()
      object.getMatrixAt(i, part.matrix)
    }
    object.setMatrixAt(i, hidden ? down : part.matrix)
    object.instanceMatrix.needsUpdate = true
    if (!hidden) part.matrix = null
  } else object.visible = !hidden
}

// The remaining razor edges live in pane coordinates. Preserve the
// reflections on the teeth of the original glass. A shop pane looks
// directly into the cabinet; a house has a dark, unlit room behind it.
const { PI, cos, sin, max, min, random } = Math
const backing = new T.MeshLambertMaterial({
  color: 0x161917,
  side: T.DoubleSide,
})
const glint = new T.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.87,
  depthWrite: false,
})

function splinter(item, point) {
  const { w, h, world } = item
  const root = new T.Group()
  root.matrix.copy(world)
  root.matrixAutoUpdate = false
  scene.add(root)
  const local = point.clone().applyMatrix4(matrix.copy(world).invert())
  const u = w * 0.5,
    v = h * 0.5
  const x = T.MathUtils.clamp(local.x, -u * 0.65, u * 0.65)
  const y = T.MathUtils.clamp(local.y, -v * 0.65, v * 0.65)
  const rim = []
  for (const [a, b, c, d] of [
    [-u, -v, u, -v],
    [u, -v, u, v],
    [u, v, -u, v],
    [-u, v, -u, -v],
  ]) {
    const n = max(6, Math.ceil(Math.hypot(c - a, d - b) / 0.128))
    for (let j = 0; j < n; j++) {
      const t = (j + (j ? random() * 0.54 : 0)) / n
      let px = a + t * (c - a),
        py = b + t * (d - b)
      // In the arched upper windows above the kiln street, trim every
      // tooth to the curved head of the sash as well as its straight sides.
      if (item.arch && py > v - u) {
        const k = u / Math.hypot(px, py - (v - u))
        px *= k
        py = v - u + (py - (v - u)) * k
      }
      const r = 0.49 + 0.47 * random()
      rim.push({ x: px, y: py, a: x + (px - x) * r, b: y + (py - y) * r })
    }
  }
  const surface = [],
    edge = [],
    color = []
  // Irregular radial fractures follow the point of impact. A few long
  // triangular slivers stay in the frame instead of the whole pane falling.
  function line(a, b, c, d, l) {
    edge.push(a, b, 0.016, c, d, 0.016)
    color.push(l * 0.78, l * 0.91, l, l * 0.43, l * 0.61, l * 0.7)
  }
  for (let i = 0; i < rim.length; i++) {
    const p = rim[i],
      q = rim[(i + 1) % rim.length]
    surface.push(
      p.x,
      p.y,
      0,
      q.x,
      q.y,
      0,
      p.a,
      p.b,
      0,
      p.a,
      p.b,
      0,
      q.x,
      q.y,
      0,
      q.a,
      q.b,
      0,
    )
    line(p.a, p.b, q.a, q.b, 0.29 + random() * 0.96)
    if (random() < 0.54) {
      line(p.a, p.b, p.x, p.y, 0.47 + random() * 0.48)
      if (random() < 0.46)
        line((p.a + p.x) * 0.5, (p.b + p.y) * 0.5, q.x, q.y, 0.44)
    }
  }
  const pos = new T.BufferGeometry()
  pos.setAttribute('position', new T.Float32BufferAttribute(surface, 3))
  pos.computeVertexNormals()
  const edges = new T.BufferGeometry()
  edges.setAttribute('position', new T.Float32BufferAttribute(edge, 3))
  edges.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const face = new T.Mesh(pos, glass)
  const lines = new T.LineSegments(edges, glint)
  lines.renderOrder = 2
  root.add(face, lines)
  if (!item.clear) {
    const behind = item.arch
      ? item.parts[0].object.geometry.clone().translate(0, -v, 0)
      : new T.PlaneGeometry(w, h)
    const shade = new T.Mesh(behind, backing)
    // Set the insert just clear of the façade even on a photographic
    // side wall, without changing the surrounding UVs or depth bias.
    shade.position.z = item.parts.length ? 0 : 0.013
    face.position.z = shade.position.z + 0.004
    lines.position.z = shade.position.z
    root.add(shade)
  }
  return root
}

const chips = []
const porcelain = [0xfbfbef, 0xf0ede2, 0x32548f, 0xede7d9, 0x15365e, 0x9bc3b6]
const vitreous = [0xdbf3f8, 0x96c4c3, 0xbad6d1, 0xe9f3f0, 0x769f9e]
const tint = new T.Color()
const dummy = new T.Object3D()

// Irregular cross-section and polished fracture faces catch the sunlight
// as a shard spins. Keep one shared draw per material, even in a long volley.
function pieces(isGlass) {
  const geometry = new T.BufferGeometry()
  const base = [
    [-0.54, -0.41],
    [0.41, -0.36],
    [0.21, 0.15],
    [-0.27, 0.7],
  ]
  const half = isGlass ? 0.022 : 0.063
  const vertices = []
  const face = (i, z) => vertices.push(...base[i], z)
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    face(j, -half)
    face(k, -half)
    face(j, half)
    face(k, -half)
    face(k, half)
    face(j, half)
  }
  for (const z of [-half, half]) {
    face(0, z)
    face(z < 0 ? 2 : 1, z)
    face(z < 0 ? 1 : 2, z)
    face(2, z)
    face(z < 0 ? 0 : 3, z)
    face(z < 0 ? 3 : 0, z)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  const material = new T.MeshPhongMaterial({
    shininess: isGlass ? 82 : 37,
    specular: 0xffffff,
    side: T.DoubleSide,
    transparent: isGlass,
    depthWrite: !isGlass,
    opacity: isGlass ? 0.66 : 1,
    forceSinglePass: true,
  })
  const draw = new T.InstancedMesh(geometry, material, 240)
  draw.count = 0
  draw.layers.set(1)
  draw.frustumCulled = false
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(draw)
  return { draw, bits: [] }
}

function burst(item, point, velocity) {
  const pane = item.kind === 'glass'
  const { bits } = (chips[Number(pane)] ??= pieces(pane))
  const tones = pane ? vitreous : porcelain
  const amount = pane ? 54 : 27
  const n = velocity.clone().normalize()
  const normal = pane ? item.normal.clone() : n.clone().negate()
  if (n.dot(normal) > 0) normal.negate()
  n.reflect(normal)
  const width = pane ? 0.115 : min(0.087, item.radius * 0.43)
  const offset = pane ? 0.43 : item.radius * 0.36
  const ground = footing(point.x, point.z)
  while (bits.length + amount > 240) bits.shift()
  for (let i = 0; i < amount; i++) {
    const angle = random() * PI * 2
    const r = offset * random()
    const p = point.clone()
    if (pane) {
      p.x += r * cos(angle) * normal.z
      p.z -= r * cos(angle) * normal.x
      p.y += r * sin(angle)
    }
    const size = (0.21 + random() ** 2) * width
    const velocity = n.clone().multiplyScalar(0.45 + random() * 2.26)
    velocity.x += cos(angle) * 1.84
    velocity.z += sin(angle) * 1.84
    velocity.y += random() * 2.38 - 0.4
    const shelf = !pane && item.model !== 'medallion' && random() < 0.28
    if (shelf) velocity.multiplyScalar(0.35)
    bits.push({
      p,
      velocity,
      size,
      stretch: 0.48 + random(),
      color: tones[Math.floor(random() * tones.length)],
      spin: (random() - 0.5) * 41,
      rot: random() * PI,
      turn: angle,
      shelf,
      level: shelf ? max(ground, item.base) : ground,
      age: 0,
      end: 5.5 + random() * 3,
      bounce: 0,
    })
  }
  hit(pane ? 6260 : 2630, 0.26, 0.51)
  tone(pane ? 3760 : 1580, 0.19, 0.09, pane ? 2570 : 1270)
  hit(930, 0.1, 0.38)
}

function tumble(dt) {
  let ring = false
  for (let k = 0; k < chips.length; k++) {
    const pool = chips[k]
    if (!pool) continue
    const { bits, draw } = pool
    if (!bits.length) continue
    let m = 0
    for (const b of bits) {
      b.age += dt
      if (b.age > b.end) continue
      bits[m] = b
      const { velocity: v, p } = b
      if (b.bounce < 3) {
        p.addScaledVector(v, dt)
        v.y -= 9.81 * dt
        b.rot += b.spin * dt
        b.turn += b.spin * 0.68 * dt
        if (!b.shelf && p.y < b.level + 0.36) b.level = footing(p.x, p.z)
        if (p.y <= b.level + 0.009 && v.y < 0) {
          p.y = b.level + 0.009
          v.y *= -0.26
          v.x *= 0.43
          v.z *= 0.43
          b.spin *= 0.45
          if (!ring && b.bounce < 2 && v.y > 0.27 && random() < 0.25) {
            const hz = (k ? 3540 : 1590) * (0.83 + random() * 0.63)
            tone(hz, 0.061 + 0.056 * random(), 0.016, hz * 0.938)
            hit(hz, 0.055, 0.079)
            ring = true
          }
          b.bounce++
        }
      }
      const size = b.size * min(1, (b.end - b.age) * 1.41)
      dummy.position.copy(p)
      dummy.rotation.set(b.bounce < 3 ? b.rot : PI * 0.5, 0, b.turn)
      dummy.scale.set(size * b.stretch, size, size)
      dummy.updateMatrix()
      draw.setMatrixAt(m, dummy.matrix)
      draw.setColorAt(m, tint.setHex(b.color))
      m++
    }
    draw.count = bits.length = m
    draw.instanceMatrix.needsUpdate = true
    if (m) draw.instanceColor.needsUpdate = true
  }
}

export function breakFragile(result, velocity) {
  const item = result?.item
  if (!item || item.broken) return false
  item.broken = true
  for (const part of item.parts) hide(part, true)
  const remnant = item.kind === 'glass' ? splinter(item, result.point) : null
  burst(item, result.point, velocity)
  broken.push({ item, age: 0, remnant })
  return true
}
// Preserve any glass the player broke before entering a self-contained story.
let frozen = null
export function isolateFragile() {
  const preexisting = new Set(broken)
  frozen = preexisting
  return () => {
    for (let i = broken.length - 1; i >= 0; i--)
      if (!preexisting.has(broken[i])) restorePiece(i)
    frozen = null
    for (const pool of chips) if (pool) pool.draw.count = pool.bits.length = 0
  }
}
function restorePiece(i) {
  const e = broken[i]
  if (e.remnant) {
    e.remnant.removeFromParent()
    for (const part of e.remnant.children) part.geometry.dispose()
  }
  e.item.broken = false
  for (const part of e.item.parts) hide(part, false)
  broken.splice(i, 1)
}
export function updateFragile(dt) {
  tumble(dt)
  for (let i = broken.length - 1; i >= 0; i--) {
    const e = broken[i]
    if (frozen?.has(e)) continue
    e.age += dt
    if (e.age < 48 || camera.position.distanceToSquared(e.item.center) < 49)
      continue
    restorePiece(i)
  }
}
