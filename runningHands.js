// Bend the fingers from their existing, slightly cupped pose. Leave the
// wrist ring intact and keep the bicycle and farming grips independent.
import { MathUtils } from 'three'
const { smoothstep } = MathUtils
const { sin, cos } = Math

function palmPose(mesh, rest, side, openPalm) {
  const jogging = rest.clone()
  const p = rest.attributes.position.clone()
  const n = rest.attributes.normal.clone()
  for (let i = 0; i < p.count; i++) {
    const d = -p.getY(i)
    if (d < 16) continue
    // The thumb lies outside the index finger. The little finger folds
    // a little further, starting closer to the wrist.
    const edge = smoothstep(p.getZ(i), -6, 6)
    const thumb = 1 - smoothstep(p.getZ(i), -9, -6.7)
    const knuckle = 17.6 - 1.5 * edge
    const joint = knuckle + 6.5
    const a =
      (0.253 + 0.067 * edge - 0.13 * thumb) *
      smoothstep(d, knuckle, knuckle + 4)
    const b = (0.53 + 0.108 * edge) * smoothstep(d, joint, joint + 3)
    const x = side * p.getX(i) + 2
    const u = cos(b) * x - sin(b) * (d - joint) - 2
    const v = sin(b) * x + cos(b) * (d - joint) + joint - knuckle
    p.setXY(
      i,
      side * (cos(a) * u - sin(a) * v),
      -knuckle - sin(a) * u - cos(a) * v,
    )
    const turn = -side * (a + b)
    const nx = n.getX(i)
    const ny = n.getY(i)
    n.setXY(i, cos(turn) * nx - sin(turn) * ny, sin(turn) * nx + cos(turn) * ny)
  }
  jogging.morphAttributes.position = [p]
  jogging.morphAttributes.normal = [n]
  if (openPalm) {
    const open = openPalm()
    jogging.morphAttributes.position.push(open.position)
    jogging.morphAttributes.normal.push(open.normal)
  }
  let influences
  return (amount, spread) => {
    if (
      (amount > 0.005 || spread > 0.005) &&
      (mesh.geometry === rest || mesh.geometry === jogging)
    ) {
      if (mesh.geometry === rest) {
        mesh.geometry = jogging
        mesh.updateMorphTargets()
        influences = mesh.morphTargetInfluences
      }
      influences[0] = amount * (1 - spread)
      if (openPalm) influences[1] = spread
    } else if (influences) {
      if (mesh.geometry === jogging) mesh.geometry = rest
      // Another gesture may already have installed its own morph.
      if (mesh.morphTargetInfluences === influences)
        mesh.morphTargetInfluences = mesh.morphTargetDictionary = undefined
      influences = undefined
    }
  }
}

export function runningHands(hands) {
  // Record the free hand at rig creation, before a tool can lend the
  // mesh a different grip. Defer allocation until her first run.
  const pose = hands.map((joint, i) => {
    const mesh = joint.children.find((o) => o.isMesh)
    if (!mesh) return
    const rest = mesh.geometry
    let apply
    return (amount, spread = 0) => {
      if (
        !apply &&
        (amount > 0.005 || spread > 0.005) &&
        mesh.geometry === rest
      )
        apply = palmPose(mesh, rest, i === 0 ? -1 : 1, joint.openPalm)
      apply?.(amount, spread)
    }
  })
  return (amount, stride, spread) => {
    pose[0]?.(amount * (0.88 + 0.09 * stride))
    pose[1]?.(amount * (0.88 - 0.09 * stride), spread)
  }
}
