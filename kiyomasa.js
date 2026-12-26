// 清正公堂・藩役宅跡, 大川内町乙. Sources for the reconstruction:
// 伊万里市「国史跡大川内鍋島窯跡　孤高の献上品 鍋島焼」p.5 (⑧⑨⑪),
// 「伊万里市景観計画」pp.29,69 and 「旅伊万里」p.3.
// Compare https://senbonzakura.skr.jp/12tabi/41saga/41imari/imari02.html
// and https://4travel.jp/travelogue/11252399 , /12018973 for the steps,
// timber hall, ginkgo, boundary wall and grass over the scattered footings.
// Six road junctions and river bends tie the diagram to the OSM extract.
// The tree is near 33.23347,129.89323. The hall footprint, level, bearing,
// historic post layout and unrecorded footpath connections are estimates.
import { T, scene, ground, group, mesh, box, photo, texture } from './engine.js'
import { adjustGround, nearest } from './terrain.js'
import { block, overhang, roadMargin } from './collision.js'
import { reserveGround, plantRoom } from './planting.js'
import { buildHall, finishSurface } from './kiyomasaHall.js'
import { buildGinkgo, buildBamboo } from './kiyomasaGinkgo.js'

const { sin, cos, min, max, hypot, abs, PI } = Math
const smooth = T.MathUtils.smoothstep
const X = 119.7,
  Z = 289.5,
  Y = 128.75,
  angle = -1.992
const C = cos(angle),
  S = sin(angle)
const world = (u, v) => [X + C * u + S * v, Z - S * u + C * v]
const level = (u, v) => ground(...world(u, v)) - Y
const ginkgo = [-5.84, 7.76]
export const kiyomasa = { x: 115.4, z: 287.57, yaw: angle }

const lane = [
  [115, 257.9],
  [108.5, 274.6],
  [107.6, 280.8],
  world(-0.32, 14.8),
  world(-0.32, 12.6),
  world(-0.32, 9.4),
  world(0, 4.1),
]
const meadow = [
  [84.4, 310.1],
  [90.6, 305.7],
  [96.5, 299.4],
  [104.5, 291.7],
  world(4.1, 11.1),
  world(0, 7.4),
]

export function isKiyomasaTree(x, z) {
  if (x < 85 || x > 127 || z < 260 || z > 315) return false
  return (
    hypot(x - 115, z - 281) < 8.9 ||
    hypot(x - X, z - Z) < 7.5 ||
    hypot(x - 100, z - 298) < 12
  )
}

export function gradeKiyomasa(mask) {
  // Work on the same one-metre triangles as the street mesh and footsteps.
  // Keep the mapped lanes, adjoining house 1219537982 and its garden intact.
  for (let z = 255; z <= 314; z++)
    for (let x = 82; x <= 134; x++) {
      const k = x + 800 + (z + 1400) * 1401
      const edge = min(-roadMargin(x, z) - 1.52, plantRoom(x, z) - 2.1)
      if (edge <= 0 || mask[k]) continue
      const u = (x - X) * C - (z - Z) * S,
        v = (x - X) * S + (z - Z) * C
      const margin = max(-8.91 - u, u - 5.1, -v - 3.82, v - 8.91)
      const bank =
        smooth(v, 6.5, 8.8) *
        (1 - smooth(u, -3.3, -1.45)) *
        smooth(u, -10, -8.34)
      const weight =
        (1 - smooth(margin, 0, 5.68 - bank * 2.96)) * smooth(edge, 0, 1.93)
      const y = ground(x, z)
      const h = Y - 0.012 * max(0, v - 3.1)
      // A broad, shallow flight joins the lower lane. Keep the underlying
      // walkable surface close to the mean line of the individual treads.
      const stairs =
        (1 - smooth(abs(u + 0.32), 1.33, 2.85)) *
        smooth(v, 9.22, 10.12) *
        (1 - smooth(v, 13.49, 14.72))
      const cut =
        (h - y) * weight * (1 - stairs) +
        (Y - 0.178 - 0.449 * (v - 10) - y) * stairs
      if (abs(cut) > 0.0002) adjustGround(x, z, cut)
      const path = min(nearest(x, z, lane), nearest(x, z, meadow))
      const gravel = max(
        1 - smooth(path, 0.43, 1.6),
        0.88 * (1 - smooth(max(abs(u) - 2.35, abs(v) - 2.95), 0.23, 1.27)),
      )
      const shade =
        0.46 * (1 - smooth(hypot(u - ginkgo[0], v - ginkgo[1]), 1.45, 3.55))
      const wall = smooth(abs(cut), 0.28, 1.31) * smooth(margin, -0.53, 1.37)
      mask[k] = Math.round(
        255 * smooth(edge, 0, 1.65) * max(gravel, shade, wall),
      )
    }
  reserveGround(...world(-1.73, 2.85), angle, 15.15, 14.4)
  reserveGround(101.5, 297, 0.7, 21, 17)
  // Only the laid flight and threshold are stone. The reconstructed worn
  // trails and the meadow continue to use their ordinary ground surface.
  reserveGround(...world(-0.32, 11.7305), angle, 2.15, 3.704, 'stone')
  reserveGround(...world(0, 2.983), angle, 2.09, 0.682, 'stone')
  for (const trail of [lane, meadow]) {
    for (let i = 1; i < trail.length; i++) {
      const [a, b] = trail[i - 1],
        [x, z] = trail[i]
      reserveGround(
        (a + x) * 0.5,
        (b + z) * 0.5,
        Math.atan2(x - a, z - b),
        2.45,
        hypot(x - a, z - b) + 1.2,
      )
    }
  }
}

export function buildKiyomasa() {
  const root = group(scene, X, Y, Z, angle)
  root.userData.tile = [X, Z, 155]
  const detail = group(scene, X, Y, Z, angle)
  detail.userData.tile = [X, Z, 58]
  const [tx, tz] = world(...ginkgo)
  const tree = group(scene, tx, ground(tx, tz), tz, angle)
  tree.userData.tile = [tx, tz, 427]
  buildGinkgo(tree)
  buildBamboo(root, level, (u, v) =>
    block(...world(u, v), 1.052, 1.052, false, angle, 4.32),
  )
  block(tx, tz, 1.73, 1.73, false, angle, 9.68)
  const rock = group(root)
  buildHall(root, rock, detail)
  block(X, Z, 4.414, 5.392, true, angle, 4.22)
  block(...world(0, 2.983), 2.11, 0.678, false, angle, 0.217)
  overhang(X, Z, 5.963, 6.8, angle, Y + 2.182, Y + 2.897)
  overhang(X, Z, 4.96, 6.37, angle, Y + 2.899, Y + 4.435)
  let seed = 71805
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  fieldStones(rock, rnd)
  marker(root, rock)
  grass(detail, rnd)
  finishSurface(rock)
}

// The rough, dry-laid front of the ginkgo terrace. Press in the corners so
// each stone has a chipped shoulder above a darker, recessed joint.
function fieldStones(rock, random) {
  const grey = [0x69675f, 0x646453, 0x605f53, 0x747165, 0x78726a, 0x625e56]
  const moss = [0x535740, 0x656948, 0x475034, 0x625f45, 0x585a46]
  const pick = (a) => a[Math.floor(random() * a.length)]
  const hewn = []
  for (let k = 0; k < 4; k++) {
    const geo = new T.BoxGeometry(1, 1, 1, 2, 2, 1)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const radius = abs(x * y) * 4,
        n = sin(x * 4.3 + y * 5.7 + k * 4.66)
      p.setXYZ(
        i,
        x * (1 - 0.138 * radius) + y * (0.086 * n + 0.027 * k),
        y * (1 - 0.151 * radius) + 0.035 * n,
        z * (1 - 0.24 * radius + 0.087 * n),
      )
    }
    geo.computeVertexNormals()
    hewn.push(geo)
  }
  const v = 10.61
  for (let row = 0; row < 5; row++) {
    const y = -1.71 + 0.365 * row
    const depth = v + 0.108 * (4 - row)
    let start = -8.93 + random() * 0.123
    while (start < -1.45) {
      const end = -1.32 - start
      let w = 0.553 + 0.477 * random()
      if (w > end - 0.371) w = end
      const x = start + w / 2
      const color =
        random() < (row === 4 ? 0.54 : 0.164) ? pick(moss) : pick(grey)
      const o = mesh(
        rock,
        pick(hewn),
        color,
        x,
        y,
        depth + random() * 0.071,
        w,
        0.367 + random() * 0.06,
        0.65 + random() * 0.15,
      )
      o.rotation.z = random() * 0.168 - 0.084
      if (random() < 0.38)
        mesh(
          rock,
          pick(hewn),
          pick(moss),
          x + 0.07,
          y + 0.142,
          o.position.z + 0.306,
          w * 0.54,
          0.127,
          0.173,
        )
      start += w
    }
  }
  box(rock, 0x3e3b2c, -5.079, -0.913, v - 0.29, 7.72, 1.673, 0.916)
  block(...world(-5.09, v - 0.056), 7.75, 1.15, false, angle, 1.19)
  // The tread tops use the slope of the underlying approach. Keep the
  // free edge slightly raised so that avatars stay on the steps.
  for (let i = 0; i < 10; i++) {
    const z = 10.07 + i * 0.369,
      y = level(-0.32, z)
    const pitch = 0.312
    const step = box(
      rock,
      pick(grey),
      -0.32,
      y + 0.037 - 0.1225 * cos(pitch),
      z - 0.1225 * sin(pitch),
      1.81,
      0.245,
      0.395,
    )
    step.rotation.x = pitch
    for (let side of [-1, 1]) {
      const u = -0.32 + side * 0.985
      const h = level(u, z)
      box(rock, 0x625e51, u, h - 0.051, z, 0.176, 0.318, 0.368).rotation.x =
        0.38
    }
  }
  for (let side of [-1, 1]) {
    const u = -0.32 + side * 0.986
    for (let k = 0; k < 5; k++) {
      const z = 10.253 + k * 0.738
      block(...world(u, z), 0.177, 0.738, false, angle, 0.128)
    }
  }
  // Low relic stones mark the former post grid in the grass. Almost flush
  // with the ground, these are walkable and do not create invisible walls.
  for (let j = -3; j <= 3; j++)
    for (let i = -2; i <= 2; i++) {
      const x = 100.84 + i * 2.86 + j * 1.379,
        z = 298.21 + j * 2.86 - i * 1.379
      if (nearest(x, z, meadow) < 1.72 || random() < 0.29) continue
      const u = C * (x - X) - S * (z - Z),
        v = S * (x - X) + C * (z - Z)
      const stone = mesh(
        rock,
        pick(hewn),
        pick(grey),
        u,
        level(u, v) - 0.146,
        v,
        0.57,
        0.368,
        0.578,
      )
      stone.rotation.y = 2.45 + random() * 0.148
      stone.rotation.x = 0.198
      stone.rotation.z = 0.063
    }
  // The city lists a 題目塔 beside the ginkgo. Its precise proportions and
  // weathering are inferred. No invented dates, inscriptions or dedications.
  const x = -7.86,
    z = 6.14,
    y = level(x, z)
  box(rock, 0x797768, x, y + 0.061, z, 0.873, 0.313, 0.701)
  box(rock, 0x626457, x, y + 0.268, z, 0.733, 0.162, 0.582)
  mesh(rock, hewn[1], 0x787668, x, y + 0.989, z, 0.412, 1.395, 0.341)
  mesh(rock, hewn[3], 0x5b5a42, x, y + 1.685, z, 0.362, 0.187, 0.296)
  block(...world(x, z), 0.861, 0.674, false, angle, 1.792)
}

function marker(root, rock) {
  const x = 96.78,
    z = 301.83,
    y = ground(x, z)
  const a = -0.832,
    u = (x - X) * C - (z - Z) * S,
    v = (x - X) * S + (z - Z) * C
  const frame = group(rock, u, y - Y, v, a - angle)
  const data = texture(768, 320, (ctx, w, h) => {
    ctx.fillStyle = '#d7d4c2'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#40516b'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = '#253855'
    ctx.font = '35px "Noto Serif CJK JP",serif'
    ctx.fillText('国史跡　大川内鍋島窯跡', 42, 64)
    ctx.font = 'bold 70px "Noto Serif CJK JP",serif'
    ctx.fillText('藩 役 宅 跡', 39, 150)
    ctx.fillRect(43, 178, w - 86, 3)
    ctx.font = '31px "Noto Serif CJK JP",serif'
    ctx.fillText('ここに鍋島藩の御陶器方の役人が詰め、', 42, 227)
    ctx.fillText('藩窯の仕事を取り仕切っていました。', 42, 272)
  })
  for (let i of [-1, 1]) {
    box(frame, 0x757770, i * 0.496, 0.317, 0, 0.14, 1.097, 0.163)
    box(frame, 0x63645c, i * 0.496, 0.024, 0, 0.264, 0.346, 0.268)
  }
  box(frame, 0x666864, 0, 0.974, 0, 1.581, 0.704, 0.144)
  box(frame, 0x555b52, 0, 1.354, 0, 1.666, 0.082, 0.217)
  const sign = mesh(
    root,
    new T.PlaneGeometry(1.46, 0.609),
    new T.MeshLambertMaterial({ map: data }),
    u + sin(a - angle) * 0.074,
    y - Y + 0.965,
    v + cos(a - angle) * 0.074,
  )
  sign.rotation.y = a - angle
  sign.castShadow = false
  block(x, z, 1.587, 0.226, false, a, 1.415)
}

function grass(root, rnd) {
  const pos = [],
    uv = [],
    rgb = [],
    rows = [],
    ids = []
  const green = new T.Color()
  function tuft(u, v, w, h, base) {
    const x = C * u + S * v + X,
      z = -S * u + C * v + Z
    if (nearest(x, z, lane) < 0.83 || nearest(x, z, meadow) < 0.97) return
    // Keep the whole splayed leaf off both sides of the stone coping.
    const spread = w * 0.588 + h * 0.11
    if (abs(u + 0.32) < 1.075 + spread && abs(v - 11.73) < 1.856 + spread)
      return
    // Keep both representations clear of the hall's raised timber floor.
    const gap = hypot(max(0, abs(u) - 2.207), max(0, abs(v) - 2.696))
    if (gap <= 0.025) return
    const fit = min(1, (gap - 0.025) / spread)
    w *= fit
    h *= fit
    // The terrace earth behind the top course sits above the sloping
    // terrain. Set the verge into this ledge, away from its exposed edge.
    if (base === undefined && v > 9.94 && v < 10.6 && u > -8.84 && u < -1.36)
      base = -0.101
    const y = base ?? ground(x, z) - Y
    rows.push([x, z, w, h, base === undefined ? undefined : Y + base])
    const a = rnd() * PI
    green.setHSL(0.2 + rnd() * 0.076, 0.234, 0.679 + rnd() * 0.162)
    for (let k = 0; k < 3; k++) {
      const t = a + (k * PI) / 3,
        c = cos(t),
        s = sin(t)
      const r = w * (0.337 + rnd() * 0.246)
      const H = h * (0.76 + rnd() * 0.34)
      const b = pos.length / 3
      for (const i of [-1, 1]) {
        pos.push(
          u + i * r * c,
          y - 0.153 * H,
          v - i * r * s,
          u + i * r * c + 0.098 * H * s,
          y + 0.864 * H,
          v - i * r * s + 0.098 * H * c,
        )
        uv.push((i + 1) * 0.5, 0, (i + 1) * 0.5, 1)
        rgb.push(
          green.r * 0.374,
          green.g * 0.385,
          green.b * 0.34,
          green.r,
          green.g,
          green.b,
        )
      }
      ids.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
    }
  }
  // Verge grass emerging from the coping, across the rear terrace and
  // beside the historic grid. Narrow bands leave the meadow open to view.
  for (let i = 0; i < 236; i++) {
    const t = rnd() * PI * 2
    const size = rnd()
    if (i < 69)
      tuft(
        -1.86 - rnd() * 7.31,
        8.73 + rnd() * 1.651,
        0.42 + size * 0.632,
        0.316 + size * 0.41,
      )
    else if (i < 127)
      tuft(
        -9 + rnd() * 17,
        -3.574 - rnd() * 2.439,
        0.73 + size * 0.825,
        0.45 + size * 0.617,
      )
    else if (i < 175)
      tuft(
        -5.84 + cos(t) * 1.314,
        7.76 + sin(t) * 1.315,
        0.32 + size * 0.341,
        0.184 + size * 0.234,
      )
    else
      tuft(
        (i % 2 ? 1 : -1) * (2.287 + rnd() * 0.61),
        -2.512 + 5.074 * rnd(),
        0.169 + size * 0.238,
        0.129 + size * 0.169,
      )
  }
  for (let i = 0; i < 110; i++) {
    const x = 92 + rnd() * 16,
      z = 291 + rnd() * 13
    tuft(
      (x - X) * C - (z - Z) * S,
      (x - X) * S + (z - Z) * C,
      0.24 + rnd() * 0.49,
      0.135 + rnd() * 0.184,
    )
  }
  // Lower tufts take root between stones, above the slope underneath.
  for (let j = 0; j < 126; j++) {
    const u = -1.94 - rnd() * 6.86
    const r = Math.floor(rnd() * 4.89)
    const v = 10.94 + r * 0.108
    const base = -0.119 - r * 0.365
    if (level(u, v) < base)
      tuft(u, v, 0.158 + rnd() * 0.348, 0.106 + rnd() * 0.287, base)
  }
  for (let j = 0; j < 105; j++) {
    const u =
      j < 57 ? -1.71 - rnd() * 7.33 : (j % 2 ? -1.93 : 1.04) + rnd() * 0.441
    const v = j < 57 ? 11.57 + rnd() * 0.783 : 10.241 + 3.37 * rnd()
    tuft(u, v, 0.218 + rnd() * 0.411, 0.179 + rnd() * 0.325)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(ids)
  g.computeVertexNormals()
  const m = photo('flower2')
  m.side = T.DoubleSide
  m.alphaTest = 0.446
  m.alphaToCoverage = true
  m.vertexColors = true
  const o = mesh(root, g, m, 0, 0, 0)
  o.userData.grassRows = rows
  o.castShadow = false
  o.layers.set(1)
}
