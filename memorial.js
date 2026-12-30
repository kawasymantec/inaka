// 陶工無縁塔. The small cemetery opposite the workshops is mapped by
// OSM way 1219538214. Its footpath 1219538221 ends at the forecourt.
// https://imari-ookawachiyama.com/history-walk/tokomuento/
// https://www.city.imari.lg.jp/secure/32711/伊万里市景観計画.pdf#page=25
// https://www.city.imari.lg.jp/secure/8666/旅伊万里.pdf#page=3
// https://story.nakagawa-masashichi.jp/52868
// https://www7b.biglobe.ne.jp/~fukuokahatu/imari_ookawachi_hashi.html
// https://maps.gsi.go.jp/#18/33.23611/129.89342/
// The location within the plot, dimensions and individual stones are
// reconstructions from the maps and photographs, not survey measurements.
import {
  T,
  scene,
  ground,
  group,
  mesh,
  box,
  ball,
  cyl,
  line,
  bake,
  texture,
  photo,
  sign,
} from './engine.js'
import {
  adjustGround,
  nearest,
  memorialApproaches,
  tosoBridge,
} from './terrain.js'
import { block } from './collision.js'
import { shadeGround } from './groundShade.js'
import { reserveGround } from './planting.js'

export const memorial = { x: 133.1, z: -7.5, yaw: 0.257 }
const { sin, cos, hypot, min, max, abs, PI } = Math
const smooth = T.MathUtils.smoothstep
const sides = [-1, 1]
const yaw = memorial.yaw,
  c = cos(yaw),
  s = sin(yaw)
const X = memorial.x - 5.291 * s,
  Z = memorial.z - 5.291 * c
const level = 100.63,
  outlook = 2.86,
  terrace = 0.329
const at = (u, v) => [X + u * c + v * s, Z - u * s + v * c]
const solid = (u, v, w, d, h) => block(...at(u, v), w, d, false, yaw, h)
let seed = 1219538214
const random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const pick = (a) => a[Math.floor(random() * a.length)]

const [, [[west, north], [east, south]], , width] = tosoBridge
const length = hypot(east - west, south - north),
  angle = Math.atan2(east - west, south - north)
const S = sin(angle),
  C = cos(angle)
const along = (v, u = 0) => [west + v * S + u * C, north + v * C - u * S]
function gradeArch() {
  // The stream profile has already been sampled. Match the walking surface
  // to the separate bridge deck without pulling the water up with it.
  const a = ground(west, north) + 0.172,
    b = ground(east, south) + 0.043
  for (let z = 1; z <= 17; z++)
    for (let x = 109; x <= 132; x++) {
      const v = (x - west) * S + (z - north) * C
      const u = (x - west) * C - (z - north) * S
      const t = max(0, min(1, v / length))
      const mix =
        (1 - smooth(abs(u), 1.94, 3.406)) *
        (1 - smooth(abs(v - length * 0.5) - length * 0.5, 0, 3.44))
      if (!mix) continue
      const h = a + (b - a) * t + 1.69 * t * (1 - t)
      adjustGround(x, z, (h - ground(x, z)) * mix)
    }
}

export function isMemorialTree(x, z) {
  return (
    x > 116 && x < 156 && z > -33 && z < 2 && hypot(x - 136, z + 14) < 16.95
  )
}
export function gradeMemorial(mask) {
  gradeArch()
  // Footfalls change at the stone ramp, not across the gravel cemetery.
  reserveGround(...at(9.139, 4.951), yaw, 9.324, 1.673, 'stone')
  for (const [id, p, , w] of [tosoBridge, ...memorialApproaches])
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        [a, b] = p[i]
      const turn = Math.atan2(a - x, b - z),
        length = hypot(a - x, b - z)
      if (id !== tosoBridge[0])
        reserveGround(
          (x + a) / 2,
          (z + b) / 2,
          turn,
          w,
          length + 0.184,
          'stone',
        )
      reserveGround((x + a) / 2, (z + b) / 2, turn, w + 0.26, length + 0.38)
    }
  reserveGround(...at(4.4, 0), yaw, 23.1, 16.66)
  for (let z = -33; z <= 1; z++)
    for (let x = 117; x <= 155; x++) {
      const u = (x - X) * c - (z - Z) * s,
        v = (x - X) * s + (z - Z) * c
      const margin = max(abs(v) - 6.55, abs(u - 4.15) - 9.96)
      if (margin >= 4.15 || (z > -1 && x < 129)) continue
      const t = min(1, max(0, (u - 4.804) / 8.278))
      const rise = (0.811 * t + 0.189 * smooth(t, 0, 1)) * outlook
      const weight = 1 - smooth(margin, 0, 4.15)
      adjustGround(x, z, (level + rise - ground(x, z)) * weight)
      // Gravel ends at the terrace. The outer banks are grass, with an
      // irregular edge where the slope is walked on at the end of the path.
      const close = max(abs(u) - 4.513, abs(v + 0.382) - 5.395)
      const visitor = max(abs(v - 4.827) - 0.863, abs(u - 8.526) - 5.649)
      const plots = max(abs(u - 10.117) - 4.995, abs(v + 1.518) - 4.725)
      const seam =
        min(close, visitor, plots) +
        0.216 * sin(1.72 * x + 0.66 * z) +
        0.119 * cos(1.995 * z)
      const tint =
        (0.594 + 0.215 * random() + 0.132 * sin(x * 0.746) * cos(z * 0.431)) *
        (1 - smooth(seam, 0.136, 1.739))
      if (mask) {
        const k = x + 800 + 1401 * (z + 1400)
        mask[k] = max(mask[k], Math.round(tint * weight * 255))
      }
    }
}

function site(x, z, y, rot, range) {
  const root = group(scene, x, y, z, rot)
  root.userData.tile = [x, z, range]
  return root
}
const rail = 0x5b4c3d
function crossing() {
  const y = ground(west, north)
  const g = site(west, north, y, angle, 124)
  const posts = group(g),
    beams = group(g)
  for (const side of sides) {
    const u = side * width * 0.5
    block(...along(length * 0.5, u), 0.143, length - 0.388, false, angle, 1.13)
    const point = (v, h) => [u, ground(...along(v, u)) - y + h, v]
    for (let j = 0; j <= 8; j++) {
      const v = 0.169 + ((length - 0.338) * j) / 8
      const h = point(v, 0)[1],
        end = j === 0 || j === 8
      const w = end ? 0.224 : 0.143
      box(posts, pick([0x615445, 0x5e5141, rail]), u, h + 0.438, v, w, 1.24, w)
      box(g, 0x393732, u, h + 0.147, v, w + 0.024, 0.185, w + 0.024)
      box(g, 0x79715e, u, h + 0.052, v, w + 0.056, 0.089, w + 0.056)
      box(g, 0x473c30, u, h + 1.076, v, w + 0.035, 0.058, w + 0.035)
      cyl(g, 0x50534b, u, h + 1.123, v, 0.038, 0.053, 0.063, 8)
      for (const h0 of [0.306, 0.638, 0.965])
        cyl(
          g,
          0x858075,
          u - side * w * 0.504,
          h + h0,
          v,
          0.016,
          0.016,
          0.017,
          6,
        ).rotation.z = PI / 2
      if (end) {
        box(g, 0x827864, u, h - 0.136, v, 0.37, 0.459, 0.414)
        box(g, 0x656250, u, h - 0.399, v, 0.506, 0.363, 0.521)
      }
      if (!j) continue
      const prev = v - (length - 0.338) / 8
      for (const [top, d, col] of [
        [-0.133, 0.263, 0x584e44],
        [0.314, 0.096, rail],
        [0.632, 0.102, rail],
        [0.976, 0.148, 0x61503e],
      ]) {
        const a = point(prev, top),
          b = point(v, top)
        const size = hypot(b[1] - a[1], v - prev)
        box(
          beams,
          col,
          u,
          (a[1] + b[1]) / 2,
          (v + prev) / 2,
          d + 0.017,
          d,
          size + 0.018,
        ).rotation.x = Math.atan2(a[1] - b[1], v - prev)
      }
    }
  }
  const grain = photo('m2')
  grain.vertexColors = true
  grain.color.setRGB(9.66, 14.1, 17.3)
  grain.bumpMap = grain.map
  grain.bumpScale = 0.00046
  for (const parts of [posts, beams]) {
    const o = bake(parts)
    const { position: p, normal: n } = o.geometry.attributes
    const uv = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        h = p.getY(i),
        z = p.getZ(i)
      if (parts === beams)
        uv.setXY(i, (abs(n.getY(i)) > 0.58 ? x : h) * 0.537, z * 0.438)
      else uv.setXY(i, (abs(n.getZ(i)) > 0.58 ? x + z : z) * 0.527, h * 0.663)
    }
    o.geometry.setAttribute('uv', uv)
    o.material = grain
  }
  bake(g)
}
export function buildMemorial() {
  crossing()
  tower()
  paving()
  solid(0, 0, 6.75, 6.75, 3.552 + terrace)
  solid(0, 3.865, 6.75, 1.073, terrace)
  solid(0, 3.777, 1.608, 1.099, 0.996 + terrace)
}

// The reconstructed bridge and lanes are absent from the OSM surface
// raster. A narrow overlay on the same diagonal as the ground lattice
// avoids floating road edges when the path curves out of the village.
function paving() {
  const g = site(110, 6, 98, 0, 120)
  const p = [],
    uv = [],
    tint = [],
    tris = [],
    cells = new Set(),
    vertices = new Map()
  const route = memorialApproaches[1][1]
  const [pivotX, pivotZ] = route.at(-2)
  const [endX, endZ] = route.at(-1)
  const uphill = Math.atan2(endX - pivotX, endZ - pivotZ)
  const centre = (angle + uphill) / 2
  const edge = (x, z) => {
    let d = Infinity
    for (const [, way, , w] of memorialApproaches)
      d = min(d, nearest(x, z, way) - w / 2)
    const v = (x - west) * S + (z - north) * C
    const u = abs((x - west) * C - (z - north) * S)
    const flare = 1 - smooth(abs(v - length / 2) - length / 2, 0.627, 2.107)
    return min(
      d,
      max(
        abs(v - length / 2) - length / 2 - 2.107,
        u - width / 2 + 0.261 - 0.473 * flare,
      ),
    )
  }
  const sample = (a, b) => {
    const key = a * 1024 + b
    if (vertices.has(key)) return vertices.get(key)
    const i = p.length / 3,
      x = a / 4,
      z = b / 4
    const v = (x - west) * S + (z - north) * C
    const d = edge(x, z)
    const lift =
      smooth(v, -2.3, -0.64) * (1 - smooth(v, length + 0.64, length + 2.3))
    const wear =
      0.93 + 0.082 * sin(x * 2.725 + z * 0.93) * cos(z * 2.646 + x * 0.541)
    p.push(x - 110, ground(x, z) - 98 + 0.019 + lift * 0.039, z - 6)
    const a0 = x - pivotX,
      b0 = z - pivotZ
    const t = smooth(a0 * sin(centre) + b0 * cos(centre), -1.32, 1.32)
    const r = angle + (uphill - angle) * t
    uv.push(
      (a0 * cos(r) - b0 * sin(r)) / 1.139,
      (b0 * cos(r) + a0 * sin(r)) / 1.151,
    )
    tint.push(0.982 * wear, wear, 0.993 * wear, 1 - smooth(d, -0.139, 0.128))
    vertices.set(key, i)
    return i
  }
  for (const [, path, , w] of [tosoBridge, ...memorialApproaches]) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const r = w * 0.5 + 0.51
      for (
        let b = Math.floor(4 * (min(z, Z) - r));
        b <= 4 * (max(z, Z) + r);
        b++
      )
        for (
          let a = Math.floor(4 * (min(x, X) - r));
          a <= 4 * (max(x, X) + r);
          a++
        ) {
          const k = a * 1024 + b
          if (cells.has(k)) continue
          cells.add(k)
          if (edge((a + 0.5) / 4, (b + 0.5) / 4) > 0.22) continue
          const nw = sample(a, b),
            ne = sample(a + 1, b),
            sw = sample(a, b + 1),
            se = sample(a + 1, b + 1)
          tris.push(nw, sw, ne, sw, se, ne)
        }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 4))
  geo.setIndex(tris)
  geo.computeVertexNormals()
  const m = shadeGround(photo('land1'))
  m.vertexColors = true
  m.alphaTest = 0.45
  m.alphaToCoverage = true
  m.bumpMap = m.map
  m.bumpScale = 0.00267
  mesh(g, geo, m, 0, 0, 0).castShadow = false
}

// A single hand-built atlas for worn stone. Different levels of erosion
// leave parts of a border or an initial visible, never a person's name.
function stoneAtlas() {
  return texture(768, 512, (a, w, h) => {
    const d = a.getImageData(0, 0, w, h)
    const grain = Float32Array.from({ length: 128 * 128 }, random)
    const at = (x, y) => grain[(x & 127) + ((y & 127) << 7)]
    function field(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j
      return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
      )
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4,
          r = random(),
          speck = random()
        const coarse = field(x * 0.042, y * 0.051)
        const tone = field(x * 0.155, y * 0.182)
        const patch = field(x * 0.014, y * 0.012)
        const plate = patch * 0.506 + coarse * 0.27 + tone * 0.146 + r * 0.078
        const bloom = 107 * smooth(plate, 0.531, 0.629)
        const moss = smooth(1 - plate, 0.593, 0.711)
        const shade = 1 - 0.365 * smooth(y % 256, 188, 255)
        const value =
          shade *
          (76 +
            36 * tone +
            46 * coarse +
            64 * (speck - 0.5) +
            46 * (r - 0.5) +
            bloom)
        d.data[i] = value + 3 - 16 * moss
        d.data[i + 1] = value + 5 * moss
        d.data[i + 2] = value - 4 - 42 * moss
        d.data[i + 3] = 255
      }
    a.putImageData(d, 0, 0)
    for (let k = 0; k < 6; k++) {
      const x = 64 + k * 128
      for (const offset of [3, 0]) {
        a.strokeStyle = offset ? '#d8c9a358' : '#241d16b9'
        a.lineWidth = offset ? 5 : 7
        a.beginPath()
        a.moveTo(x - 42, 478 + offset)
        a.lineTo(x - 42, 328 + offset)
        a.bezierCurveTo(
          x - 41,
          267 + offset,
          x + 41,
          267 + offset,
          x + 42,
          328 + offset,
        )
        a.lineTo(x + 42, 478 + offset)
        a.stroke()
      }
      const str = ['釋', '釋', '妙法', '釋', '釋', ''][k]
      a.font = 'bold 52px "Noto Serif CJK JP",serif'
      a.textAlign = 'center'
      for (const [i, ch] of [...str].entries()) {
        a.fillStyle = '#d2cbac77'
        a.fillText(ch, x + 2, 350 + i * 61 + 2)
        a.fillStyle = '#231f1ac4'
        a.fillText(ch, x, 350 + i * 61)
      }
      // Light patches of lichen interrupt the weathered carving.
      for (let j = 0; j < 179; j++) {
        const u = x - 48 + random() * 96,
          v = 287 + random() * 195
        a.fillStyle = pick(['#c3c0af75', '#b5b7a24a', '#6d675d8a', '#4b423b63'])
        a.beginPath()
        a.arc(u, v, 0.36 + random() * 4.7, 0, PI * 2)
        a.fill()
      }
    }
  })
}

// Nine nested rings follow the stepped silhouette in the cooperative's
// photographs. They expose 378 stelae, with the centre occupied by the
// rough mound and the steps leading to the small Jizo at the summit.
function stelae(g, stone) {
  const p = [],
    uv = [],
    col = [],
    index = []
  const step = 0.326,
    ash = new T.Color()
  function polygon(points, layer, light) {
    const base = p.length / 3
    for (const [i, [x, y, z, u, v]] of points.entries()) {
      p.push(x, y, z)
      uv.push(
        ((layer % 6) + 0.018 + u * 0.964) / 6,
        (layer < 6 ? 0.5 : 0) + 0.013 + v * 0.474,
      )
      const f = (0.563 + 0.437 * v) * light
      col.push(ash.r * f, ash.g * f, ash.b * f)
      if (i >= 2) index.push(base, base + i - 1, base + i)
    }
  }
  function tablet(u, v, y, front) {
    ash.setHex(
      pick([0xfbf9f4, 0xd8d3cf, 0xbdbab8, 0xd8cdc0, 0xffffff, 0xeee9df]),
    )
    const h = 0.602 + random() * 0.146,
      w = step * (0.899 + random() * 0.073),
      d = step * (0.818 + random() * 0.105)
    const lean = (random() - 0.5) * 0.034,
      bend = (random() - 0.5) * 0.031
    const crown = 0.812 + random() * 0.113,
      tilt = (random() - 0.5) * 0.065
    const contour = [
      [-0.5, 0],
      [0.5, 0],
      [0.486, crown],
      [0.323, 0.962],
      [0, 1],
      [-0.336, 0.961 + tilt * 0.5],
      [-0.475, crown + tilt],
    ]
    const face = (t) =>
      contour.map(([x, b]) => [
        u + x * w + b * lean,
        y + h * b,
        v + d * 0.5 * t + b * bend,
        x + 0.5,
        b,
      ])
    const f = face(1),
      b = face(-1)
    const blank = Math.floor(random() * 6)
    polygon(
      f,
      front ? 6 + Math.floor(random() * 6) : blank,
      front ? 1.21 : 1.035,
    )
    polygon(b.slice().reverse(), blank, 0.93)
    for (let j = 1; j < f.length; j++) {
      const k = (j + 1) % f.length
      const corners = [f[j], b[j], b[k], f[k]]
      const points = corners.map(([x, y, z, , v], i) => [
        x,
        y,
        z,
        i === 1 || i === 2 ? 1 : 0,
        j === 1 || j === 6 ? v : i < 2 ? 0.88 : 0.31,
      ])
      polygon(points, (blank + j) % 6, j === 1 || j === 6 ? 0.873 : 1.18)
    }
  }
  for (let row = 0; row < 9; row++) {
    const n = 20 - row * 2,
      r = (n - 1) * step * 0.5,
      y = 0.243 + row * 0.307
    box(stone, 0x625c50, 0, y + 0.217, 0, (n - 1) * step, 0.429, (n - 1) * step)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) * 0.5) * step
      if (abs(u) > step) tablet(u, r, y, true)
      tablet(u, -r, y, false)
      if (i > 0 && i < n - 1) for (const s of sides) tablet(s * r, u, y, false)
    }
    box(stone, 0x554d3b, 0, y + 0.492, r, 0.634, 0.446, step + 0.007)
    box(stone, 0x36351d, 0, y + 0.674, r + step * 0.46, 0.627, 0.029, 0.048)
  }
  for (const [h, b, d, k] of [
    [0.017, 0.227, 6.71, 0x746a59],
    [0.174, 0.141, 6.592, 0x6f6c50],
    [0.243, 0.077, 6.648, 0x6a6452],
  ])
    box(stone, k, 0, h, 0, d, b, d)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const map = stoneAtlas()
  const mat = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    bumpMap: map,
    bumpScale: 0.0036,
  })
  mesh(g, geo, mat, 0, 0, 0)
}

function statue(g) {
  const y = 3.432
  const a = group(g, 0, y, 0.038)
  const robe = 0x948f81
  cyl(a, 0x747166, 0, -0.031, 0, 0.197, 0.234, 0.225, 10)
  cyl(a, 0x888777, 0, 0.091, 0, 0.183, 0.068, 0.211, 10)
  cyl(a, robe, 0, 0.337, 0, 0.142, 0.466, 0.171, 10)
  ball(a, robe, 0, 0.54, 0, 0.171, 0.094, 0.114, true)
  cyl(a, 0x8e877a, 0, 0.623, 0, 0.063, 0.1, 0.073, 8)
  ball(a, 0xa09d90, 0, 0.743, 0.017, 0.093, 0.116, 0.102, true)
  for (const s of sides) {
    ball(a, 0x898676, s * 0.089, 0.719, 0.024, 0.019, 0.041, 0.018)
    ball(a, 0x5d5a50, s * 0.033, 0.744, 0.11, 0.017, 0.008, 0.007)
    line(
      a,
      0x817e73,
      [s * 0.127, 0.541, 0.016],
      [s * 0.126, 0.394, 0.072],
      0.043,
    )
    line(
      a,
      0x999383,
      [s * 0.126, 0.394, 0.072],
      [s * 0.034, 0.479, 0.125],
      0.036,
    )
    ball(a, 0x908e7c, s * 0.019, 0.495, 0.135, 0.021, 0.039, 0.021)
    line(
      a,
      0x807b72,
      [s * 0.118, 0.438, 0.063],
      [-s * 0.071, 0.266, 0.131],
      0.011,
    )
  }
  ball(a, 0xaaa28f, 0, 0.718, 0.118, 0.013, 0.019, 0.013)
}
function tower() {
  const g = site(X, Z, level, yaw, 147)
  const stone = group(g)
  const raised = group(g, 0, terrace)
  const base = group(stone, 0, terrace)
  stelae(raised, base)
  statue(base)
  altar(raised, base)
  foundation(stone)
  hillside(stone, g)
  masonry(stone)
}

function foundation(stone) {
  box(stone, 0x736855, 0, terrace - 0.214, 0.482, 6.65, 0.428, 7.74)
  const course = [0x756e56, 0x64614a, 0x908c71, 0x6d654a]
  for (let j = 0; j < 10; j++) {
    const h = terrace - 0.013 + random() * 0.025
    const u = (j - 4.5) * 0.677
    box(
      stone,
      pick(course),
      u,
      h - 0.219,
      4.311,
      0.672,
      0.438,
      0.144 + 0.037 * random(),
    )
    box(
      stone,
      pick([0x4a4d25, 0x535127, 0x484629]),
      u,
      h - 0.029,
      4.358,
      0.673,
      0.049,
      0.112,
    )
  }
  for (const side of sides) {
    for (let j = 0; j < 11; j++) {
      const v = (j - 5) * 0.702 + 0.47
      box(
        stone,
        pick(course),
        side * 3.311,
        terrace - 0.232,
        v,
        0.157,
        0.46,
        0.696,
      )
    }
    // Dark, damp band at the foot of the nine older courses.
    box(
      stone,
      0x535323,
      side * 1.837,
      terrace + 0.156,
      3.306,
      2.898,
      0.135,
      0.057,
    )
  }
  box(stone, 0x89816b, 0, 0.074, 4.531, 0.88, 0.18, 0.309)
}

function masonry(g) {
  const surface = bake(g)
  const geo = surface.geometry
  const { position: p, normal: n } = geo.attributes
  const uv = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
  for (let i = 0; i < p.count; i++) {
    const up = abs(n.getY(i)) > 0.64
    uv.setXY(
      i,
      (abs(n.getX(i)) > 0.723 ? p.getZ(i) : p.getX(i)) / 1.34,
      (up ? p.getZ(i) : p.getY(i)) / 1.34,
    )
  }
  geo.setAttribute('uv', uv)
  const m = photo('land0')
  m.vertexColors = true
  m.color.setRGB(7.07, 7.56, 7.86)
  m.bumpMap = m.map
  m.bumpScale = 0.00207
  surface.material = m
}

function flowers(g, x, z) {
  const base = group(g, x, 0.814, z)
  for (let j = 0; j < 9; j++) {
    const angle = j * 2.399
    const p = 0.045 + random() * 0.101,
      h = 0.131 + random() * 0.252
    const u = sin(angle) * p,
      v = cos(angle) * p
    line(base, 0x49552f, [0, -0.036, 0], [u, h, v], 0.0039, 4)
    const leaf = ball(
      base,
      pick([0x3a4b29, 0x53663b, 0x465e34]),
      u * 0.927,
      h * 0.527,
      v,
      0.024,
      0.078,
      0.015,
    )
    leaf.rotation.set(0.772 * cos(angle), angle, -0.647 * sin(angle))
    const tint = pick([0xe9e2c5, 0xe4dbd1, 0xe3b537, 0xb35a73, 0xe8cd80])
    ball(base, tint, u, h, v, 0.044, 0.031, 0.042)
    ball(base, 0xba8738, u, h + 0.013, v + 0.022, 0.016, 0.017, 0.022)
  }
}
function altar(g, stone) {
  const offerings = group(g)
  for (const s of sides) {
    // Paired lichen-stained flower holders; the centre is kept open.
    const x = s * 0.648
    box(stone, 0x998768, x, 0.373, 3.911, 0.219, 0.808, 0.246)
    box(stone, 0x877756, x, 0.789, 3.911, 0.236, 0.061, 0.252)
    flowers(offerings, x, 3.911)
    box(stone, 0x8f8170, s * 0.28, 0.229, 3.936, 0.124, 0.527, 0.397)
    box(stone, 0x6e6452, s * 0.28, 0.066, 3.936, 0.152, 0.093, 0.428)
    cyl(offerings, 0xe4e0d8, s * 0.282, 0.663, 4.021, 0.05, 0.084, 0.034, 10)
    cyl(offerings, 0x344f7b, s * 0.282, 0.682, 4.021, 0.048, 0.009, 0.047, 10)
    cyl(offerings, 0x645347, s * 0.282, 0.705, 4.021, 0.042, 0.002, 0.042, 10)
  }
  box(stone, 0x978976, 0, 0.538, 3.906, 0.863, 0.154, 0.591)
  box(stone, 0x666052, 0, 0.148, 3.647, 0.802, 0.303, 0.16)
  cyl(offerings, 0x624f3a, 0, 0.689, 3.957, 0.125, 0.095, 0.072, 12)
  cyl(offerings, 0xc2b8a3, 0, 0.737, 3.957, 0.118, 0.006, 0.113, 12)
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.026
    line(
      offerings,
      0x474c39,
      [x, 0.741, 3.951],
      [x * 1.338, 0.887 - 0.022 * j, 3.961],
      0.0037,
      4,
    )
  }
  const charm = group(offerings, -0.416, 0.507, 4.114, -0.037)
  charm.rotation.z = -0.084
  box(charm, 0xab8553, 0, 0.147, 0, 0.112, 0.865, 0.039)
  sign(
    g,
    '陶工無縁塔',
    -0.402,
    0.697,
    4.146,
    0.093,
    0.623,
    '#be9963',
    '#403125',
  ).rotation.z = -0.084
  bake(offerings)
  const marker = group(stone, -2.485, -terrace, 4.81, -0.074)
  const rock = new T.IcosahedronGeometry(1, 1)
  const p = rock.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    const r = 0.933 + 0.118 * sin(9 * x + 4 * y + 8 * z)
    p.setXYZ(j, x * r + 0.21 * y, min(y * r, 0.673), z * r)
  }
  rock.computeVertexNormals()
  mesh(marker, rock, 0x746b60, 0, 0.149, 0, 0.787, 0.352, 0.452)
  for (const side of sides)
    box(marker, 0x3a3b36, side * 0.378, 0.457, 0, 0.146, 0.288, 0.249)
  box(marker, 0x323432, 0, 1.029, 0, 1.174, 1.024, 0.106)
  const map = texture(384, 330, (a, w, h) => {
    a.fillStyle = '#222321'
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#888579'
    a.lineWidth = 2
    a.strokeRect(8, 8, w - 16, h - 16)
    a.fillStyle = '#dbcfbf'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    const writing = [
      '陶工無縁塔',
      '',
      '昭和十一年より二年をかけ',
      'この地に刻まれた先人の',
      '無縁の墓標を集めて',
      'ここに供養塔を築いた',
      '',
      '鍋島の技を伝えた',
      '陶工たちを偲ぶ',
    ]
    for (const [i, str] of writing.entries()) {
      a.font = (i ? 18 : 29) + 'px "Noto Serif CJK JP",serif'
      for (const [j, ch] of [...str].entries())
        a.fillText(ch, 344 - i * 38, 45 + j * (i ? 20 : 41))
    }
  })
  const plate = new T.MeshLambertMaterial({ map })
  mesh(marker, new T.PlaneGeometry(1.135, 0.979), plate, 0, 1.031, 0.057)
  solid(-2.485, 4.81, 1.374, 0.716, 1.519)
}

// Visitors can continue up the edge of the plot for the view across the
// kilns. Leave the top of the memorial itself to the stone Jizo.
function hillside(stone, g) {
  const y = (u, v) => ground(...at(u, v)) - level
  const hedges = group(g)
  const rows = []
  const granite = [0x999990, 0x928978, 0x8e8b82, 0x7a7d77]
  const hedgeTones = [0xffd592, 0xb4bc82, 0xbdd391, 0xcfd8a1]
  // Bend the top of each small branch outwards. Cards are combined into
  // one cutout mesh, sharing the summer foliage already loaded for the wood.
  const cards = [0, 1].map((j) => {
    const geo = new T.PlaneGeometry(1, 1, 2, 2)
    const { uv, position } = geo.attributes
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      uv.setXY(
        i,
        (11 + 607 * u) / 1254,
        ((j ? 635 : 8) + 607 * (0.16 + 0.84 * v)) / 1254,
      )
      position.setZ(i, 0.157 * (2 * u - 1) ** 2 * v - 0.118 * v * v)
    }
    geo.computeVertexNormals()
    return geo
  })
  const bush = (x, h, z, w, b) => {
    rows.push([...at(x, z), w, b, h + level, 6])
    const a = PI * random()
    const tint = pick(hedgeTones)
    for (let i = 0; i < 3; i++) {
      const o = mesh(hedges, pick(cards), tint, x, h + b * 0.326, z, w, b, w)
      o.rotation.y = a + (PI * i) / 3
      o.rotation.x = 0.067 * (random() - 0.5)
    }
  }
  for (let j = 0; j < 12; j++) {
    const v = -5.424 + j * 0.729
    const h = y(4.942, v)
    box(stone, pick(granite), 4.968, h + 0.044, v, 0.096, 0.253, 0.726)
    for (let k = 0; k < 3; k++)
      bush(
        5.376 + 0.186 * random(),
        h + 0.062,
        v + 0.249 * k,
        0.803 + 0.211 * random(),
        0.727 + 0.205 * random(),
      )
  }
  solid(5.372, -1.445, 0.841, 8.822, 0.569)
  // Raised family plots beyond a low clipped hedge, without invented
  // names or dates. The backs of their bases are let into the slope.
  for (const [u, n] of [
    [7.024, 5],
    [9.437, 6],
    [11.933, 5],
    [14.432, 5],
  ]) {
    const floor = y(u + 0.915, 0)
    for (let j = 0; j < n; j++) {
      const v = ((j + 0.5) / n) * 9.13 - 6
      const k = group(stone, u, floor, v, -PI / 2)
      const tone = pick(granite)
      const scale = 0.716 + random() * 0.513
      box(k, tone, 0, -0.625, 0, 9.114 / n, 1.386, 2.166)
      box(k, 0x817e72, 0, 0.093, 0, 9.124 / n, 0.121, 2.186)
      box(k, 0x68675a, 0, -0.324, 1.087, 9.011 / n, 0.025, 0.018)
      const head = group(
        k,
        (random() - 0.5) * 0.21,
        0,
        random() * 0.193 - 0.235,
      )
      head.scale.set(0.817 + 0.353 * random(), scale, 0.829 + 0.257 * random())
      head.position.y = 0.15 * (1 - scale)
      box(head, tone, 0, 0.237, -0.044, 0.877, 0.284, 0.729)
      box(head, pick(granite), 0, 0.463, -0.041, 0.612, 0.221, 0.589)
      const shape = random()
      const tint = pick([0x6d6b60, 0x5a5953, 0x989999, 0x76786c, 0x817965])
      if (shape < 0.726) {
        box(head, tint, 0, 0.909, -0.056, 0.385, 0.748, 0.327)
        if (shape > 0.231) {
          box(head, tint, 0, 1.293, -0.057, 0.408, 0.063, 0.34)
          box(head, tint, 0, 1.345, -0.057, 0.326, 0.042, 0.299)
        }
      } else {
        box(head, tint, 0, 0.793, -0.056, 0.491, 0.527, 0.375)
        box(head, 0x62615c, 0, 1.068, -0.056, 0.536, 0.032, 0.412)
        box(head, tint, 0, 1.119, -0.056, 0.579, 0.094, 0.458)
        box(head, tint, 0, 1.19, -0.056, 0.267, 0.063, 0.191)
      }
      // Projecting ledge and water vessel. Keep private inscriptions blank.
      box(head, tone, 0, 0.296, 0.444, 0.362, 0.225, 0.188)
      box(head, 0x494940, 0, 0.413, 0.444, 0.209, 0.016, 0.104)
      if (j % 2)
        for (const s of sides)
          box(head, tone, s * 0.329, 0.337, 0.459, 0.13, 0.401, 0.131)
      if (random() < 0.492)
        bush(u - 0.732, floor + 0.143, v - 0.371, 0.366, 0.446)
    }
    solid(u, -1.416, 2.162, 9.281, 2.103)
  }
  // The overlook is approached along the open south edge of the plots.
  for (let j = 0; j < 18; j++) {
    const u = 4.736 + j * 0.518
    const high = (x) =>
      max(y(x, 4.187), y(x, 4.569), y(x, 4.951), y(x, 5.334), y(x, 5.716))
    const a = high(u - 0.259),
      b = high(u + 0.259)
    const tilt = Math.atan2(b - a, 0.518)
    // Account for the slight crossfall of the terrain at both landings.
    const height = (a + b) * 0.5 + max(0, high(u) - (a + b) * 0.5) + 0.026
    const slab = box(
      stone,
      pick([0x736c5e, 0x6d695a, 0x686453, 0x766f64]),
      u + 0.078 * sin(tilt),
      height - 0.078 * cos(tilt),
      4.951,
      hypot(0.518, b - a) - 0.009,
      0.156,
      1.531,
    )
    slab.rotation.z = tilt
    for (const side of sides)
      box(
        stone,
        0x625f4f,
        u,
        height - 0.035,
        4.951 + side * 0.798,
        hypot(0.518, b - a) - 0.006,
        0.155,
        0.076,
      ).rotation.z = tilt
  }
  for (const u of [-3.636, -2.296, -0.955, 0.374, 1.654, 2.96]) {
    const v = -5.79
    const tone = pick(granite)
    const k = group(stone, u, y(u, v), v)
    box(k, tone, 0, 0.063, 0, 1.288, 0.42, 0.955)
    box(k, tone, 0, 0.328, 0, 0.639, 0.361, 0.611)
    box(k, tone, 0, 0.767, 0, 0.331, 0.577 + 0.428 * random(), 0.327)
  }
  solid(-0.31, -5.79, 7.969, 0.976, 1.347)
  for (let j = 0; j < 11; j++) {
    const v = -5.653 + j * 1.017
    const u = -6.694,
      h = y(u, v)
    box(stone, 0x716959, u, h - 0.43, v, 0.315, 0.945, 1.01)
    box(stone, 0x918d80, u, h + 0.071, v, 0.352, 0.062, 1.026)
    if (j % 4 !== 1)
      bush(u - 0.469, y(u - 0.469, v), v, 1.341, 0.431 + 0.654 * random())
  }
  for (const side of sides) {
    for (let j = 0; j < 8; j++)
      bush(
        side * (2.634 + 0.504 * random()),
        terrace,
        3.519 + 0.437 * random(),
        0.229,
        0.242 + 0.123 * random(),
      )
    for (let j = 0; j < 7; j++) {
      const x = side * 3.47,
        v = -2.698 + 5.791 * random()
      bush(x, y(x, v), v, 0.216 + 0.136 * random(), 0.129 + 0.281 * random())
    }
  }
  for (const [u, v, h] of [
    [-4.967, 5.692, 0.73],
    [4.857, 6.619, 0.612],
    [10.61, 6.956, 0.531],
    [14.928, 6.011, 0.869],
    [12.24, -6.712, 1.236],
    [7.21, -6.789, 0.872],
  ]) {
    for (let i = 0; i < 7; i++) {
      const x = u + (random() - 0.5) * 1.766,
        z = v + (random() - 0.5) * 0.723
      bush(
        x,
        y(x, z),
        z,
        h * (0.691 + random()),
        h * (0.526 + 0.467 * random()),
      )
    }
  }
  const canopy = photo('canopy')
  canopy.vertexColors = true
  canopy.side = T.DoubleSide
  canopy.alphaTest = 0.425
  canopy.alphaToCoverage = true
  const merged = bake(hedges)
  merged.material = canopy
  merged.userData.grassRows = rows
}
