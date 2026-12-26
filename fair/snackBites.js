import { T, group } from '../engine.js'
import { openMouth } from '../heads.js'

const { Vector3: V, Quaternion: Q } = T
const { smoothstep: ease, clamp, lerp } = T.MathUtils
const down = new V(0, -1, 0)
const up = new V(0, 1, 0)
const grip = new V(-0.0325, -0.0979, -0.03594)
const shaft = new V(-0.7043, -0.3857, 0.596).normalize()
const side = new V(0, 0, -1).cross(shaft).normalize()
const basis = new Q().setFromRotationMatrix(
  new T.Matrix4().makeBasis(side, new V().crossVectors(shaft, side), shaft),
)

// Make a morph on Haru's right hand only, leaving the wrist ring, the
// palm, the photographed UVs and the character's default hand intact.
function pinch(mesh, geo) {
  const { digits, thumb } = geo.userData.grip
  const { position, normal } = geo.attributes
  const target = geo.clone(),
    p = position.clone(),
    n = normal.clone()
  const pt = new V(),
    v = new V(),
    center = new V(),
    prev = new V(),
    next = new V(),
    q = new Q()
  const z = new V(0, 0, 1)
  function bend(k) {
    pt.fromBufferAttribute(position, k).sub(center).applyQuaternion(q).add(next)
    p.setXYZ(k, pt.x, pt.y, pt.z)
    v.fromBufferAttribute(normal, k).applyQuaternion(q)
    n.setXYZ(k, v.x, v.y, v.z)
  }
  function midpoint(first, second, stride) {
    center.set(0, 0, 0)
    for (let k = 0; k < stride; k++)
      center
        .add(pt.fromBufferAttribute(position, first + k))
        .add(pt.fromBufferAttribute(position, second + k))
    center.multiplyScalar(0.5 / stride)
  }
  for (const [i, { first, stride, joints }] of digits.entries()) {
    const extra =
      i === 0
        ? [0, -0.224, -0.606, -0.935]
        : [0, -0.23 - 0.078 * i, -0.567 - 0.074 * i, -0.76 - 0.083 * i]
    for (let j = 0; j < joints.length; j++) {
      const at = first + j * stride
      const second = at + joints.length * stride
      midpoint(at, second, stride)
      q.setFromAxisAngle(z, extra[joints[j]])
      if (j === 0) next.copy(center)
      else next.add(v.subVectors(center, prev).applyQuaternion(q))
      for (let k = 0; k < stride; k++) {
        bend(at + k)
        bend(second + k)
      }
      prev.copy(center)
    }
  }
  const base = thumb.first + 2 * thumb.stride
  const half = thumb.rows * thumb.stride
  midpoint(base, base + half, thumb.stride)
  next.copy(center)
  const axis = new V(-0.132, 0.011, -0.24)
  const angle = axis.length()
  axis.normalize()
  for (let j = 3; j < thumb.rows; j++) {
    q.setFromAxisAngle(axis, angle * Math.min(1, (j - 2) / 3))
    for (let k = 0; k < thumb.stride; k++) {
      const at = thumb.first + j * thumb.stride + k
      bend(at)
      bend(at + half)
    }
  }
  // Switch to one extra morph for the duration of the gesture. The
  // off-duty model, including the seated driver, keeps the old mesh.
  target.morphAttributes.position = [p]
  target.morphAttributes.normal = [n]
  return (weight) => {
    if (weight > 0) {
      if (mesh.geometry !== target) {
        mesh.geometry = target
        mesh.updateMorphTargets()
      }
      mesh.morphTargetInfluences[0] = weight
    } else if (mesh.geometry === target) {
      mesh.geometry = geo
      mesh.morphTargetInfluences = undefined
      mesh.morphTargetDictionary = undefined
    }
  }
}

function utensil(hand, units, ice, morsel, material) {
  const root = group(hand)
  root.visible = false
  root.name = ice ? 'snack-spoon' : 'snack-pick'
  root.quaternion.copy(basis)
  root.scale.setScalar(units)
  const handle = ice
    ? new T.CylinderGeometry(0.0023, 0.003, 0.124, 9)
        .scale(1.45, 1, 0.71)
        .rotateX(Math.PI / 2)
        .translate(0, 0, -0.08)
    : new T.CylinderGeometry(0.00054, 0.00146, 0.126, 8)
        .rotateX(Math.PI / 2)
        .translate(0, 0, -0.061)
  function add(geo) {
    const m = new T.Mesh(geo.rotateZ(0.62), material)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
  add(handle)
  if (ice) {
    material.side = T.DoubleSide
    add(
      new T.SphereGeometry(1, 16, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
        .scale(0.012, 0.005, 0.018)
        .translate(0, 0, -0.004),
    )
    morsel.rotation.z = 0.62
    morsel.position.z = -0.0018
  }
  morsel.castShadow = morsel.receiveShadow = true
  root.add(morsel)
  return { root, morsel, material }
}

export function bites(hero) {
  const arm = hero.arms[1],
    elbow = hero.elbows[1],
    hand = hero.hands[1],
    head = hero.head
  const units = 1 / hero.pivot.scale.y,
    upper = elbow.position.length(),
    lower = hand.position.length()
  const goal = new V(),
    lip = new V(),
    hover = new V(),
    pick = new V(),
    base = new V(),
    reach = new V(),
    bend = new V(),
    fore = new V()
  const sidePose = new Q().setFromEuler(
      new T.Euler(0.323, -1.886, -0.72, 'YXZ'),
    ),
    aside = new V(66, 162, -140)
  const roll = new Q(),
    dish = new Q(),
    wrist = new Q(),
    a = new Q(),
    b = new Q(),
    q = new Q(),
    turn = new T.Euler()
  const pos = hero.g.position,
    last = pos.clone()
  const left = [hero.hands[0], hero.elbows[0], hero.arms[0]]
  // Save the bare hand before jogging or a handle lends it a pose.
  const mesh = hand.children.find((o) => o.isMesh)
  const rest = mesh.geometry
  const scale = mesh.scale.clone()
  let curl,
    tool,
    still = 0,
    cycle = -1,
    active = false,
    committed = false,
    phase = 0,
    weight = 0,
    ice,
    index = 0,
    previous
  function reset(replace = false) {
    previous =
      replace && weight > 0.7
        ? [arm, elbow, hand, head].map((o) => o.quaternion.clone())
        : null
    if (tool) tool.root.visible = false
    curl?.(0)
    tool = null
    last.copy(pos)
    cycle = -1
    active = committed = false
    weight = still = 0
  }
  function equip(isIce, morsel, material) {
    curl ??= pinch(mesh, rest)
    return utensil(hand, units, isIce, morsel, material)
  }
  function plan(food, dt, rise, left, portion) {
    tool = food.tool
    ice = food.ice
    tool.root.position
      .copy(grip)
      .multiply(mesh.scale)
      .divide(scale)
      .addScaledVector(shaft, ice ? 0.096 : 0.097)
      .multiplyScalar(units)
    const speed =
      Math.hypot(pos.x - last.x, pos.z - last.z) / Math.max(dt, 0.0001)
    last.copy(pos)
    const count = ice ? 4 : 6
    index = Math.min(count - 1, Math.floor(portion * count))
    phase = portion * count - index
    if (cycle !== index) {
      cycle = index
      committed = active =
        speed < 0.38 &&
        phase < 0.11 &&
        ((index === 0 && rise < 0.38) || still > 0.49)
    }
    if (speed > 0.51) active = false
    const preparing = speed < 0.38 && phase > 0.706 && index < count - 1
    // The next mouthful begins with a raised hand. Never start a new
    // bite halfway from the tray to the mouth after she stops running.
    still = clamp(still + dt * (active || preparing ? 1.86 : -1.52), 0, 1)
    weight = ease(still, 0, 1) * ease(left, 0.31, 1.19)
    curl(ease(weight, 0.06, 0.72))
    tool.root.visible = weight > 0.69
    tool.material.opacity = ease(weight, 0.69, 0.93)
    // The ball leaves the tray at pickup. Avoid discontinuities if she
    // starts walking or gets interrupted halfway through carrying a bite.
    if (!active || weight < 0.98 || ice) return portion
    return (index + (phase >= 0.2 ? 1 : 0)) / count
  }

  // Position the tool by its tip. Subtract the actual hand-to-tip
  // offset to solve a two-link arm without stretching either segment.
  function solve(pole) {
    wrist.copy(roll).multiply(q.copy(basis).invert())
    reach
      .copy(tool.root.position)
      .applyQuaternion(wrist)
      .negate()
      .add(goal)
      .sub(arm.position)
    const d = clamp(reach.length(), upper - lower + 0.2, upper + lower - 0.2)
    reach.normalize()
    const along = (d * d + upper * upper - lower * lower) / (2 * d)
    bend.set(pole, -0.95, 0.08)
    bend.addScaledVector(reach, -bend.dot(reach)).normalize()
    bend
      .multiplyScalar(Math.sqrt(Math.max(0, upper * upper - along * along)))
      .addScaledVector(reach, along)
    fore.copy(reach).multiplyScalar(d).sub(bend)
    a.setFromUnitVectors(down, bend.normalize())
    fore.normalize().applyQuaternion(q.copy(a).invert())
    b.setFromUnitVectors(down, fore)
    wrist.premultiply(q.copy(a).multiply(b).invert())
    if (wrist.w < 0) wrist.set(-wrist.x, -wrist.y, -wrist.z, -wrist.w)
    // Distribute rotation around the forearm instead of twisting the wrist.
    const twist = clamp(1.49 * Math.atan2(wrist.y, wrist.w), -1.15, 1.15)
    b.multiply(q.setFromAxisAngle(up, twist))
    wrist.premultiply(q.invert())
    arm.quaternion.slerp(a, weight)
    elbow.quaternion.slerp(b, weight)
    hand.quaternion.slerp(wrist, weight)
  }

  function perform(food) {
    if (!weight) return
    if (previous) {
      arm.quaternion.copy(previous[0])
      elbow.quaternion.copy(previous[1])
      hand.quaternion.copy(previous[2])
      head.quaternion.copy(previous[3])
      if (weight === 1) previous = null
    }
    const dip = ease(phase, 0, 0.18),
      lift = ease(phase, 0.21, 0.585),
      lower = ease(phase, 0.682, 0.99)
    const swallow = ease(phase, 0.59, 0.68)
    const angle = Math.PI * 2 * phase
    const mouth = committed ? lift * (1 - lower) : 0
    const look = weight * ease(still, 0.17, 0.98)
    head.rotation.x = lerp(head.rotation.x, -0.347 + 0.154 * mouth, look)
    head.rotation.y = lerp(head.rotation.y, 0.154 - 0.177 * mouth, look)
    const open = ease(phase, 0.44, 0.573) * (1 - ease(phase, 0.623, 0.726))
    if (committed)
      openMouth(
        head,
        (open +
          0.15 *
            (1 + Math.cos(3 * angle)) *
            ease(phase, 0.712, 0.81) *
            (1 - ease(phase, 0.963, 1))) *
          look,
      )
    // The mouth centre on Haru's relief is at (-.9,29.9,-50.3).
    // Advance slightly as the bite shrinks, stopping the tip at the lips.
    lip
      .set(-0.6, 29.5 - open * 0.36, -50.3 - (ice ? 5.5 : 9.7 - 8.24 * swallow))
      .applyQuaternion(head.quaternion)
      .add(head.position)

    // Convert the left hand's contact point directly into the ribcage
    // frame. No matrixWorld timing dependency during the gait update.
    const root = food.root
    base.copy(root.position)
    dish.copy(root.quaternion)
    for (const joint of left) {
      base.applyQuaternion(joint.quaternion).add(joint.position)
      dish.premultiply(joint.quaternion)
    }
    food.point(pick, index)
    pick.multiplyScalar(units).applyQuaternion(dish).add(base)
    hover.set(9, ice ? 188 : 181, -138)
    goal.copy(hover).lerp(pick, dip).lerp(lip, lift).lerp(hover, lower)
    const arc = Math.sin(Math.PI * lift)
    goal.x += 14 * arc + 4 * Math.sin(Math.PI * lower)
    goal.y += 7 * arc
    goal.z -= 12 * arc + 4 * Math.sin(Math.PI * lower)
    if (!committed) goal.copy(hover)
    const extend = ease(weight, 0.41, 1)
    goal.lerp(aside, 1 - extend)
    // Clear the edge of the tray before the arm returns to a walking swing.
    const low = committed ? dip * (1 - lift) : 0
    goal.y += 316 * low * (1 - weight) * weight ** 4
    const pitch = 0.15 + low * (ice ? 0.55 : 0.81) - mouth * 0.266
    const yaw = -1.674 + (ice ? 0.075 : -0.016) * low + mouth * 0.996
    const cant = -0.673 + (ice ? -0.028 : -0.237) * low + 0.136 * mouth
    roll
      .setFromEuler(turn.set(pitch, yaw, cant, 'YXZ'))
      .slerp(sidePose, 1 - extend)
    solve(0.6 + ((ice ? 0.382 : 0.68) * low + 0.185 * mouth) * extend)
    const { morsel } = tool
    morsel.visible = committed && phase >= 0.2 && phase < 0.673 && weight > 0.89
    if (morsel.visible) {
      morsel.material.opacity = ease(weight, 0.89, 0.995)
      const size = 1 - 0.942 * swallow
      if (ice)
        morsel.scale
          .set(0.194, 0.152, 0.263)
          .multiplyScalar(size * ease(phase, 0.19, 0.243))
      else {
        morsel.quaternion
          .copy(roll)
          .invert()
          .multiply(dish)
          .multiply(q.setFromAxisAngle(up, (5 - index) * 0.29))
        morsel.scale.setScalar(size)
      }
    }
  }
  return {
    plan,
    perform,
    equip,
    reset,
    get strength() {
      return weight
    },
  }
}
