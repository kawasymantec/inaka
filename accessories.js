import { T, group, photo, mesh, line, ball, bake } from './engine.js'
import { heads, portraits } from './headProfile.js'
import { tailor } from './tailoring.js'
const canvas = photo('people')

// Read the fitted head itself. The temple width, slope of the forehead,
// and angle of the bridge vary independently between neighbours.
function measurements(head, id) {
  const [, , top, bottom, pTop, pBottom, ear] = portraits[id]
  const [width, front, rear] = heads[id]
  const portrait = head.getObjectByName('portrait')
  const { position } = portrait.children[0].geometry.attributes
  const toZ = (u) => (55 * (u - ear)) / (pBottom - pTop)
  function depth(x, y) {
    let z = 0
    let closest = Infinity
    for (let j = 0; j < position.count; j++) {
      const fz = 55 * position.getZ(j)
      if (fz >= -5) continue
      const distance =
        (Math.abs(x) - 55 * position.getX(j)) ** 2 +
        (y - (57 + 55 * position.getY(j))) ** 2
      if (distance < closest) {
        z = fz
        closest = distance
      }
    }
    return z
  }
  const temple = (Math.max(...width.slice(5, 9)) * 55) / (bottom - top)
  const brow = Math.min(...front.slice(5, 9).map(toZ))
  const back = Math.max(...rear.slice(5, 9).map(toZ))
  return { depth, temple, brow, back }
}

function glasses(head, fit, measures, variant) {
  const frame = group(head)
  const dark = [0x463329, 0x292626, 0x655345][variant % 3]
  const ring = variant % 2 === 0 ? 2.25 : 3.15
  const y = 57 - (55 * (measures[1] + measures[3])) / 2000 - 0.75
  const edge = Math.max(6.72, (measures[2] - measures[0]) * 0.026)
  const x = edge + 1.23
  const bridge = Math.min(fit.depth(0, y + 1.47) - 0.62, fit.depth(x, y) - 2.14)
  const z = bridge + 1.04
  for (const k of [-1, 1]) {
    const arc = []
    for (let i = 0; i < 24; i++) {
      const t = (Math.PI * i) / 12
      const rounded = (v) => Math.sign(v) * Math.abs(v) ** (2 / ring)
      const u = rounded(Math.cos(t))
      arc.push(
        new T.Vector3(
          k * (x + edge * u),
          y + rounded(Math.sin(t)) * 4.49,
          z + 1.28 * u,
        ),
      )
    }
    const rim = new T.TubeGeometry(
      new T.CatmullRomCurve3(arc, true),
      28,
      0.29,
      5,
      true,
    )
    mesh(frame, rim, dark, 0, 0, 0)
    const hinge = [k * (x + edge), y + 1.2, z + 1.4]
    const temple = [
      k * Math.min(fit.temple - 0.55, x + edge + 1.24),
      y + 1.1,
      z + 6,
    ]
    line(frame, dark, hinge, temple, 0.35, 5)
    line(
      frame,
      dark,
      temple,
      [k * Math.min(16.4, fit.temple - 0.85), y + 0.4, 0.5],
      0.31,
      5,
    )
    ball(frame, 0xba9e6e, ...hinge, 0.46, 0.38, 0.41)
    line(
      frame,
      dark,
      [k * 1.32, y + 1.02, z - 1.27],
      [0, y + 1.7, bridge - 0.32],
      0.31,
      5,
    )
  }
  bake(frame, false)
}

const headbands = [0xfffaf0, 0x263954, 0xbd4232]
const caps = [0x344a52, 0x8a704c, 0x44445b, 0x683f36]
function hat(head, fit, { hat, variant }, measures) {
  const cloth = tailor(canvas)
  const festival = hat === 'festival',
    straw = hat === 'straw'
  const color = festival
    ? headbands[variant % 3]
    : straw
      ? 0xe2bd7a
      : hat === 'safety'
        ? 0xfd681d
        : caps[variant % caps.length]
  const base = new T.Color(color).multiplyScalar(1.38)
  const trim = new T.Color(straw ? 0x49352b : color).multiplyScalar(
    straw ? 1.4 : 0.87,
  )
  const y =
    57 - (55 * (measures[1] + measures[3])) / 2000 + (festival ? 6.49 : 8.12)
  const z = (fit.brow + fit.back) * 0.5
  const w = fit.temple + 1.05,
    d = (fit.back - fit.brow) * 0.5 + 1.24
  const ring = (dy, r, shade = 1, tint = base) => [
    -y - dy,
    r * w,
    r * d,
    0,
    z,
    shade,
    tint,
  ]
  function wrap(rows, segments = 16) {
    cloth.section(
      rows,
      (p, [, , , , , a, tint], s, c, back, i) => {
        p[1] += (c * 1.19 + 0.34 * s) * Math.min(1, i / 3)
        return [
          1658 + (back ? 1 : -1) * 56 * s,
          205 + (140 * i) / (rows.length - 1),
          a,
          tint,
        ]
      },
      segments,
    )
  }
  if (festival) {
    wrap([
      ring(7.8, 0.91, 0.61),
      ring(8.2, 0.994, 0.93),
      ring(7.6, 1, 1.12),
      ring(6.5, 0.99, 0.96),
      ring(5.4, 1.002),
      ring(4.8, 1, 0.89),
      ring(3.1, 1.01, 1.12),
      ring(1.8, 1, 0.92),
      ring(0.2, 1, 0.97),
      ring(-0.25, 0.97, 0.61),
      ring(-0.13, 0.91, 0.42),
    ])
    // Two folded cloth ends at the knot, clear of the jaw as the head turns.
    for (const k of [-1, 1]) {
      cloth.section(
        [
          [0, 2.4, 2],
          [3, 3.61, 2.31],
          [6, 2.41, 1.54],
          [17 + k * 4, 3.03, 1.19],
          [18 + k * 4, 0.3, 0.22],
        ].map(([h, r, a]) => [
          h - y - 5,
          r,
          a,
          k * h * 0.34,
          z + d + 1 + 0.2 * h,
        ]),
        (p, row, s, c, back, i) => [
          1661 + 13 * s,
          224 + 18 * i,
          i === 0 ? 0.65 : 1,
          base,
        ],
        5,
      )
    }
  } else {
    const high = 61 - y
    wrap([
      ring(high, 0.01, 1),
      ring(high - 0.48, 0.34),
      ring(high - 1.9, 0.61),
      ring(high - 4, 0.795),
      ring(high - 6.8, 0.915),
      ring(high - 10, 0.977),
      ring(8.3, 1),
      ring(6.1, 1.01),
      ring(5.86, 1.012, 0.8, trim),
      ring(0.82, 1.022, 1, trim),
      ring(0.5, 1.026, 0.86),
      ring(0, 1.019, 0.75),
      ring(0.25, 0.945, 0.5),
    ])
    if (straw) {
      const brim = [ring(0.58, 0.93, 0.72)]
      for (let i = 0; i <= 14; i++)
        brim.push(
          ring(
            0.45 - 3.89 * (i / 14) ** 1.38,
            1 + 0.052 * i,
            i % 2 === 0 ? 0.93 : 1.08,
          ),
        )
      brim.push(
        ring(-4.1, 1.747, 0.7),
        ring(-4.49, 1.73, 0.56),
        ring(-2.27, 1.42, 0.72),
        ring(-0.43, 1, 0.57),
      )
      wrap(brim, 22)
    } else {
      // Curved, closed bill. The tip slopes gently below the cap's band.
      cloth.section(
        [
          [0, 0.2],
          [0.05, 0.57],
          [0.18, 0.83],
          [0.44, 1],
          [0.8, 0.97],
          [1, 0.7],
          [1.06, 0.25],
          [1.1, 0.01],
        ].map(([a, r]) => [a * 19, 18 * r, 1]),
        (p, [t], s, c) => {
          p[1] = y + 2.55 - 0.12 * t - 0.72 * c - 0.008 * p[0] * p[0]
          p[2] = z - d + 4.25 - t
          return [1656 + 46 * s, 227 + 5 * t, c > 0 ? 0.45 : 0.97, base]
        },
        10,
      )
    }
  }
  cloth.finish(head)
}

export function accessorize(head, clothes, measures) {
  if (!clothes.glasses && !clothes.hat) return
  const fit = measurements(head, clothes.face)
  if (clothes.hat) hat(head, fit, clothes, measures)
  if (clothes.glasses) glasses(head, fit, measures, clothes.variant)
}
