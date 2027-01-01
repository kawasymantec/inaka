// Tools left at the kiln, shrine and farm. All dimensions are metres. A held
// tool is authored around its rear grip. Loot is balanced about its own centre.
import * as T from 'three'
import { paintCrest } from './kilnCrest.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const { PI, sin, cos, abs } = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)
const Y = vec(0, 1, 0)
const wood = 0,
  steel = 1,
  rubber = 2,
  cloth = 3,
  sake = 4,
  ceramic = 5,
  ribbon = 6,
  guard = 7
const black = 0x252833,
  iron = 0x47515b,
  nickel = 0xb9c9cb,
  brass = 0xe0aa57,
  ash = 0xc88d53
const models = new Map(),
  loot = new Map()
// Fictional names on the votive strips in the ending. The central chime on
// the upper beam belongs to Chiyo's father. The colours echo his last shard.
const potters = [
  '佐吉',
  '宗八',
  '直次',
  '弥三郎',
  '甚兵衛',
  '善蔵',
  '徳松',
  '市之助',
  '喜平',
  '金次',
  '伊之助',
  '栄吉',
  '久助',
  '新八',
  '半蔵',
  '清七',
  '利兵衛',
]
const crest = 8,
  firstName = 9,
  labelWidth = 22
let finish

// A single tiny surface sheet shared by all held and dropped models. Central
// motifs also face sideways so that they are legible in the player's hand.
function sheet() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 512
  let seed = 2038
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const img = c.createImageData(512, 128)
  for (let y = 0, j = 0; y < 128; y++)
    for (let x = 0; x < 512; x++, j += 4) {
      const t = x >> 7,
        i = x % 128
      const whorl =
        4 * sin(y * 0.065 + i * 0.07) + 2 * cos(y * 0.052 + i * 0.23)
      const wave = 0.9 * i + whorl + 1.5 * cos(0.03 * y)
      const l =
        t === wood
          ? 221 +
            13 * cos(wave) +
            10 * sin(wave * 2.65) -
            21 * abs(sin(0.136 * wave)) ** 7 +
            25 * (rnd() - 0.5)
          : t === steel
            ? 228 + 13 * sin(0.27 * i) + 7 * cos(0.735 * i) + 15 * rnd()
            : t === rubber
              ? 221 + 34 * rnd()
              : 208 +
                15 * sin(((x - y) * PI) / 3) +
                12 * cos(((x + y) * PI) / 5) +
                18 * rnd()
      img.data[j] = img.data[j + 1] = img.data[j + 2] = l
      img.data[j + 3] = 255
    }
  c.putImageData(img, 0, 0)
  c.fillStyle = 'rgba(255,255,255,.55)'
  for (let i = 0; i < 110; i++)
    c.fillRect(129 + 125 * rnd(), 128 * rnd(), 0.25 + 0.65 * rnd(), 15 * rnd())
  function writing(text, x, y, size, color, advance = size) {
    c.font =
      'bold ' +
      size +
      'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < text.length; i++)
      c.fillText(text[i], x, y + i * advance)
  }
  c.translate(0, 128)
  c.fillStyle = '#f4ebca'
  c.fillRect(0, 0, 128, 128)
  for (const x of [32, 96]) {
    c.fillStyle = '#b48542'
    c.fillRect(x - 30, 6, 60, 2)
    c.fillRect(x - 30, 120, 60, 2)
    writing('秘窯', x, 39, 36, '#191c26')
    writing('酒', x, 101, 17, '#b54324')
    writing('純米', x + 22, 77, 10, '#5f472e')
  }
  c.translate(128, 0)
  c.fillStyle = '#eee5cc'
  c.fillRect(0, 0, 128, 128)
  c.translate(128, 0)
  c.fillStyle = '#aa301f'
  c.fillRect(0, 0, 128, 128)
  c.fillStyle = '#e7bb74'
  c.fillRect(8, 0, 2, 128)
  c.fillRect(117, 0, 2, 128)
  writing('無病息災', 64, 19, 30, '#fff3d0', 30)
  c.translate(128, 0)
  c.fillStyle = '#16191b'
  c.fillRect(0, 0, 128, 128)
  c.fillStyle = '#e4b85f'
  c.fillRect(5, 4, 118, 10)
  c.fillStyle = '#f4eed7'
  c.font = 'bold 30px sans-serif'
  c.fillText('K-36', 64, 46)
  c.fillStyle = '#ce5325'
  c.fillRect(5, 66, 118, 6)
  c.fillStyle = '#9eacae'
  for (let i = 0; i < 5; i++) c.fillRect(6, 80 + i * 8, 72 + rnd() * 48, 3)
  c.translate(-384, 128)
  c.fillStyle = '#f0f2ef'
  c.fillRect(0, 0, 128, 128)
  paintCrest(c, 64, 64, 54)
  for (const [i, name] of potters.entries()) {
    const x = 128 + i * labelWidth
    c.fillStyle = i === 4 ? '#fff5cd' : '#f4ead0'
    c.fillRect(x, 0, labelWidth, 128)
    c.fillStyle = '#b69a6c'
    c.fillRect(x + 1, 2, 1, 124)
    c.fillRect(x + labelWidth - 2, 2, 1, 124)
    c.fillStyle = '#a23c28'
    c.fillRect(x + 6, 101, 10, 10)
    c.fillStyle = '#f9e7b9'
    c.fillRect(x + 8, 103, 6, 6)
    writing(
      name,
      x + labelWidth / 2,
      54 - 12 * (name.length - 1),
      17,
      '#192b49',
      24,
    )
  }
  // Keep the whole circumference of the bell at native resolution. The
  // repeated vines echo the painted shard that remains in the artisan's hand.
  c.translate(0, 128)
  c.fillStyle = '#f3f3e9'
  c.fillRect(0, 0, 512, 128)
  const navy = '#173c79'
  for (const y of [96, 105, 115]) {
    c.beginPath()
    c.moveTo(0, y)
    for (let x = 0; x <= 512; x += 4)
      c.lineTo(x, y + 0.56 * sin((x * PI) / 64) + 0.25 * cos((x * PI) / 16))
    c.lineWidth = y === 96 ? 3 : 1.9
    c.strokeStyle = navy
    c.stroke()
  }
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate(i * 64 + (i % 2 === 0 ? 28 : 34), 56)
    c.beginPath()
    c.moveTo(-22, 33)
    c.bezierCurveTo(26, 18, -33, -32, 21, -43)
    c.strokeStyle = '#1d3d66'
    c.lineWidth = 1.85
    c.stroke()
    for (let j = 0; j < 7; j++) {
      c.fillStyle = j % 3 ? '#254374' : '#5776a2'
      c.beginPath()
      const x = (j % 2 ? -11 : 11) + 6 * sin(j * 0.75) - 3
      c.ellipse(x, 28 - j * 10, 3.1, 8.6, j % 2 ? -0.9 : 1, 0, PI * 2)
      c.fill()
    }
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3)
      const wash = c.createLinearGradient(0, -20, 0, -1)
      wash.addColorStop(0, i % 3 ? '#163868' : '#a13b26')
      wash.addColorStop(1, i % 3 ? '#6182b2' : '#d16d46')
      c.beginPath()
      c.ellipse(0, -9, 5.1, 10, 0, 0, PI * 2)
      c.fillStyle = wash
      c.fill()
      c.strokeStyle = '#f2ebd7'
      c.lineWidth = 0.78
      c.stroke()
    }
    c.beginPath()
    c.arc(0, 0, 3.8, 0, PI * 2)
    c.fillStyle = '#d4ac59'
    c.fill()
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}

function surface() {
  if (!finish) {
    const map = sheet()
    finish = new T.MeshPhongMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      specular: 0x777777,
      shininess: 52,
    })
    // Low-sheen cord and unfinished wood, brighter oiled steel and porcelain.
    if (map)
      finish.onBeforeCompile = (shader) => {
        const chunk = '#include <lights_phong_fragment>'
        shader.fragmentShader = shader.fragmentShader.replace(
          chunk,
          chunk +
            '\nfloat polished = max(1.0-step(.25,vMapUv.y),step(.25,vMapUv.x)*(1.0-step(.5,vMapUv.x))*step(.75,vMapUv.y));' +
            '\nmaterial.specularColor *= mix(0.055, 1.0, polished);',
        )
      }
  }
  return finish
}

// Bake static pieces into one indexed draw per rigid section. No per-part
// objects or materials remain on the character or in the supply caches.
function batch(parent, name) {
  const p = [],
    n = [],
    uv = [],
    rgb = [],
    indices = []
  const v = vec(),
    color = new T.Color(),
    q = new T.Quaternion()
  function add(geo, tint, tile = steel) {
    const a = geo.attributes,
      base = p.length / 3
    color.setHex(tint)
    for (let k = 0; k < a.position.count; k++) {
      v.fromBufferAttribute(a.position, k)
      p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(a.normal, k)
      n.push(v.x, v.y, v.z)
      rgb.push(color.r, color.g, color.b)
      // Leave a gutter to keep mipmaps from bleeding between tiles.
      const s = a.uv.getX(k),
        t = a.uv.getY(k)
      const u =
        tile === ceramic
          ? 0.002 + 0.996 * s
          : tile >= firstName
            ? (128 +
                (tile - firstName) * labelWidth +
                1 +
                s * (labelWidth - 2)) /
              512
            : ((tile % 4) + 0.035 + 0.93 * s) / 4
      const row = tile === ceramic ? 0 : tile < 4 ? 3 : tile < 8 ? 2 : 1
      uv.push(u, (row + 0.035 + 0.93 * t) / 4)
    }
    for (let i = 0; i < (geo.index?.count ?? a.position.count); i++)
      indices.push(base + (geo.index ? geo.index.getX(i) : i))
    geo.dispose()
  }
  function box(
    t,
    x,
    y,
    z,
    w,
    h,
    d,
    tile = steel,
    bevel = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = bevel
      ? new RoundedBoxGeometry(w, h, d, 1, bevel)
      : new T.BoxGeometry(w, h, d)
    add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), t, tile)
  }
  function rod(t, a, b, r, end = r, tile = steel, count = 12) {
    const u = vec(...a),
      d = vec(...b).sub(u)
    const geo = new T.CylinderGeometry(end, r, d.length(), count)
    u.addScaledVector(d, 0.5)
    add(
      geo
        .applyQuaternion(q.setFromUnitVectors(Y, d.normalize()))
        .translate(u.x, u.y, u.z),
      t,
      tile,
    )
  }
  function line(t, points, r, tile = steel, segments = 12) {
    const c = new T.CatmullRomCurve3(points.map((a) => vec(...a)))
    add(new T.TubeGeometry(c, segments, r, 7), t, tile)
  }
  function rim(t, profile, tile = steel, count = 20) {
    const g = new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      count,
    )
    if (tile === ceramic) {
      const t = g.attributes.uv
      for (let k = 0; k < t.count; k++) {
        const section = k % profile.length
        t.setY(
          k,
          (profile[section][0] - profile[0][0]) /
            (profile.at(-1)[0] - profile[0][0]),
        )
      }
    }
    if (tile === sake || tile === ceramic) g.rotateY(PI / 2)
    add(g, t, tile)
  }
  function plate(t, profile, thick, tile = steel, bevel = 0.001) {
    const shape = new T.Shape(profile.map(([y, z]) => new T.Vector2(-z, y)))
    const g = new T.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: bevel > 0,
      bevelSegments: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
    })
    g.translate(0, 0, -thick / 2).rotateY(PI / 2)
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++)
      uv.setXY(
        i,
        (position.getY(i) - min.y) / (max.y - min.y),
        (position.getZ(i) - min.z) / (max.z - min.z),
      )
    add(g, t, tile)
  }
  function finishBatch() {
    if (!indices.length) return
    const geo = new T.BufferGeometry()
    for (const [key, ar, size] of [
      ['position', p, 3],
      ['normal', n, 3],
      ['uv', uv, 2],
      ['color', rgb, 3],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(ar, size))
    geo.setIndex(indices)
    const mesh = new T.Mesh(geo, surface())
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { box, rod, add, line, rim, plate, done: finishBatch }
}

function farmTools(m, id) {
  const { rod, line, plate, box } = m
  const shaft = (a, b, r, t, tile = wood, end = r) =>
    rod(t, [0, a, 0], [0, b, 0], r, end, tile)
  const bound = (a, b, r = 0.0165, t = 0x593127) => {
    shaft(a, b, r, t, cloth)
    for (let y = a; y < b - 0.002; y += 0.021)
      shaft(y, y + 0.003, r + 0.0007, 0x35241d, cloth)
  }
  if (id === 'cane') {
    shaft(-0.22, 0.555, 0.012, 0x8a4924, wood, 0.015)
    shaft(-0.23, -0.197, 0.016, black, rubber, 0.014)
    shaft(-0.199, -0.183, 0.0145, brass, steel)
    bound(-0.07, 0.072)
    for (const y of [0.07, 0.081, 0.482, 0.54])
      shaft(y, y + 0.007, 0.0157, brass, steel)
    line(
      0x8a4924,
      [
        [0, 0.546, 0],
        [0, 0.591, -0.012],
        [0, 0.611, -0.062],
        [0, 0.59, -0.11],
        [0, 0.544, -0.112],
      ],
      0.016,
      wood,
      22,
    )
    rod(brass, [0, 0.53, -0.111], [0, 0.546, -0.113], 0.016, 0.017)
    line(
      0x522e1b,
      [
        [0, -0.086, 0.009],
        [0.02, -0.142, 0.067],
        [0, -0.214, 0.06],
        [-0.014, -0.197, 0.037],
        [0, -0.094, 0.011],
      ],
      0.003,
      cloth,
    )
  } else if (id === 'broom') {
    shaft(-0.19, 0.87, 0.0145, 0xb7783b)
    for (let y = -0.17; y < 0.74; y += 0.153)
      shaft(y, y + 0.009, 0.0156, 0x89603b)
    bound(0.727, 0.8, 0.023, 0x8c3424)
    for (let j = -8; j <= 8; j++) {
      const k = j / 8,
        h = 1.122 + 0.012 * sin(j * 12.6) - 0.025 * abs(k)
      const bristle = [0xc98c3a, 0xd6ab5f, 0xe8bd74, 0xb37938][(j + 8) % 4]
      rod(
        bristle,
        [k * 0.015, 0.786, 0],
        [k * 0.166, h, 0.012 * sin(j)],
        0.005,
        0.017,
        wood,
        7,
      )
      for (let i = -1; i <= 1; i++)
        rod(
          bristle,
          [k * 0.059, 0.88, 0.014 * i],
          [
            k * 0.176 + 0.009 * i,
            h + 0.012 * cos(j + 3 * i),
            0.024 * i + 0.004 * sin(j),
          ],
          0.004,
          0.0018,
          wood,
          4,
        )
    }
    for (const [y, w] of [
      [0.81, 0.07],
      [0.852, 0.11],
      [0.902, 0.166],
    ]) {
      box(0x9c3721, 0, y, 0, w, 0.015, 0.044, cloth, 0.005)
      box(0xddbe86, 0, y + 0.006, 0, w + 0.002, 0.003, 0.046, cloth)
    }
  } else if (id === 'sickle') {
    shaft(-0.114, 0.333, 0.016, ash, wood, 0.013)
    bound(-0.095, 0.067)
    shaft(0.292, 0.341, 0.018, black, steel)
    shaft(0.286, 0.296, 0.0182, brass, steel)
    const edge = [
      [0.298, -0.023],
      [0.268, -0.062],
      [0.248, -0.112],
      [0.239, -0.18],
      [0.242, -0.264],
    ]
    plate(
      iron,
      [
        [0.294, 0.019],
        [0.328, 0.023],
        [0.33, -0.071],
        [0.319, -0.119],
        [0.291, -0.189],
        [0.241, -0.265],
        ...edge.slice(0, 4).reverse(),
      ],
      0.005,
    )
    plate(
      0xdfded3,
      [
        ...edge,
        [0.23, -0.181],
        [0.233, -0.119],
        [0.256, -0.058],
        [0.292, -0.021],
      ],
      0.0054,
    )
    rod(brass, [-0.021, 0.315, 0], [0.021, 0.315, 0], 0.004)
  } else if (id === 'hammer') {
    shaft(-0.116, 0.415, 0.016, 0xab6535, wood, 0.019)
    bound(-0.1, 0.08, 0.019)
    shaft(0.354, 0.395, 0.021, 0xa79371, steel)
    plate(
      iron,
      [
        [0.374, 0.085],
        [0.442, 0.085],
        [0.451, 0.016],
        [0.447, -0.038],
        [0.438, -0.079],
        [0.377, -0.079],
        [0.366, -0.006],
      ],
      0.066,
      steel,
      0.004,
    )
    for (const s of [-1, 1]) {
      box(nickel, 0, 0.409, s * 0.094, 0.075, 0.074, 0.027, steel, 0.005)
      box(0x84786a, 0, 0.41, s * 0.074, 0.068, 0.067, 0.011)
    }
    box(0x98602b, 0, 0.453, 0, 0.032, 0.006, 0.039, wood)
  } else if (id === 'hoe') {
    shaft(-0.22, 0.924, 0.017, ash, wood, 0.02)
    shaft(0.84, 0.948, 0.027, iron, steel)
    bound(0.785, 0.843, 0.021, 0x806443)
    for (const y of [0.866, 0.909])
      rod(brass, [-0.029, y, 0], [0.029, y, 0], 0.005)
    box(iron, 0, 0.889, -0.07, 0.118, 0.017, 0.159, steel, 0.004, -0.157)
    box(nickel, 0, 0.875, -0.166, 0.12, 0.009, 0.041, steel, 0.002, -0.16)
    for (const s of [-1, 1])
      rod(
        0x6e5d51,
        [s * 0.044, 0.895, -0.128],
        [s * 0.012, 0.919, -0.005],
        0.004,
        0.011,
      )
  }
}

function thrown(m, id, parent) {
  const { rod, rim, line, add } = m
  if (id === 'stone') {
    const g = new T.IcosahedronGeometry(0.036, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const f = 1 + 0.12 * sin(197 * x + 164 * y + 122 * z)
      p.setXYZ(i, 0.76 * x * f, y * f, z * f * 0.9)
    }
    g.computeVertexNormals()
    add(g, 0x969188, rubber)
  } else if (id === 'bottle') {
    rim(0x32583e, [
      [-0.214, 0],
      [-0.214, 0.032],
      [-0.208, 0.039],
      [-0.195, 0.041],
      [-0.075, 0.04],
      [-0.058, 0.038],
      [-0.043, 0.029],
      [-0.034, 0.017],
      [-0.021, 0.015],
      [0.055, 0.014],
      [0.062, 0.016],
      [0.066, 0.016],
      [0.066, 0],
    ])
    rim(
      0xf8f4eb,
      [
        [-0.176, 0.0416],
        [-0.09, 0.0412],
      ],
      sake,
      24,
    )
    rod(brass, [0, 0.049, 0], [0, 0.075, 0], 0.016, 0.016, steel, 18)
    rod(0x93642d, [0, 0.053, 0], [0, 0.056, 0], 0.0164)
    rod(0x8f6a2f, [0, 0.067, 0], [0, 0.069, 0], 0.0161)
    rod(0x92612c, [0, 0.044, 0], [0, 0.048, 0], 0.0155)
  } else {
    const memorial = id === 'memorialBell'
    const jade = memorial ? 0x356877 : 0x395961
    rod(jade, [0, -0.068, 0], [0, 0.05, 0], 0.011, 0.011, cloth)
    for (const s of [-1, 1]) {
      rod(brass, [0, s * 0.047, 0], [0, s * 0.052, 0], 0.013)
      line(
        jade,
        [
          [s * 0.006, 0.05, 0],
          [s * 0.019, 0.065, 0],
          [0, 0.081, 0],
          [-s * 0.005, 0.064, 0],
          [s * 0.006, 0.05, 0],
        ],
        0.002,
        cloth,
      )
    }
    rim(
      0xffffff,
      [
        [-0.158, 0.047],
        [-0.148, 0.0475],
        [-0.125, 0.0479],
        [-0.109, 0.0467],
        [-0.098, 0.0433],
        [-0.088, 0.038],
        [-0.081, 0.031],
        [-0.075, 0.024],
        [-0.071, 0.006],
      ],
      ceramic,
      32,
    )
    rim(0x182e53, [
      [-0.16, 0.047],
      [-0.158, 0.048],
      [-0.155, 0.047],
      [-0.156, 0.043],
      [-0.16, 0.047],
    ])
    rim(brass, [
      [-0.075, 0.014],
      [-0.067, 0.013],
      [-0.064, 0.009],
    ])
    if (!memorial) {
      // The three fans are only visible inside the old, cracked chimes.
      add(
        new T.CircleGeometry(0.044, 24).rotateX(PI / 2).translate(0, -0.108, 0),
        0xffffff,
        crest,
      )
      line(
        0x273246,
        [
          [0, -0.16, 0.047],
          [0.003, -0.141, 0.0477],
          [-0.001, -0.136, 0.0479],
          [0.003, -0.121, 0.0478],
          [0.002, -0.114, 0.0471],
        ],
        0.00043,
        rubber,
        8,
      )
    }
    const clapper = memorial ? m : batch(parent, 'chime')
    if (memorial)
      clapper.rim(
        0xdfdccf,
        [
          [-0.126, 0.041],
          [-0.097, 0.039],
          [-0.081, 0.023],
          [-0.074, 0.003],
        ],
        rubber,
        20,
      )
    clapper.rod(0xc59454, [0, -0.09, 0], [0, -0.207, 0], 0.0015)
    clapper.rim(0xd99e48, [
      [-0.172, 0.005],
      [-0.164, 0.012],
      [-0.159, 0.012],
      [-0.157, 0.003],
    ])
    if (!memorial) {
      clapper.box(
        0xffffff,
        0,
        -0.265,
        0,
        0.033,
        0.134,
        0.001,
        ribbon,
        0,
        0,
        0.22,
      )
      clapper.done()
    }
  }
}

function powerSaw(m, parent) {
  const { box, rod, plate, line } = m
  const orange = 0xcc4e21,
    rust = 0x85421d
  // Captured rear handle, throttle and chain brake. The forward hand
  // straddles the wrap-around tube, away from both exhaust and bar.
  line(
    black,
    [
      [0, -0.026, -0.09],
      [0, 0.08, -0.065],
      [0, 0.088, 0.005],
      [0, 0.043, 0.015],
      [0, -0.073, -0.018],
      [0, -0.077, -0.095],
    ],
    0.016,
    rubber,
    20,
  )
  box(0xf3b45b, 0, 0.015, -0.019, 0.019, 0.034, 0.012, steel, 0.004, 0.24)
  box(black, 0, -0.069, -0.196, 0.161, 0.039, 0.259, rubber, 0.012)
  box(0xe1d9c5, 0, -0.002, -0.203, 0.145, 0.14, 0.218, rubber, 0.018)
  box(orange, 0, 0.047, -0.177, 0.152, 0.09, 0.182, steel, 0.021)
  box(rust, 0, 0.08, -0.18, 0.156, 0.005, 0.134)
  box(orange, 0, 0.091, -0.19, 0.114, 0.025, 0.119, rubber, 0.011)
  for (const s of [-1, 1]) {
    const sideX = s * 0.079
    rod(iron, [s * 0.07, -0.013, -0.2], [s * 0.082, -0.013, -0.2], 0.061)
    rod(orange, [s * 0.082, -0.013, -0.2], [s * 0.091, -0.013, -0.2], 0.053)
    for (let j = -2; j <= 2; j++)
      box(
        black,
        s * 0.092,
        j * 0.013 - 0.013,
        -0.2,
        0.006,
        0.006,
        0.077,
        rubber,
        0,
        -0.11,
      )
    box(nickel, sideX, 0.045, -0.116, 0.004, 0.027, 0.05, guard)
    rod(black, [sideX, -0.02, -0.11], [s * 0.095, -0.02, -0.11], 0.021)
  }
  line(
    black,
    [
      [-0.069, -0.071, -0.233],
      [-0.114, -0.046, -0.239],
      [-0.117, 0.076, -0.252],
      [-0.094, 0.119, -0.252],
      [0.079, 0.119, -0.252],
      [0.106, 0.091, -0.243],
      [0.096, -0.047, -0.21],
    ],
    0.015,
    rubber,
    22,
  )
  box(black, 0, 0.116, -0.322, 0.161, 0.057, 0.018, rubber, 0.005, -0.34)
  for (const s of [-1, 1])
    rod(iron, [0.052 * s, 0.052, -0.28], [0.052 * s, 0.125, -0.321], 0.007)
  const profile = [
    [0.029, -0.29],
    [0.021, -0.584],
    [0.017, -0.618],
    [0.005, -0.638],
    [-0.015, -0.649],
    [-0.043, -0.648],
    [-0.062, -0.632],
    [-0.067, -0.596],
    [-0.069, -0.285],
  ]
  plate(0xa6b0af, profile, 0.01)
  line(
    iron,
    profile.map(([y, z]) => [0, y, z]),
    0.007,
    steel,
    28,
  )
  rod(black, [-0.007, -0.023, -0.603], [0.007, -0.023, -0.603], 0.012)
  const chain = batch(parent, 'teeth')
  for (let i = 0; i < 16; i++) {
    const y = 0.031 - i * 0.00045,
      z = -0.31 - 0.02 * i
    chain.box(nickel, 0, y, z, 0.019, 0.015, 0.011, steel, 0, 0.43)
    chain.box(iron, 0, -0.071, z, 0.019, 0.015, 0.011, steel, 0, 0.43)
  }
  chain.done()
}

function firearm(m, parent, double) {
  const { box, line, plate, rod } = m
  const walnut = double ? 0x974621 : 0x793d1f
  const gunblue = 0x3d444c
  // Checkered stock, grip, rubber butt, trigger guard and safety.
  plate(
    walnut,
    [
      [-0.041, 0.248],
      [0.082, 0.248],
      [0.09, 0.108],
      [0.075, 0.05],
      [0.059, 0.012],
      [0.051, -0.033],
      [0.005, -0.013],
      [-0.051, 0.007],
      [-0.054, 0.036],
      [0.009, 0.063],
      [0.008, 0.101],
    ],
    0.037,
    wood,
    0.004,
  )
  box(black, 0, 0.021, 0.252, 0.049, 0.131, 0.018, rubber, 0.005)
  box(0xbda981, 0, 0.021, 0.241, 0.048, 0.126, 0.005)
  box(0x62321e, 0, 0.001, 0.003, 0.035, 0.117, 0.032, cloth, 0.009, -0.327)
  box(black, 0, -0.054, 0.022, 0.04, 0.011, 0.045, rubber, 0.002, -0.14)
  line(
    black,
    [
      [0, 0.029, -0.017],
      [0, 0.003, -0.021],
      [0, -0.002, -0.045],
      [0, 0.002, -0.082],
      [0, 0.033, -0.088],
    ],
    0.005,
    rubber,
  )
  line(
    brass,
    [
      [0, 0.035, -0.046],
      [0, 0.015, -0.039],
      [0, 0.008, -0.047],
    ],
    0.003,
  )
  box(
    double ? 0xc6b79c : gunblue,
    0,
    0.06,
    -0.067,
    0.049,
    0.063,
    0.132,
    steel,
    0.006,
  )
  for (const s of [-1, 1]) {
    for (const z of [-0.03, -0.114])
      rod(iron, [s * 0.018, 0.055, z], [s * 0.026, 0.055, z], 0.004)
    rod(brass, [s * 0.013, 0.032, 0.202], [s * 0.023, 0.032, 0.202], 0.005)
    box(0x242b30, s * 0.024, 0.082, -0.068, 0.003, 0.004, 0.123)
  }
  // The hinge and feed remain separate rigid bodies. Both gun silhouettes
  // present true iron sights, which remain usable through the aiming camera.
  const hinge = new T.Group()
  hinge.name = 'barrel'
  hinge.position.set(0, 0.047, -0.132)
  parent.add(hinge)
  const front = batch(hinge, 'fore')
  front.box(walnut, 0, -0.004, -0.119, 0.049, 0.05, 0.227, wood, 0.012)
  front.box(0x5e3425, 0, -0.011, -0.117, 0.051, 0.03, 0.124, cloth, 0.008)
  for (const z of [-0.051, -0.193])
    front.rod(brass, [-0.026, -0.004, z], [0.026, -0.004, z], 0.004)
  const end = double ? -0.666 : -0.617
  for (const x of double ? [-0.0125, 0.0125] : [0]) {
    const r = double ? 0.0125 : 0.0105
    front.rod(
      gunblue,
      [x, 0.032, 0.002],
      [x, 0.032, end],
      r + 0.002,
      r,
      steel,
      16,
    )
    front.rod(black, [x, 0.032, -0.004], [x, 0.032, 0.004], r - 0.002)
    front.rod(
      0x14171b,
      [x, 0.032, end + 0.002],
      [x, 0.032, end - 0.001],
      r - 0.0019,
    )
    front.rod(
      iron,
      [x, 0.032, end + 0.027],
      [x, 0.032, end + 0.002],
      r + 0.0014,
      r + 0.0014,
    )
  }
  if (double) {
    rod(black, [-0.027, 0.047, -0.132], [0.027, 0.047, -0.132], 0.009)
    front.box(black, 0, 0.044, end / 2, 0.009, 0.005, -end)
    front.box(iron, 0, 0.034, -0.046, 0.056, 0.031, 0.089, steel, 0.004)
    box(0x998a6b, 0, 0.093, -0.009, 0.011, 0.007, 0.087, steel, 0.003)
    for (const z of [0.014, 0.019, 0.024, 0.029])
      box(iron, 0, 0.0967, z, 0.008, 0.001, 0.002)
    for (const side of [-1, 1]) {
      box(black, side * 0.014, 0.093, -0.011, 0.006, 0.003, 0.015, steel, 0.001)
      box(0xe6c38a, side * 0.014, 0.0948, -0.008, 0.003, 0.002, 0.005)
    }
  } else {
    box(gunblue, 0, 0.024, -0.126, 0.036, 0.057, 0.062, steel, 0.004)
    box(black, 0, -0.003, -0.126, 0.038, 0.01, 0.065, rubber)
    rod(gunblue, [0, 0.08, 0.013], [0, 0.08, -0.14], 0.017)
    rod(iron, [0, 0.08, 0.015], [0, 0.08, 0.018], 0.013)
    rod(black, [0, 0.08, 0.017], [0, 0.08, 0.02], 0.01)
    rod(nickel, [0, 0.08, 0.019], [0, 0.08, 0.021], 0.004)
    const bolt = batch(parent, 'bolt')
    bolt.rod(0xaead97, [0, 0.082, 0.006], [0, 0.082, -0.129], 0.015)
    bolt.rod(iron, [0.008, 0.08, -0.036], [0.054, 0.047, -0.026], 0.006)
    bolt.add(
      new T.SphereGeometry(0.012, 10, 8).translate(0.055, 0.046, -0.026),
      black,
      rubber,
    )
    bolt.done()
    box(black, 0, 0.097, -0.047, 0.026, 0.005, 0.116, steel, 0.002)
    for (let j = 0; j < 7; j++)
      box(iron, 0, 0.101, -0.034 - j * 0.011, 0.027, 0.005, 0.007)
    for (const s of [-1, 1]) {
      box(black, s * 0.012, 0.112, -0.014, 0.009, 0.02, 0.014, rubber, 0.001)
      box(0xefdfb4, s * 0.011, 0.117, -0.006, 0.004, 0.004, 0.002)
    }
  }
  front.box(iron, 0, 0.052, end + 0.041, 0.009, 0.029, 0.022, steel, 0.002)
  front.box(
    double ? 0xe94727 : 0xe4b750,
    0,
    0.071,
    end + 0.036,
    0.006,
    0.015,
    0.017,
    rubber,
    0.002,
  )
  front.done()
}

function build(id) {
  const group = new T.Group()
  group.name = id
  const m = batch(group, 'body')
  if (id === 'rifle' || id === 'shotgun') firearm(m, group, id === 'shotgun')
  else if (id === 'saw') powerSaw(m, group)
  else if (['stone', 'bell', 'bottle', 'memorialBell'].includes(id))
    thrown(m, id, group)
  else if (id.startsWith('tag-')) {
    const index = Number(id.slice(4))
    m.box(0xffffff, 0, -0.261, 0, 0.038, 0.128, 0.001, firstName + index)
  } else if (id === 'shell' || id === 'round') {
    const r = id === 'shell' ? 0.011 : 0.006
    m.rod(id === 'shell' ? 0xa42416 : brass, [0, 0, 0], [0, 0, -0.057], r)
    m.rod(brass, [0, 0, 0.002], [0, 0, -0.014], r * 1.09)
    m.rod(iron, [0, 0, 0.002], [0, 0, 0.003], r * 0.47)
    if (id === 'round')
      m.rod(0xb66a39, [0, 0, -0.057], [0, 0, -0.072], r * 0.72, 0.001)
  } else if (id === 'torch') {
    m.box(black, 0, 0.005, 0.011, 0.046, 0.121, 0.027, rubber, 0.006)
    m.rod(black, [0, 0, 0.028], [0, 0, -0.049], 0.018)
    m.rod(iron, [0, 0, -0.029], [0, 0, -0.058], 0.019, 0.024)
    m.rod(0xf5efd2, [0, 0, -0.058], [0, 0, -0.06], 0.021)
    m.box(0x9f452c, 0, 0.019, -0.009, 0.012, 0.009, 0.014)
  } else farmTools(m, id)
  m.done()
  return group
}

export function heldProp(id) {
  if (!models.has(id)) models.set(id, build(id))
  return models.get(id).clone()
}

export function makeProp(id, index = 0) {
  const memorial = id === 'memorialBell'
  const i = memorial && potters[index] ? index : 0
  const key = memorial ? 'memorial-' + i : id
  if (loot.has(key)) return loot.get(key).clone()
  const prop = heldProp(id)
  if (memorial) {
    prop.add(heldProp('tag-' + i))
    prop.rotation.y = PI + 0.087 + 0.35 - 0.63 * i + 0.17 * sin(i)
    prop.userData.dedication = potters[i]
  }
  if (['shotgun', 'rifle', 'saw'].includes(id)) prop.rotation.x = PI / 2
  const bounds = new T.Box3().setFromObject(prop, true)
  prop.position.sub(bounds.getCenter(vec()))
  const root = new T.Group()
  root.name = 'loot-' + id
  root.userData.length = bounds.getSize(vec()).y
  root.add(prop)
  loot.set(key, root)
  return root.clone()
}

// World loot, thrown copies and held models share their buffers. Remove their
// groups first, then call this once when the entire chapter is unloaded.
export function disposeArmsProps() {
  for (const model of models.values())
    model.traverse((o) => o.geometry?.dispose())
  models.clear()
  loot.clear()
  finish?.map?.dispose()
  finish?.dispose()
  finish = null
}
