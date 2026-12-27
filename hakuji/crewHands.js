import { Vector3, Quaternion, Matrix4, MathUtils } from 'three'
const { abs, sin, cos, sqrt, atan2, PI, min, max, hypot } = Math
const { clamp, smoothstep, lerp } = MathUtils
const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1)
const poses = new WeakMap()

// Keep the photographed skin, nails and the seam with the flexible forearm.
// Each actor's base mesh is shared. Only generate a new finger pose once per
// prop. Distances in the pattern are converted using this actor's wrist scale.
function hold(mesh, side, kind, radius, unit) {
  const original = mesh.geometry
  let cache = poses.get(original)
  if (!cache) poses.set(original, (cache = new Map()))
  const code = kind + radius
  if (cache.has(code)) return cache.get(code)
  const { digits, thumb } = original.userData.grip
  const geo = original.clone()
  const p = geo.attributes.position
  const grip = kind === 'grip' || kind === 'bar'
  const point = kind === 'point'
  const r = radius / unit
  const axis = 14.6,
    depth = 5.3 + r
  const mark = new Vector3(-side * 5.45, -13, 0)
  if (grip) mark.set(-side * depth, -axis, 0)
  const center = new Vector3(),
    next = new Vector3(),
    v = new Vector3()
  function ring(d, j, count, fn) {
    const a = d.first + j * d.stride
    for (let k = 0; k < d.stride; k++) {
      fn(a + k)
      fn(a + count * d.stride + k)
    }
  }
  // u measures along the hand and w into the palm. Move the knuckles
  // around the handle while retaining the oval section of each phalanx.
  for (const [index, d] of digits.entries()) {
    const n = d.joints.length
    let start, span
    for (let j = 0; j < n; j++) {
      center.set(0, 0, 0)
      ring(d, j, n, (k) => center.add(v.fromBufferAttribute(p, k)))
      center.multiplyScalar(0.5 / d.stride)
      if (!j) {
        start = center.clone()
        span = d.length
      }
      const f = d.fractions[j]
      const joint = d.joints[j]
      let bend = 0
      if (grip) {
        const startAngle = atan2(-start.y - axis, depth + side * start.x)
        const clearance = r + 2.32 - 0.12 * max(0, index - 1)
        const sweep = min(3.42, (span - 1.85) / clearance)
        const a = startAngle + f * sweep
        const dist = lerp(
          hypot(start.y + axis, depth + side * start.x),
          clearance,
          smoothstep(f, 0, 0.43),
        )
        next.set(
          -side * (depth - dist * cos(a)),
          -axis - dist * sin(a),
          start.z * (1.0 + f * 0.031),
        )
        bend = a + 0.36 * (1 - smoothstep(f, 0.12, 0.5))
      } else {
        const curl = point
          ? index === 0
            ? 0.018
            : 1.79 + index * 0.038
          : kind === 'ear'
            ? 0.12
            : 0.2 + 0.018 * index
        const advance = (fn) =>
          span *
          (min(f, 0.4) * fn(0.245 * curl) +
            clamp(f - 0.4, 0, 0.32) * fn(0.832 * curl) +
            max(f - 0.72, 0) * fn(1.35 * curl))
        next.set(
          start.x - side * advance(sin),
          start.y - advance(cos),
          start.z * (1 + 0.18 * f),
        )
        bend = [0, 0.245, 0.832, 1.35][joint] * curl
        if (point && index === 0 && j === n - 1) mark.copy(next)
      }
      const old = [0.245, 0.245, 0.832, 1.35][joint] * d.curl
      ring(d, j, n, (k) => {
        v.fromBufferAttribute(p, k).sub(center)
        v.applyAxisAngle(Z, -side * (bend - old)).add(next)
        p.setXYZ(k, v.x, v.y, v.z)
      })
    }
  }
  // Oppose the thumb on the near side of the shaft, alongside the index.
  for (let j = 0; j < thumb.rows; j++) {
    const f = j / (thumb.rows - 1)
    const roll = smoothstep(f, 0.08, 0.9)
    ring(thumb, j, thumb.rows, (k) => {
      v.fromBufferAttribute(p, k)
      if (grip) {
        const a = lerp(-0.61, -2.23, roll)
        v.y = lerp(
          v.y,
          -axis - (r + 2.36) * sin(a) + (v.y + thumb.path[j]) * 0.58,
          smoothstep(f, 0.03, 0.48),
        )
        v.x -=
          side *
          (depth - (r + 2.34) * cos(a) - 5.41) *
          smoothstep(f, 0.16, 0.97)
        v.z += 2.7 * roll
      } else {
        v.x += side * 2.34 * roll
        v.z -= 2.58 * roll
        v.y += 2.61 * roll
      }
      p.setXYZ(k, v.x, v.y, v.z)
    })
  }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    if (grip) {
      const u = -v.y - axis,
        w = -side * v.x - depth
      const length = hypot(u, w)
      if (length < r + 0.35) {
        v.y = -axis - (u * (r + 0.35)) / length
        v.x = -side * (depth + (w * (r + 0.35)) / length)
      }
    } else if (!point && -side * v.x > 5.45) v.x = -side * 5.45
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  const n = geo.attributes.normal
  for (let i = 0; i < p.count; i++)
    if (-p.getY(i) < 1.31) {
      v.fromBufferAttribute(original.attributes.normal, i)
      n.setXYZ(i, v.x, v.y, v.z)
    }
  const result = { geo, mark }
  cache.set(code, result)
  return result
}

export function armSolver(parts, root, scale) {
  const { arms, elbows, hands, trunk } = parts
  const bind = hands.map((h) => {
    const mesh = h.children.find((o) => o.isMesh)
    return { mesh, rest: mesh.geometry }
  })
  const goal = new Vector3(),
    axis = new Vector3(),
    pole = new Vector3()
  const hinge = new Vector3(),
    lower = new Vector3(),
    across = new Vector3()
  const q = new Quaternion(),
    wrist = new Quaternion(),
    world = new Quaternion()
  const basis = new Matrix4(),
    offset = new Vector3(),
    turn = new Quaternion()
  const foreQ = new Quaternion(),
    rollQ = new Quaternion()
  function relax(i) {
    const b = bind[i]
    b.mesh.geometry = b.rest
    hands[i].quaternion.identity()
  }
  function reach(
    side,
    x,
    y,
    z,
    amount = 1,
    kind = 'relax',
    radius = 0.019,
    rotation,
  ) {
    if (amount <= 0) return
    const i = side === 'right' ? 1 : 0,
      s = i ? 1 : -1
    const upper = arms[i],
      fore = elbows[i],
      hand = hands[i]
    const { mesh, rest } = bind[i]
    const palm = hand.children.find((o) => o.name === 'contact')
    mesh.geometry = rest
    const unit = mesh.scale.y * scale
    if (kind === 'relax') {
      palm.position.set(-s * 4.8, -15.6, -1.1).multiplyScalar(mesh.scale.y)
    } else {
      const { geo, mark } = hold(mesh, s, kind, radius, unit)
      // Open the palm before contact, then close it on the handle.
      const weight = smoothstep(
        amount,
        0.07,
        kind === 'grip' || kind === 'bar' ? 0.97 : 0.81,
      )
      if (weight >= 1) mesh.geometry = geo
      else if (weight > 0) {
        const intermediate = (mesh.graspTransition ??= rest.clone())
        for (const key of ['position', 'normal']) {
          const a = rest.attributes[key].array,
            b = geo.attributes[key].array
          const out = intermediate.attributes[key]
          for (let j = 0; j < a.length; j++)
            out.array[j] = lerp(a[j], b[j], weight)
          out.needsUpdate = true
        }
        mesh.geometry = intermediate
      }
      palm.position.copy(mark).multiplyScalar(mesh.scale.y)
    }
    // Orient the palm independently of the elbow. Fingers point along -Y,
    // the thumb is on the -Z edge, and the dorsum faces s*X.
    if (kind === 'ear') wrist.setFromAxisAngle(Z, PI)
    else {
      wrist.setFromAxisAngle(X, -PI / 2)
      wrist.multiply(
        turn.setFromAxisAngle(
          Y,
          kind === 'grip' || kind === 'relax' ? PI : (-s * PI) / 2,
        ),
      )
    }
    if (rotation) wrist.premultiply(rotation)
    // Work in the rotating ribcage frame, even when seated or leaning.
    root.localToWorld(goal.set(x, y, z))
    trunk.worldToLocal(goal).sub(upper.position)
    world.copy(parts.pivot.quaternion).multiply(trunk.quaternion).invert()
    wrist.premultiply(world)
    offset.copy(palm.position).applyQuaternion(wrist)
    goal.sub(offset)
    const a = -fore.position.y,
      b = -hand.position.y
    const d = clamp(
      goal.length(),
      Math.hypot(a - b, 0.47 * Math.sqrt(a * b)),
      a + b - 0.12,
    )
    axis.copy(goal).normalize()
    const u = (d * d + a * a - b * b) / (2 * d)
    // Aim elbow down and away from the ribs. As the hand rises next to
    // the ear, swing the elbow forward, avoiding the overhead pole flip.
    const raised = smoothstep(axis.y, -0.36, 0.5)
    pole.set(s * (0.49 + 0.18 * raised), -1, 0.25 - 0.94 * raised)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    hinge
      .copy(axis)
      .multiplyScalar(u)
      .addScaledVector(pole, sqrt(max(0, a * a - u * u)))
    lower.copy(axis).multiplyScalar(d).sub(hinge).normalize()
    hinge.normalize()
    // Only flex around the hinge. Pronation is spread along the forearm,
    // so the wrist itself need not turn over to make a palm-down contact.
    across.crossVectors(hinge, lower).normalize()
    axis.crossVectors(across, hinge.negate())
    q.setFromRotationMatrix(basis.makeBasis(across, hinge, axis))
    const flex = Math.acos(clamp(-hinge.dot(lower), -1, 1))
    foreQ.setFromAxisAngle(X, flex)
    world.copy(q).multiply(foreQ).invert()
    wrist.premultiply(world)
    const twist = 2 * atan2(wrist.y * Math.sign(wrist.w || 1), abs(wrist.w))
    rollQ.setFromAxisAngle(Y, twist)
    foreQ.multiply(rollQ)
    wrist.premultiply(rollQ.invert())
    upper.quaternion.slerp(q, amount)
    fore.quaternion.slerp(foreQ, amount)
    hand.quaternion.slerp(wrist, amount)
  }
  return { relax, reach }
}
