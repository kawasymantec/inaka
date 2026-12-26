import { T, mesh } from './engine.js'

const { sin, cos, abs, max, min, PI } = Math
const { lerp, smoothstep } = T.MathUtils

// Round each change of slope where the fabric turns past a joint.
// Outside the fold it hangs straight, including at the turned hem.
function roundFold(x, w) {
  return x > w ? x : x < -w ? 0 : (x + w) ** 2 / (4 * w)
}

// Take up the slack along each thigh and continue nearly vertically
// below the kneecap. The hip and knee are measured in the pelvis frame.
function thighSlope(hip, knee) {
  return max(0.03, min(1.7, (-knee.z - 8) / max(20, hip.y - knee.y)))
}

function kneeFront(x, y, joint, slope) {
  const dx = x - joint.x,
    dy = y - joint.y
  const radius = 39.5
  const lead = dy > 0 ? (dy * dy * slope) / (dy + 32) : (dy * dy) / 1000
  return joint.z - radius + (dx * dx) / 81 + lead
}

// On a bend the knees can pass behind one another. The rear panel must
// still wrap the trailing thigh, even if it crosses the centre seam.
function kneeBack(x, y, joint) {
  const dx = x - joint.x
  return joint.z + 41 - (dx * dx) / 80 - max(0, y - joint.y) * 0.19
}

// Signed distance to the back of a calf in the plane of motion. Roll
// the trailing cloth up and over the leg as the foot leaves the ground.
function calfLift(x, y, z, joint, shin, side = 1) {
  const dy = y - joint.y,
    dz = z - joint.z
  const reach = (dy * shin.y + dz * shin.z) / 54
  const gap = (side * (dy * shin.z - dz * shin.y)) / 54
  const dx = x - joint.x - shin.x * (reach / 54)
  return roundFold(31 - gap - (dx * dx) / 68, 18) * smoothstep(reach, 0, 22)
}

// Four stations per pleat. The short inward return catches much less light
// than the pressed front. Each strip runs continuously from waist to hem.
const strips = 24 * 4
const rows = [
  0, 0.083, 0.14, 0.19, 0.24, 0.31, 0.37, 0.44, 0.51, 0.59, 0.67, 0.74, 0.8,
  0.85, 0.91, 0.973, 0.992, 1,
]
const cuts = Array.from({ length: strips }, (_, j) => {
  const n = j % 4
  const angle = ((Math.floor(j / 4) + [0, 0.67, 0.78, 0.91][n]) * PI) / 12
  const s = sin(angle),
    c = cos(angle)
  return {
    s,
    c,
    ripple: rows.map(
      (t) =>
        1.42 * sin(3 * angle + t * 2.7) +
        1.17 * sin(7 * angle + t) +
        0.63 * cos(4 * angle - 9 * t),
    ),
    hem: rows.map(
      (t) => t * t * (2.1 * sin(angle * 4 + 1.5 * t) - 1.9 * sin(angle * 3)),
    ),
    side: smoothstep(s, -0.66, 0.66),
    fold: [0.96, 1.14, -1.09, -0.86][n] * (1 + 0.09 * cos(angle * 5)),
    dye: [1.01, 1.07, 0.41, 0.62][n] * (0.98 + 0.05 * cos(angle * 5)),
  }
})

export function makeSkirt(parent, cloth) {
  const geometry = new T.BufferGeometry()
  const index = [],
    uv = [],
    colors = [],
    indigo = new T.Color(0x273550)
  for (const [i, t] of rows.entries())
    for (const [j, cut] of cuts.entries()) {
      const k =
        cut.dye *
        (0.64 + 0.36 * smoothstep(t, 0.04, 0.32)) *
        (i === rows.length - 1 ? 0.83 : i === rows.length - 2 ? 1.1 : 1)
      uv.push((cut.s + cut.c * 0.74) * 1.67, 4.91 * t)
      colors.push(k * indigo.r, k * indigo.g, k * indigo.b)
      if (!i) continue
      const a = strips * (i - 1) + j
      const b = strips * (i - 1) + ((j + 1) % strips)
      index.push(a, b, a + strips, b, b + strips, a + strips)
    }
  for (const name of ['position', 'normal'])
    geometry.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array(colors.length), 3).setUsage(
        T.DynamicDrawUsage,
      ),
    )
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 266, -13), 345)
  const skirt = mesh(parent, geometry, cloth, 0, 0, 0)
  skirt.name = 'pleated-skirt'
  return skirt
}

// Work in the pelvis frame so the same envelope fits a walk, a crouch,
// bicycle cranks and the two different seats. Follow each knee separately.
// The lower edge of the front panel turns over the knees while seated.
export function skirtMotion(skirt, actor) {
  const { trunk, legs, knees, pivot, g } = actor
  const geometry = skirt.geometry
  const pos = geometry.attributes.position
  const knee = [new T.Vector3(), new T.Vector3()]
  const shin = [new T.Vector3(), new T.Vector3()]
  const waist = new T.Vector3()
  let swing = 0,
    waistY = 0,
    previousX = 0,
    previousZ = 0,
    last = 0
  return (riding = 0, clock = 0) => {
    for (let i = 0; i < 2; i++) {
      const q = legs[i].quaternion
      knee[i].copy(knees[i].position).applyQuaternion(q).add(legs[i].position)
      shin[i]
        .set(0, -54, 0)
        .applyQuaternion(knees[i].quaternion)
        .applyQuaternion(q)
    }
    // Measure from the extended knee. Keep the same hem allowance
    // even when the legs lengthen during the change of age.
    const kneeY = legs[0].position.y + knees[0].position.y
    const a = knee[0],
      b = knee[1]
    const leftSlope = thighSlope(legs[0].position, a)
    const rightSlope = thighSlope(legs[1].position, b)
    const seat = smoothstep(min(a.y, b.y), kneeY + 41, kneeY + 139)
    const wide = max(0, b.x - a.x - 80)
    // The hem follows the walking cadence. In a summer breeze its free
    // edge lags behind the waist. Keep the seat and cranks clear.
    const air = (1 - riding) * (1 - seat)
    const gust = air * (0.65 + 0.35 * sin(0.87 * clock + 0.32 * sin(clock)))
    const step = (a.z - b.z) * air
    // Only the free edge trails the legs as they change direction. Reset
    // the filter when mounting, changing age or resuming after a pause.
    const dt = clock - last
    last = clock
    const lag = dt > 0 && dt < 0.19 ? Math.exp(-14 * dt) : 0
    swing = lag ? lerp(step, swing, lag) : step
    const trail = (swing - step) * air
    // The waist rises first. Let the free folds catch up over the next
    // few frames, measuring the actual bounce in the pelvis' local units.
    const run = (actor.motion?.running ?? 0) * air
    // The bounce settles in a turn, but the knees still need room. Use
    // displacement only for clearance, never to start a second foot clock.
    const speed =
      lag && g && !actor.motion?.busy
        ? Math.hypot(g.position.x - previousX, g.position.z - previousZ) / dt
        : 0
    if (g) {
      previousX = g.position.x
      previousZ = g.position.z
    }
    const walking = speed < 5 ? air * smoothstep(speed, 0.1, 0.89) : 0
    const room = max(run, walking)
    const fast = max(run, walking * smoothstep(speed, 1.35, 1.98))
    // When she stands still the pressed front falls from the blouse
    // rather than continuing to bow out around the walking envelope.
    // Release the fold as the knee swings forward, including on stairs.
    const standing =
      air *
      (actor.motion?.settled ?? 0) *
      (1 - smoothstep(-min(a.z, b.z), 21, 39)) *
      (1 - smoothstep(max(a.y, b.y) - kneeY, 3, 16))
    const release = run * lag * lag
    const height = pivot ? pivot.position.y / pivot.scale.y : 0
    waistY = run && lag ? lerp(height, waistY, lag) : height
    const rebound = run * max(-4, min(4, (waistY - height) * 0.34))
    const lower = a.y < b.y ? a : b
    const leftPull = smoothstep(-a.z, 68, 125)
    const rightPull = smoothstep(-b.z, 68, 125)
    const leftTurn = smoothstep(a.x, -35, 10)
    const rightTurn = smoothstep(-b.x, -35, 10)
    const leftKick = smoothstep(shin[0].z, 9, 26)
    const rightKick = smoothstep(shin[1].z, 9, 26)
    const leftSwing = smoothstep(shin[0].z, 26, 53) * smoothstep(a.z, -106, -31)
    const rightSwing =
      smoothstep(shin[1].z, 26, 53) * smoothstep(b.z, -106, -31)
    let j = 0
    for (let row = 0; row < rows.length; row++) {
      const t = rows[row]
      const waistWeight = 1 - smoothstep(t, 0.149, 0.38)
      // Bring the fullness of the cut a little nearer the waistband.
      // Keep the hem at the same height over both knees.
      const cutHeight =
        t +
        0.036 *
          standing *
          smoothstep(t, 0.128, 0.276) *
          (1 - smoothstep(t, 0.48, 0.85))
      const hip = smoothstep(cutHeight, 0.084, 0.36)
      const length = (t - 0.31) / 0.51
      const thigh = roundFold(length, 0.26) - roundFold(length - 1, 0.22)
      const calf = roundFold((t - 0.81) / 0.19, 0.68)
      const flare = smoothstep(t, 0.43, 1) * air
      const hang = smoothstep(cutHeight, 0.32, 0.86)
      const skirtWidth =
        50 +
        16 * hip +
        26 * t +
        4.8 * sin(PI * hip) +
        4.8 * sin(PI * t) * hip +
        (wide * 0.41 + seat * 4 + riding * 4) * thigh
      const depth =
        30 +
        17 * hip +
        11 * cutHeight +
        5 * sin(PI * cutHeight) +
        (6 * seat + 5 * riding) * thigh -
        15 * hang
      const pleat =
        (0.36 + 1.19 * hip + t * 3.33) *
        (1 - (seat * 0.42 + riding * 0.14) * thigh)
      const free = t * t * smoothstep(t, 0.34, 0.82)
      const ease =
        room * smoothstep(t, 0.13, 0.25) * (1 - smoothstep(t, 0.36, 0.58))
      const drift = gust * free * sin(2.26 * clock - 2.07 * t)
      const eddy = gust * free * cos(3.23 * clock - 3.4 * t)
      const angle =
        (1 - waistWeight) * (0.15 * trunk.rotation.y + 0.00034 * (a.z - b.z)) +
        free * 0.00077 * trail +
        0.023 * drift
      const cAngle = cos(angle),
        sAngle = sin(angle)
      for (const cut of cuts) {
        const { c, s, side, fold } = cut
        const f = c * cAngle - s * sAngle
        const offset = fold * pleat + cut.ripple[row] * hip + s * c * eddy * 3.3
        let x = (s * cAngle + c * sAngle) * (skirtWidth + offset)
        let z = -f * (depth + offset)
        if (ease) {
          // A raised thigh also rotates the top of the shorts backwards.
          // Open the pleats on that side without moving the waistband.
          const pull = lerp(leftPull, rightPull, side)
          const turn = lerp(leftTurn, rightTurn, side)
          z -= min(f, 0) * ease * (3 + 11 * pull + 7 * turn)
          x += s * ease * (3 + 2.6 * fast + 15 * turn + 3.6 * pull)
        }
        let y = 432 - (432 - kneeY + 29 + seat * 3) * t
        if (waistWeight) {
          waist
            .set(x, y - trunk.position.y, z)
            .applyQuaternion(trunk.quaternion)
            .add(trunk.position)
          x = lerp(x, waist.x, waistWeight)
          y = lerp(y, waist.y, waistWeight)
          z = lerp(z, waist.z, waistWeight)
        }
        if (thigh) {
          const ky = lerp(a.y, b.y, side)
          const forward = smoothstep(f, -0.5, 0.61)
          const az = a.z * thigh + shin[0].z * calf * 0.48
          const bz = b.z * thigh + shin[1].z * calf * 0.48
          const kz = lerp(az, bz, side)
          // Spread the tension from one kneecap towards the neighbouring
          // pleats without tugging the whole front panel along with it.
          const follow = 0.56 + air * (0.09 + 0.18 * abs(s))
          const near = lerp(min(az, bz), kz, follow)
          const far = lerp(max(az, bz), kz, follow)
          x +=
            (a.x + b.x) * 0.5 * thigh +
            lerp(shin[0].x, shin[1].x, side) * calf * 0.6
          const back =
            max(0, far) * 0.95 + hang * 5.7 + min(0, far) * 0.32 * flare
          z += lerp(back, min(0, near) * (0.9 - 0.091 * air), forward)
          // The front rests on the thighs. Side and rear panels hang
          // independently and have no reason to follow a rising knee.
          const lift = smoothstep(ky, kneeY + 21, kneeY + 146)
          const lap = smoothstep(f, -0.17, 0.78 - seat * 0.21)
          const rise = max(0, ky - kneeY) * (0.24 + 0.76 * lap)
          y += thigh * rise - air * lift * hang * lap * 10
          y += lift * lap * (1 - calf) * smoothstep(t, 0.17, 0.37) * 16
          if (seat) {
            // Tuck the trailing panels against the vehicle seat.
            const gathered = seat * smoothstep(-f, -0.56, 0.58)
            y += gathered * max(0, 292 - y) * 0.94
            x -= gathered * s * hang * 24
          }
          if (riding) {
            // Gather the back over the saddle. The side panels hang
            // outside the chain guard and follow the crank independently.
            const tuck = riding * smoothstep(-f, -0.42, 0.89)
            y += max(0, 292 - y) * 0.9 * tuck
            z -= max(0, z - 56) * tuck
            x -= s * tuck * (17 * thigh + 6 * hang)
          }
          x += drift * 4.91 + free * 0.037 * swing
          z += eddy * 1.96 + drift * 2.61 - free * s * 0.1 * trail
          y += cut.hem[row] + drift * 1.42 * s + eddy * 0.93 * f
          if (fast && free) {
            // The centre panel bridges both knees. Limit how much a
            // rising knee can draw the hem up across the planted leg.
            const across = smoothstep(abs(x - lower.x), 19, 76)
            const limit = lower.y - kneeY + 3 + across * abs(a.y - b.y)
            const tension = roundFold(rise - limit, 6) * forward
            const sway = rebound * free
            y += sway * (0.84 - 0.16 * f) - fast * free * tension
            x += sway * s * 0.53
            z -= sway * f * 0.36
          }
          if (f > 0 && t > 0.32) {
            const front = min(
              kneeFront(x, y, a, leftSlope),
              kneeFront(x, y, b, rightSlope),
            )
            const contact = smoothstep(f, 0, 0.48) * smoothstep(t, 0.32, 0.58)
            z -= contact * roundFold(z - front + offset * f + 2.6 * fast, 21)
            if (room && calf) {
              // The leading shin tips forwards as the leg straightens.
              const edge = z + offset * f
              const reach = max(
                calfLift(x, y, edge, a, shin[0], -1),
                calfLift(x, y, edge, b, shin[1], -1),
              )
              z -= room * contact * reach
            }
            // As the pedal rises, leave room on either side of the
            // bent knee instead of stretching the whole hem sideways.
            x +=
              lift * s * smoothstep(t, 0.35, 0.53) * smoothstep(f, 0, 0.36) * 10
          } else if (flare && f < 0 && (room || leftKick || rightKick)) {
            if (room) {
              const back = max(kneeBack(x, y, a), kneeBack(x, y, b))
              const contact = smoothstep(-f, 0, 0.57) * hang * room
              z += contact * roundFold(back - z - offset * f, 16)
            }
            // Distribute the lift over several folds. The last fold
            // would curl back on itself if pushed only at contact.
            const spread = max(
              leftSwing * (1 - smoothstep(abs(x - a.x), 19, 96)),
              rightSwing * (1 - smoothstep(abs(x - b.x), 19, 96)),
            )
            const wave = spread * flare * smoothstep(-f, 0.03, 0.82)
            y += wave * (29 - 7 * fast)
            z += wave * (8 + 16 * fast)
            const rear = z + offset * f - 1.8 * room
            const left = leftKick * calfLift(x, y, rear, a, shin[0])
            const right = rightKick * calfLift(x, y, rear, b, shin[1])
            const kick = max(left, right) * flare * smoothstep(-f, 0.03, 0.57)
            const heel = left > right ? shin[0] : shin[1]
            y += kick * (heel.z / 54)
            z -= kick * (heel.y / 54)
          }
          // A moving leg can push the cloth out immediately. When the
          // leg recedes the hem takes a little longer to fall back in.
          if (release && free) {
            const relax = release * free
            const outer = f > 0 ? -1 : 1
            z += outer * relax * min(18, max(0, outer * (pos.getZ(j) - z)))
            y += relax * min(9, max(0, pos.getY(j) - y))
          }
        }
        if (standing && f > 0) {
          // Keep the front pleats straight. The outer folds curve back
          // toward the side seam, with a little ease over the leading knee.
          const drop = smoothstep(t, 0.076, 0.226)
          const breadth = 41.7 + 0.4 * t + 0.44 * offset
          const edge = -breadth * (1 - (1 - f) ** 3)
          // A grade or a slightly different stopping mark can raise the
          // leading knee into an inward fold. Unpress only those folds.
          const limit =
            min(a.z + (x - a.x) ** 2 / 64, b.z + (x - b.x) ** 2 / 64) - 25.4
          const panel =
            edge - roundFold(edge - limit, 4) * smoothstep(t, 0.42, 0.82)
          z = lerp(z, panel, standing * drop * smoothstep(f, 0, 0.56))
        }
        pos.setXYZ(j++, x, y, z)
      }
    }
    // Let the lengthwise tension round off tight turns over the lap.
    // Filter the same line of stitching only, keeping the folded returns.
    const v = pos.array,
      band = strips * 3
    for (let i = 0; i < band; i++) {
      let previous = v[3 * band + i]
      for (let k = 4 * band + i; k < 14 * band; k += band) {
        const value = v[k]
        v[k] = value + 0.29 * (previous + v[k + band] - 2 * value)
        previous = value
      }
    }
    pos.needsUpdate = true
    geometry.computeVertexNormals()
  }
}
