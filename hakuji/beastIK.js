import { Euler, Quaternion, Vector3, MathUtils, Matrix4 } from 'three'

const { clamp } = MathUtils
const { sqrt, max } = Math

// Aim the knee in front of the hips while keeping the original thigh and
// calf lengths. The ankle is a joint, so never translate its local origin.
export function plant({ hip, calf, ankle }, body) {
  const thigh = calf.position.length(),
    shin = ankle.position.length()
  const upper = calf.position.clone().normalize()
  const lower = ankle.position.clone().normalize()
  const normal = new Vector3().crossVectors(upper, lower).normalize()
  const twist = new Vector3()
  const matrix = new Matrix4()
  const rest = new Quaternion()
    .setFromRotationMatrix(
      matrix.makeBasis(upper, normal, twist.crossVectors(upper, normal)),
    )
    .invert()
  const axis = new Vector3(),
    knee = new Vector3(),
    target = new Vector3()
  const q = new Quaternion(),
    foot = new Quaternion(),
    angles = new Euler()
  return (x, y, z, yaw, pitch = 0) => {
    q.copy(body.quaternion).invert()
    target
      .set(x, y - body.position.y, z)
      .applyQuaternion(q)
      .sub(hip.position)
    const d = clamp(target.length(), 0.45, thigh + shin - 0.001)
    const a = (d * d + thigh * thigh - shin * shin) / (2 * d)
    axis.copy(target).normalize()
    knee.set(0, 0, 1)
    knee.addScaledVector(axis, -knee.dot(axis)).normalize()
    knee
      .multiplyScalar(sqrt(max(0, thigh * thigh - a * a)))
      .addScaledVector(axis, a)
    axis.multiplyScalar(d).sub(knee)
    knee.normalize()
    normal.crossVectors(knee, axis).normalize()
    hip.quaternion
      .setFromRotationMatrix(
        matrix.makeBasis(knee, normal, twist.crossVectors(knee, normal)),
      )
      .multiply(rest)
    axis.applyQuaternion(q.copy(hip.quaternion).invert())
    calf.quaternion.setFromUnitVectors(lower, axis.normalize())
    foot.setFromEuler(angles.set(pitch, yaw, 0, 'YXZ'))
    ankle.quaternion
      .copy(body.quaternion)
      .multiply(hip.quaternion)
      .multiply(calf.quaternion)
      .invert()
      .multiply(foot)
  }
}

// Solve in the combat pivot's frame. Keep the elbow outside the breastplate
// and behind the palm, even when the claw crosses the centre of the chest.
export function claw(
  { arm, fore, wrist, digits, thumb, s },
  body,
  torso,
  pole,
) {
  const a = fore.position.length(),
    b = wrist.position.length()
  const upper = fore.position.clone().normalize()
  const lower = wrist.position.clone().normalize()
  const direction = new Vector3(),
    elbow = new Vector3()
  const orientation = new Quaternion(),
    inverse = new Quaternion()
  const angles = new Euler()
  return (x, y, z, turn, pitch, curl) => {
    orientation.copy(body.quaternion).multiply(torso.quaternion)
    direction
      .set(x, y, z)
      .sub(body.position)
      .applyQuaternion(inverse.copy(orientation).invert())
      .sub(arm.position)
    const d = clamp(direction.length(), 1.67, a + b - 0.012)
    const reach = (a * a - b * b + d * d) / (2 * d)
    direction.normalize()
    if (pole) elbow.copy(pole)
    else elbow.set(s * 0.96, -0.138, -1)
    elbow.applyQuaternion(inverse)
    elbow.addScaledVector(direction, -elbow.dot(direction)).normalize()
    elbow
      .multiplyScalar(sqrt(max(0, a * a - reach * reach)))
      .addScaledVector(direction, reach)
    direction.multiplyScalar(d).sub(elbow)
    arm.quaternion.setFromUnitVectors(upper, elbow.normalize())
    direction.applyQuaternion(inverse.copy(arm.quaternion).invert())
    fore.quaternion.setFromUnitVectors(lower, direction.normalize())
    wrist.quaternion
      .copy(orientation)
      .multiply(arm.quaternion)
      .multiply(fore.quaternion)
      .invert()
      .multiply(inverse.setFromEuler(angles.set(pitch, turn, 0, 'YXZ')))
    if (pole) {
      // Roll the forearm with the open palm. Only flexion remains at
      // the wrist. The wrist pivot and world-space palm pose stay fixed.
      direction
        .copy(lower)
        .applyQuaternion(inverse.copy(wrist.quaternion).invert())
      const bend = inverse.setFromUnitVectors(lower, direction)
      fore.quaternion.multiply(wrist.quaternion).multiply(bend)
      wrist.quaternion.copy(bend).invert()
    }
    for (const [i, digit] of digits.entries())
      digit.rotation.x = curl * (0.78 + i * 0.075)
    thumb.rotation.x = curl * 0.57
  }
}
