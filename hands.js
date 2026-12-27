import { T, group } from './engine.js'
import { tailor } from './tailoring.js'

// Both pieces meet on this ring. Matching normals, UVs and point order as
// well as position keeps the join invisible when the officer turns his palm.
export function wrist(p, s, c, [x, y, w]) {
  p.normal = [s / 4.84, -0.008, -c / 6.24]
  return [x - (s * 0.24 + (Math.asin(s) * 1.52) / Math.PI) * w, y, 0.989]
}

// Local -Y runs from wrist to knuckles. +X on the right hand is the
// back of the hand, -Z the thumb side. Use the actor's own skin texture
// rather than stretching the edge of a photographed hand around a tube.
const tips = new T.Color(1.052, 0.947, 0.928)
const nail = new T.Color(1.21, 0.972, 1.023)
const rim = new T.Color(1.35, 1.42, 1.54)
const folds = new T.Color(0.97, 0.853, 0.817)
function fingers(part, side, skin, spread, detail, haru = false) {
  const [, [u, v], [wu, wv, ww]] = skin
  const braced = haru && spread
  const n = haru ? 8 : detail ? 5 : 3
  const palmRows = [
    [0, 4.84, 6.24, 0, 0, 0.989],
    [1.3, 4.81, 6.23, 0, 0, 0.989],
    [4, 4.79, 6.51, -0.18 * side, -0.27, 1],
    [8.3, 4.77, 7.85, -0.26 * side, -0.02, 1.037],
    [13, 4.54, 8.54, -0.19 * side, 0.03, 1.03],
    [16.7, 3.91, 8.65, 0, 0.11, 0.986],
    [19.45, 3.18, 8.31, 0, 0.08, 1.043],
    [21, 1.73, 6.91, 0, -0.37, 0.876],
    [21.8, 0.13, 0.29, 0, -0.37, 0.73],
  ]
  if (detail) {
    // The principal folds wrap diagonally across the open palm, while the
    // back of the hand stays rounded and has raised metacarpals.
    for (const d of [2.44, 11.56, 15.78]) {
      const at = palmRows.findIndex((row) => row[0] > d)
      const l = palmRows[at - 1],
        r = palmRows[at]
      const crease = []
      for (const a of [-0.43, 0, 0.43]) {
        const t = (d + a - l[0]) / (r[0] - l[0])
        crease.push([...l.map((v, i) => v + t * (r[i] - v)), a === 0])
      }
      palmRows.splice(at, 0, ...crease)
    }
  }
  part.section(
    palmRows,
    (p, [d, , , , , shade, crease], s, c) => {
      if (!d) return wrist(p, s, c, skin[2])
      const palm = -s * side
      // A fuller thenar eminence opposite the slightly cupped centre.
      if (palm > 0) {
        if (braced)
          p[0] -= side * palm * 0.92 * Math.sin(Math.PI * Math.min(1, d / 20))
        p[0] -=
          side *
          palm *
          (c * 1.66 - 0.29 + 0.88 * Math.sin(Math.PI * c)) *
          Math.sin(d * 0.153)
        const fold =
          d < 5
            ? 0.43 * c
            : d < 13
              ? 1.16 * c + 0.78 * Math.sin(3 * c)
              : -0.61 * c - 0.53 * Math.cos(3 * c)
        p[1] += palm * fold
        if (crease) shade *= 1 - 0.099 * palm * (1 - 0.69 * c * c)
      } else if (detail && d > 4) p[0] -= side * palm * 0.21 * Math.sin(12 * c)
      if (d > 12) p[1] += Math.max(0, -c) * (0.26 * d - 3)
      if (braced) {
        // Taper the outside edge sooner on the little-finger side.
        const ulnar = Math.max(0, -c)
        const taper = T.MathUtils.smoothstep(d, 13.1, 21)
        p[2] *= 1 - 0.16 * ulnar * taper
        p[1] += 1.17 * ulnar * ulnar * taper
        if (s > 0 && d > 13.6) {
          const blend = T.MathUtils.smoothstep(d, 13.6, 20)
          p[0] -= 0.63 * s * blend
          p.normal = [s, -0.33 * blend, -c * (1 - 0.32 * blend)]
        }
      }
      const blend = Math.min(1, Math.max(0, (d - 1) / 10))
      return [
        (wu - ww * s) * (1 - blend) + (u - 7.1 * c - d * 0.26) * blend,
        wv * (1 - blend) + (v + d * 0.68) * blend,
        shade * (1 + palm * 0.045),
        crease && palm > 0.83 ? folds : null,
      ]
    },
    detail ? 10 : 6,
  )
  // Keep the finger boundaries with the mesh for gestures such as
  // picking up a spoon. Nail and knuckle detail changes the vertex count.
  const digits = haru ? [] : null
  for (let i = 0; i < 4; i++) {
    const z = [-6.3, -2.02, 2.23, 6.12][i]
    const base = [17.7, 18.2, 17.6, 15.65][i],
      length = [16.8, 18.3, 17.1, 14.21][i]
    const radius = [2.29, 2.31, 2.09, 1.87][i]
    const slope = [-0.155, -0.039, 0.103, 0.264][i]
    // Keep all four fingertips together as they wrap the side seam.
    const curl = braced
      ? [0.442, 0.322, 0.289, 0.297][i]
      : (1 - spread) * (0.49 + 0.079 * i) + 0.072
    // Two knuckle bends, with a little more curl in the outer fingers.
    const rings = detail
      ? [
          [0, 1.14, 0.82],
          [0.19, 0.98, 1.02],
          [0.359, 0.9, 0.96],
          [0.394, 0.9, 0.854],
          [0.435, 0.97, 1.04],
          [0.537, 0.91, 0.96],
          [0.69, 0.797, 0.894],
          [0.755, 0.823, 1.01],
          [0.881, 0.8, 1.075],
          [0.959, 0.56, 1.04],
          [0.988, 0.36, 0.97],
          [1, 0.063, 0.95],
        ]
      : [
          [0, 1.15, 0.86],
          [0.27, 0.977, 1],
          [0.478, 0.934, 1.046],
          [0.73, 0.805, 0.95],
          [0.921, 0.751, 1.062],
          [1, 0.063, 0.949],
        ]
    // Add the short oval at the nail bed directly to the fingertip.
    // The same vertices then follow every change of grip.
    if (haru) {
      rings[0][1] = 0.94
      rings.splice(
        8,
        2,
        [0.772, 0.818, 0.98],
        [0.787, 0.826, 1.04],
        [0.807, 0.824, 1.043],
        [0.852, 0.812, 1.04],
        [0.914, 0.717, 1.07],
        [0.927, 0.691, 1.07],
        [0.932, 0.67, 1.06],
        [0.95, 0.608, 1.048],
        [0.965, 0.529, 1.045],
      )
    }
    const rows = rings.map(([f, r, light]) => {
      const bend = f < 0.4 ? 0.245 : f < 0.72 ? 0.832 : 1.35
      const near = Math.min(f, 0.4),
        mid = Math.min(Math.max(0, f - 0.4), 0.32),
        far = Math.max(0, f - 0.72)
      const reach = (fn) =>
        length *
        (near * fn(curl * 0.245) +
          mid * fn(curl * 0.832) +
          far * fn(curl * 1.35))
      return [
        base + reach(Math.cos),
        radius * r,
        radius * r * 0.931,
        side * (0.39 - 0.127 * Math.abs(i - 1) - reach(Math.sin)),
        z +
          length *
            f *
            slope *
            (braced ? -0.112 : 0.16 + 0.84 * spread) *
            Math.min(1, 4 * f),
        light,
        bend * curl,
        f,
      ]
    })
    const first = part.section(
      rows,
      (p, [d, w, , , , shade, bend, f], s, c) => {
        p[1] -= s * side * w * Math.sin(bend)
        p[0] -= s * w * (1 - Math.cos(bend))
        let tint = f > 0.535 ? tips : null
        if (haru) {
          const outer = s * side
          if (f < 0.35 && outer > 0) {
            // Ease each knuckle into the back of the hand.
            const lift = (1 - f / 0.35) * outer
            p[0] += side * 0.23 * lift
            const fromPalm = 1 - T.MathUtils.smoothstep(f, 0.13, 0.37)
            p.normal = [
              s + (side - s) * fromPalm,
              -0.28 * outer,
              -c * (1 - fromPalm) + p[2] * 0.089 * fromPalm,
            ]
            shade = T.MathUtils.lerp(shade, 1.015, fromPalm)
            if (f < 0.18) return [u + p[2] * 0.84 - d * 0.26, v + d * 0.68, 1]
          }
          // Give the short nails a flat centre, pale edge and soft cuticle.
          const bed = ((f - 0.869) / 0.09) ** 2 + (c / 0.8) ** 4
          if (outer > 0 && bed <= 1) {
            const edge = f >= 0.932
            tint = edge ? rim : nail
            shade *= edge ? 1.075 : 1.13
            const lift = (0.036 + (1 - outer) * w * 0.48) * (1 - f * 0.28)
            p[0] += lift * side * Math.cos(bend)
            p[1] -= lift * Math.sin(bend)
          } else if (outer > 0 && bed < 1.45) {
            shade *= 0.949
          }
          if (f > 0.35 && f < 0.76 && outer > 0) {
            const crease = Math.min(Math.abs(f - 0.394), Math.abs(f - 0.69))
            shade *=
              1 - 0.086 * (1 - T.MathUtils.smoothstep(crease, 0, 0.055)) * outer
          }
        } else if (f > 0.76 && f < 0.94 && s * side > 0.71) shade *= 1.15
        return [
          u - 8 + s * 2.16 + i * 2.61,
          v + d * 0.43,
          shade * (1 - (haru ? 0.16 : 0.1) * Math.abs(c)),
          tint,
        ]
      },
      n,
    )
    digits?.push({
      first,
      stride: n + 1,
      fractions: rings.map(([f]) => f),
      length,
      curl,
      joints: rings.map(([f]) =>
        f === 0 ? 0 : f < 0.4 ? 1 : f < 0.72 ? 2 : 3,
      ),
    })
  }
  // Along the hand, across the palm, then depth towards the side seam.
  // The thumb stays behind the fingertips without doubling back at the
  // last joint. The same rings interpolate back into the walking hand.
  const thumbPath = braced && [
    [3.4, 2.32, 0.62, 1],
    [6.35, 4.97, 1.55, 1.13],
    [8.2, 8.45, 1.37, 1.13],
    [9.36, 11.88, 1.05, 1.05],
    [10.65, 14.17, 0.78, 0.98],
    [11.16, 14.92, 0.64, 0.98],
    [12.9, 16.72, 0.74, 0.91],
    [14.61, 17.93, 1.05, 0.91],
    [15.19, 18.16, 1.15, 0.91],
    [15.45, 18.29, 1.22, 1],
  ]
  const thumb = [
    [3.4, 1.87, 1.77, 1.33, 3.41, 0.96],
    [7, 3.01, 3.5, 2.12, 5.36, 0.99],
    [10.8, 2.86, 3.06, 3.99, 7.24, 1.02],
    [14.42, 2.39, 2.42, 4.73, 8.55, 0.974],
    [16.9, 2.28, 2.34, 5.08, 9.18, 1.02],
    [17.8, 2.04, 2.19, 5.26, 9.34, 0.84],
    [20.37, 2.1, 2.22, 5.54, 9.43, 1.061],
    [22.5, 1.57, 1.57, 5.55, 9.17, 1],
    [23.1, 0.93, 0.94, 5.48, 9.07, 0.946],
    [23.4, 0.19, 0.14, 5.41, 9, 0.94],
  ].map(([d, w, h, x, z, l], i) => {
    const k = Math.max(0, (d - 6) / 17)
    if (haru) {
      // Sink the thumb's root into the palm and widen the fleshy pad.
      const root = T.MathUtils.smoothstep(14.5 - d, 0, 10.6)
      z -= root * 1.32
      x -= root * 0.87
      h += root * 0.38
      w += root * 0.32
    }
    if (braced) {
      const [along, out, depth, width] = thumbPath[i]
      // The web between the first two digits tapers to the first knuckle.
      h *= width
      w *= i > 2 ? 0.93 : 1
      const prev = thumbPath[Math.max(i - 1, 0)],
        next = thumbPath[Math.min(i + 1, thumbPath.length - 1)]
      const angle = Math.atan2(next[1] - prev[1], next[0] - prev[0])
      return [along, w, h, -side * depth, -out, l, angle, d]
    }
    return [
      d - spread * k * 4.12,
      w,
      h,
      -side * (x - spread * k * 2.3),
      -z - spread * (k * 6.83 + 0.3 * Math.sin(k * 3.1)),
      l,
    ]
  })
  const start = part.section(
    thumb,
    (p, [along, , h, , , a, turn, d = along], s, c) => {
      if (braced) {
        const web = Math.max(0, -c) * Math.max(0, 1 - Math.abs(d - 10.3) / 7.38)
        p[1] -= web * 3.1
        p[1] += h * c * Math.sin(turn)
        p[2] += h * c * (1 - Math.cos(turn))
      } else p[1] += h * c * (0.19 + spread * 0.44)
      // Ease the metacarpal into the fleshy pad at the base of the palm.
      const blend =
        Math.max(0, Math.min(1, (13 - d) / 6)) * Math.max(0, -side * s)
      if (blend > 0) {
        p.normal = [s, -0.34 * (1 - blend), -c * (1 - blend * 0.85)]
        a *= 1 + 0.071 * blend
      }
      if (haru && d <= 14.42) {
        const mix = 1 - T.MathUtils.smoothstep(d, 7, 14.42)
        const across = Math.max(-0.996, Math.min(0.996, p[0] / 5.1))
        const depth = Math.sqrt(1 - across ** 2)
        p.normal = [
          s * (1 - mix) + across * mix,
          -0.22 + 0.31 * mix,
          -c * (1 - mix) - mix * depth * 0.71,
        ]
        const blend = Math.min(1, Math.max(0, (d - 1) / 10))
        const tu =
          (wu - ww * across) * (1 - blend) +
          (u - 7.1 * depth - d * 0.26) * blend
        const tv = wv * (1 - blend) + (v + d * 0.68) * blend
        return [
          T.MathUtils.lerp(u - 2.34 * s - d * 0.34, tu, mix),
          T.MathUtils.lerp(v + d * 0.54, tv, mix),
          T.MathUtils.lerp(a, 1.064, mix),
        ]
      }
      const bed = haru && c > 0.64 && d > 17 && d < 22.6
      return [
        u - 2.34 * s - d * 0.34,
        v + d * 0.54,
        bed ? a * 1.11 : a,
        bed ? (d > 22.2 ? rim : nail) : d > 17 ? tips : null,
      ]
    },
    n + 1,
  )
  if (digits)
    return {
      digits,
      thumb: {
        first: start,
        stride: n + 2,
        rows: thumb.length,
        path: thumb.map((row) => row[0]),
      },
    }
}
const rest = new T.Quaternion()
const stop = new T.Quaternion().setFromEuler(new T.Euler(0.754, 1.381, 0.02))

export function fixedHand(part, side, y, skin, scale) {
  part.origin(y, scale)
  fingers(part, side, skin, 0, false)
}
export function handAt(
  elbow,
  side,
  y,
  sheet,
  skin,
  scale = 1,
  signal = false,
  articulate = false,
) {
  const hand = group(elbow, 0, y, 0)
  const pattern = () =>
    scale > 1.5 ? tailor(sheet, 1312, 1199) : tailor(sheet)
  const palm = pattern()
  const grip = fingers(palm, side, skin, 0, true, scale > 1.5 || articulate)
  const palmMesh = palm.finish(hand)
  if (grip) {
    palmMesh.geometry.userData.grip = grip
    // Same vertices, seams, nail beds and wrist ring as the ordinary
    // hand, with the thumb resting along the side of the blouse.
    if (side > 0)
      hand.openPalm = () => {
        const open = pattern()
        fingers(open, side, skin, 1, true, true)
        return open.pattern().attributes
      }
  }
  palmMesh.scale.setScalar(scale)
  if (!signal) return { hand }
  // The officer alone needs a second shape. Keep the elbow rig intact and
  // interpolate both normals and fingertips while his palm turns outwards.
  const open = pattern()
  fingers(open, side, skin, 1, true)
  const other = open.pattern(),
    geo = palmMesh.geometry
  for (const key of ['position', 'normal'])
    geo.morphAttributes[key] = [other.attributes[key]]
  palmMesh.updateMorphTargets()
  return {
    hand,
    signal(amount) {
      const t = Math.max(0, Math.min(1, amount))
      hand.quaternion.slerpQuaternions(rest, stop, t)
      palmMesh.morphTargetInfluences[0] = t
    },
  }
}
