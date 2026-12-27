import { Euler, Quaternion, Vector3, MathUtils, Matrix4 } from 'three'

const { smoothstep, lerp, clamp } = MathUtils
const { sin, PI, sqrt, max } = Math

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

export function stomp(
  { monster, arena, camera, fx, look, shake },
  house,
  cart,
) {
  const { body, torso, neck, skull, jaw, limbs, tail } = monster.rig
  const brace = plant(
    limbs.find((l) => l.s === -1),
    body,
  )
  const strike = plant(
    limbs.find((l) => l.s === 1),
    body,
  )
  // Left talon's low point in the level foot frame is (.619,-.864,.422).
  const ridge = house.ridge
  const x = house.x - house.w / 2
  const z = house.z
  return (t, dt) => {
    const age = t - 1.12,
      ground = t - 1.46
    const braceDown = smoothstep(t, 0, 0.24)
    const gather = smoothstep(t, 0.18, 0.714)
    const out = smoothstep(t, 0.64, 0.969)
    const swing = smoothstep(t, 0.96, 1.12)
    const drive = clamp(age / 0.34, 0, 1)
    const crush = drive * (0.65 + 0.35 * drive)
    const settle = smoothstep(t, 1.17, 1.58)
    const recoil = smoothstep(t, 1.58, 1.94)
    const load = braceDown * (1 - gather)
    const high = gather * (1 - settle)
    const forward = smoothstep(t, 0.45, 1.095)
    const hipX = x - 4.42 - 0.423 * load + 0.39 * forward + 0.925 * settle
    const hipZ = z - 1.072 + 0.34 * forward
    const root = monster.root
    root.position.set(hipX, 0, hipZ - body.position.z)
    monster.update(dt, { action: 'roar', progress: 0.37 * high })
    body.position.y =
      3.89 - 0.46 * load + 0.314 * high - 0.791 * settle + 0.286 * recoil
    body.rotation.z =
      0.142 * load + 0.327 * high - 0.102 * settle + 0.071 * recoil
    torso.rotation.z += 0.111 * load + 0.113 * high - 0.176 * settle
    torso.rotation.y = 0.01 - 0.122 * high + 0.19 * settle
    torso.rotation.x += 0.151 * load + 0.213 * settle - 0.122 * recoil
    neck.rotation.y = 0.142 + 0.346 * high
    skull.rotation.x += 0.26 + 0.242 * high - 0.149 * recoil
    jaw.rotation.x += 0.096 * sin(PI * drive)
    for (const { s, arm, fore, wrist } of limbs) {
      arm.rotation.x -= s > 0 ? 0.566 - 0.375 * high : 0.125 * high
      arm.rotation.z += s * (0.062 + 0.176 * load + 0.055 * high)
      fore.rotation.x -= s > 0 ? 0.561 - 0.09 * high : 0.231 * high
      wrist.rotation.x += 0.408 * high
    }
    for (const [i, bone] of tail.entries()) {
      bone.rotation.y += 0.074 * sin(2.11 * t - i * 0.36) * high
      bone.rotation.x += i === 0 ? 0.086 * high : 0.019 * settle
    }

    // Roll the toe off the soil, lift in the clear beside the gable, then
    // lay the sole level above the ridge before driving through the roof.
    const ceiling = lerp(ridge, 0.613, crush)
    const toe = 0.163 * sin(PI * gather)
    const level = gather * (ceiling + 1.046 * (1 - swing))
    const ankleX = x - 2.338 + 0.323 * sin(PI * gather) + 2.211 * out
    brace(x - 5.998 - hipX, 0.83, z - 0.901 - hipZ, -0.11)
    strike(
      ankleX - hipX,
      0.864 + level,
      z - 0.094 - hipZ - 0.864 * sin(PI * gather),
      0.47 * out,
      toe,
    )
    arena.debris(house, crush, ceiling)
    fx.burst(
      age,
      x + 0.55,
      ridge - 0.054,
      z,
      1.077,
      [0x514d5d, 0x383a45, 0x656167, 0x926856],
      0x9e7040,
    )
    fx.burst(
      age - 0.087,
      x + 2.18,
      2.92,
      z + 1.12,
      1.14,
      [0x514d5d, 0x926856, 0x382f23, 0x9499a0],
      0x785a46,
    )
    fx.plume(age, x + 0.84, 2.71, z + 0.48, 1.24, false, true)
    fx.plume(ground + 0.16, x + 2, 0, z + 1.12, 2.21, false, true)
    const h = clamp(ground / 0.5, 0, 1)
    cart.position.set(
      9.08 + 0.72 * h,
      0.149 + 1.91 * h * (1 - h),
      0.87 + 0.33 * h,
    )
    cart.rotation.set(
      0.185 * sin(2 * PI * h),
      -0.682 - 0.286 * h,
      -0.322 * sin(PI * h),
    )

    // Keep both the head and the contact point in a tall phone frame.
    const portrait = 1 - smoothstep(camera.aspect, 0.53, 1.05)
    look(
      7.832 + 0.711 * forward - 2.63 * portrait,
      1.351 + 0.62 * gather,
      9.491 - 0.811 * forward + 0.56 * portrait,
      x - 0.242 - 1.411 * portrait,
      4.41 + 0.721 * gather - 1.413 * crush,
      z - 0.2,
      49 - 2 * forward,
    )
    shake(age, 0.117)
    shake(ground, 0.309)
  }
}
