// Effects live separately from the frozen cargo props. Each burst borrows
// the street atlas and each pail borrows its own original, labelled shell.
import { T, scene } from './engine.js'
import { collides } from './collision.js'
import { footing } from './terrain.js'

const { abs, min, max, sin, cos, exp, hypot, PI } = Math
const half = 0.1785,
  radius = 0.1197,
  count = 19
const up = new T.Vector3(0, 1, 0),
  n = new T.Vector3(),
  axis = new T.Vector3()
const end = new T.Vector3(),
  tangent = new T.Vector3()
const turn = new T.Quaternion(),
  frame = new T.Matrix4(),
  color = new T.Color()
const pools = [[], []]
let fragments, stamp

// Narrow splinters follow the grain. Leave the nail holes on the sound end
// and show the lighter, freshly torn wood on the broken end.
function timber(whole) {
  const edge = [0.08, 0.22, 0, 0.16, 0.07, 0.29, 0.11, 0.19]
  const g = new T.BoxGeometry(1, 1, 1, 1, whole ? 1 : edge.length - 1, 1)
  const { position: p, normal, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5
    if (!whole && p.getX(i) > 0) p.setX(i, 0.5 - edge[Math.round(7 * y)])
    // Cells of the atlas in streetCargo.js, including the 陶磁器 stamp.
    let u = 5 + (p.getX(i) + 0.5) * (whole ? 502 : 378)
    let v = (normal.getZ(i) < 0 ? 312 : 104) + 5 + (1 - y) * 94
    if (whole && normal.getZ(i) > 0) {
      u += 512
      v += 760
    }
    if (normal.getY(i)) v = 47 + uv.getY(i) * 19
    if (normal.getX(i)) {
      u = 4 + uv.getX(i) * 118
      v = 924 + (1 - y) * 96
    }
    uv.setXY(i, u / 1024, 1 - v / 1024)
  }
  g.computeVertexNormals()
  return g
}

function effect(source, can) {
  const root = new T.Group(),
    mat = source.material.clone()
  mat.transparent = true
  let chips
  if (!can) {
    mat.vertexColors = false
    chips = new T.InstancedMesh((fragments ??= timber(false)), mat, count)
    chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
    chips.frustumCulled = false
    root.add(chips)
  }
  const main = new T.Mesh(can ? source.geometry : (stamp ??= timber(true)), mat)
  root.add(main)
  for (const o of root.children) {
    o.castShadow = o.receiveShadow = true
    o.layers.set(1)
  }
  const parts = Array.from({ length: can ? 1 : count + 1 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    spin: new T.Vector3(),
    q: new T.Quaternion(),
    size: new T.Vector3(),
  }))
  return { root, mat, main, chips, parts, can, age: 0 }
}

function pose(f, b, i) {
  if (i) f.chips.setMatrixAt(i - 1, frame.compose(b.p, b.q, b.size))
  else {
    f.main.position.copy(b.p)
    if (f.can)
      f.main.position.addScaledVector(axis.copy(up).applyQuaternion(b.q), -half)
    else f.main.scale.copy(b.size)
    f.main.quaternion.copy(b.q)
  }
}

export function scatterCargo(b, vx = 0, vz = 0) {
  const source = b.g.children[0],
    can = b.can,
    pool = pools[Number(can)]
  let f = pool.find((e) => !e.root.parent)
  // Reuse a fixed maximum even when a fast truck sweeps several stacks.
  if (!f && pool.length === 6)
    f = pool.reduce((a, b) => (a.age > b.age ? a : b))
  if (!f) pool.push((f = effect(source, can)))
  f.age = 0
  f.mat.opacity = 1
  f.mat.depthWrite = true
  if (can) f.main.geometry = source.geometry
  for (const o of f.root.children) o.castShadow = true
  let seed = (b.x * 51731 + b.z * 317 + vx * 157 + vz * 2581) | 0
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const yaw = b.g.rotation.y + source.rotation.y
  const speed = min(hypot(vx, vz), 18),
    bearing = Math.atan2(vx, vz)
  const drive = 0.68 + 0.156 * speed
  f.life = (can ? 4.4 : 3.25) + rnd() * 0.48
  for (let i = 0; i < f.parts.length; i++) {
    const part = f.parts[i],
      { p, v, spin, size, q } = part
    part.rest = false
    part.hits = 0
    q.setFromAxisAngle(up, yaw)
    if (can) {
      p.set(b.x, b.g.position.y + half, b.z)
      v.set(drive * sin(bearing), 0.98 + speed * 0.046, drive * cos(bearing))
      const tip = bearing + (rnd() < 0.5 ? -1 : 1) * (0.54 + 0.51 * rnd())
      spin.set(cos(tip), 0, -sin(tip))
      part.rate = 5.6 + rnd() * 1.2 + 0.084 * speed
      part.tip = 0
      part.roll = (rnd() - 0.5) * 6
    } else {
      const chip = i > 9
      const side = ((i % 4) * PI) / 2
      if (!i) {
        p.set(0, 0.265, 0.242)
        size.set(0.502, 0.102, 0.02)
      } else {
        p.set(
          (rnd() - 0.5) * 0.25,
          0.085 + rnd() * 0.435,
          0.235,
        ).applyAxisAngle(up, side)
        size.set(
          ...(chip
            ? [0.09 + rnd() * 0.17, 0.011 + rnd() * 0.021, 0.009]
            : [0.24 + rnd() * 0.2, 0.049 + rnd() * 0.049, 0.021]),
        )
        f.chips.setColorAt(i - 1, color.setScalar(0.59 + rnd() * 0.41))
      }
      p.applyQuaternion(q).add(b.g.position)
      q.multiply(turn.setFromAxisAngle(up, side))
      const spread = (chip ? 2.35 : i ? 1.62 : 0.71) * (0.42 + rnd() * 0.65)
      const fan = yaw + side + rnd() - 0.5,
        push = drive * (0.47 + 0.51 * rnd())
      v.set(
        push * sin(bearing) + spread * sin(fan),
        0.48 + rnd() * (chip ? 2.87 : 1.59) + 0.036 * speed,
        push * cos(bearing) + spread * cos(fan),
      )
      spin.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize()
      part.rate = (chip ? 12 : 5) + rnd() * 8
    }
    pose(f, part, i)
  }
  if (!can)
    f.chips.instanceColor.needsUpdate =
      f.chips.instanceMatrix.needsUpdate = true
  scene.add(f.root)
}

function advance(b, can, dt) {
  const { p, v, spin, size, q } = b
  const r = can ? 0.119 : 0.035
  // Existing walls and the remaining crates can deflect a thrown piece.
  if (collides(p.x + v.x * dt, p.z, r, true, p.y)) v.x *= -0.36
  else p.x += v.x * dt
  if (collides(p.x, p.z + v.z * dt, r, true, p.y)) v.z *= -0.36
  else p.z += v.z * dt
  v.y -= 9.81 * dt
  p.y += v.y * dt
  const x = p.x,
    z = p.z
  // Sample both sides of ridges in the triangulated street surface.
  n.set(
    footing(x - r, z) - footing(x + r, z),
    2 * r,
    footing(x, z - r) - footing(x, z + r),
  ).normalize()
  let reach, flat
  if (can) {
    if (!b.hits) {
      const tilt = min(2.46 - b.tip, b.rate * dt)
      b.tip += tilt
      q.premultiply(turn.setFromAxisAngle(spin, tilt))
    } else {
      // Settle on the cylindrical side. Only travel across the cylinder's
      // axis produces a roll; motion along its axis is a sliding skid.
      axis.copy(up).applyQuaternion(q)
      tangent.copy(axis).addScaledVector(n, -axis.dot(n)).normalize()
      turn.setFromUnitVectors(axis, tangent).multiply(q)
      q.slerp(turn, 1 - exp(-13 * dt))
    }
    q.multiply(turn.setFromAxisAngle(up, b.roll * dt))
    const t = abs(axis.copy(up).applyQuaternion(q).dot(n))
    reach = half * t + radius * Math.sqrt(max(0, 1 - t * t))
    flat = t < 0.003
  } else {
    if (!b.hits) q.premultiply(turn.setFromAxisAngle(spin, b.rate * dt))
    else {
      axis.set(0, 0, 1).applyQuaternion(q)
      if (axis.dot(n) < 0) axis.negate()
      turn.setFromUnitVectors(axis, n).multiply(q)
      q.slerp(turn, 1 - exp(-15 * dt))
      q.premultiply(turn.setFromAxisAngle(n, b.rate * dt))
      b.rate *= exp(-7.5 * dt)
    }
    axis.copy(n).applyQuaternion(turn.copy(q).invert())
    reach =
      (abs(axis.x) * size.x + abs(axis.y) * size.y + abs(axis.z) * size.z) * 0.5
    flat = abs(axis.z) > 0.99999 && abs(b.rate) < 0.03
  }
  const center = footing(x, z)
  let y = center + 0.004 + reach / n.y
  // A long board or the rim of a pail may straddle a change of grade.
  // Compare both ends against the plane used to calculate the clearance.
  if (p.y < y + 0.09 && (can || size.x > 0.23)) {
    if (can) end.copy(axis).multiplyScalar(half)
    else end.set(size.x * 0.5, 0, 0).applyQuaternion(q)
    const rise = (n.x * end.x + n.z * end.z) / n.y
    y += max(
      0,
      footing(x + end.x, z + end.z) - center + rise,
      footing(x - end.x, z - end.z) - center - rise,
    )
  }
  if (p.y > y) return
  p.y = y
  const speed = v.dot(n)
  const bounce = speed < -0.53 ? -speed * (can ? 0.41 : 0.26) : 0
  v.addScaledVector(n, -speed)
  if (can) {
    axis.addScaledVector(n, -axis.dot(n)).normalize()
    v.addScaledVector(axis, v.dot(axis) * (exp(-4.2 * dt) - 1))
  }
  const friction = can ? 1.77 + 0.49 * v.lengthSq() : 5.32
  v.multiplyScalar(
    max(0, 1 - (friction * dt) / max(v.length(), 0.001)) * (bounce ? 0.8 : 1),
  )
  if (can) b.roll = v.dot(axis.cross(n)) / radius
  if (!b.hits) b.rate *= spin.y * 0.66
  b.rest = flat && b.hits > 8 && !bounce && v.lengthSq() < 0.0001
  b.hits++
  v.addScaledVector(n, bounce)
}

export function updateCargo(dt) {
  for (const pool of pools)
    for (const f of pool) {
      if (!f.root.parent) continue
      f.age += dt
      if (f.age >= f.life) {
        f.root.removeFromParent()
        continue
      }
      const fade = min(1, (f.life - f.age) / 0.88)
      f.mat.opacity = fade * fade * (3 - 2 * fade)
      f.mat.depthWrite = fade > 0.85
      if (fade < 0.7) for (const o of f.root.children) o.castShadow = false
      let moving = false
      for (let i = 0; i < f.parts.length; i++) {
        const part = f.parts[i]
        if (part.rest) continue
        advance(part, f.can, dt)
        pose(f, part, i)
        moving = true
      }
      if (moving && f.chips) f.chips.instanceMatrix.needsUpdate = true
    }
}
