// The mill's writing desk, in centimetres. In this shot Minato's last
// stroke is still wet. The rest of the wish is found in the village.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  grain,
  sheet,
  random,
  line,
  linear,
  oval,
  tau,
  serif,
} from '../fair/bellsInk.js'

const { sin, cos, exp, min, max, PI } = Math
const { smoothstep, lerp } = T.MathUtils

function texture(c) {
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function timber() {
  const rand = random(311)
  const w = 1800,
    h = 1250,
    c = sheet(w, h, 1)
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    h,
    [0, '#713e2b'],
    [0.36, '#8d5435'],
    [0.68, '#79452d'],
    [1, '#572e20'],
  )
  c.fillRect(0, 0, w, h)
  // Rings bend around the knots. Follow each long band of early wood
  // with the short pores and cross-grain nicks in the writing surface.
  function vein(y, x, phase) {
    const a = x - 375,
      b = x - 1290
    return (
      y +
      5.4 * sin(x * 0.004 + y * 0.009) +
      2.6 * sin(x * 0.008 + y * 0.026) +
      phase * cos(x * 0.014) +
      64 *
        Math.tanh((y - 698) / 48) *
        exp((-a * a) / 57200 - (y - 698) ** 2 / 9200) +
      39 *
        Math.tanh((y - 281) / 34) *
        exp((-b * b) / 35800 - (y - 281) ** 2 / 4100)
    )
  }
  for (let i = 0; i < 2580; i++) {
    const y = rand() * h,
      start = rand() * (w + 510) - 510,
      end = start + rand() ** 2 * 810 + 35
    const k = rand() * 2
    c.beginPath()
    for (let x = start; x <= end; x += 9)
      c.lineTo(x, vein(y, x, k) + rand() * 0.48)
    c.strokeStyle = rand() > 0.48 ? '#33170d4d' : '#edb47635'
    c.lineWidth = rand() ** 5 * 3.44 + 0.49
    c.stroke()
  }
  for (const [x, y, r] of [
    [375, 698, 1],
    [1290, 281, 0.56],
  ]) {
    for (let i = 0; i < 37; i++)
      oval(
        c,
        x + rand() * 6,
        y + 2 * sin(i),
        r * (104 - i * 2.61),
        r * (44 - i * 1.1),
        i % 2 ? '#ce8b4d28' : '#2a170e34',
        0.022,
      )
    oval(c, x, y, 26 * r, 6 * r, '#311911b3', -0.09)
  }
  for (let i = 0; i < 11100; i++) {
    let x = rand() * w,
      y = rand() * h
    oval(
      c,
      x,
      y,
      rand() ** 3 * 17 + 0.47,
      0.16 + rand() * 0.51,
      rand() < 0.8 ? '#2f160d60' : '#fdc78c63',
      0.05 * sin(x * 0.006 + y * 0.023),
    )
  }
  for (let i = 0; i < 209; i++) {
    let x = rand() * w,
      y = rand() * h
    line(
      c,
      'M' + x + ' ' + y + 'l' + (rand() * 102 - 51) + ' ' + (rand() * 37 - 18),
      '#fad59e37',
      0.28 + rand() * 0.71,
    )
  }
  for (const y of [385, 945]) {
    c.fillStyle = linear(
      c,
      0,
      y - 3,
      0,
      y + 3,
      [0, '#3e1c10aa'],
      [0.5, '#1c0c06de'],
      [0.79, '#5a2b13ad'],
      [1, '#d79d6e78'],
    )
    c.fillRect(0, y - 3, w, 6)
  }
  // Traces of the last cup of tea and the ink on the brush.
  for (let i = 0; i < 95; i++) {
    const a = rand() * tau
    c.beginPath()
    c.arc(
      1358 + rand() * 7,
      727 + rand() * 6,
      84 + rand() * 6,
      a,
      a + rand() * 0.72,
    )
    c.lineWidth = rand() * 2.1
    c.strokeStyle = i % 3 ? '#37190327' : '#ecbc831b'
    c.stroke()
  }
  for (let i = 0; i < 36; i++) {
    const x = 1105 + rand() ** 2 * 62,
      y = 556 + rand() * 53,
      r = 0.74 + rand() ** 6 * 5.62
    oval(c, x, y, r * 1.26, r, '#1c171684')
  }
  grain(c, 18)
  return texture(c)
}

// Pressure at the start, belly and lift of each stroke. The child's
// handwriting is drawn in ink independently of the device's CJK fonts.
const hand = [
  [
    'M21 8 Q32 7 37 15 Q39 19 35 27 C28 54 28 71 38 76 Q51 84 86 56 C75 77 56 91 39 87 Q20 84 22 56 L26 19 Q25 12 21 8Z',
    'M53 14 Q68 15 70 26 Q66 32 62 24Z',
    'M69 6 Q83 7 85 15 Q84 23 79 18Z',
  ],
  [
    'M8 14 Q21 15 25 25 Q21 49 31 65 L47 49 Q38 67 38 76 C31 86 20 73 15 60 Q10 43 13 26Z',
    'M58 22 Q80 22 88 54 C88 65 77 69 75 59 Q75 35 58 22Z',
  ],
  [
    'M9 27 Q18 32 57 20 Q78 11 82 24 Q68 29 27 36 Q14 37 9 27Z',
    'M38 5 Q50 3 54 11 L34 54 C72 28 108 68 56 86 Q44 89 35 87 Q69 79 67 61 Q65 43 31 65 Q19 67 23 55 Q34 33 41 14Z',
  ],
  [
    'M3 45 Q10 49 34 36 C92 0 109 63 66 66 L52 61 C102 58 81 15 31 51 Q7 67 3 45Z',
    'M18 18 Q28 14 30 27 L56 80 Q58 90 50 88 Q46 88 44 81 L25 31Z',
    'M43 3 Q52 4 62 13 Q64 20 58 21Z',
  ],
  [
    'M42 6 Q58 9 52 18 L30 56 C44 39 57 47 55 64 Q54 82 68 72 Q83 64 90 48 Q88 69 69 82 C49 92 43 79 44 62 Q44 44 23 75 Q15 96 7 79 Q29 40 44 14Z',
  ],
  [
    'M22 8 Q30 3 38 13 L46 46 Q33 47 29 27Z',
    'M69 22 Q85 30 77 37 C24 52 18 82 63 74 Q88 64 84 78 Q77 87 44 85 C5 83 9 58 58 35 Q74 28 69 22Z',
  ],
  ['M5 7 Q23 12 32 22 Q37 31 30 34 Q24 33 20 25Z'],
]
function writing(c, rand) {
  const poses = [
    [92, 116, 1.05, -0.058],
    [97, 218, 0.95, 0.053],
    [86, 315, 1.02, -0.025],
    [106, 395, 0.756, 0.073],
    [94, 483, 1.1, 0.032],
    [88, 585, 1.046, -0.036],
    [119, 692, 0.93, 0.04],
  ]
  for (const [i, strokes] of hand.entries()) {
    const [x, y, s, r] = poses[i]
    c.save()
    c.translate(x, y)
    c.rotate(r)
    c.scale(s, s)
    c.translate(-50, -50)
    for (const d of strokes) {
      const shape = new Path2D(d)
      line(c, shape, '#47291625', 4.31)
      line(c, shape, '#4b2b1478', 1.69)
      c.fillStyle = linear(
        c,
        23,
        3,
        53,
        79,
        [0, '#121316'],
        [0.54, i < 5 ? '#262327' : '#151615'],
        [1, '#131311'],
      )
      c.fill(shape)
      for (let n = 0; n < 11; n++) {
        c.save()
        c.translate((rand() - 0.5) * 1.5, (rand() - 0.5) * 1.8)
        c.scale(0.98 + rand() * 0.04, 0.981 + rand() * 0.049)
        line(c, shape, n % 4 ? '#111312b1' : '#403a377a', rand() + 0.33)
        c.restore()
      }
      c.save()
      c.clip(shape)
      for (let n = 0; n < 57; n++)
        oval(
          c,
          rand() * 90,
          rand() * 95,
          rand() * 3,
          0.24 + rand() * 0.43,
          '#d2ba831e',
          rand() * PI,
        )
      c.restore()
    }
    c.restore()
  }
}
function paper(color, wish, seed) {
  const rand = random(seed)
  const c = sheet(192, 850, wish ? 1.3 : 2.32)
  c.fillStyle = color
  c.fillRect(0, 0, 192, 850)
  for (let i = 0; i < 1300; i++) {
    const x = rand() * 192,
      y = rand() * 850
    oval(
      c,
      x,
      y,
      rand() ** 3 * 8 + 0.42,
      0.29 + rand() * 0.51,
      i % 3 ? '#fffedb48' : '#81512222',
      rand() * PI,
    )
  }
  c.strokeStyle = '#fff7db9c'
  c.lineWidth = 1.33
  c.strokeRect(0.57, 0.27, 191, 849)
  if (!wish) writing(c, rand)
  else {
    const n = wish.length
    c.font = '600 64px ' + serif
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    for (const [i, letter] of [...wish].entries()) {
      c.save()
      c.translate(95 + rand() * 9 - 4, 99 + i * min(74, 684 / (n - 1)))
      c.rotate((rand() - 0.5) * 0.159)
      c.scale(0.92 + rand() * 0.14, 0.98 + rand() * 0.105)
      c.fillStyle = i % 4 ? '#2d2926' : '#34312b'
      c.fillText(letter, 0, 0)
      c.restore()
    }
  }
  grain(c, 10)
  oval(c, 96, 30, 7.94, 8.37, '#e3c6969e')
  oval(c, 96, 30, 7.4, 7.6, '#2c160a')
  c.globalCompositeOperation = 'destination-out'
  oval(c, 96, 30, 6.6, 6.8, 'black')
  return texture(c)
}

function add(parent, obj, x = 0, y = 0, z = 0, rot = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  obj.rotation.y = rot
  return obj
}
function mesh(parent, geo, mat, ...pose) {
  const obj = add(parent, new T.Mesh(geo, mat), ...pose)
  obj.castShadow = obj.receiveShadow = true
  return obj
}
function plane(p, mat, w, h, ...pose) {
  const o = mesh(p, new T.PlaneGeometry(w, h), mat, ...pose)
  o.rotation.order = 'YXZ'
  o.rotation.x = -PI / 2
  return o
}
function thread(p, mat, nodes, r) {
  const curve = new T.CatmullRomCurve3(nodes.map((a) => new T.Vector3(...a)))
  return mesh(p, new T.TubeGeometry(curve, 36, r, 7, false), mat)
}
function turning(p, mat, points, x, y, z) {
  const line = points.map(([r, h]) => new T.Vector2(r, h))
  return mesh(p, new T.LatheGeometry(line, 56), mat, x, y, z)
}

function tools(root, lit) {
  const rand = random(171)
  const slate = sheet(312, 300, 1)
  slate.fillStyle = '#343135'
  slate.fillRect(0, 0, 312, 300)
  grain(slate, 66)
  const charcoal = lit(0xdfdcd5, 0x46454b, 19, texture(slate))
  charcoal.bumpMap = charcoal.map
  charcoal.bumpScale = 0.099
  const bronze = lit(0xb3813a, 0xa18650, 39)
  // A carved oval suzuri with a sloping shore and still ink.
  const well = add(root, new T.Group(), 11.68, 0, -6.9, -0.33)
  const stone = turning(
    well,
    charcoal,
    [
      [0.01, 0],
      [3.7, 0],
      [4, 0.16],
      [4.09, 0.53],
      [4.12, 1.3],
      [4, 1.43],
      [3.5, 1.43],
      [3.33, 1.3],
      [3.26, 0.99],
      [2.67, 0.76],
      [0.01, 0.69],
    ],
    0,
    0,
    0,
  )
  stone.scale.z = 1.51
  const ink = lit(0x0c0d11, 0x8899a4, 145)
  const lake = mesh(
    well,
    new T.CylinderGeometry(3.3, 3.3, 0.023, 64),
    ink,
    0,
    1.038,
    0,
  )
  lake.scale.z = 1.51
  for (let i = 0; i < 17; i++) {
    const r = 0.029 + rand() ** 3 * 0.13,
      a = rand() * tau
    mesh(
      well,
      new T.SphereGeometry(r, 10, 8),
      ink,
      3.02 * cos(a),
      1.03,
      4.65 * sin(a),
    ).scale.y = 0.52
  }
  // Gold stamping on the slightly worn sumi stick.
  const sumi = add(well, new T.Group(), 0.61, 1.43, -0.38, -0.91)
  mesh(
    sumi,
    new RoundedBoxGeometry(1.29, 0.73, 10.15, 3, 0.096),
    charcoal,
    0,
    0.37,
    0,
  )
  const stamp = sheet(91, 621, 1)
  const gold = '#b59051'
  stamp.fillStyle = '#232020'
  stamp.fillRect(0, 0, 91, 621)
  stamp.strokeStyle = gold
  stamp.lineWidth = 2
  stamp.strokeRect(11, 63, 68, 293)
  stamp.font = '50px ' + serif
  stamp.fillStyle = gold
  for (const [i, c] of [...'油煙墨'].entries())
    stamp.fillText(c, 19, 153 + 66 * i)
  for (const y of [16, 41, 372, 385, 473])
    line(stamp, 'M6 ' + y + 'h79', gold, 1.38)
  for (let i = 0; i < 150; i++) {
    const x = rand() * 91,
      y = rand() * 559
    oval(stamp, x, y, 0.53 + rand() * 1.9, 0.41 + rand() * 2.1, '#201c16bb')
  }
  grain(stamp, 24)
  plane(
    sumi,
    lit(0xffffff, 0x68543b, 18, texture(stamp)),
    1.155,
    9.89,
    0,
    0.745,
    0,
  )
  // A brush laid across an Imari porcelain rest, tip damp and bent.
  const brush = add(root, new T.Group(), 3.68, 0, 2.64, -0.241)
  const glaze = lit(0xe6eee9, 0xc9e7f0, 61)
  const blue = lit(0x123872, 0xc9e7f0, 61)
  const rest = add(brush, new T.Group(), 6.4, 0, 0)
  mesh(
    rest,
    new RoundedBoxGeometry(1.47, 0.69, 4.28, 4, 0.31),
    glaze,
    0,
    0.364,
    0,
  )
  for (const sign of [-1, 1]) {
    const o = mesh(
      rest,
      new T.SphereGeometry(0.65, 26, 21),
      glaze,
      0,
      0.67,
      sign * 1.42,
    )
    o.scale.set(1.05, 0.954, 0.99)
    const arc = mesh(
      rest,
      new T.TorusGeometry(0.644, 0.054, 8, 40),
      blue,
      0,
      0.676,
      sign * 1.42,
    )
    arc.rotation.y = PI * 0.5
    arc.scale.x = 0.998
    arc.scale.y = 0.964
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8
      mesh(
        rest,
        new T.SphereGeometry(0.084, 8, 7),
        blue,
        -0.34 + 0.29 * cos(a),
        1.164 - 0.104 * cos(a),
        sign * 1.42 + 0.28 * sin(a),
      ).scale.y = 0.67
    }
  }
  const shaft = add(brush, new T.Group(), 0, 1.425, 0)
  shaft.rotation.z = -PI * 0.5 - 0.044
  const rod = sheet(126, 760, 1)
  rod.fillStyle = linear(
    rod,
    0,
    0,
    126,
    760,
    [0, '#a86d2f'],
    [0.34, '#e9b561'],
    [0.67, '#e3a455'],
    [1, '#c88846'],
  )
  rod.fillRect(0, 0, 126, 760)
  for (let i = 0; i < 156; i++) {
    const x = rand() * 126,
      y = rand() * 760
    line(
      rod,
      'M' + x + ' ' + y + 'l' + (rand() - 0.5) * 3 + ' ' + -rand() * 400,
      '#46220f43',
      rand() * 0.63 + 0.16,
    )
  }
  rod.fillStyle = '#482109'
  rod.font = '29px ' + serif
  for (const [i, s] of [...'水車小屋'].entries())
    rod.fillText(s, 22, 362 + i * 37)
  grain(rod, 12)
  const bamboo = lit(0xffffff, 0x786541, 31, texture(rod))
  turning(
    shaft,
    bamboo,
    [
      [0.36, 3.07],
      [0.446, 3.2],
      [0.441, 14.6],
      [0.362, 21.3],
      [0.01, 21.3],
    ],
    0,
    0,
    0,
  )
  const black = lit(0x171512, 0x8b837c, 61)
  for (const [a, b] of [
    [2.88, 4.1],
    [20.81, 21.62],
  ]) {
    turning(
      shaft,
      black,
      [
        [0.01, a],
        [0.456, a],
        [0.48, a + 0.04],
        [0.48, b - 0.08],
        [0.46, b],
        [0.01, b],
      ],
      0,
      0,
      0,
    )
    for (const y of [a + 0.14, a + 0.22, b - 0.16])
      mesh(
        shaft,
        new T.CylinderGeometry(0.487, 0.487, 0.038, 40),
        bronze,
        0,
        y,
        0,
      )
  }
  const hair = sheet(126, 192, 1)
  hair.fillStyle = linear(
    hair,
    0,
    0,
    0,
    192,
    [0, '#eed3ab'],
    [0.28, '#bd9f7f'],
    [0.44, '#463a31'],
    [0.65, '#171717'],
    [1, '#131519'],
  )
  hair.fillRect(0, 0, 126, 192)
  for (let i = 0; i < 136; i++) {
    const x = rand() * 126
    line(
      hair,
      'M' + x + ' 0l' + (rand() * 6 - 3) + ' ' + (34 + rand() * 139),
      i % 2 ? '#f9edd84f' : '#12100e7a',
      0.32 + rand() * 0.88,
    )
  }
  const tuft = turning(
    shaft,
    lit(0xffffff, 0x8a8983, 45, texture(hair)),
    [
      [0.013, 0],
      [0.097, 0.36],
      [0.31, 1.11],
      [0.42, 1.56],
      [0.49, 2.13],
      [0.45, 2.88],
    ],
    0,
    0,
    0,
  )
  const pos = tuft.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i)
    pos.setZ(i, pos.getZ(i) - 0.23 * exp(-u * 1.8))
  }
  tuft.geometry.computeVertexNormals()
  for (let i = 0; i < 8; i++) {
    const z = rand() * 0.39 - 0.21
    thread(
      shaft,
      ink,
      [
        [0, 1.3, z],
        [-0.13, 0.72, z * 0.7],
        [-0.046, 0.35, -0.12 + z * 0.35],
        [-rand() * 0.064, -0.14 * rand(), -0.25 + z * 0.4],
      ],
      0.012,
    )
  }
  // A tiny water dropper painted with two circles of cobalt.
  const dropper = add(root, new T.Group(), 3.72, 0, -10.33)
  turning(
    dropper,
    glaze,
    [
      [0.01, 0.07],
      [1.71, 0.07],
      [1.75, 0.25],
      [2.39, 0.97],
      [2.54, 1.57],
      [2.38, 2.1],
      [1.4, 2.63],
      [0.58, 2.72],
      [0.37, 2.91],
      [0.28, 2.91],
      [0.25, 2.39],
    ],
    0,
    0,
    0,
  )
  for (const [r, h] of [
    [2.503, 1.4],
    [2.535, 1.62],
    [1.62, 2.51],
    [0.64, 2.708],
  ]) {
    mesh(
      dropper,
      new T.TorusGeometry(r, 0.043, 7, 56),
      blue,
      0,
      h,
      0,
    ).rotation.x = PI / 2
  }
  thread(
    dropper,
    glaze,
    [
      [1.23, 1.24, 0],
      [2.74, 1.83, 0],
      [2.81, 2.43, 0],
      [2.64, 2.73, 0],
    ],
    0.32,
  )
  mesh(
    dropper,
    new T.SphereGeometry(0.22, 16, 12),
    charcoal,
    2.63,
    2.96,
    0,
  ).scale.y = 0.44
  for (let i = 0; i < 33; i++) {
    const a = (i * tau) / 33
    mesh(
      dropper,
      new T.SphereGeometry(0.082, 10, 8),
      blue,
      1.17 * cos(a),
      2.674,
      1.17 * sin(a),
    ).scale.y = 0.57
  }
}

function letters(root, lit) {
  const rand = random(259)
  const cord = lit(0x943622, 0x5a3731, 28)
  const moving = []
  function slip(wish, tint, seed, x, z, r, y, lift) {
    const map = paper(tint, wish, seed)
    const mat = lit(0xffffff, 0x1f1816, 11, map)
    mat.side = T.DoubleSide
    mat.alphaTest = 0.5
    mat.bumpMap = map
    mat.bumpScale = 0.014
    const w = 4.5,
      h = 21
    const card = add(root, new T.Group(), x, y, z, r)
    const geo = new T.PlaneGeometry(w, h, 10, 38).rotateX(-PI / 2)
    const pos = geo.attributes.position
    const base = pos.array.slice()
    for (let i = 0; i < pos.count; i++) {
      base[i * 3] += (rand() - 0.5) * 0.032
      base[i * 3 + 2] += (rand() - 0.5) * 0.04
    }
    mesh(card, geo, mat)
    const adjust = (t) => {
      const wave =
        0.037 +
        1.27 * exp(-((t - 1.17) ** 2) / 0.16) +
        0.31 * exp(-((t - 1.82) ** 2) / 0.05) +
        0.71 * exp(-((t - 3.29) ** 2) / 0.3)
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3],
          z = base[i * 3 + 2],
          f = (z + h * 0.5) / h
        const edge =
          (0.55 - x * 0.159) * lift * wave * smoothstep(f, 0.602, 1) ** 1.56
        const curl =
          (wish ? 0.22 : 1) *
            (0.017 +
              0.025 * (1 + sin(2.04 * x + 0.63 * z)) +
              0.051 * sin(5 * f) ** 2 +
              0.13 * (1 - smoothstep(f, 0, 0.298)) ** 2) -
          (wish && lift ? 0.18 * smoothstep(f, 0.56, 0.94) : 0)
        pos.setXYZ(
          i,
          x,
          curl + edge * (1 + 0.16 * sin(z * 1.36 + x * 0.36 - t * 6.2)),
          z - edge * edge * 0.093,
        )
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
    adjust(0)
    if (lift) moving.push(adjust)
    // Red cotton tails threaded through the punch in the top edge.
    for (const s of [-1, 1]) {
      const dx = rand() * 2 - 1
      thread(
        card,
        cord,
        [
          [0, 0.067, -9.76],
          [s * 0.078, 0.32, -9.78],
          [s * 0.049, 0.415, -10.3],
          [s * 0.097, 0.284, -10.86],
          [dx, 0.074, -12.53],
          [dx * 1.3, 0.097, -13.1 - rand()],
        ],
        0.047,
      )
    }
    if (!wish) {
      // The fresh ink reflects the bright shoji in its upper edges.
      const project = mat.onBeforeCompile
      mat.onBeforeCompile = (s) => {
        project(s)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <specularmap_fragment>',
          `
          float specularStrength=0.062+0.84*(1.-smoothstep(.006,.052,diffuseColor.r));`,
        )
      }
      mat.specular.setHex(0x36312c)
      mat.shininess = 12
      mat.defines = { WET_INK: 1 }
    }
  }
  slip('大きくなりたい', '#c3d7c1', 82, -16.61, -1, 0.183, 0.007, 0)
  slip('花火がみたい', '#dec6d8', 51, -14.72, -0.82, -0.064, 0.06, 0)
  slip('みんな元気で', '#aad4e0', 89, -11.79, -0.23, -0.039, 0.112, 0)
  slip('泳げますように', '#f1b29c', 12, -7.98, -0.38, 0.24, 0.194, 0.197)
  slip('', '#f8d264', 37, 0, 0, 0.347, 0.024, 1.22)
  return moving
}

// A broad, diffuse skylight. The diagonal shadow crossing the desk and
// the soft flicker of the leaves share the same projection on all props.
function sunlight(shader, clock) {
  shader.uniforms.draft = clock
  shader.vertexShader =
    'varying vec3 surface;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    surface=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    `
    varying vec3 surface;
    uniform float draft;
    float pane(float n,float spacing,float width){
      float gap=abs(mod(n+.5*spacing,spacing)-.5*spacing);
      return smoothstep(.0,width+1.13,gap);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec2 point=surface.xz+surface.y*vec2(.63,.47);
    vec2 light=mat2(.932,.362,-.362,.932)*point;
    float grid=pane(light.x-6.4,13.62,1.19)*pane(light.y+7.12,16.92,.69);
    vec2 breeze=point*vec2(.56,.66)+.26*vec2(sin(3.71*draft),cos(2.91*draft));
    float flutter=sin(.86*breeze.x+breeze.y-.28*draft)+sin(breeze.y*1.39-breeze.x*.77)+cos(2.43*breeze.y-.66*breeze.x+.12*draft);
    float leaf=smoothstep(2.,11.,-point.x-.41*point.y)*smoothstep(-1.5,1.5,flutter);
    float shade=1.-(.27+.73*grid)*(1.-.54*leaf);
    float edge=smoothstep(2.5,13.,-light.x-.17*light.y);
    outgoingLight*=mix(vec3(1.095,1.015,.966),vec3(.375,.505,.61),min(1.,.84*edge+.76*shade));
    outgoingLight*=1.-.45*shade;
    float depth=smoothstep(4.5,16.,abs(surface.z-.6)+abs(surface.x)*.43);
    outgoingLight=mix(outgoingLight,vec3(.022,.019,.016),.22*depth);
    outgoingLight*=mix(1.,.36,smoothstep(9.,24.,length(point)));
    outgoingLight+=vec3(.025,.021,.016)*smoothstep(4.,18.,-surface.z-surface.x*.39);
    // The same sliding paper screen is reflected by the wet ink, the
    // porcelain and, more softly, the polished surface of the table.
    vec3 viewDir=normalize(surface-cameraPosition);
    vec3 norm=normalize((vec4(normal,0.)*viewMatrix).xyz);
    vec3 reflected=reflect(viewDir,norm);
    vec2 curtain=surface.xy+(-19.-surface.z)*reflected.xy/min(-.05,reflected.z);
    float window=step(.01,-reflected.z)*smoothstep(0.,5.5,curtain.y)*(1.-smoothstep(27.,35.,curtain.y))*(1.-smoothstep(14.,19.,abs(curtain.x+1.)));
    float bars=pane(curtain.x,6.,.14)*pane(curtain.y,8.,.034);
    float fresnel=pow(max(0.,1.-abs(dot(viewDir,norm))),2.);
    outgoingLight+=mix(vec3(.8,.85,1.),vec3(.98,.85,.65),smoothstep(0.,25.,curtain.y))
      *window*bars*(.38+1.7*fresnel)*specular.r*specularStrength;
    #ifdef WET_INK
      float fresh=specularStrength*(1.-smoothstep(.22,.47,vMapUv.y));
      vec2 p=surface.xz*(vec2(9.,12.)+.2);
      float pulse=sin(p.x*1.22-p.y*.94+.12*draft)*cos(p.y*.55+.5*draft);
      float blaze=pow(max(0.,.5+.5*cos(vMapUv.x*18.+vMapUv.y*11.-.64*draft+pulse*.57)),5.);
      outgoingLight+=vec3(.62,.77,.91)*fresh*fresh*blaze*.201;
    #endif
    #include <opaque_fragment>
  `,
    )
}

export function wishShot({ camera, scene }) {
  const root = add(scene, new T.Group())
  const clock = { value: 0 }
  const lit = (color, specular, shininess, map = null) => {
    const m = new T.MeshPhongMaterial({ color, specular, shininess, map })
    m.onBeforeCompile = (s) => sunlight(s, clock)
    return m
  }
  const wood = timber()
  const board = lit(0xcebfad, 0x3e281d, 17, wood)
  board.bumpMap = wood
  board.bumpScale = 0.061
  const desk = plane(root, board, 126, 80, 0, 0, -0.3, -0.092)
  desk.castShadow = false
  const moving = letters(root, lit)
  tools(root, lit)
  // The cords and tools do not move. Batch the small details by
  // material, leaving the five flexible sheets as independent meshes.
  const sets = new Map()
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh || o.material.alphaTest > 0 || o === desk) return
    if (!sets.has(o.material)) sets.set(o.material, [])
    sets.get(o.material).push(o)
  })
  for (const [mat, objects] of sets) {
    if (objects.length < 2) continue
    const nonIndexed = objects.some((o) => !o.geometry.index)
    const parts = objects.map((o) => {
      o.removeFromParent()
      const geo = o.geometry
      const local = nonIndexed && geo.index ? geo.toNonIndexed() : geo
      return local.applyMatrix4(o.matrixWorld)
    })
    mesh(root, mergeGeometries(parts), mat)
  }
  const sky = add(root, new T.HemisphereLight(0xe4edff, 0xce9865, 1.46))
  const sun = add(root, new T.DirectionalLight(0xfff0d0, 2.88), -17, 27, -13)
  root.add(sun.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    bottom: -21,
    top: 21,
    near: 6,
    far: 72,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.013
  sun.shadow.bias = -0.00019
  sun.shadow.radius = 2.2
  function frame(seconds, width, height) {
    const u = min(1, max(0, seconds / 4.8))
    const aspect = max(0.18, width / max(1, height))
    const wide = smoothstep(aspect, 0.46, 1.39)
    const aimX = lerp(-0.76, -1.19, wide) + 0.96 * u
    const aimZ = lerp(1.04, -0.77, smoothstep(u, 0.27, 0.96))
    const pressure = u * 0.38 + 0.62 * smoothstep(u, 0, 1.07)
    const range =
      (lerp(40.8, 26.1, pressure) + (8 - 5.25 * pressure) * (1 - wide)) *
      max(1, 0.403 / aspect)
    const az = 0.061 + 0.09 * u
    const el = 0.926 - 0.168 * u
    clock.value = seconds
    for (const step of moving) step(seconds)
    sun.intensity = 2.77 + 0.054 * sin(seconds * 2.36)
    sky.intensity = 1.39 + 0.02 * sin(seconds * 1.95)
    camera.zoom = 1
    camera.aspect = aspect
    camera.fov = 37.8 + 2.4 * (1 - wide)
    camera.near = 0.5
    camera.far = 139
    camera.position.set(
      aimX + range * cos(el) * sin(az),
      range * sin(el),
      aimZ + range * cos(el) * cos(az),
    )
    camera.lookAt(aimX, 0.13, aimZ)
    camera.updateProjectionMatrix()
  }
  function dispose() {
    const trash = new Set()
    root.traverse((o) => {
      if (o.geometry) trash.add(o.geometry)
      if (o.material) {
        trash.add(o.material)
        if (o.material.map) trash.add(o.material.map)
      }
    })
    for (const resource of trash) resource.dispose()
    sun.shadow.dispose()
    root.removeFromParent()
  }
  return { frame, dispose }
}
