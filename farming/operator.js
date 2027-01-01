import { T } from '../engine.js'
import { person } from '../people.js'
import { express } from '../heads.js'
import { setSchoolDays } from '../schoolDays.js'
import { setHairpin } from '../fair/hairpin.js'

const { sin, cos, abs, sqrt, min, max, PI } = Math
const down = new T.Vector3(0, -1, 0)
const temp = new T.Vector3()
const inverse = new T.Quaternion(),
  rotation = new T.Quaternion()
const axis = new T.Vector3(),
  bend = new T.Vector3(),
  hinge = new T.Vector3()
const stepLength = 0.431
const wheelAxis = new T.Vector3(1, 0, 0)
const left = new T.Vector3(),
  right = new T.Vector3()

// The operator has a separate copy of Haru’s hands. Curl the loose
// fingers around the grip once, keeping the wrist seam in its rest pose.
function curl(hand, side) {
  const geo = hand.children[0].geometry
  const points = geo.attributes.position
  for (let i = 0; i < points.count; i++) {
    const y = -points.getY(i)
    if (y <= 17) continue
    const x = points.getX(i) * side
    const radius = 7.95 + x + 0.24 * (y - 17)
    const a = (y - 17) / 6.84
    points.setXY(i, side * (radius * cos(a) - 7.95), -17 - radius * sin(a))
  }
  points.needsUpdate = true
  geo.computeVertexNormals()
}

// Two linked bones constrained to the handgrip or foot plate. Aim the
// elbow out and the knee forward, then undo the parent's rotation.
function reach(first, second, length, tip, goal, pole) {
  const other = tip.length()
  const d = T.MathUtils.clamp(
    goal.length(),
    abs(length - other) + 0.01,
    length + other - 0.01,
  )
  goal.normalize()
  const projection = (length * length - other * other + d * d) / (2 * d)
  pole.addScaledVector(goal, -pole.dot(goal)).normalize()
  hinge
    .copy(goal)
    .multiplyScalar(projection)
    .addScaledVector(
      pole,
      sqrt(max(0, length * length - projection * projection)),
    )
  goal.multiplyScalar(d).sub(hinge)
  first.quaternion.setFromUnitVectors(down, hinge.normalize())
  inverse.copy(first.quaternion).invert()
  second.quaternion.setFromUnitVectors(
    tip.normalize(),
    goal.applyQuaternion(inverse).normalize(),
  )
}

function hands(haru, steer, turn) {
  const { pivot, trunk, arms, elbows, hands } = haru
  const radius = steer?.position.y > 1.3 ? 0.203 : 0.177
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1
    if (steer) {
      const a = (side === 1 ? PI - 0.19 : 0.19) + turn
      axis.set(radius * cos(a), radius * sin(a), 0)
      axis.applyAxisAngle(wheelAxis, steer.rotation.x).add(steer.position)
    } else axis.set(-side * 0.304, 1.114, -1.107)
    axis.sub(pivot.position)
    axis.set(-axis.x, axis.y, -axis.z).multiplyScalar(1 / pivot.scale.y)
    axis
      .sub(trunk.position)
      .applyQuaternion(inverse.copy(trunk.quaternion).invert())
      .sub(arms[i].position)
    hands[i].rotation.set(
      steer ? 0.063 : -0.173,
      steer ? -side * 0.08 : side * 1.39,
      -side * 0.089,
    )
    temp
      .set(-side * (steer ? 14.2 : 16.37), -31, 0)
      .applyQuaternion(hands[i].quaternion)
      .add(hands[i].position)
    reach(
      arms[i],
      elbows[i],
      -elbows[i].position.y,
      temp,
      axis,
      bend.set(side * 0.65, -1, 0.13),
    )
  }
}
function foot(haru, i, x, y, z, pitch) {
  const { pivot, legs, knees, feet } = haru
  const side = i ? 1 : -1
  axis
    .set(pivot.position.x - x, y - pivot.position.y, pivot.position.z - z)
    .multiplyScalar(1 / pivot.scale.y)
    .sub(legs[i].position)
  reach(
    legs[i],
    knees[i],
    -knees[i].position.y,
    temp.copy(feet[i].position),
    axis,
    bend.set(side * 0.234, 0, -1),
  )
  inverse.copy(legs[i].quaternion).multiply(knees[i].quaternion).invert()
  feet[i].rotation.set(pitch, -side * 0.091, 0)
  feet[i].quaternion.premultiply(inverse)
}

// Draped over her lap while seated, the same apron follows the front of
// the leading thigh when Haru walks behind the little tiller.
function cloth(haru, src, walking) {
  const { apron, trunk, legs, knees } = haru
  const attr = apron.geometry.attributes.position
  rotation.copy(trunk.quaternion).invert()
  for (let i = 0; i < 2; i++) {
    const knee = i ? right : left
    knee
      .copy(knees[i].position)
      .applyQuaternion(legs[i].quaternion)
      .add(legs[i].position)
      .sub(trunk.position)
  }
  for (let i = 0; i < attr.count / 2; i++) {
    const j = i * 3,
      x = src[j],
      y = src[j + 1],
      z = src[j + 2]
    if (y > 33) continue
    const progress = T.MathUtils.clamp((33 - y) / 199, 0, 1)
    const knee = x < 0 ? left : right
    const edge = T.MathUtils.smoothstep(abs(x), 71, 98)
    if (walking) {
      const lead = max(0, -knee.z)
      temp.set(
        x * (1 + 0.081 * progress),
        y + lead * 0.089 * progress,
        z - (6 + lead * 0.91) * progress,
      )
    } else {
      const reach = min(1, 0.215 + progress * 1.06)
      const drop = T.MathUtils.smoothstep(progress, 0.79, 1)
      const lap = (knee.y + 38) * reach + 25 - 22 * reach
      temp.set(
        x * (1 + progress * 0.27),
        lap - 18 * drop - 7 * edge + 2 * sin(x * 0.147),
        -(45 + progress * 133) + edge * 21,
      )
    }
    temp.applyQuaternion(rotation)
    const f = T.MathUtils.smoothstep(progress, 0, walking ? 0.61 : 0.31)
    attr.setXYZ(
      i,
      x + (temp.x - x) * f,
      y + (temp.y - y) * f,
      z + (temp.z - z) * f,
    )
  }
  attr.needsUpdate = true
  apron.geometry.computeVertexNormals()
}

// The on-foot avatar and its motion state are never reparented. Reuse one
// detached operator between trips instead of reloading her clothes and face.
let spare
export function operator(parent, kind, steer, young, hairpin) {
  const haru =
    spare ?? person(0, 0, undefined, 'haru', false, undefined, new T.Group())
  if (!spare) haru.hands.forEach((hand, i) => curl(hand, i ? 1 : -1))
  spare = null
  setSchoolDays(haru, null, young)
  const { pivot, trunk, head, apron, knot } = haru
  // A pin may have been changed or removed since this operator's last trip.
  setHairpin(head, hairpin)
  const reachOffset = haru.young ? haru.school.addedReach : 0
  const walking = kind === 'cultivator',
    tractor = kind === 'tractor'
  const clothSource = apron.geometry.attributes.position.array.slice()
  pivot.rotation.y = PI
  parent.add(pivot)
  knot.visible = walking && !haru.young
  let phase = 0,
    pace = 0,
    look = 0
  return {
    seat: pivot,
    pose(dt, t, speed, turn, angle, load) {
      const nudge = sin(t * 31.8) * (0.0006 + 0.00071 * load)
      const breath = sin(t * 1.68)
      const ease = 1 - Math.exp(-dt * 8)
      look += ((speed < -0.13 ? 0.56 : 0) - look) * ease
      pace += (min(1, abs(speed) * 2.9) - pace) * ease
      phase += (dt * speed * PI) / stepLength
      const sway = 0.021 * sin(phase * 2) * pace
      const hip = walking
        ? 0.691 + reachOffset - 0.016 * pace + sway * 0.54
        : tractor
          ? 1.206
          : 1.089
      const depth = walking ? -1.614 : tractor ? -0.623 : -0.341
      pivot.position.set(
        walking ? 0.029 * cos(phase) * pace : 0,
        hip - 323 * pivot.scale.y + nudge,
        depth,
      )
      trunk.rotation.set(
        -(walking ? 0.232 : tractor ? 0.263 : 0.203) +
          0.008 * breath -
          0.033 * pace -
          0.036 * load,
        0.067 * turn + look * 0.21,
        -0.082 * turn + (walking ? sway : 0),
        'YXZ',
      )
      head.rotation.set(
        (walking ? -0.011 : 0.049) + 0.02 * breath + 0.131 * load,
        -0.54 * turn + look + 0.021 * sin(t * 0.931),
        0.051 * turn,
        'YXZ',
      )
      express(head, t)
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1
        if (walking) {
          // During contact the foot travels backwards at ground speed.
          // Both halves run in reverse when backing up with the machine.
          const p = T.MathUtils.euclideanModulo(phase / PI + 0.5 + i, 2)
          const swing = p > 1 ? p - 1 : 0
          const step =
            (p < 1 ? 1 - 2 * p : 2 * T.MathUtils.smoothstep(swing, 0, 1) - 1) *
            pace
          const lift = sin(PI * swing) * pace
          foot(
            haru,
            i,
            -side * 0.111,
            0.048 + lift * 0.071,
            depth + stepLength * 0.5 * step,
            0.09 * step - 0.14 * lift,
          )
        } else {
          const tap = i === 0 ? min(1, abs(speed)) * 0.02 : 0
          foot(
            haru,
            i,
            -side * (tractor ? 0.237 : 0.269),
            tractor ? 0.815 - tap : 0.758,
            tractor ? -0.195 : -0.036,
            0.131 - tap * 3,
          )
        }
      }
      hands(haru, steer, angle)
      if (haru.young) haru.school.drape()
      else cloth(haru, clothSource, walking)
    },
    release() {
      pivot.removeFromParent()
      apron.geometry.attributes.position.array.set(clothSource)
      spare = haru
    },
  }
}
