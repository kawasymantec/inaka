import * as T from 'three'
import { heldProp } from './armsModels.js'
import { clamp } from './records.js'

// The two villagers share Haru's weapon geometry. Their skeletons have
// different shoulder widths, so solve the arms in each shirt's own space.
const aim = new T.Vector3(),
  target = new T.Vector3(),
  pole = new T.Vector3()
const upper = new T.Vector3(),
  lower = new T.Vector3(),
  axle = new T.Vector3(),
  normal = new T.Vector3()
const basis = new T.Matrix4(),
  worldToShirt = new T.Matrix4()

function reach(actor, i, tool, offset) {
  const shoulder = actor.arms[i],
    elbow = actor.elbows[i]
  const a = -elbow.position.y,
    b = 59
  target
    .set(0, i ? 0 : 0.027, i ? 0 : offset)
    .applyMatrix4(tool.matrixWorld)
    .applyMatrix4(worldToShirt)
  aim.subVectors(target, shoulder.position)
  const length = clamp(aim.length(), Math.abs(a - b) + 1, a + b - 0.2)
  aim.normalize()
  const along = (a * a - b * b + length * length) / (2 * length)
  const spread = Math.sqrt(Math.max(0, a * a - along * along))
  pole.set(i ? 0.72 : -0.36, -1, 0.29)
  pole.addScaledVector(aim, -pole.dot(aim)).normalize()
  upper
    .copy(aim)
    .multiplyScalar(along)
    .addScaledVector(pole, spread)
    .normalize()
  lower
    .copy(aim)
    .multiplyScalar(length - along)
    .addScaledVector(pole, -spread)
    .normalize()
  axle.crossVectors(upper, lower).normalize()
  const bend = Math.acos(clamp(upper.dot(lower), -1, 1))
  upper.negate()
  normal.crossVectors(axle, upper)
  shoulder.quaternion.setFromRotationMatrix(
    basis.makeBasis(axle, upper, normal),
  )
  elbow.rotation.set(bend, 0, 0)
}

export function supportArms() {
  const tools = new Map()
  function clear(actor) {
    const tool = tools.get(actor)
    if (!tool || !tool.visible) return
    tool.visible = false
    for (const part of [...actor.arms, ...actor.elbows])
      part.rotation.set(0, 0, 0)
  }
  function pose(actor, n, time) {
    if (!tools.has(actor)) {
      const tool = heldProp(n.id === 'shu' ? 'rifle' : 'shotgun')
      actor.g.add(tool)
      tools.set(actor, tool)
    }
    const tool = tools.get(actor),
      t = 0.54 - (n.act || 0)
    const firing = 1 - T.MathUtils.smoothstep(t, 0.152, 0.54)
    const recoil =
      (1 - T.MathUtils.smoothstep(t, 0.035, 0.29)) *
      T.MathUtils.smoothstep(t, 0, 0.061)
    const sway = Math.sin(time * 4.38) * 0.006
    tool.visible = true
    actor.trunk.rotation.y = actor.trunk.rotation.y * 0.27 - 0.34
    actor.head.rotation.y = actor.head.rotation.y * 0.2 + 0.32
    actor.trunk.rotation.x -= 0.039 * firing
    actor.head.rotation.x = 0.064 * firing
    actor.trunk.updateWorldMatrix(true, false)
    worldToShirt.copy(actor.trunk.matrixWorld).invert()
    const h =
      actor.pivot.position.y +
      (actor.trunk.position.y + actor.arms[0].position.y) * actor.pivot.scale.y
    tool.position.set(
      0.095,
      h - 0.137 + 0.134 * firing + sway,
      -0.257 + 0.038 * recoil,
    )
    tool.rotation.set(
      -0.39 * (1 - firing) + (n.slope || 0) * firing + 0.126 * recoil + sway,
      0.273 * (1 - firing),
      0.025 * recoil,
      'YXZ',
    )
    tool.updateWorldMatrix(false, false)
    reach(actor, 1, tool, 0)
    reach(actor, 0, tool, -0.191)
  }
  return {
    pose,
    clear,
    dispose() {
      for (const [actor, tool] of tools) {
        clear(actor)
        tool.removeFromParent()
      }
      tools.clear()
    },
  }
}
