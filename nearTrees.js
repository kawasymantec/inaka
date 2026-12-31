// The forest atlas carries the long view. Within a few strides add tapered
// stems, low limbs and sprays reaching out of the planes of the crown.
import { leafLight } from './leafLight.js'
import { T, camera, scene, ground, texture } from './engine.js'
import { roadMargin, riverMargin, collides } from './collision.js'
import { paddyLevel } from './irrigation.js'
import { plantRoom, branchLimits } from './planting.js'
import { solar } from './vista.js'
import {
  crownLimit,
  crownReach,
  treeRadii,
  treeFade,
  fadeTreeCard,
  selectTrees,
} from './treeDetail.js'

const { PI, sin, cos, floor, max, min } = Math,
  tau = PI * 2
function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Repeat the same fine gaps in the colour and sun passes. Linear filtering
// turns this tiny field into clumps at roughly the size of individual leaves.
export function leafGaps() {
  const pixels = new Uint8Array(128 * 128 * 4),
    rnd = sequence(526)
  for (let i = 0; i < pixels.length; i++) pixels[i] = rnd() * 256
  const t = new T.DataTexture(pixels, 128, 128)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
const bark = [0, 0, 256, 512],
  bough = [256, 0, 384, 315],
  fern = [256, 315, 384, 197]
const W = 640,
  H = 512
function treesheet(a) {
  const rnd = sequence(7881)
  // Warp overlapping plates of bark with a repeating field. The longer
  // fissures and scattered lichen should still read a few mip levels down.
  const grain = sequence(323),
    field = Float32Array.from({ length: 16384 }, () => grain() - 0.5)
  const value = (i, j) => field[(i & 127) + ((j & 127) << 7)]
  function noise(x, y) {
    const i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j
    return (
      ((1 - u) * value(i, j) + u * value(i + 1, j)) * (1 - v) +
      ((1 - u) * value(i, j + 1) + u * value(i + 1, j + 1)) * v
    )
  }
  const image = a.createImageData(256, H)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < 256; i++) {
      const speck = rnd() - 0.5,
        fine = noise(i * 0.25, j * 0.27),
        knot = noise(i * 0.0625, j * 0.081)
      const u =
        i + 15 * noise(i * 0.037, j * 0.014) + 5 * knot + 1.9 * fine + speck
      const row = floor(u / 11),
        v = (j + 5 * fine + 11 * knot + 32 * value(row, 34)) / 28
      const x = u / 11 - row,
        y = v - floor(v)
      const crack = max(0, 1 - min(4.8 * min(x, 1 - x), 8.2 * min(y, 1 - y)))
      const rim = max(0, 1 - 7.5 * Math.abs(0.22 - x)) * (1 - crack)
      const lichen = min(
        1,
        max(0, (knot + 0.45 * fine + 0.22 * speck - 0.249) * 4.2),
      )
      const moss =
        max(0, j / H - 0.55) *
        max(0, 0.43 + 1.55 * noise(i * 0.04, j * 0.019) + 0.62 * fine)
      const plate = value(row, floor(v))
      const t =
        99 +
        25 * noise(i * 0.061, j * 0.021) +
        37 * plate +
        31 * fine +
        37 * speck +
        24 * rim -
        56 * crack
      const n = (i + j * 256) * 4
      image.data[n] = t + 6 + 35 * lichen - moss * 62
      image.data[n + 1] = t - 4 + 54 * lichen - moss * 8
      image.data[n + 2] = t - 15 + 47 * lichen - moss * 45
      image.data[n + 3] = 255
    }
  a.putImageData(image, 0, 0)
  function twig(x, y, X, Y, w, tint) {
    a.lineWidth = w
    a.strokeStyle = tint
    a.beginPath()
    a.moveTo(x, y)
    a.quadraticCurveTo(0.52 * x + 0.48 * X, Y - 4, X, Y)
    a.stroke()
  }
  function blade(x, y, turn, d, r, hue, light) {
    a.save()
    a.translate(x, y)
    a.rotate(turn)
    a.beginPath()
    a.moveTo(0, 0)
    a.quadraticCurveTo(-r, 0.27 * d, 0, d)
    a.quadraticCurveTo(r * 1.29, 0.69 * d, 0, 0)
    a.fillStyle = 'hsl(' + hue + ',40%,' + light + '%)'
    a.fill()
    a.beginPath()
    a.moveTo(0, 0)
    a.quadraticCurveTo(r * 1.29, 0.69 * d, 0, d)
    a.fillStyle = '#182f1480'
    a.fill()
    a.restore()
  }
  a.save()
  a.translate(256, 0)
  // A drooping tip with short secondary shoots. Only its woody attachment
  // meets the parent bough, leaving air between the individual leaflets.
  for (let i = 0; i < 22; i++) {
    const angle = i * 2.39996,
      rad = 0.36 + 0.63 * rnd()
    const x = 188 + rad * 131 * sin(angle),
      y = 143 + rad * 102 * cos(angle)
    twig(191, 104, x, y, 1.6 + rnd(), '#473b22')
    for (let j = 0; j < 19; j++) {
      const X = x + (rnd() - 0.5) * 59,
        Y = y + (rnd() - 0.45) * 45
      twig(x, y, X, Y, 1.04, '#4d5525')
      blade(
        X,
        Y,
        (rnd() - 0.5) * 3.77,
        8 + rnd() * 15,
        4 + rnd() * 7,
        77 + 28 * rnd(),
        22 + 20 * rnd() + 7 * (1 - Y / 250),
      )
    }
  }
  a.restore()
  // Sedge, a few dry seed heads and fresh broad leaves in the tree shade.
  a.save()
  a.translate(256, 315)
  for (let i = 0; i < 530; i++) {
    const u = 56 + 272 * rnd(),
      v = 191 - rnd() * 17,
      h = (0.26 + rnd() * 0.61) * (1 - 0.003 * Math.abs(u - 192))
    const x = u + 59 * (rnd() - 0.5) + 0.12 * (u - 192),
      y = v - 166 * h
    const dry = i % 19 === 0
    a.beginPath()
    a.moveTo(u, v)
    a.quadraticCurveTo(0.81 * u + 0.19 * x, y - 18, x, y)
    a.quadraticCurveTo(0.82 * u + 0.18 * x + 4 + rnd() * 7, y - 8, u, v)
    a.fillStyle =
      'hsl(' +
      (dry ? 44 : 68 + rnd() * 29) +
      ',38%,' +
      (18 + 17 * h + 12 * rnd()) +
      '%)'
    a.fill()
    if (dry) twig(x, y, x + 7, y - 14, 2.5, '#bca361')
    if (!(i % 5))
      blade(
        u,
        v - 8,
        PI + (rnd() - 0.5) * 2.11,
        19 + 51 * rnd(),
        6 + 16 * rnd(),
        84 + rnd() * 24,
        26 + 16 * rnd(),
      )
  }
  const shade = a.createLinearGradient(0, 0, 0, 193)
  shade.addColorStop(0.45, '#141b0500')
  shade.addColorStop(1, '#111909b9')
  a.globalCompositeOperation = 'source-atop'
  a.fillStyle = shade
  a.fillRect(0, 0, 384, 197)
  a.restore()
}

// One reusable mesh per silhouette. Coordinates are fractions of tree height.
// The two faces of each spray are folded, with their tips below the branch.
// Reuse the actual lower joints when generating the detachable crown.
// Each entry is shared by every tree of the same species.
const upperKind = [8, 10, 11, 9]
const forksByKind = new Map()
function form(kind, mature = false) {
  const pos = [],
    uv = [],
    color = [],
    index = [],
    offsets = []
  const rnd = sequence(5405 + kind * 121)
  function point(x, y, z, cell, u, v, l, dx = 0, dy = 0, dz = 0) {
    const k = pos.length / 3
    pos.push(x, y, z)
    offsets.push(dx, dy, dz)
    uv.push(
      (cell[0] + 3 + (cell[2] - 6) * u) / W,
      1 - (cell[1] + 3 + (cell[3] - 6) * (1 - v)) / H,
    )
    color.push(l, l, l)
    return k
  }
  const axis = new T.Vector3(0, 1, 0),
    pointOnRing = new T.Vector3(),
    toward = new T.Quaternion()
  function taper(rows, sides, branch = false) {
    for (let j = 0; j < rows.length; j++) {
      const [x, y, z, r, v] = rows[j]
      if (branch) {
        const from = rows[max(0, j - 1)],
          to = rows[min(rows.length - 1, j + 1)]
        pointOnRing
          .set(to[0] - from[0], to[1] - from[1], to[2] - from[2])
          .normalize()
        toward.setFromUnitVectors(axis, pointOnRing)
      }
      for (let i = 0; i <= sides; i++) {
        const u = i / sides,
          a = tau * u,
          rad =
            r *
            (1 + 0.083 * sin(3 * a + 0.56 * j) + 0.041 * cos(5 * a + 0.83 * j))
        const p = pointOnRing.set(sin(a) * rad, 0, cos(a) * rad)
        if (branch) p.applyQuaternion(toward)
        const k = point(
          x + p.x,
          y + p.y,
          z + p.z,
          bark,
          u,
          v,
          (0.58 + 0.4 * v + 0.085 * sin(3 * a + j * 1.55)) *
            (mature ? 0.65 + 0.36 * y : 1),
        )
        if (i && j)
          index.push(
            k - sides - 2,
            k - sides - 1,
            k - 1,
            k - 1,
            k - sides - 1,
            k,
          )
      }
    }
  }
  const cedar = kind === 7 || kind === 9,
    fullCrown = kind >= 6
  let sprayIndex = 0
  function spray(x, y, z, angle, w, h, cell, tint) {
    const c = cos(angle),
      s = sin(angle),
      grass = cell === fern
    // Vary the pitch around each branch tip. A fan of leaves must also
    // have depth seen from the bank below, or from above on the path.
    let pitch = 0
    if (fullCrown) {
      const n = sprayIndex++,
        turn = n * 2.399,
        layer = n % (cedar ? 2 : 3)
      pitch =
        layer === 0
          ? 0.33 + 0.43 * sin(turn * 5.9)
          : layer === 1
            ? -0.91 + 0.32 * cos(turn * 2.42)
            : 1.12 + 0.34 * sin(turn * 3.24)
      // Bake diffuse occlusion under the crown and near the trunk into
      // the shared mesh. Direct sunlight still follows the summer clock.
      const rim = Math.hypot(x, z) / (cedar ? 0.23 : 0.34)
      const exposure = min(1, 0.72 * rim + 0.88 * y)
      tint *= (0.89 + 0.075 * sin(n * 2.49)) * (0.71 + 0.29 * exposure)
      w *= 1.08
      h *= 1.08
    }
    for (let j = 0; j <= 1; j++)
      for (let i = 0; i <= 2; i++) {
        const u = i * 0.5,
          wing = u - 0.5
        const across = wing * w
        let depth =
          w *
          ((grass ? 0.16 : 0.29) * Math.abs(wing) -
            0.14 * (j - (grass ? 0.09 : 0.64)))
        let rise =
          h *
          (j - (grass ? 0.12 : 0.61) - Math.abs(wing) * (grass ? 0.14 : 0.38))
        if (fullCrown) {
          const lift = rise + 0.13 * Math.hypot(across, rise, depth)
          rise = lift * cos(pitch) - depth * sin(pitch)
          depth = lift * sin(pitch) + depth * cos(pitch)
        }
        const dx = c * across + s * depth,
          dz = c * depth - s * across
        const k = point(
          x + dx,
          y + rise,
          z + dz,
          cell,
          u,
          j,
          tint * (0.58 + 0.42 * j),
          dx,
          rise,
          dz,
        )
        if (fullCrown) {
          color[3 * k] *= 1.065
          color[3 * k + 2] *= 0.87
        }
        if (j && i) index.push(k - 4, k - 3, k - 1, k - 1, k - 3, k)
      }
  }
  if (kind >= 8) {
    // The existing woodland models end in a 42% or 50% high trunk.
    // Continue from that exact joint, keeping every lower fork in place.
    const pine = kind === 10
    const root = pine ? 0.495 : 0.418
    const top = [
      [0.004, root, 0, 0.009, 0.42],
      [-0.012, 0.633, 0.009, 0.006, 0.66],
      [0.019, 0.837, -0.011, 0.004, 0.83],
      [0.01, 0.943, 0.004, 0.001, 1],
    ]
    taper(top, 6)
    // Split the first limbs again before they meet the sunlit canopy.
    // Without these side shoots the close view exposes bare spokes.
    for (const [a, joint, x, tip, z, light] of forksByKind.get(kind)) {
      for (const side of [-1, 1]) {
        const b = a + side * (0.63 + 0.86 * rnd())
        const span = 0.085 + 0.103 * rnd()
        const X = joint[0] + span * sin(b)
        const Y = joint[1] + 0.119 * rnd() - 0.025
        const Z = joint[2] + span * cos(b)
        taper(
          [joint.slice(0, 3).concat(0.0038, 0.48), [X, Y, Z, 0.0009, 0.92]],
          3,
          true,
        )
        for (let j = 0; j < 3; j++) {
          const t = j === 2 ? 0.64 : 0.94
          const w = (cedar ? 0.18 : 0.254) * (0.89 + 0.3 * rnd())
          spray(
            X * t + (j === 2 ? x : joint[0]) * (1 - t),
            Y * t +
              (j === 2 ? tip : joint[1]) * (1 - t) +
              0.065 * rnd() -
              0.024,
            Z * t + (j === 2 ? z : joint[2]) * (1 - t),
            b + 2.42 * j,
            w,
            w * (cedar ? 0.61 : 0.86),
            bough,
            light * (0.78 + 0.41 * rnd()),
          )
        }
      }
    }
    const n = cedar ? 21 : pine ? 13 : 19
    for (let j = 0; j < n; j++) {
      const f = (j + 0.55 * rnd()) / n
      const a = j * 2.4 + 0.47 * rnd()
      const y = root + 0.407 * f - (pine ? 0.044 * f : 0)
      const i = top.findIndex((p) => p[1] > y)
      const A = top[i - 1],
        B = top[i],
        r = (y - A[1]) / (B[1] - A[1])
      const x = A[0] + r * (B[0] - A[0]),
        z = A[2] + r * (B[2] - A[2])
      const length =
        (cedar
          ? 0.245 * (1 - 0.74 * f)
          : pine
            ? 0.292 * (1 - 0.5 * f)
            : 0.337 * (1 - 0.55 * f * f)) *
        (0.77 + 0.35 * rnd())
      const X = x + sin(a) * length,
        Z = z + cos(a) * length
      const Y = y + (cedar ? 0.015 : pine ? 0.071 : 0.096) + rnd() * 0.056
      const mid = [
        x + sin(a + 0.15) * length * 0.48,
        y + (Y - y) * 0.62,
        z + cos(a + 0.15) * length * 0.48,
        0.003,
        0.65,
      ]
      taper(
        [[x, y, z, 0.006 - 0.003 * f, 0.45], mid, [X, Y, Z, 0.001, 0.96]],
        3,
        true,
      )
      for (let m = 0; m < (cedar ? 4 : 6); m++) {
        const b = a + m * 2.4
        const spread = m % 3 === 0 ? 0 : 0.062
        const size =
          (cedar ? 0.214 : pine ? 0.217 : 0.276) *
          (0.85 + 0.29 * rnd()) *
          (1 - 0.19 * f)
        spray(
          (m < 2 ? mid[0] : X) + spread * sin(b),
          (m < 2 ? mid[1] : Y) + rnd() * 0.078 - 0.027,
          (m < 2 ? mid[2] : Z) + spread * cos(b),
          b,
          size,
          size * (pine ? 0.64 : 0.85),
          bough,
          (0.68 + 0.4 * rnd()) * (0.84 + 0.4 * f),
        )
      }
    }
    for (let i = 0; i < 8; i++)
      spray(
        0.054 * sin(i * 2.4),
        0.914 + 0.04 * rnd(),
        0.054 * cos(i * 2.4),
        i * 2.4,
        0.2,
        0.16,
        bough,
        1.18,
      )
  } else if (fullCrown) {
    // These trees replace the whole crossed silhouette. Continue the
    // trunk through the leader, with an upright, narrower habit for sugi.
    const radius = cedar ? 0.017 : 0.024
    const trunk = [
      [0, -0.075, 0, radius * 2.3, 0],
      [0, 0.004, 0, radius * 1.49, 0.09],
      [0.003, 0.075, -0.005, radius * 1.15, 0.22],
      [0.006, 0.158, -0.012, radius, 0.4],
      [
        cedar ? 0.002 : -0.029,
        0.288,
        cedar ? -0.01 : 0.004,
        radius * 0.78,
        0.56,
      ],
      [
        cedar ? 0.004 : 0.035,
        0.477,
        cedar ? -0.015 : 0.017,
        radius * 0.55,
        0.74,
      ],
      [-0.01, 0.682, -0.009, radius * 0.28, 0.88],
      [0.012, 0.904, -0.008, 0.003, 1],
    ]
    taper(trunk, 8)
    for (let j = 0; j < 5; j++) {
      const a = ((j + 0.4 * rnd()) * tau) / 5,
        x = radius * sin(a),
        z = radius * cos(a)
      taper(
        [
          [x * 3.6, -0.025, z * 3.6, radius * 0.69, 0],
          [x * 1.6, 0.013, z * 1.6, radius * 0.55, 0.11],
          [0.002, 0.102, -0.006, radius * 0.71, 0.29],
        ],
        4,
      )
    }
    const count = cedar ? 23 : 14,
      forks = cedar ? 2 : 3
    for (let j = 0; j < count; j++) {
      const f = (j + 0.62 * rnd()) / count,
        a = j * 2.4 + 0.33 * rnd()
      const h = cedar ? 0.24 + f * 0.622 : 0.13 + 0.632 * f
      const t = trunk.findIndex((row) => row[1] > h)
      const from = trunk[t - 1],
        to = trunk[t],
        u = (h - from[1]) / (to[1] - from[1])
      const root = from.map((v, i) => v + (to[i] - v) * u)
      const span = cedar
        ? 0.243 - 0.165 * f
        : 0.3 + 0.092 * sin(f * 4.05) - 0.124 * f
      const reach = span * (0.84 + 0.28 * rnd()),
        lift = cedar ? 0.047 + 0.038 * rnd() : 0.143 + 0.123 * rnd() - 0.085 * f
      const r = root[3] * (cedar ? 0.4 : 0.68)
      const X = root[0] + reach * 0.46 * sin(a - 0.129),
        Y = h + lift * 0.72,
        Z = root[2] + reach * 0.46 * cos(a - 0.129)
      const endX = root[0] + reach * sin(a),
        endY = h + lift,
        endZ = root[2] + reach * cos(a)
      taper(
        [
          [root[0], h, root[2], r, 0.28],
          [X, Y, Z, r * 0.68, 0.54],
          [endX, endY, endZ, r * 0.18, 0.97],
        ],
        cedar ? 3 : 4,
        true,
      )
      for (let k = 0; k < forks; k++) {
        const b = a + [0, 1, -1][k] * (0.48 + 0.73 * rnd())
        const side = k ? (0.63 + 0.32 * rnd()) * reach * 0.5 : 0
        const x = k ? X + side * sin(b) : endX,
          y = k ? Y + 0.089 * rnd() - 0.023 : endY,
          z = k ? Z + side * cos(b) : endZ
        if (k)
          taper(
            [
              [X, Y, Z, r * 0.39, 0.42],
              [x, y, z, r * 0.11, 0.88],
            ],
            3,
            true,
          )
        for (let m = 0; m < forks; m++) {
          const turn = b + m * 2.27 + 0.42 * rnd()
          const size =
            (cedar ? 0.22 - 0.106 * f : 0.23 - 0.029 * f) *
            (0.85 + 0.42 * rnd())
          const spread = m ? 0.28 * size : 0
          spray(
            x + sin(turn) * spread,
            y + 0.07 * rnd() - 0.019,
            z + cos(turn) * spread,
            turn,
            size,
            size * (cedar ? 0.795 : 0.68),
            bough,
            (0.84 + 0.47 * rnd()) * (0.72 + 0.37 * f),
          )
        }
      }
    }
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4
      spray(
        0.06 * cos(a),
        0.89 + 0.053 * rnd(),
        0.06 * sin(a),
        a,
        0.21,
        0.161,
        bough,
        1.2,
      )
    }
  } else if (kind === 4) {
    for (let j = 0; j < 3; j++)
      spray(0, 0, 0, j * 1.09, 1, 0.39 + 0.11 * rnd(), fern, 0.91 + j * 0.07)
  } else {
    const oak = kind === 0 || kind === 5,
      pine = kind === 1,
      fir = kind === 3
    const oakRadius = mature ? 0.0167 : 0.021
    const r = oak ? oakRadius : pine ? 0.0156 : fir ? 0.015 : 0.0176
    const length = oak ? 0.332 : pine ? 0.274 : fir ? 0.263 : 0.343
    const liftAtTip = oak ? 0.114 : pine ? 0.063 : fir ? 0.005 : 0.113
    const start = oak ? 0.104 : pine ? 0.205 : fir ? 0.116 : 0.168
    const X = oak ? -0.008 : pine ? -0.024 : 0.003
    const trunk = [
      [0, -0.061, 0, 2.33 * r, 0],
      [0, 0.007, 0, r * 1.56, 0.132],
      [0.003, 0.043, -0.002, r * 1.18, 0.25],
      [X * 0.44, start, 0, r, 0.5],
      [X, start + 0.106, 0.007, r * 0.73, 0.72],
      [0.004, pine ? 0.495 : 0.418, 0, r * 0.4, 1],
    ]
    taper(trunk, 10)
    // Buttress roots taper into the soil rather than stopping at a plane.
    for (let j = 0; j < 5; j++) {
      const a = (tau * (j + 0.28 * rnd())) / 5
      taper(
        [
          [sin(a) * r * 2.5, -0.043, cos(a) * r * 2.5, r * 0.73, 0],
          [sin(a) * r * 1.21, 0.012, cos(a) * r * 1.21, r * 0.53, 0.19],
          [0.002, 0.069, 0, r * 0.7, 0.39],
        ],
        4,
      )
    }
    const forks = []
    if (kind < 4) forksByKind.set(upperKind[kind], forks)
    const count = fir ? 12 : 10
    for (let i = 0; i < count; i++) {
      const t = (i + (mature ? 0.78 * rnd() : 0.21)) / count,
        a = 2.39996 * i + (mature ? 1.2 : 0.59) * rnd()
      const reach =
        (mature ? 0.236 + 0.097 * rnd() : length) *
        (0.81 + 0.27 * rnd()) *
        (fir ? 1 - 0.39 * t : 1)
      const rise = start + 0.032 + t * 0.241
      const tip =
        rise + (mature ? 0.049 + 0.108 * rnd() : liftAtTip) + 0.048 * rnd()
      const x = sin(a) * reach,
        z = cos(a) * reach
      const fork = rise - 0.029
      const j = trunk.findIndex((row) => row[1] >= fork)
      const from = trunk[j - 1],
        to = trunk[j],
        p = (fork - from[1]) / (to[1] - from[1])
      const forkX = from[0] + p * (to[0] - from[0]),
        forkZ = from[2] + p * (to[2] - from[2])
      const elbow = 0.025 * sin(6.2 * a),
        lift = 0.017 * cos(4.1 * a)
      const joint = [
        x * 0.47 + cos(a) * elbow,
        tip - 0.039 + lift,
        z * 0.47 - sin(a) * elbow,
        r * 0.34,
        0.7,
      ]
      taper(
        [
          [forkX, fork, forkZ, r * (mature ? 0.39 + 0.23 * rnd() : 0.58), 0.42],
          joint,
          [x, tip, z, r * 0.125, 1],
        ],
        4,
        true,
      )
      if (kind < 4) forks.push([a, joint, x, tip, z, 0.85 + 0.35 * t])
      // The largest limbs reach eight metres on the steep lower bank.
      // Fork them in both directions so the underside carries leaves too.
      if (mature)
        for (let side = -1; side <= 1; side += 2) {
          const b = a + side * (0.78 + 0.94 * rnd())
          const span = 0.081 + 0.089 * rnd()
          const u = joint[0] + span * sin(b),
            v = joint[1] + 0.108 * rnd() - 0.032,
            w = joint[2] + span * cos(b)
          const mid = [
            joint[0] + 0.57 * span * sin(b - 0.24 * side),
            (joint[1] + v) * 0.5 + 0.019 * (rnd() - 0.5),
            joint[2] + 0.57 * span * cos(b - 0.24 * side),
            0.0021,
            0.65,
          ]
          taper(
            [
              [joint[0], joint[1], joint[2], 0.0034, 0.27],
              mid,
              [u, v, w, 0.0007, 0.92],
            ],
            3,
            true,
          )
          for (let l = 0; l < 5; l++) {
            const turn = b + 2.39996 * l
            const f = l < 2 ? 0.12 : 0.88
            const size = 0.176 + 0.134 * rnd()
            spray(
              mid[0] + (u - mid[0]) * f + 0.025 * sin(turn),
              mid[1] + (v - mid[1]) * f + 0.037 * rnd() - 0.016,
              mid[2] + (w - mid[2]) * f + 0.025 * cos(turn),
              turn + 1.09,
              size,
              size * 0.78,
              bough,
              (0.49 + 0.35 * rnd()) * (0.76 + 0.35 * t),
            )
          }
        }
      const width = (fir ? 0.162 : 0.198) + rnd() * 0.081
      for (let j = 0; j < 2; j++)
        spray(
          x,
          tip,
          z,
          a + 1.48 * j,
          width,
          width * (fir ? 0.59 : 0.726),
          bough,
          (0.93 + 0.21 * rnd()) * (oak ? 0.74 : 1),
        )
    }
    if (kind === 5) {
      // The shrine trail climbs through these low crowns. Continue the
      // bole from the last fork to the leader and grow staggered sprays
      // around the whole tree, including the underside seen from the steps.
      const top = [
        trunk.at(-1),
        [-0.009, 0.617, 0.017, 0.007, 0.79],
        [0.026, 0.811, -0.008, 0.004, 0.65],
        [0.045, 0.876, 0.013, 0.001, 0.53],
      ]
      taper(top, 6)
      for (let j = 0; j < 24; j++) {
        const a = j * 2.39996 + rnd() * 0.36
        const t = (j + 0.41) / 24
        const y = 0.431 + 0.378 * t
        const f = y > top[1][1] ? 1 : 0
        const from = top[f],
          to = top[f + 1]
        const l = (y - from[1]) / (to[1] - from[1])
        const x = from[0] + l * (to[0] - from[0])
        const z = from[2] + l * (to[2] - from[2])
        const span = (0.249 + 0.083 * rnd()) * (1 - 0.78 * t * t)
        const tip = y + 0.048 + 0.046 * rnd() - 0.022 * t
        const elbowX = x + span * 0.45 * sin(a + 0.156)
        const elbowZ = z + span * 0.45 * cos(a + 0.156)
        const X = x + span * sin(a),
          Z = z + span * cos(a)
        taper(
          [
            [x, y, z, 0.006 - 0.003 * t, 0.53],
            [elbowX, tip - 0.029, elbowZ, 0.003, 0.68],
            [X, tip, Z, 0.0011, 1],
          ],
          3,
          true,
        )
        for (let k = mature ? -2 : 0; k < 6; k++) {
          const b = a + 2.41 * k
          const r =
            k < 0 ? 0.022 : k === 0 ? -0.177 * span : 0.043 + 0.063 * rnd()
          const w = (0.197 + 0.093 * rnd()) * (1 - 0.35 * t * t)
          spray(
            (k < 0 ? elbowX : X) + r * sin(b),
            tip + 0.081 * rnd() - (k < 0 ? 0.069 : 0.034),
            (k < 0 ? elbowZ : Z) + r * cos(b),
            b + 0.73,
            w,
            w * (0.74 + 0.25 * rnd()),
            bough,
            (0.706 + 0.295 * rnd()) * (0.72 + 0.37 * t),
          )
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  for (const [key, data, n] of [
    ['uv', uv, 2],
    ['color', color, 3],
    ['tipOffset', offsets, 3],
  ])
    geo.setAttribute(
      key,
      new T.Float16BufferAttribute(data.map(T.DataUtils.toHalfFloat), n),
    )
  geo.setIndex(index)
  geo.computeVertexNormals()
  const normal = Int8Array.from(geo.attributes.normal.array, (v) =>
    Math.round(v * 127),
  )
  geo.setAttribute('normal', new T.Int8BufferAttribute(normal, 3, true))
  return geo
}

// Apply after wind to the silhouette, the detailed forks and their shadows.
// Close to a wall the outer growth curves in smoothly. The stem and the
// side facing open ground retain their original position and spread.
export const prune = `
    if(dot(wallGap,wallGap)>0.){
      vec2 arm=(instanceMatrix*vec4(transformed.x,0.,transformed.z,0.)).xz;
      float reach=max(dot(arm,wallGap.xy),dot(arm,wallGap.zw));
      if(reach>.8) transformed.xz*=(1.-.04/(reach-.6))/reach;
    }
`
// Old crossed cards can be individual meshes or packed instances. Match
// the same roots used for the new crowns, even in the sun's depth pass.
const cardDepths = new WeakMap()
const cardRoot = `
  #ifdef USE_INSTANCING
    vec2 treeRoot=(modelMatrix*instanceMatrix)[3].xz;
  #else
    vec2 treeRoot=modelMatrix[3].xz;
  #endif
`
export function shadeGardenTree(mat) {
  mat.onBeforeCompile = (shader) =>
    fadeTreeCard(shader, camera.position, false, cardRoot)
  const depth = new T.MeshDepthMaterial({
    map: mat.map,
    alphaTest: mat.alphaTest,
    side: mat.side,
    depthPacking: T.RGBADepthPacking,
  })
  depth.onBeforeCompile = (shader) =>
    fadeTreeCard(shader, camera.position, true, cardRoot)
  cardDepths.set(mat, depth)
}
export function bindTreeDepth(mesh) {
  const depth = cardDepths.get(mesh.material)
  if (depth) mesh.customDepthMaterial = depth
}

function wind(shader, shadow = false) {
  // Every branch keeps its full size. Only coverage changes. Full-time
  // bank trees and the small plants have no distance fade here.
  shader.vertexShader = 'attribute float treeBand;\n' + shader.vertexShader
  treeFade(
    shader,
    `
    float dTree=distance(treeRadii.xy,instanceMatrix[3].xz);
    float limit=treeRadii.${shadow ? 'w' : 'z'};
    treeOpacity=treeBand<.5?1.:
      treeBand<1.5?1.-smoothstep(17.,30.4,dTree):
      treeBand<2.5?1.-smoothstep(15.,23.6,dTree):
      1.-smoothstep(limit-2.8,limit,dTree);
  `,
  )
  shader.uniforms.drift = solar.drift
  shader.uniforms.showers = solar.showers
  shader.vertexShader =
    'uniform float drift,showers; attribute vec3 tipOffset; attribute vec4 wallGap;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    if(uv.x>.4){
      float phase=drift*298.+dot(instanceMatrix[3].xz,vec2(.148,.227));
      float gust=sin(phase+position.z*3.)+.32*sin(phase*2.4+position.x*6.);
      float flex=position.y*9.;
      if(uv.y>.39){
        // The tallest cedars are 29 m high. Limit the size of the sprays
        // around their actual branch tips, keeping leaf blades under 18 cm.
        float size=11.6/max(instanceMatrix[1].y,11.6);
        if(treeBand>2.5)size=max(.73,size);
        transformed+=tipOffset*(size-1.);
        flex=3.7*length(tipOffset)*size;
      }
      float wave=gust*(.0029+.0041*showers)*flex;
      transformed.x+=wave;
      transformed.z+=wave*(uv.y>.39?.61:.071);
    }` + prune,
    )
}

const map = texture(W, H, treesheet)
const brush = new T.MeshLambertMaterial({
  vertexColors: true,
  map,
  alphaTest: 0.398,
  alphaToCoverage: true,
  side: T.DoubleSide,
})
brush.onBeforeCompile = (shader) => {
  wind(shader)
  leafLight(shader, 'step(.4,vMapUv.x)')
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `
    #include <normal_fragment_begin>
    if(vMapUv.x>.4)normal=normalize(.43*normal+mat3(viewMatrix)*vec3(0.,1.,0.));`,
  )
}
const depth = new T.MeshDepthMaterial({
  map,
  alphaTest: 0.42,
  depthPacking: T.RGBADepthPacking,
  side: T.DoubleSide,
})
depth.onBeforeCompile = (shader) => wind(shader, true)

// Keep only a moving neighbourhood of detailed instances. The renderer
// visits LOD.update before uploading the buffers, including on the first
// frame after a teleport. Reflections do not repopulate them for each face.
const patch = new T.LOD()
const parts = Array.from({ length: 12 }, (_, kind) => {
  const detailed = kind >= 6
  const o = new T.InstancedMesh(
    form(kind),
    brush,
    detailed ? crownLimit : kind === 4 ? 288 : 76,
  )
  const band = detailed ? 3 : kind === 5 ? 2 : kind === 4 ? 0 : 1
  o.geometry.setAttribute(
    'treeBand',
    new T.InstancedBufferAttribute(new Uint8Array(o.count).fill(band), 1),
  )
  if (detailed) {
    o.layers.set(1)
    // The closest instances are always first. Submit just that prefix
    // to the sun, reusing the colour mesh, texture and instance buffer.
    o.onBeforeShadow = function () {
      this.count = this.shadowCount
    }
    o.onAfterShadow = function () {
      this.count = this.viewCount
    }
  }
  o.geometry.setAttribute(
    'wallGap',
    new T.InstancedBufferAttribute(new Float32Array(o.count * 4), 4).setUsage(
      T.DynamicDrawUsage,
    ),
  )
  o.castShadow = kind !== 4
  o.receiveShadow = true
  o.customDepthMaterial = depth
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  o.frustumCulled = false
  o.count = 0
  o.name = 'Tree detail ' + kind
  patch.add(o)
  return o
})
// On the steep bank we look *down* through the crowns from the bridge.
// Keep this stand in one fixed LOD with its own low, spreading branches.
export function bankOaks(count) {
  const geometry = form(5, true)
  geometry.setAttribute(
    'treeBand',
    new T.InstancedBufferAttribute(new Uint8Array(count), 1),
  )
  geometry.setAttribute(
    'wallGap',
    new T.InstancedBufferAttribute(new Float32Array(count * 4), 4),
  )
  const o = new T.InstancedMesh(geometry, brush, count)
  o.castShadow = o.receiveShadow = true
  o.customDepthMaterial = depth
  o.count = 0
  return o
}
forksByKind.clear()
const model = new T.Object3D(),
  cells = new Map()
const key = (x, z) => floor(x / 32) * 1000 + floor(z / 32)
export function registerGardenTree(x, z, h, angle, kind) {
  underTree(x, ground(x, z), z, h, angle, kind)
}
export function underTree(x, y, z, h, angle, kind) {
  const k = key(x, z)
  if (!cells.has(k)) cells.set(k, [])
  cells.get(k).push(x, y, z, h, angle, kind)
}
function grow(kind, x, y, z, angle, w, h) {
  const part = parts[kind]
  if (part.count >= part.instanceMatrix.count) return
  if (kind !== 4) {
    const room = branchLimits(
      part.geometry.attributes.wallGap,
      part.count,
      x,
      z,
      h,
    )
    w = Math.min(w, room * 1.82)
  }
  model.position.set(x, y, z)
  model.rotation.y = angle
  model.scale.set(w, h, w)
  model.updateMatrix()
  part.setMatrixAt(part.count++, model.matrix)
}
function grasses(x, z, phase, show) {
  for (let j = 0; j < 7; j++) {
    const a = phase + j * 2.39996,
      r = 0.49 + 0.22 * j + 0.11 * cos(5.6 * a)
    const X = x + r * sin(a),
      Z = z + r * cos(a)
    if (
      roadMargin(X, Z) > -0.76 ||
      riverMargin(X, Z) > -0.75 ||
      paddyLevel(X, Z) !== undefined ||
      plantRoom(X, Z) < 0.62 ||
      collides(X, Z, 0.21)
    )
      continue
    const y = ground(X, Z)
    const w = (0.725 + 0.331 * sin(a * 4.73)) * show
    const rise = max(
      Math.abs(ground(X + 0.33 * w, Z) - y),
      Math.abs(ground(X - 0.33 * w, Z) - y),
      Math.abs(ground(X, Z + 0.33 * w) - y),
      Math.abs(ground(X, Z - 0.33 * w) - y),
    )
    if (rise > 0.165) continue
    grow(
      4,
      X,
      y - 0.008 - rise * 0.54,
      Z,
      a,
      w,
      w * (0.74 + 0.19 * cos(a * 2.7)),
    )
  }
}
// Refresh the small detail selection independently of the bigger grass
// and trunk buffers. A guard band covers motion between spatial queries.
const nearby = []
let lastX = 1e5,
  lastZ = 1e5
function around(x, z) {
  if ((x - lastX) ** 2 + (z - lastZ) ** 2 < 0.18) return false
  nearby.length = 0
  lastX = x
  lastZ = z
  for (let i = 0; i < 6; i++) parts[i].count = 0
  const center = key(x, z)
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const group = cells.get(center + 1000 * a + b)
      if (!group) continue
      for (let i = 0; i < group.length; i += 6) {
        const X = group[i],
          Z = group[i + 2],
          dist = (X - x) ** 2 + (Z - z) ** 2
        if (dist >= 31 * 31) continue
        const h = group[i + 3],
          angle = group[i + 4],
          d = Math.sqrt(dist)
        const kind = group[i + 5]
        // The short trail trees have their own understory and their whole
        // crown switches back to the grove mesh by 23 metres.
        if (kind === 5 && d >= 25) continue
        if (kind >= 0 && kind !== 5 && d < crownReach + 0.5) {
          const model = kind >= 6 ? kind : upperKind[kind]
          nearby.push({ kind: model, x: X, y: group[i + 1], z: Z, h, angle, d })
        }
        if (kind >= 6) continue
        // A fixed, fully modelled bank tree already has a trunk. Keep its
        // ground cover at the same distance as the rest of the forest.
        if (kind >= 0) grow(kind, X, group[i + 1], Z, angle, h, h)
        if (d < 23 && kind !== 5)
          grasses(X, Z, angle, 1 - T.MathUtils.smoothstep(d, 14, 23))
      }
    }
  return true
}

patch.update = (view) => {
  if (view !== camera) return
  const { x, z } = camera.position
  const radii = treeRadii.value
  if (x === radii.x && z === radii.y && radii.z > 0) return
  const changed = around(x, z)
  if (!changed && !nearby.length) {
    radii.x = x
    radii.y = z
    return
  }
  selectTrees(nearby, x, z)
  for (let i = 6; i < parts.length; i++) {
    const part = parts[i]
    part.count = part.shadowCount = 0
  }
  for (const entry of nearby) {
    const { x, y, z, h, d, angle, kind } = entry
    if (d >= radii.z) break
    grow(kind, x, y, z, angle, h, h)
    if (d < radii.w) parts[kind].shadowCount++
  }
  for (let i = changed ? 0 : 6; i < parts.length; i++) {
    const part = parts[i]
    if (i >= 6) {
      part.viewCount = part.count
      part.castShadow = part.shadowCount > 0
    }
    part.visible = part.count > 0
    if (!part.count) continue
    const m = part.instanceMatrix
    m.clearUpdateRanges()
    m.addUpdateRange(0, part.count * 16)
    m.needsUpdate = true
    if (part !== parts[4]) part.geometry.attributes.wallGap.needsUpdate = true
  }
}
scene.add(patch)
