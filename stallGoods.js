// Everything inside one stall, including the printing on the packets, is a
// single static mesh. Work surfaces sit on the top of the cedar counter.
import { T, pi, mesh, group, box, cyl, ball, line, texture } from './engine.js'
import { solar } from './vista.js'
import { games } from './fair/stallsGoods.js'
import { gamePrint, plain } from './fair/stallsLabels.js'
import { tankEffects } from './fair/stallsTank.js'
const deck = 0.948
const iron = 0x382e2c,
  steel = 0xb3ada0,
  enamel = 0xf1efdc,
  clay = 0xb8763c
const tin = 0x747571,
  bamboo = 0xe3b374,
  white = 0xfff9ee,
  paper = 0xf3dfa7
const atlas = texture(1024, 1024, (a, w, h) => {
  a.fillStyle = '#ffffff'
  a.fillRect(0, 0, w, h)
  let seed = 1095
  const rng = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Dappled batter, shaved ice, painted paper, steel and woven bamboo.
  const raster = a.createImageData(1024, 256)
  const scale = [60, 88, 82, 67]
  const tones = [
    [244, 142, 53],
    [217, 241, 255],
    [226, 228, 227],
    [224, 162, 85],
  ]
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 1024; x++) {
      const t = (x / 256) | 0
      const l =
        t === 0
          ? 46 +
            rng() * 25 +
            6 * Math.sin(x * 0.148 + y * 0.12) +
            5 * Math.cos(x * 0.17 - y * 0.25)
          : t === 1
            ? 76 + rng() * 23
            : t === 2
              ? 72 +
                11 * Math.cos(x * 0.05) +
                7 * Math.sin(y * 0.066) +
                rng() * 8
              : 51 +
                rng() * 8 +
                ((y >> 3) & 1 ? 1 : -1) * 17 * Math.sin(x * 0.18)
      const k = (y * 1024 + x) * 4
      const gain = l / scale[t]
      for (let c = 0; c < 3; c++) raster.data[k + c] = tones[t][c] * gain
      raster.data[k + 3] = 255
    }
  a.putImageData(raster, 0, 0)
  for (let j = 0; j < 315; j++) {
    a.fillStyle = j % 5 ? '#4e240e6c' : '#fff2a849'
    a.beginPath()
    a.ellipse(
      rng() * 244 + 6,
      rng() * 244 + 6,
      1 + 4 * rng(),
      2 + 2 * rng(),
      rng() * pi,
      0,
      pi * 2,
    )
    a.fill()
  }
  function print(x, y, w, h, bg, ink, text) {
    a.fillStyle = bg
    a.fillRect(x, y, w, h)
    a.strokeStyle = ink
    a.lineWidth = 3
    a.strokeRect(x + 8, y + 8, w - 16, h - 16)
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = ink
    a.font =
      'bold ' +
      Math.round(Math.min(h * 0.77, (w - 32) / text.length)) +
      'px "Yu Mincho","Noto Serif CJK JP",serif'
    a.fillText(text, x + w * 0.5, y + h * 0.497, w - 28)
  }
  print(0, 256, 512, 128, '#ffefd1', '#731e0e', '六個入　五百円')
  print(0, 384, 512, 128, '#fff8ed', '#173670', 'いちご・レモン・メロン')
  print(0, 512, 512, 128, '#192e54', '#fff7d9', '一回　二百円')
  print(0, 640, 512, 128, '#9e2b18', '#ffe6c6', '手焼き　たこ焼き')
  print(0, 768, 512, 128, '#f1e4c5', '#382220', 'ソース　　マヨネーズ')
  print(0, 896, 512, 128, '#ffefdb', '#283c72', '短冊　お選びください')
  print(512, 256, 256, 256, '#fffbf4', '#ba2b16', '氷')
  for (let j = 0; j < 4; j++) {
    const x = 512 + (j % 2) * 256,
      y = 512 + Math.floor(j / 2) * 256
    const color = ['#214884', '#b74526', '#1c6674', '#9a3523'][j]
    a.fillStyle = j === 3 ? '#1a4283' : '#fdf5dc'
    a.fillRect(x, y, 256, 256)
    a.fillStyle = a.strokeStyle = j === 3 ? '#fdf9e4' : color
    for (let u of [6, 20, 50, 207, 239]) a.fillRect(x, y + u, 256, 5)
    for (let k = 0; k < 4; k++) {
      a.save()
      a.translate(x + k * 64 + 32, y + 122 + Math.cos(pi * k) * 20)
      for (let b = 0; b < 7; b++) {
        a.rotate((2 * pi) / 7)
        a.beginPath()
        a.ellipse(0, 15, 5, 13, 0, 0, pi * 2)
        a.fill()
      }
      a.restore()
    }
  }
})
const printed = new T.MeshPhongMaterial({
  map: atlas,
  vertexColors: true,
  shininess: 29,
  specular: 0x413b2c,
})
function pattern(o, n) {
  o.userData.ink = [(n % 4) * 256, 0, 256, 256]
  return o
}
function flower(o, n) {
  o.userData.ink = [
    512 + (n % 2) * 256,
    512 + Math.floor(n / 2) * 256,
    256,
    256,
  ]
  return o
}
const panel = new T.PlaneGeometry()
function label(g, i, x, y, z, w, h) {
  const frame = group(g, x, y, z)
  box(frame, iron, 0, 0, -0.012, w + 0.018, h + 0.018, 0.023)
  const sign = mesh(frame, panel, white, 0, 0, 0.001, w, h)
  sign.userData.ink =
    i === 6 ? [512, 256, 256, 256] : [0, 256 + 128 * i, 512, 128]
  return frame
}
const bowlProfile = [
  [0, 0],
  [0.58, 0],
  [0.84, 0.27],
  [1, 0.92],
  [1, 0.99],
  [0.92, 1],
  [0.89, 0.89],
  [0.57, 0.205],
  [0, 0.16],
]
const cup = new T.LatheGeometry(
  bowlProfile.map(([u, v]) => new T.Vector2(u, v)),
  10,
)
function bowl(g, x, y, z, r, n) {
  return flower(mesh(g, cup, white, x, y, z, r, r * 1.13, r), n)
}
function lid(g, x, y, z, r, h = 0.18, c = steel) {
  pattern(cyl(g, c, x, y + h * 0.5, z, r, h, r, 10), 2)
  cyl(g, iron, x, y + h, z, r * 0.993, 0.008, r * 0.993, 10)
  cyl(g, steel, x, y + h + 0.012, z, r + 0.007, 0.019, r + 0.007, 10)
  box(g, tin, x, y + h + 0.032, z, 0.083, 0.024, 0.039)
}
function bottle(g, x, y, z, color, scale = 1, spout = false) {
  const o = group(g, x, y, z)
  o.scale.setScalar(scale)
  const radius = 0.066
  cyl(o, color, 0, 0.156, 0, radius, 0.287, radius, 10)
  cyl(o, color, 0, 0.324, 0, 0.031, 0.063, radius, 10)
  cyl(o, color, 0, 0.02, 0, 0.067, 0.038, 0.061, 10)
  cyl(o, spout ? steel : paper, 0, 0.375, 0, 0.032, 0.053, 0.032, 10)
  cyl(o, spout ? steel : enamel, 0, 0.434, 0, 0.009, 0.073, 0.021, 8)
  if (spout) line(o, steel, [0, 0.465, 0], [0.047, 0.487, 0], 0.009, 7)
  cyl(o, white, 0, 0.206, 0, 0.067, 0.077, 0.067, 10)
  cyl(o, color, 0, 0.205, 0, 0.068, 0.049, 0.068, 10)
  line(o, 0xffeba9, [0.039, 0.068, 0.054], [0.039, 0.291, 0.054], 0.003, 4)
}
function nest(g, x, y, z, count) {
  for (let k = 0; k < count; k++) {
    const a = y + 0.013 * k
    if (k === 0 || k === count - 1) bowl(g, x, a, z, 0.08, 0)
    else
      cyl(g, k % 3 ? enamel : 0x96a8c2, x, a + 0.087, z, 0.08, 0.013, 0.079, 10)
  }
}
function carrier(g, x, y, z, w, h, d, style = 0) {
  box(g, style ? bamboo : 0x83512d, x, y + h * 0.5, z, w, h, d)
  for (let k of [-1, 1]) {
    box(
      g,
      style ? paper : clay,
      x,
      y + h * 0.829,
      z + k * (d * 0.5 + 0.007),
      w + 0.029,
      0.047,
      0.022,
    )
    box(
      g,
      style ? paper : clay,
      x + k * w * 0.461,
      y + h * 0.5,
      z + 0.5 * d + 0.016,
      0.039,
      h + 0.016,
      0.029,
    )
  }
}
// The trays are nested at the back, with six coated pieces per serving
// at the front. The tapered ends leave the characteristic boat profile.
const dumpling = new T.SphereGeometry(1, 10, 6)
const crumb = dumpling.attributes.position
for (let j = 0; j < crumb.count; j++) {
  const x = crumb.getX(j),
    y = crumb.getY(j),
    z = crumb.getZ(j)
  const crust = 1 + 0.038 * Math.sin(x * 17 + y * 22 + z * 14)
  crumb.setXYZ(j, x * crust, y * crust, z * crust)
}
dumpling.computeVertexNormals()
function boat(g, x, y, z, n, ready = false) {
  box(g, bamboo, x, y + 0.006, z, 0.205, 0.012, 0.145)
  for (let s of [-1, 1]) {
    box(g, paper, x, y + 0.026, z + s * 0.076, 0.233, 0.058, 0.009).rotation.x =
      s * 0.313
    box(g, paper, x + s * 0.115, y + 0.037, z, 0.009, 0.079, 0.161).rotation.z =
      -s * 0.409
    for (let i = 1; i < n; i++) {
      box(
        g,
        i % 3 ? bamboo : paper,
        x,
        y + 0.052 + i * 0.011,
        z + s * 0.085,
        0.247,
        0.011,
        0.008,
      )
      box(
        g,
        bamboo,
        x + s * 0.129,
        y + 0.059 + i * 0.011,
        z,
        0.009,
        0.012,
        0.17,
      )
    }
  }
  if (n > 1) box(g, paper, x, y + 0.04 + n * 0.011, z, 0.236, 0.012, 0.154)
  if (!ready) return
  for (let s of [-1, 1])
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.073,
        v = z + s * 0.034
      const o = pattern(
        mesh(g, dumpling, 0xde9b6a, u, y + 0.052, v, 0.039, 0.04, 0.038),
        0,
      )
      o.rotation.y = k * 0.88 + s
      mesh(g, dumpling, 0x6b2e15, u, y + 0.079, v, 0.032, 0.013, 0.03)
      for (let j of [-1, 1]) {
        const offset = j * 0.009
        line(
          g,
          0xffedb5,
          [u + offset - 0.014, y + 0.084, v + 0.019],
          [u + offset, y + 0.094, v],
          0.0034,
          4,
        )
        line(
          g,
          0xffedb5,
          [u + offset, y + 0.094, v],
          [u + offset + 0.014, y + 0.084, v - 0.019],
          0.0034,
          4,
        )
        const a = 5.12 * k + s * 0.824 + j
        box(
          g,
          0x496022,
          u + 0.019 * Math.sin(a),
          y + 0.093,
          v + 0.012 * Math.cos(a),
          0.011,
          0.004,
          0.007,
        ).rotation.y = a
        const flake = box(
          g,
          j === 1 ? 0xeeaf76 : 0xc88554,
          u + Math.sin(a * 0.6) * 0.011,
          y + 0.098,
          v + 0.009 * j,
          0.027,
          0.0018,
          0.009,
        )
        flake.rotation.set(0.32 * j, a * 0.83, -j * 0.366)
      }
    }
  line(
    g,
    0xf1d8a0,
    [x + 0.067, y + 0.073, z - 0.024],
    [x + 0.159, y + 0.204, z - 0.049],
    0.003,
    4,
  )
}
function griddle(g, x, y, z) {
  const plate = group(g, x, y, z)
  pattern(box(plate, steel, 0, 0.112, 0, 1.496, 0.186, 0.613), 2)
  for (let s of [-1, 1]) {
    box(plate, tin, s * 0.645, 0.024, 0, 0.122, 0.045, 0.479)
    box(plate, iron, s * 0.734, 0.123, 0, 0.029, 0.19, 0.613)
  }
  for (let j = 0; j < 4; j++) {
    const u = (j - 1.5) * 0.354
    box(plate, iron, u, 0.222, 0, 0.346, 0.062, 0.529)
    box(plate, 0x171517, u, 0.256, 0, 0.328, 0.016, 0.506)
    for (let k of [-1, 1])
      box(plate, iron, u, 0.244, k * 0.264, 0.347, 0.047, 0.032)
    for (let k of [-1, 1]) {
      const rivet = cyl(
        plate,
        steel,
        u + k * 0.146,
        0.158,
        0.309,
        0.009,
        0.012,
        0.009,
        6,
      )
      rivet.rotation.x = pi / 2
    }
    const knob = cyl(plate, iron, u, 0.104, 0.328, 0.049, 0.064, 0.049, 14)
    knob.rotation.x = pi / 2
    box(
      plate,
      j === 0 ? 0x8d684b : 0xe7340e,
      u,
      0.124,
      0.363,
      0.012,
      0.037,
      0.009,
    ).rotation.z = 0.4 - j * 0.19
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++) {
        const px = u + 0.105 * (i - 1),
          pz = (k - 2) * 0.094
        cyl(plate, 0x221710, px, 0.265, pz, 0.046, 0.006, 0.046, 8)
        if (j === 3 && k < 2) continue
        const batter = j === 3,
          sz = batter ? 0.045 : 0.042 + 0.0017 * Math.sin((i + 3 * k) * 9.1)
        if (batter) cyl(plate, 0xf3d17c, px, 0.268, pz, sz, 0.014, sz, 9)
        else {
          const p = pattern(
            mesh(
              plate,
              dumpling,
              [0xc38b61, 0xf5c996, 0xffffec][j],
              px,
              0.276,
              pz,
              sz,
              0.043,
              sz,
            ),
            0,
          )
          p.rotation.y = (k + i * 7) * 1.237
        }
      }
  }
  for (let s of [-1, 1])
    for (let k = 0; k < 4; k++)
      box(plate, iron, s * 0.701, 0.06 + 0.029 * k, 0.309, 0.048, 0.011, 0.017)
}
function skewers(g, x, y, z, big) {
  const r = big ? 0.143 : 0.081,
    h = big ? 0.255 : 0.157
  pattern(cyl(g, steel, x, y + h * 0.5, z, r, h, r, 14), 2)
  cyl(g, iron, x, y + h + 0.002, z, r - 0.005, 0.004, r - 0.005, 14)
  cyl(g, steel, x, y + h - 0.008, z, r + 0.008, 0.017, r + 0.008, 14)
  if (big) {
    for (let s of [-1, 1]) {
      box(g, tin, x + s * r, y + h * 0.672, z, 0.094, 0.038, 0.067)
      box(g, iron, x + s * (r + 0.04), y + h * 0.66, z, 0.059, 0.051, 0.108)
    }
    line(g, bamboo, [x, y + 0.188, z], [x + 0.106, y + 0.49, z - 0.047], 0.016)
  } else {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399
      line(
        g,
        bamboo,
        [x, y + 0.064, z],
        [
          x + 0.077 * Math.sin(a),
          y + 0.268 + 0.061 * Math.sin(a * 0.69),
          z + 0.076 * Math.cos(a),
        ],
        0.006,
        5,
      )
    }
  }
}
function takoyaki(g) {
  griddle(g, -0.61, deck, 0.862)
  skewers(g, -1.67, deck, 1.066, false)
  skewers(g, 0.46, deck, 0.753, true)
  for (let i = 0; i < 2; i++) {
    bottle(g, 0.91 + i * 0.184, deck, 0.812, i ? 0xffedb9 : 0x592918, 0.907)
    boat(g, 1.33 + i * 0.291, deck, 0.85, 6 - i)
    boat(g, 0.769 + i * 0.329, deck, 1.177, 1, true)
    line(
      g,
      steel,
      [-1.65 + i * 0.063, 0.954, 0.659],
      [-1.596 + i * 0.071, 1.172, 0.66],
      0.006,
    )
    line(
      g,
      iron,
      [-1.596 + i * 0.071, 1.172, 0.66],
      [-1.55 + i * 0.081, 1.278, 0.66],
      0.013,
    )
  }
  label(g, 0, 1.588, 1.058, 1.261, 0.606, 0.192).rotation.x = -0.139
  label(g, 3, -1.435, 1.57, -1.118, 0.785, 0.208)
  label(g, 4, 1.134, 1.669, -1.119, 0.821, 0.17)
  for (let i = 0; i < 5; i++)
    boat(g, -1.636 + i * 0.304, 1.228, -0.938, 9 + (i % 3) * 3)
  for (let i = 0; i < 3; i++) {
    const x = 0.176 + 0.358 * i
    pattern(box(g, steel, x, 1.315, -0.952, 0.326, 0.173, 0.265), 2)
    box(g, tin, x, 1.413, -0.952, 0.349, 0.032, 0.288)
    box(
      g,
      [0xcd483a, 0x79a644, 0xc89454][i],
      x,
      1.44,
      -0.945,
      0.309,
      0.036,
      0.255,
    )
    for (let n = 0; n < 14; n++)
      box(
        g,
        [0xdf654b, 0x99b454, 0xd3ac72][i],
        x + 0.124 * Math.sin(n * 1.87),
        1.465,
        -0.943 + 0.091 * Math.cos(n * 0.82),
        0.052,
        0.015,
        0.026,
      ).rotation.y = n * 4.63
  }
  for (let k = 0; k < 2; k++)
    lid(g, 1.351 + k * 0.279, 1.228, -0.944, 0.116, 0.244)
  for (let n = 0; n < 6; n++)
    bottle(
      g,
      -1.717 + n * 0.181,
      1.932,
      -0.948,
      n < 3 ? 0x4d2316 : 0xf8d49e,
      0.921,
    )
  for (let n = 0; n < 3; n++)
    lid(g, -0.338 + n * 0.324, 1.932, -0.946, 0.134, 0.27 + n * 0.026)
  carrier(g, 1.223, 1.932, -0.93, 1.192, 0.319, 0.281, true)
}

function snowCone(g, x, y, z, color) {
  bowl(g, x, y, z, 0.103, 0)
  pattern(ball(g, white, x, y + 0.114, z, 0.101, 0.1, 0.103, true), 1)
  pattern(ball(g, color, x + 0.005, y + 0.169, z, 0.081, 0.07, 0.082, true), 1)
  line(
    g,
    0xdb4428,
    [x + 0.032, y + 0.145, z],
    [x + 0.092, y + 0.298, z - 0.03],
    0.005,
    5,
  )
}
function iceMill(g, x, y, z) {
  const cast = 0x276383,
    sky = 0x6599ac
  const mill = group(g, x, y, z, -0.196)
  box(mill, cast, 0, 0.044, 0, 0.535, 0.088, 0.491)
  box(mill, steel, 0, 0.093, 0, 0.474, 0.023, 0.434)
  for (let s of [-1, 1]) {
    box(mill, cast, s * 0.197, 0.115, 0, 0.087, 0.131, 0.247)
    cyl(mill, cast, s * 0.198, 0.414, 0, 0.029, 0.612, 0.046, 10)
    for (let y of [0.181, 0.591]) cyl(mill, sky, s * 0.198, y, 0, 0.049, 0.038)
  }
  box(mill, cast, 0, 0.365, 0, 0.478, 0.047, 0.318)
  cyl(mill, steel, 0, 0.398, 0, 0.138, 0.034)
  pattern(cyl(mill, white, 0, 0.503, 0, 0.116, 0.188), 1)
  cyl(mill, tin, 0, 0.593, 0, 0.139, 0.037)
  cyl(mill, steel, 0, 0.651, 0, 0.049, 0.096)
  box(mill, cast, 0, 0.747, 0, 0.486, 0.162, 0.302)
  box(mill, sky, 0, 0.824, 0, 0.411, 0.068, 0.333)
  cyl(mill, steel, 0, 0.921, 0, 0.031, 0.147)
  cyl(mill, iron, 0, 1.001, 0, 0.136, 0.026, 0.136, 16)
  box(mill, steel, 0.18, 0.741, 0, 0.309, 0.061, 0.064)
  label(mill, 6, 0, 0.756, 0.182, 0.268, 0.195)
  const wheel = group(mill, 0.321, 0.713, 0)
  mesh(
    wheel,
    new T.TorusGeometry(0.194, 0.019, 6, 24),
    cast,
    0,
    0,
    0,
  ).rotation.y = pi / 2
  for (let j = 0; j < 5; j++) {
    const a = j * pi * 0.4 + 0.214
    line(
      wheel,
      sky,
      [0, 0, 0],
      [0, 0.19 * Math.sin(a), 0.19 * Math.cos(a)],
      0.011,
      6,
    )
  }
  cyl(wheel, steel, 0, 0, 0, 0.043, 0.096).rotation.z = pi / 2
  cyl(wheel, bamboo, 0.067, 0.041, 0.189, 0.022, 0.151).rotation.z = pi / 2
  bowl(mill, 0, 0.106, 0, 0.104, 3)
  pattern(ball(mill, white, 0, 0.224, 0, 0.107, 0.084, 0.106, true), 1)
}
const syrups = [0xc71a24, 0xe05773, 0xf3b408, 0x207843, 0x156fa4, 0x651a56]
function shave(g) {
  iceMill(g, 0.619, deck, 0.917)
  carrier(g, -0.922, deck, 0.934, 1.18, 0.097, 0.276)
  for (let n = 0; n < syrups.length; n++) {
    bottle(g, -1.397 + 0.189 * n, deck + 0.098, 0.947, syrups[n], 0.961, true)
    bottle(g, -1.695 + 0.201 * n, 1.932, -0.955, syrups[n], 0.934)
  }
  for (let i = 0; i < 3; i++) {
    nest(g, -0.164 + i * 0.158, deck, 0.915, 8 + i * 3)
    nest(g, -1.481 + i * 0.238, 1.228, -0.948, 9 - i)
  }
  for (let i = 0; i < 2; i++) {
    const x = 1.301 + i * 0.253
    skewers(g, x, deck, 0.78, false)
    snowCone(g, x, deck, 1.132, i ? 0x32b5dd : 0xfc5b55)
  }
  label(g, 1, -0.923, 1.012, 1.283, 0.943, 0.111).rotation.x = -0.232
  label(g, 6, 1.475, 1.622, -1.132, 0.42, 0.437)
  for (let i = 0; i < 4; i++)
    lid(g, 0.284 + i * 0.406, 1.932, -0.94, 0.135, 0.227)
  for (let [x, y, style] of [
    [-0.199, 1.228, 0],
    [0.996, 1.228, 1],
  ]) {
    const hue = style ? 0x236898 : 0x53889f
    box(g, hue, x, y + 0.16, -0.95, 0.857, 0.322, 0.323)
    box(g, enamel, x, y + 0.33, -0.95, 0.901, 0.06, 0.339)
    box(g, steel, x, y + 0.287, -0.773, 0.151, 0.058, 0.023)
    box(g, iron, x, y + 0.287, -0.756, 0.062, 0.036, 0.013)
  }
}
function basket(g, x, y, z, n) {
  const w = 0.497,
    d = 0.335
  pattern(box(g, white, x, y + 0.062, z, w, 0.125, d), 3)
  for (let i of [-1, 1]) {
    box(g, bamboo, x, y + 0.134, z + i * d * 0.5, w + 0.043, 0.018, 0.036)
    box(g, bamboo, x + i * (w * 0.5 + 0.011), y + 0.134, z, 0.021, 0.018, d)
  }
  box(g, 0x5d3e23, x, y + 0.124, z, w, 0.014, d)
  for (let j = 0; j < 8; j++) {
    const u = x + 0.121 * ((j % 4) - 1.5),
      v = z + (j < 4 ? -0.083 : 0.083)
    const b = bowl(g, u, y + 0.208, v, 0.058, (j + n) % 4)
    b.rotation.x = pi + 0.124 * ((j % 3) - 1)
    cyl(g, 0xbb9139, u, y + 0.217, v, 0.007, 0.022, 0.007, 6)
  }
}
function gift(g, x, y, z, style) {
  const color = [0xeacda0, 0xf2ebe0, 0x214872, 0x8d3d2e][style]
  box(g, color, x, y + 0.098, z, 0.214, 0.196, 0.211)
  box(g, color, x, y + 0.178, z, 0.229, 0.047, 0.229)
  box(g, style < 2 ? 0xa93323 : 0xf9da91, x, y + 0.101, z, 0.024, 0.206, 0.234)
  box(g, style < 2 ? 0xa93323 : 0xf9da91, x, y + 0.205, z, 0.238, 0.009, 0.023)
}
function chimes(g) {
  basket(g, -1.459, deck, 1.003, 0)
  basket(g, -0.86, deck, 1.046, 2)
  basket(g, 0.795, deck, 1.031, 1)
  label(g, 2, -0.042, 1.058, 1.255, 0.704, 0.191).rotation.x = -0.127
  for (let n = 0; n < 2; n++) {
    gift(g, 1.306 + n * 0.26, deck, 1.057, n)
    gift(g, 1.306 + n * 0.26, deck + 0.21, 1.057, n + 2)
  }
  for (let j of [-1, 1]) {
    const x = j * 1.209
    for (let k = 0; k < 5; k++)
      gift(g, x + (k - 2) * 0.252, 1.932, -0.964, (k + j + 1) % 4)
    basket(g, x, 1.228, -0.94, j + 1)
  }
  for (let k = 0; k < 3; k++) {
    const x = 0.278 * (k - 1)
    nest(g, x, 1.228, -0.937, k + 5)
  }
  for (let k = 0; k < 6; k++)
    gift(g, ((k % 3) - 1) * 0.244, 1.932 + (k > 2 ? 0.211 : 0), -0.964, k % 4)
  carrier(g, 0.023, deck, 0.813, 0.802, 0.082, 0.263)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.089
    box(
      g,
      [0xd4cda3, 0x1f4978, 0xbd4929, 0x9eae76][i % 4],
      x,
      deck + 0.102,
      0.812,
      0.073,
      0.024,
      0.221,
    )
  }
  label(g, 5, -1.263, 1.626, -1.127, 0.88, 0.163)
}

// The printed surfaces and the unprinted hardware share one texture atlas.
// Baking once per type avoids submitting individual spoons, bottles and trays.
function form(kind) {
  const model = new T.Group()
  if (kind >= 3) games(model, kind)
  else [shave, chimes, takoyaki][kind](model)
  const blank = kind >= 3 ? plain : [810, 304, 88, 88]
  model.updateMatrixWorld()
  const position = [],
    normal = [],
    uv = [],
    colors = [],
    indices = []
  const v = new T.Vector3(),
    m = new T.Matrix3()
  model.traverse((o) => {
    if (!o.isMesh) return
    const at = o.geometry.attributes
    const base = position.length / 3
    const color = o.material.color
    const [x, y, w, h] = o.userData.ink ?? blank
    m.getNormalMatrix(o.matrixWorld)
    for (let i = 0; i < at.position.count; i++) {
      v.fromBufferAttribute(at.position, i).applyMatrix4(o.matrixWorld)
      position.push(v.x, v.y, v.z)
      v.fromBufferAttribute(at.normal, i).applyNormalMatrix(m)
      normal.push(v.x, v.y, v.z)
      const a = T.MathUtils.clamp(at.uv.getX(i), 0, 1)
      const b = T.MathUtils.clamp(at.uv.getY(i), 0, 1)
      uv.push(
        (x + 4 + (w - 8) * a) / 1024,
        1 - (y + 4 + (h - 8) * (1 - b)) / 1024,
      )
      colors.push(color.r, color.g, color.b)
    }
    if (o.geometry.index)
      for (const j of o.geometry.index.array) indices.push(base + j)
    else for (let i = 0; i < at.position.count; i++) indices.push(base + i)
  })
  const geo = new T.BufferGeometry()
  for (let [name, values, n] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n))
  geo.setIndex(indices)
  return geo
}
// Condensation rises from the wet cast iron and thins as it mixes with
// the air. The steam scrolls on the same clock as the paper strips outside.
const vapour = texture(128, 128, (a, w, h) => {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (2 * pi * y) / h
      const d =
        Math.sin(u * 47 + 2 * v + 0.96 * Math.sin(u * 21 - v)) * 0.31 +
        Math.sin(u * 89 - 3 * v + 0.63 * Math.cos(v - u * 27)) * 0.14 +
        Math.sin(u * 19 + v) * 0.16
      a.fillStyle = 'rgba(255,249,233,' + Math.max(0, 0.29 + d) + ')'
      a.fillRect(x, y, 1, 1)
    }
})
vapour.wrapT = T.RepeatWrapping
const steam = new T.MeshBasicMaterial({
  map: vapour,
  transparent: true,
  opacity: 0.145,
  depthWrite: false,
})
steam.onBeforeCompile = (shader) => {
  shader.uniforms.clock = solar.drift
  shader.fragmentShader =
    'uniform float clock;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
   float u=vMapUv.x,v=vMapUv.y,t=clock*250.;
   float w=u+v*.032*sin(v*8.-t*3.7+u*19.);
   float density=texture2D(map,vec2(w,v-t*.54)).a;
   diffuseColor.a*=density*smoothstep(.0,.094,v)*(1.-smoothstep(.14,.99,v))*smoothstep(0.,.12,min(u,1.-u));
 `,
    )
}
const goods = []
export function stock(parent, kind) {
  const lod = new T.LOD()
  const pieces = new T.Mesh(
    (goods[kind] ??= form(kind)),
    kind >= 3 ? gamePrint : printed,
  )
  if (kind === 3) tankEffects(pieces)
  pieces.layers.set(1)
  pieces.receiveShadow = true
  if (kind === 2) {
    const heat = mesh(pieces, panel, steam, -0.61, 1.417, 0.842, 1.541, 0.38)
    heat.castShadow = heat.receiveShadow = false
    heat.layers.set(1)
  }
  lod.addLevel(pieces, 0)
  lod.addLevel(new T.Group(), 36, 0.04)
  parent.add(lod)
}
