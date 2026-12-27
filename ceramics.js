import { T, pi, texture, mesh, box } from './engine.js'
import { well } from './shops/nabeshima/painter.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Painting is on the turned surface. The inside wall, rolled lip, shadowed
// foot and shoulders share a profile, so silhouettes hold up at the door.
function painted(body, ink, accent, variant) {
  const map = texture(512, 256, (a, w, h) => {
    a.fillStyle = body
    a.fillRect(0, 0, w, h)
    a.strokeStyle = ink
    for (let y of [4, 12, 38, 44, 207, 212, 236, 245]) {
      a.lineWidth = y === 4 ? 8 : y % 2 ? 2 : 3
      a.beginPath()
      a.moveTo(0, y)
      for (let x = 0; x <= w; x += 4)
        a.lineTo(x, y + 1.2 * Math.sin(x * 0.061 + y))
      a.stroke()
    }
    function leaf(x, y, angle, r, l, tone) {
      a.fillStyle = tone
      a.beginPath()
      a.ellipse(x, y, r, l, angle, 0, 2 * pi)
      a.fill()
    }
    for (let i = 0; i < 8; i++) {
      const x = i * 64 + 32,
        y = 118 + 16 * Math.sin(i * pi * 0.5)
      a.lineWidth = 3
      a.beginPath()
      a.moveTo(x - 23, 201)
      a.bezierCurveTo(x - 26, 181, x + 24, 155, x, y)
      a.stroke()
      for (let k = 0; k < 3; k++)
        leaf(
          x + (k % 2 ? 12 : -16),
          163 - 12 * k,
          (k % 2 ? -1 : 1) * 0.9,
          6,
          15,
          k === 2 ? accent : ink,
        )
      for (let k = 0; k < 8; k++) {
        const v = k * pi * 0.25
        leaf(
          x + 17 * Math.sin(v),
          y + 22 * Math.cos(v),
          -v,
          6,
          13,
          variant && k % 2 ? accent : ink,
        )
        leaf(x + 17 * Math.sin(v), y + 22 * Math.cos(v), -v, 1.4, 9, body)
      }
      leaf(x, y, 0, 8, 9, accent)
      for (let j = 0; j < 4; j++) leaf(8 + i * 64 + j * 16, 27, 0, 3, 6, ink)
    }
    let shadow = a.createLinearGradient(0, 0, 0, h)
    shadow.addColorStop(0, '#f7d29525')
    shadow.addColorStop(0.64, '#709ccc08')
    shadow.addColorStop(0.96, '#2b160f63')
    shadow.addColorStop(1, '#281609c9')
    a.fillStyle = shadow
    a.fillRect(0, 0, w, h)
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshPhongMaterial({
    map,
    shininess: 71,
    specular: 0xc0d6dd,
    emissive: 0x271a0d,
    emissiveMap: map,
  })
}
const white = painted('#eeeadd', '#244876', '#597ead', 0),
  iron = painted('#eae4d0', '#18385b', '#b53620', 1),
  celadon = painted('#a4c1ab', '#4c8279', '#d7e1bc', 0),
  indigo = painted('#25476a', '#dfdeca', '#ad7845', 1)
const glazes = [white, iron, white, celadon, indigo, white, iron, celadon]
function profile(points, segments = 20) {
  const geo = new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  )
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const j = i % points.length
    uv.setY(i, points[j][1])
  }
  return geo
}
const small = profile(
  [
    [0, 0],
    [0.32, 0],
    [0.34, 0.1],
    [0.45, 0.14],
    [0.62, 0.36],
    [0.73, 0.78],
    [0.77, 0.97],
    [0.74, 1],
    [0.69, 0.98],
    [0.62, 0.52],
    [0.48, 0.27],
    [0, 0.22],
  ],
  12,
)
const bowl = profile(
  [
    [0, 0],
    [0.56, 0],
    [0.57, 0.11],
    [0.82, 0.15],
    [1, 0.25],
    [1.33, 0.6],
    [1.53, 0.97],
    [1.51, 1],
    [1.45, 0.99],
    [1.3, 0.75],
    [1.02, 0.43],
    [0.87, 0.32],
    [0.31, 0.21],
    [0, 0.2],
  ],
  16,
)
const vase = profile(
  [
    [0, 0],
    [0.24, 0],
    [0.25, 0.06],
    [0.37, 0.18],
    [0.42, 0.31],
    [0.43, 0.51],
    [0.4, 0.62],
    [0.34, 0.7],
    [0.175, 0.8],
    [0.16, 0.945],
    [0.21, 0.985],
    [0.21, 1],
    [0.145, 1],
    [0.13, 0.91],
    [0.14, 0.82],
    [0, 0.62],
  ],
  18,
)
const jar = profile(
  [
    [0, 0],
    [0.29, 0],
    [0.33, 0.08],
    [0.46, 0.19],
    [0.49, 0.38],
    [0.48, 0.55],
    [0.42, 0.69],
    [0.31, 0.74],
    [0.28, 0.76],
    [0.32, 0.79],
    [0.38, 0.84],
    [0.32, 0.89],
    [0.1, 0.92],
    [0.08, 0.98],
    [0, 1],
  ],
  18,
)
const plate = profile(
  [
    [0, 0],
    [0.39, 0.01],
    [0.41, 0.05],
    [0.62, 0.06],
    [0.9, 0.14],
    [0.99, 0.202],
    [1, 0.218],
    [0.974, 0.24],
    [0.8, 0.168],
    [0.6, 0.105],
    [0.43, 0.079],
    [0, 0.068],
  ],
  28,
)
// A yokode kyusu has a hollow spout and a tapered side handle at right
// angles. Turn the three parts once and instance each glazed pot as one mesh.
function kyusuGeometry() {
  const pot = profile(
    [
      [0, 0],
      [0.29, 0],
      [0.3, 0.07],
      [0.53, 0.151],
      [0.64, 0.317],
      [0.633, 0.471],
      [0.57, 0.596],
      [0.397, 0.678],
      [0.38, 0.71],
      [0.415, 0.722],
      [0.416, 0.747],
      [0.375, 0.748],
      [0.424, 0.765],
      [0.421, 0.788],
      [0.315, 0.846],
      [0.078, 0.884],
      [0.06, 0.93],
      [0.118, 0.951],
      [0.12, 0.982],
      [0.074, 1],
      [0, 1],
    ],
    18,
  )
  function attachment(shape, angle, tilt) {
    const part = profile(shape, 10)
    part.rotateX(tilt)
    part.translate(0, 0.336, 0.49)
    part.rotateY(angle)
    return part
  }
  const spout = attachment(
    [
      [0.198, 0],
      [0.186, 0.151],
      [0.102, 0.445],
      [0.078, 0.681],
      [0.088, 0.742],
      [0.069, 0.753],
      [0.052, 0.715],
      [0.081, 0.462],
      [0, 0.432],
    ],
    -0.698,
    0.88,
  )
  const handle = attachment(
    [
      [0.192, 0],
      [0.139, 0.19],
      [0.107, 0.514],
      [0.139, 0.872],
      [0.168, 0.887],
      [0.176, 0.915],
      [0.163, 0.946],
      [0.063, 0.948],
      [0.043, 0.917],
      [0, 0.911],
    ],
    0.87,
    1.255,
  )
  const geo = mergeGeometries([pot, spout, handle])
  for (const part of [pot, spout, handle]) part.dispose()
  return geo
}
const teapot = kyusuGeometry()
const plateMap = texture(512, 512, (a) => {
  a.translate(256, 256)
  function ring(r, col, w = 1) {
    a.strokeStyle = col
    a.lineWidth = w
    a.beginPath()
    a.arc(0, 0, r, 0, 2 * pi)
    a.stroke()
  }
  const ink = '#153f70',
    red = '#b14b30',
    paper = '#e8e8db'
  a.fillStyle = paper
  a.fillRect(-256, -256, 512, 512)
  for (let i = 0; i < 60; i++) {
    a.rotate(pi / 30)
    a.fillStyle = i % 3 ? ink : red
    a.beginPath()
    a.ellipse(0, 215, 6, 21, 0.1, 0, 2 * pi)
    a.fill()
    a.fillStyle = ink
    a.fillRect(0, 172, 5, 6)
  }
  for (let r of [41, 50, 159, 166, 187, 192, 237, 246, 252])
    ring(r, ink, r === 187 ? 7 : 3)
  for (let j = 0; j < 14; j++) {
    a.rotate(pi / 7)
    a.fillStyle = j % 2 ? ink : red
    a.beginPath()
    a.ellipse(0, 106, 19, 44, 0.1, 0, 2 * pi)
    a.fill()
    a.fillStyle = paper
    a.beginPath()
    a.ellipse(2, 114, 9, 31, 0.14, 0, 2 * pi)
    a.fill()
    a.fillStyle = ink
    a.fillRect(2, 88, 3, 44)
  }
  for (let r of [5, 18, 25]) ring(r, red, 6)
})
const waveMap = texture(512, 512, (a) => {
  a.translate(256, 256)
  const ink = '#19436e',
    pale = '#ede9da',
    blue = '#4c7ba1',
    red = '#b94825'
  a.fillStyle = pale
  a.fillRect(-256, -256, 512, 512)
  function arc(x, y, r, tone, w, start = 0, end = 2 * pi) {
    a.beginPath()
    a.strokeStyle = tone
    a.lineWidth = w
    a.arc(x, y, r, start, end)
    a.stroke()
  }
  for (let r of [129, 140, 148, 232, 247, 251])
    arc(0, 0, r, ink, r === 247 ? 6 : 3)
  // Alternating blue waves around a painted sprig.
  for (let i = 0; i < 30; i++) {
    a.rotate(pi / 15)
    for (let k = 0; k < 4; k++) arc(0, 219, 6 + 5 * k, ink, 3, pi, 2 * pi)
    a.save()
    a.rotate(pi / 30)
    for (let k = 0; k < 4; k++) arc(0, 187, 5 + k * 5, blue, 3, pi, 2 * pi)
    a.restore()
  }
  a.strokeStyle = ink
  a.lineWidth = 5
  a.beginPath()
  a.moveTo(-86, 90)
  a.bezierCurveTo(-65, 51, -7, 14, 14, -3)
  a.quadraticCurveTo(47, -33, 93, -71)
  a.stroke()
  for (let [x, y, r] of [
    [-64, 30, -0.43],
    [8, 34, -0.96],
    [10, -52, -0.54],
    [72, -7, 1.14],
  ]) {
    a.save()
    a.translate(x, y)
    a.rotate(r)
    a.beginPath()
    a.ellipse(0, 0, 18, 44, 0, 0, 2 * pi)
    a.fillStyle = blue
    a.fill()
    a.strokeStyle = ink
    a.lineWidth = 3
    a.stroke()
    a.strokeStyle = pale
    a.lineWidth = 2
    a.beginPath()
    a.moveTo(0, 39)
    a.quadraticCurveTo(4, 12, 0, -32)
    a.stroke()
    a.restore()
  }
  for (let [x, y] of [
    [-49, -40],
    [39, -31],
    [48, 58],
  ]) {
    a.save()
    a.translate(x, y)
    for (let i = 0; i < 8; i++) {
      a.rotate(pi * 0.25)
      a.fillStyle = red
      a.beginPath()
      a.ellipse(0, 16, 7, 14, 0, 0, pi * 2)
      a.fill()
      a.fillStyle = pale
      a.beginPath()
      a.ellipse(1, 17, 2, 10, 0, 0, pi * 2)
      a.fill()
    }
    a.fillStyle = ink
    a.beginPath()
    a.arc(0, 0, 8, 0, 2 * pi)
    a.fill()
    a.restore()
  }
})
// Asagao climbing across the white reserve, with an interrupted cobalt rim.
const asagaoMap = texture(512, 512, (a, w, h) => {
  const ink = '#173968',
    blue = '#345e91',
    pale = '#eceee5'
  a.fillStyle = pale
  a.fillRect(0, 0, w, h)
  a.translate(w * 0.5, h * 0.5)
  function stroke(c, l) {
    a.strokeStyle = c
    a.lineWidth = l
    a.stroke()
  }
  for (const r of [205, 213, 241, 248]) {
    a.beginPath()
    a.arc(0, 0, r, 0, pi * 2)
    stroke(r === 248 ? '#b05b31' : ink, r === 213 ? 7 : 3)
  }
  for (let j = 0; j < 36; j++) {
    a.rotate(pi / 18)
    a.beginPath()
    a.arc(0, 224, 7, 0, pi)
    stroke(blue, 4)
    a.fillStyle = j % 3 ? ink : '#c46136'
    a.fillRect(-2, 223, 4, 5)
  }
  a.beginPath()
  a.moveTo(-145, 141)
  a.bezierCurveTo(-93, 117, -121, -2, 7, -6)
  a.bezierCurveTo(130, -11, 21, -158, 128, -161)
  a.moveTo(-93, 70)
  a.bezierCurveTo(-27, 7, 13, 170, 99, 38)
  a.moveTo(-44, 8)
  a.bezierCurveTo(-11, -57, -106, -112, -38, -180)
  stroke(ink, 5)
  for (const [x, y, ang] of [
    [-103, 87, -1.58],
    [45, -27, 1.57],
    [-48, -79, 0.67],
    [22, 85, 2.5],
  ]) {
    a.save()
    a.translate(x, y)
    a.rotate(ang)
    for (const z of [-1, 0, 1]) {
      a.save()
      a.rotate(z * 0.81)
      const r = z ? 54 : 86
      a.beginPath()
      a.moveTo(0, 0)
      a.bezierCurveTo(-29, -14, -16, -r * 0.68, 0, -r)
      a.bezierCurveTo(14, -r * 0.71, 27, -10, 0, 0)
      a.fillStyle = z ? '#578578' : '#2a6459'
      a.fill()
      stroke(ink, 2.2)
      a.beginPath()
      a.moveTo(0, -7)
      a.lineTo(0, -r * 0.84)
      stroke('#d9ddbe', 1.6)
      a.restore()
    }
    a.restore()
  }
  for (const [x, y, r, col] of [
    [-99, -57, 50, '#647cad'],
    [112, 17, 60, '#b63e2a'],
    [-16, 38, 74, blue],
  ]) {
    a.save()
    a.translate(x, y)
    const g = a.createRadialGradient(0, 0, 5, 0, 0, r)
    g.addColorStop(0, pale)
    g.addColorStop(0.41, col + 'a8')
    g.addColorStop(0.92, col)
    g.addColorStop(1, ink)
    a.fillStyle = g
    a.beginPath()
    for (let i = 0; i <= 90; i++) {
      const v = (i * pi) / 45,
        s = r * (0.93 + 0.067 * Math.sin(v * 5) + 0.021 * Math.cos(v * 17))
      a.lineTo(s * Math.cos(v), s * Math.sin(v))
    }
    a.fill()
    stroke(ink, 2.7)
    for (let j = 0; j < 5; j++) {
      a.rotate(pi * 0.4)
      a.beginPath()
      a.moveTo(-9, 0)
      a.quadraticCurveTo(-2, -r * 0.27, 0, -r * 0.86)
      a.quadraticCurveTo(2, -r * 0.24, 9, 0)
      a.fillStyle = pale
      a.fill()
    }
    a.restore()
  }
})
const morningGlory = new T.MeshPhongMaterial({
  map: asagaoMap,
  shininess: 71,
  specular: 0x8699a8,
  emissive: 0x241905,
  emissiveMap: asagaoMap,
})
const waves = new T.MeshPhongMaterial({
  map: waveMap,
  shininess: 71,
  specular: 0x8699a8,
  emissive: 0x241905,
  emissiveMap: waveMap,
})
const baseShadow = new T.MeshBasicMaterial({
  map: texture(64, 64, (a) => {
    const g = a.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#29150aec')
    g.addColorStop(0.53, '#17100c99')
    g.addColorStop(1, '#160e0800')
    a.fillStyle = g
    a.fillRect(0, 0, 64, 64)
  }),
  depthWrite: false,
  transparent: true,
})
baseShadow.userData.fine = 12
const base = new T.PlaneGeometry()

const enamel = new T.MeshPhongMaterial({
  map: plateMap,
  shininess: 68,
  specular: 0x8699a8,
  emissive: 0x241905,
  emissiveMap: plateMap,
})
// The outer and inner wall share a rim. Map the painted well onto the
// existing curved surface so no second disc floats over the plate.
const paintedWells = [2962, 2967, 2961, 2946, 2956, 2963, 2945].map((id) => {
  const map = texture(512, 512, (c) => well(c, id, 256, 256, 256, false))
  const glaze = enamel.clone()
  glaze.map = glaze.emissiveMap = map
  glaze.specular.setHex(0x636f81)
  return glaze
})
const paintedDisplay = [...paintedWells, enamel, waves]
let itemNumber = 0
const disc = plate.clone()
{
  const { position: p, uv } = disc.attributes
  const faces = plate.index.array.slice()
  const outside = [],
    inside = []
  for (let i = 0; i < faces.length; i += 3) {
    // The profile passes the rolled lip at row 7.
    const points = [faces[i], faces[i + 1], faces[i + 2]]
    const upper = points.every((j) => j % 12 >= 7)
    ;(upper ? inside : outside).push(...points)
  }
  disc.setIndex(inside)
  plate.setIndex(outside)
  for (let j = 0; j < p.count; j++) {
    uv.setXY(j, 0.5 + p.getX(j) * 0.512, 0.5 - p.getZ(j) * 0.512)
  }
}
const pigment = new T.MeshPhongMaterial({
  color: 0xe6e4d6,
  shininess: 72,
  specular: 0xc9ddd9,
})
for (const material of [
  white,
  iron,
  celadon,
  indigo,
  pigment,
  enamel,
  waves,
  ...paintedWells,
  morningGlory,
]) {
  material.userData.fine = 19
  // Long, soft highlights from the display's strip lights move on the glaze.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 v=normalize(vViewPosition);
    vec3 glint=reflect(-v,normal);
    float edge=pow(1.-clamp(dot(v,normal),0.,1.),4.);
    float overhead=smoothstep(.43,.97,glint.y);
    float strip=exp(-pow(33.*abs(glint.y-.734),2.))*smoothstep(-.18,.21,glint.z);
    float windowPane=exp(-pow(21.*abs(abs(glint.x)-.468),2.))*smoothstep(.21,.71,glint.z);
    outgoingLight+=vec3(1.,.904,.796)*(.026*overhead+.068*edge+.211*strip+.064*windowPane);
    #include <opaque_fragment>`,
    )
  }
}
export function pottery(g, x, y, z, model, h, style = 0, summer = false) {
  const mat = glazes[style % glazes.length]
  const hung = model === 'medallion'
  // The foot shadow, outside and painted well travel through different
  // renderer batches. One identifier retires them together on impact.
  const vessel = { model, parts: [] }
  if (!hung) {
    const radius = h * (model === 'cup' ? 1.4 : model === 'bowl' ? 2.4 : 0.95)
    const shadow = mesh(
      g,
      base,
      baseShadow,
      x,
      y + 0.003,
      z,
      radius,
      radius * 0.88,
    )
    shadow.userData.vessel = vessel
    shadow.rotation.x = -pi / 2
    shadow.castShadow = false
  }
  const flat = model === 'dish'
  if (model === 'plate' || hung || flat) {
    const s = h * 0.5
    const cy = flat ? y : y + s
    const o = mesh(g, plate, pigment, x, cy, z, s, s, s)
    const pitch = flat ? -pi * 0.5 : hung ? 0 : -0.25
    o.rotation.x = pi * 0.5 + pitch
    const pattern = summer
      ? morningGlory
      : paintedDisplay[itemNumber++ % paintedDisplay.length]
    const face = mesh(g, disc, pattern, x, cy, z, s, s, s)
    face.rotation.x = o.rotation.x
    o.userData.vessel = face.userData.vessel = vessel
    if (!hung && !flat)
      box(g, 0x2e2119, x, y + 0.025, z + 0.01, s * 1.32, 0.04, s * 0.89)
    return
  }
  const geo =
    model === 'kyusu'
      ? teapot
      : model === 'jar'
        ? jar
        : model === 'bowl'
          ? bowl
          : model === 'cup'
            ? small
            : vase
  const o = mesh(g, geo, mat, x, y, z, h, h, h)
  o.rotation.y = model === 'kyusu' ? 0 : style * 0.827
  o.userData.vessel = vessel
}
