// The rider is the walking actor. Solve in metres relative to the bicycle,
// then transform the joint rotations back to their individual parents.
import { T, ground } from './engine.js'
import { gripX, gripY, gripZ, headY, headZ } from './grannyFrame.js'
const { sin, cos, abs, PI, min, max, sqrt } = Math
const { smoothstep, lerp, clamp } = T.MathUtils
const vec = (...args) => new T.Vector3(...args)
const quat = () => new T.Quaternion()
const down = vec(0, -1, 0),
  up = vec(0, 1, 0),
  origin = quat()

function limb(top, joint, end, scale, pole) {
  const ray = vec(),
    bend = vec(),
    lower = vec()
  const q1 = quat(),
    q2 = quat(),
    q3 = quat(),
    inv = quat()
  return (start, target, base, tip, arm = false) => {
    // The same rider can return to this bicycle after the time slip.
    const a = -joint.position.y * scale,
      b = -end.position.y * scale
    ray.subVectors(target, start)
    const d = max(0.001, ray.length())
    ray.divideScalar(d)
    const reach = clamp((d * d + a * a - b * b) / (2 * d), -a, a)
    bend
      .copy(pole)
      .addScaledVector(ray, -ray.dot(pole))
      .normalize()
      .multiplyScalar(sqrt(max(0, a * a - reach * reach)))
      .addScaledVector(ray, reach)
    lower.subVectors(target, start).sub(bend).normalize()
    q1.setFromUnitVectors(down, bend.normalize())
    q2.setFromUnitVectors(down, lower)
    if (arm) {
      // Share pronation with the forearm. Twisting only at the wrist would
      // compress the short rows of skin next to the palm.
      bend.copy(down).applyQuaternion(tip)
      q3.setFromUnitVectors(bend, lower).multiply(tip)
      q2.slerp(q3, 0.56)
    }
    top.quaternion.copy(q1)
    if (base) top.quaternion.premultiply(inv.copy(base).invert())
    joint.quaternion.copy(inv.copy(q1).invert()).multiply(q2)
    end.quaternion.copy(inv.copy(q2).invert()).multiply(tip)
  }
}

// Reuse the photograph and all five fingers. Only curl the outer fingertips
// around the rubber. Leave the index and middle finger over the brake lever.
function grip(hand, s, scale) {
  const model = hand.children.find((o) => o.isMesh)
  const walking = model.geometry,
    holding = walking.clone()
  const pos = holding.attributes.position,
    unit = model.scale.y * scale
  for (let i = 0; i < pos.count; i++) {
    const d = -pos.getY(i) * unit
    if (d < 0.073) continue
    const x = s * pos.getX(i) * unit,
      z = pos.getZ(i) * unit
    const edge = smoothstep(z, -0.009, 0.01)
    const u = clamp((d - 0.073) / 0.068, 0, 1.07)
    const a = u * lerp(1.36, 2.68, edge)
    const k = smoothstep(d, 0.073, 0.099)
    const radius = lerp(0.052, 0.026, edge)
    const w = radius + x + 0.033 * u * u
    pos.setXYZ(
      i,
      (s * lerp(x, w * cos(a) - radius, k)) / unit,
      -lerp(d, 0.073 + w * sin(a), k) / unit,
      z / unit,
    )
  }
  holding.computeVertexNormals()
  return (active) => (model.geometry = active ? holding : walking)
}

// The loose panel leaves the belt and settles over the two upper legs.
// Work in each thigh's frame so a bent knee can lift just its own half.
function lap({ apron, trunk, legs, knot }) {
  const geo = apron.geometry,
    p = geo.attributes.position
  const rest = p.array.slice(0, p.count * 1.5)
  const inv = quat(),
    pos = vec(),
    v = vec(),
    w = vec()
  const cloth = legs.map((leg) => ({
    leg,
    normal: vec(),
    axis: vec(),
    offset: vec(),
    inverse: quat(),
  }))
  return (time, drive, high) => {
    inv.copy(trunk.quaternion).invert()
    for (const { leg, axis, normal, offset, inverse } of cloth) {
      axis.copy(down).applyQuaternion(leg.quaternion)
      normal.set(0, 0, -1).applyQuaternion(leg.quaternion)
      inverse.copy(leg.quaternion).invert()
      offset.subVectors(leg.position, trunk.position)
    }
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i],
        y = rest[i + 1],
        z = rest[i + 2]
      const k = smoothstep(-y, -7, 39)
      if (i < 51) continue
      const t = smoothstep(x, -39 - 13 * high, 39 + 13 * high),
        edge = smoothstep(abs(x), 64, 98)
      const d = -y - 38
      const ripple =
        2.2 * sin(x * 0.143 + d * 0.013 + time * 1.3) +
        sin(d * 0.132 + 0.31 * x - time * 4) * drive
      const depth = 55 + 3 * sin(d * 0.034) - edge * 33 + ripple
      pos.set(0, 0, 0)
      for (let j = 0; j < 2; j++) {
        const { axis, normal, offset } = cloth[j]
        v.copy(offset).addScaledVector(axis, d).addScaledVector(normal, depth)
        v.x += x - offset.x
        pos.addScaledVector(v, j === 0 ? 1 - t : t)
      }
      pos.y -= smoothstep(d, 93, 129) * (7 + edge * 7)
      pos.applyQuaternion(inv)
      pos
        .set(lerp(x, pos.x, k), lerp(y, pos.y, k), lerp(z, pos.z, k))
        .applyQuaternion(trunk.quaternion)
      for (const { inverse, offset, normal } of cloth) {
        w.subVectors(pos, offset).applyQuaternion(inverse)
        if (abs(w.x) > 55 || w.y > 46 || w.y < -193) continue
        const radius =
          (55 -
            0.089 * clamp(-w.y, 0, 135) +
            16 * high * smoothstep(-w.y, 119, 145)) *
          sqrt(max(0, 1 - (w.x / 55) ** 2))
        const lift =
          max(0, w.z + radius) *
          (1 - smoothstep(w.y, 24, 46)) *
          smoothstep(w.y, -193, -153)
        pos.addScaledVector(normal, lift)
      }
      pos.applyQuaternion(inv)
      p.setXYZ(i / 3, pos.x, pos.y, pos.z)
    }
    geo.computeVertexNormals()
    for (const a of [p, geo.attributes.normal]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, rest.length)
      a.needsUpdate = true
    }
    knot.rotation.set(
      -trunk.rotation.x * 0.81,
      -trunk.rotation.y * 0.29,
      0.027 * drive * sin(time * 3.8),
    )
  }
}

// The tops of the walking trouser legs end inside the blouse. On a saddle
// both thighs rotate forward, exposing those openings to the chase camera.
// Bridge them with the same indigo cloth beneath the knotted apron.
function trouserSeat(parent, leg) {
  const geo = new T.SphereGeometry(1, 20, 12)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    uv.setXY(i, (605 + x * 15) / 740, 1 - (403 - y * 31) / 676)
    position.setXYZ(
      i,
      0.17 * x,
      0.089 * y + 0.008,
      (0.104 - 0.012 * Math.exp(-x * x * 64)) * z + 0.013,
    )
  }
  geo.computeVertexNormals()
  const cloth = new T.Mesh(geo, leg.children.find((o) => o.isMesh).material)
  cloth.castShadow = cloth.receiveShadow = true
  cloth.visible = false
  parent.add(cloth)
  return cloth
}
export function grannySeat(hero, g, parts) {
  const { pivot, trunk, head, legs, knees, feet, arms, elbows, hands } = hero
  const scale = pivot.scale.y
  const drape = lap(hero)
  const breeches = trouserSeat(g, legs[0])
  const leg = [],
    arm = [],
    gloves = [],
    rest = [],
    palm = [],
    kneeward = [],
    elbowward = []
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1
    kneeward.push(vec())
    leg.push(limb(legs[i], knees[i], feet[i], scale, kneeward[i]))
    elbowward.push(vec())
    arm.push(limb(arms[i], elbows[i], hands[i], scale, elbowward[i]))
    gloves.push(grip(hands[i], s, scale))
    palm.push(
      quat().setFromRotationMatrix(
        new T.Matrix4().makeBasis(vec(0, s, 0), vec(0, 0, 1), vec(s, 0, 0)),
      ),
    )
    rest.push(new T.Euler(-0.11, 0.09 * s, 0.18 * s, 'YZX'))
  }
  const shadows = hero.g.children.filter((o) => o !== pivot)
  const root = vec(),
    target = vec(),
    flat = vec(),
    hip = vec(),
    pedal = vec(),
    stance = vec()
  const hold = quat(),
    q = quat(),
    inv = quat(),
    level = quat(),
    bike = quat()
  const axle = vec(0, headY, headZ)
  const shoe = vec(0, 0.0116 + 19 * scale, 0.065)
  const xAxis = vec(1, 0, 0),
    normal = vec()
  let cy, sy
  function elevation(x, z) {
    return (
      ground(g.position.x + x * cy + z * sy, g.position.z + z * cy - x * sy) -
      g.position.y
    )
  }
  function release() {
    breeches.visible = false
    for (const o of shadows) o.visible = true
    for (const restore of gloves) restore(false)
    pivot.quaternion.identity()
    for (const h of hands) h.quaternion.identity()
    hero.motion.reset(false)
    hero.motion.update(0.016, 0, null, false)
  }
  function pose(state, mount, side, landing) {
    const { phase, clock, drive, standing, stop, brake, steer, back, roll } =
      state
    const sway = drive * sin(phase),
      swing = sin(mount * PI)
    const planted = 1 - smoothstep(mount, 0.04, 0.92)
    const seated = 1 - stop
    cy = cos(g.rotation.y)
    sy = sin(g.rotation.y)
    const px = (landing?.x ?? g.position.x) - g.position.x
    const pz = (landing?.z ?? g.position.z) - g.position.z
    const lx = px * cy - pz * sy,
      lz = pz * cy + px * sy
    const p = hero.g.position
    for (const o of shadows) o.visible = false
    p.set(
      g.position.x + px * planted,
      g.position.y + (planted ? elevation(lx, lz) * planted : 0),
      g.position.z + pz * planted,
    )
    hero.g.rotation.set(0, g.rotation.y, 0)
    const frame = pivot.quaternion
    frame.slerpQuaternions(
      origin,
      parts.body.quaternion,
      smoothstep(mount, 0.141, 0.543),
    )
    inv.copy(frame).invert()
    bike.copy(inv).multiply(parts.body.quaternion)
    const crouch = smoothstep(mount, 0.07, 0.47)
    const high =
      smoothstep(mount, 0.352, 0.546) * (1 - smoothstep(mount, 0.749, 0.935))

    hip.set(
      lerp(lx, 0, smoothstep(mount, 0.092, 0.897)) +
        0.008 * sway +
        0.016 * standing * sway,
      0.798 +
        0.0026 * drive * cos(phase * 2) +
        0.041 * standing -
        0.143 * stop -
        0.019 * swing +
        0.042 * (1 - crouch) +
        0.033 * high,
      lerp(lz, 0.197 - 0.156 * stop, smoothstep(mount, 0.031, 0.465)) -
        0.021 * swing -
        0.049 * standing +
        0.085 * high * (1 - smoothstep(mount, 0.564, 0.7)),
    )
    // When a shoe is on a cross-slope the supporting leg, rather than the
    // saddle, sets the height of the pelvis.
    if (stop > 0) hip.y += (elevation(hip.x, hip.z) + 0.01) * stop * (1 - high)
    stance.set(lx * planted, p.y - g.position.y, lz * planted)
    breeches.visible = !hero.young
    breeches.position.copy(hip).applyQuaternion(frame)
    breeches.quaternion.copy(frame)
    pivot.position.copy(hip)
    pivot.position.y -= legs[0].position.y * scale
    pivot.position.applyQuaternion(frame).sub(stance)
    const breathing = 0.009 * sin(1.79 * clock)
    const bow =
      (hero.young ? -0.091 : -0.142) -
      0.174 * seated -
      0.034 * drive -
      0.101 * standing -
      0.093 * swing +
      0.036 * brake +
      breathing
    trunk.rotation.set(
      bow,
      0.73 * steer + 0.033 * sway + side * 0.29 * swing,
      0.025 * sway - 0.1 * steer + side * 0.155 * swing,
      'YXZ',
    )
    head.rotation.set(
      -bow * 0.77 - 0.139 - 0.34 * swing + 0.009 * sin(1.31 * clock),
      0.27 * steer + 0.033 * sin(0.75 * clock) + side * 0.25 * swing,
      -0.43 * trunk.rotation.z,
      'YXZ',
    )
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1,
        pedalPart = parts.pedals[i]
      const outer = s === side
      const step = outer
        ? smoothstep(mount, 0.219, 0.561)
        : smoothstep(mount, 0.478, 0.79)
      const adjust = outer ? 0 : smoothstep(mount, 0.041, 0.302)
      const cross = outer ? 0 : high
      const lift = outer ? sin(step * PI) : cross
      // Backing up, keep the loaded sole travelling opposite the frame.
      // Three short shuffles per revolution also meet across the wrap.
      const stride = back * max(0, -s * sin(roll * 3))
      // At rest both soles find the road. To mount, weight the near foot
      // first, then lead the other shoe through the low gap under the bars.
      const x0 = lerp(lx + 0.095 * s, side * 0.264, adjust)
      const x = lerp(x0, s * 0.274, step)
      const z =
        lerp(lerp(lz - 0.012 * s, 0.012, adjust), 0.066, step) -
        0.061 * cross +
        0.117 * back * s * cos(roll * 3)
      const put = smoothstep(stop, outer ? 0.03 : 0.175, outer ? 0.824 : 0.967)
      const floor = put > 0 ? elevation(x, z) : 0
      flat
        .set(
          x,
          floor +
            19 * scale +
            0.002 +
            stride * 0.045 +
            lift * (outer ? 0.065 : 0.507) +
            0.048 * sin(adjust * PI),
          z,
        )
        .applyQuaternion(inv)
      // While passing the frame, follow its incline instead of trying to
      // keep the shoe vertical in world space on a steep road.
      const across = smoothstep(cross, 0.49, 0.96)
      if (across > 0) flat.lerp(target.set(x, 0.03 + cross * 0.507, z), across)
      q.setFromAxisAngle(
        up,
        -s * (0.068 + 0.073 * step + 1.081 * smoothstep(cross, 0.76, 1)),
      )
      // Let each planted sole follow the ground from heel to toe and
      // across the ball of the foot, including on a cambered lane.
      if (put > 0 && across < 1) {
        const dx = (floor - elevation(x + s * 0.085, z)) / (s * 0.085)
        const dz = (elevation(x, z - 0.115) - floor) / 0.115
        normal
          .set(clamp(dx, -0.27, 0.27), 1, clamp(dz, -0.33, 0.33))
          .normalize()
        q.premultiply(hold.setFromUnitVectors(up, normal).slerp(origin, across))
      }
      q.premultiply(hold.slerpQuaternions(inv, origin, across))
      hold.setFromAxisAngle(xAxis, 0.21 * lift)
      q.multiply(hold)
      pedal
        .copy(shoe)
        .applyQuaternion(pedalPart.quaternion)
        .add(pedalPart.position)
      target.copy(pedal).lerp(flat, put)
      target.x += s * 0.11 * sin(PI * put)
      target.y += 0.087 * sin(PI * put)
      level.slerpQuaternions(pedalPart.quaternion, q, put)
      root.copy(legs[i].position).multiplyScalar(scale).add(hip)
      root.y -= legs[0].position.y * scale
      kneeward[i].set(
        s * (0.152 + 0.73 * cross * smoothstep(x * s, -0.16, 0.08)),
        0.045 + 0.87 * cross,
        -1,
      )
      leg[i](root, target, null, level)
      parts.soles[i].copy(target).applyQuaternion(frame)
      const reach = smoothstep(
        mount,
        outer ? 0.101 : 0.238,
        outer ? 0.488 : 0.569,
      )
      // Aim the wrist, not the tips of the fingers, at a point behind the
      // grip. Turning the bars rotates this entire target about the headset.
      const a = 0.062 + 0.154 * brake
      const axis = parts.steeringJoint.quaternion
      target
        .set(
          s * gripX,
          gripY + 0.033 * cos(a) + 0.073 * sin(a),
          gripZ + 0.073 * cos(a) - 0.033 * sin(a),
        )
        .sub(axle)
        .applyQuaternion(axis)
        .add(axle)
        .applyQuaternion(bike)
      q.setFromAxisAngle(xAxis, -a)
        .multiply(palm[i])
        .premultiply(axis)
        .premultiply(bike)
      root
        .copy(arms[i].position)
        .applyQuaternion(trunk.quaternion)
        .add(trunk.position)
        .multiplyScalar(scale)
        .add(hip)
      root.y -= legs[0].position.y * scale
      if (reach < 1) {
        hold.setFromEuler(rest[i]).premultiply(trunk.quaternion)
        flat
          .set(0, elbows[i].position.y * scale, 0)
          .applyQuaternion(hold)
          .add(root)
        level.setFromAxisAngle(xAxis, 0.52)
        hold.multiply(level)
        pedal.set(0, hands[i].position.y * scale, 0).applyQuaternion(hold)
        target.lerp(flat.add(pedal), 1 - reach)
        target.y += 0.113 * sin(PI * reach)
        target.z -= 0.216 * sin(PI * reach)
        q.slerp(hold, 1 - reach)
      }
      const raised = 1 - smoothstep(mount, 0.43, 0.69)
      elbowward[i].set(s * (0.326 + 1.27 * raised), -0.83, 1.21 - 0.99 * raised)
      arm[i](root, target, trunk.quaternion, q, true)
      gloves[i](reach > 0.776)
    }
    if (hero.young) hero.school.drape(smoothstep(mount, 0.18, 0.72))
    else drape(clock, drive, high)
  }
  return { pose, release }
}
