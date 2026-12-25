import {
  T,
  pi,
  group,
  mesh,
  ground,
  box,
  scene,
  texture,
  bake,
  cladding,
} from './engine.js'
import { osm } from './terrain.js'
import { block } from './collision.js'

const coping = cladding('m0', 1.92, 1.6, 0x8e8b85)
const base = cladding('land1', 2.12, 1.38, 0x656971)
const cobalt = '#174a82'
const blue = '#2d74a1'
const paper = '#f0f2ee'
const celadon = '#49878b'
const vermilion = '#ae4432'
const gilt = '#be9c58'
const ink = 0x254a75
function leaf(a, x, y, rot, r, tone, span = 0.48) {
  a.save()
  a.translate(x, y)
  a.rotate(rot)
  a.fillStyle = tone
  a.beginPath()
  a.moveTo(0, 0)
  a.bezierCurveTo(-r * span, -0.35 * r, -r * span, -0.7 * r, 0, -r)
  a.bezierCurveTo(r * span, -0.7 * r, r * span, -0.35 * r, 0, 0)
  a.fill()
  a.strokeStyle = '#f7f0db94'
  a.lineWidth = Math.max(1, r * 0.048)
  a.beginPath()
  a.moveTo(0, 0)
  a.lineTo(-r * 0.022, -r * 0.81)
  a.stroke()
  a.restore()
}
function flower(a, x, y, r, col, n = 9) {
  a.save()
  a.translate(x, y)
  for (let i = 0; i < n; i++) {
    a.rotate((2 * pi) / n)
    leaf(a, 0, 0, 0, r, col, 0.43)
  }
  a.fillStyle = gilt
  a.beginPath()
  a.arc(0, 0, 0.194 * r, 0, pi * 2)
  a.fill()
  a.restore()
}
function sprig(a, x, y, r, col) {
  a.save()
  a.translate(x, y)
  a.scale(r / 48, r / 48)
  a.strokeStyle = cobalt
  a.lineWidth = 3
  a.beginPath()
  a.moveTo(-11, 82)
  a.bezierCurveTo(-28, 30, 34, 46, 0, 0)
  a.stroke()
  for (let j of [-1, 1]) {
    leaf(a, -5, 52, j * 1.29, 39, j < 0 ? cobalt : celadon)
    leaf(a, -8, 66, j * 1.72, 26, j > 0 ? cobalt : blue)
  }
  flower(a, 0, 0, 43, col)
  flower(a, 0, 0, 26, col === cobalt ? blue : col, 7)
  a.restore()
}
function medallion(pattern) {
  const map = texture(256, 256, (a, w, h) => {
    a.fillStyle = paper
    a.fillRect(0, 0, w, h)
    a.strokeStyle = cobalt
    for (let i of [3, 9, 14]) {
      a.lineWidth = i === 9 ? 4 : 2
      a.strokeRect(i, i, w - 2 * i, h - 2 * i)
    }
    if (pattern === 0) {
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 7; j++)
          flower(
            a,
            34 + i * 31,
            34 + j * 31,
            18,
            (i + j) % 2 ? cobalt : celadon,
            6,
          )
    } else if (pattern === 1) {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          flower(a, 57 + i * 71, 57 + j * 71, 40, (i + j) % 2 ? blue : cobalt)
    } else if (pattern === 2) {
      a.save()
      a.translate(128, 128)
      for (let j = 0; j < 4; j++) {
        a.rotate(pi / 2)
        flower(a, 72, 72, 42, blue)
        flower(a, 72, 0, 34, cobalt)
      }
      flower(a, 0, 0, 55, cobalt)
      a.restore()
    } else if (pattern === 3) {
      sprig(a, 126, 94, 91, cobalt)
      sprig(a, 186, 94, 28, blue)
      sprig(a, 63, 68, 31, celadon)
    } else {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++)
          flower(
            a,
            40 + i * 44,
            40 + j * 44,
            24,
            (i + j) % 2 ? cobalt : vermilion,
            7,
          )
    }
  })
  return new T.MeshPhongMaterial({ map, shininess: 54, specular: 0x8299ad })
}
const paintings = [0, 1, 2, 3, 4].map(medallion)
const trimMap = texture(768, 96, (a, w, h) => {
  a.fillStyle = '#164276'
  a.fillRect(0, 0, w, h)
  let seed = 361504
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Repeated flowers in the blue ceramic mosaic on the top and bottom rails.
  for (let i = 0; i < 1640; i++) {
    const x = w * rand(),
      y = h * rand(),
      size = 2 + rand() * 13
    a.save()
    a.translate(x, y)
    a.rotate(rand() * pi)
    a.fillStyle = [
      blue,
      celadon,
      '#165791',
      paper,
      '#7cadd7',
      paper,
      cobalt,
      gilt,
    ][Math.floor(rand() * 8)]
    a.beginPath()
    a.moveTo(0, 0)
    a.lineTo(size, 0.2 * size)
    a.lineTo(0.52 * size, 1.02 * size)
    a.fill()
    a.restore()
  }
  for (let i = 0; i < 14; i++)
    flower(
      a,
      28 + i * 54,
      44 + 23 * Math.sin(i * 3.3),
      27,
      i % 3 ? blue : paper,
      8,
    )
  for (let i of [0, h - 3]) {
    a.fillStyle = '#18426c'
    a.fillRect(0, i, w, 3)
  }
})
trimMap.wrapS = T.RepeatWrapping
trimMap.repeat.x = 10
const trim = new T.MeshPhongMaterial({
  map: trimMap,
  shininess: 66,
  specular: 0x7598b7,
})
const porcelain = new T.MeshPhongMaterial({
  color: 0xe5e7e3,
  specular: 0xb1bfcc,
  shininess: 45,
})
// The urns on the bridge are permanent landmarks. Their tall necks and
// finials need to remain visible together beyond the shop detail radius.
const profile = [
  [0, 0],
  [0.12, 0],
  [0.129, 0.033],
  [0.1, 0.084],
  [0.105, 0.118],
  [0.13, 0.133],
  [0.12, 0.146],
  [0.101, 0.166],
  [0.109, 0.214],
  [0.138, 0.278],
  [0.166, 0.387],
  [0.167, 0.449],
  [0.145, 0.485],
  [0.088, 0.524],
  [0.082, 0.55],
  [0.121, 0.564],
  [0.12, 0.578],
  [0.087, 0.583],
  [0.079, 0.635],
  [0.053, 0.653],
  [0.022, 0.66],
  [0.027, 0.687],
  [0.015, 0.717],
  [0, 0.749],
]
const urnShape = new T.LatheGeometry(
  profile.map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const uv = urnShape.attributes.uv
for (let i = 0; i < uv.count; i++)
  uv.setY(i, profile[i % profile.length][1] / 0.749)
urnShape.setAttribute(
  'color',
  new T.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3),
)
const vesselMap = texture(768, 512, (a, w, h) => {
  a.fillStyle = paper
  a.fillRect(0, 0, w, h)
  for (const y of [80, 107, 121, 127, 371, 390, 405, 420, 472, 503]) {
    a.fillStyle = cobalt
    a.fillRect(0, y, w, y === 121 || y === 405 ? 12 : 4)
  }
  for (let i = 0; i < 24; i++) {
    flower(a, 16 + i * 32, 68, 19, i % 2 ? blue : cobalt)
    leaf(a, 16 + i * 32, 368, 0, 35, i % 3 ? cobalt : celadon)
    leaf(a, 16 + i * 32, 413, pi, 31, blue)
    flower(a, 16 + i * 32, 489, 18, cobalt)
  }
  for (let i = 0; i < 8; i++) {
    sprig(
      a,
      48 + i * 96,
      222 + 24 * Math.sin((i * pi) / 2),
      69,
      i % 3 === 1 ? vermilion : cobalt,
    )
    sprig(a, 48 + i * 96, 168, 36, blue)
    flower(a, 95 + i * 96, 290, 37, i % 3 ? blue : vermilion)
    flower(a, 48 + i * 96, 442, 28, cobalt)
  }
})
const vessel = new T.MeshPhongMaterial({
  map: vesselMap,
  specular: 0x859baf,
  shininess: 68,
  vertexColors: true,
})
const panelShape = new T.PlaneGeometry(0.377, 0.377)

export function bridges() {
  for (const [id, path, , width, , , bridge] of osm.roads) {
    if (!bridge) continue
    // The lanes and the two footways of the Nabeshima bridge share one deck.
    if (id === 777419306 || id === 777427602) continue
    const decorated = id === 161838073
    const deck = decorated ? 12.19 : width
    const [x, z] = path[0],
      [X, Z] = path.at(-1)
    const a = Math.atan2(X - x, Z - z),
      len = Math.hypot(X - x, Z - z)
    const h = ground(x, z),
      H = ground(X, Z),
      grade = Math.atan2(h - H, len)
    for (let s of [-1, 1]) {
      const u = (x + X) * 0.5 + s * Math.cos(a) * deck * 0.5,
        v = (z + Z) * 0.5 - s * Math.sin(a) * deck * 0.5
      const y = ground(u, v)
      const g = group(scene, u, y, v, a)
      g.rotation.order = 'YXZ'
      g.rotation.x = grade
      g.userData.tile = [u, v, 149]
      const d = len - 0.23
      box(g, coping, 0, -0.196, 0, 0.397, 0.476, len + 0.54)
      block(u, v, decorated ? 0.295 : 0.15, d, false, a, 1.17)
      if (decorated) {
        const inward = group(g, 0, 0, 0, -s * pi * 0.5)
        box(inward, porcelain, 0, 0.678, 0, d, 0.846, 0.239)
        for (let j of [-1, 1]) {
          const face = group(inward, 0, 0, 0, j < 0 ? pi : 0)
          for (let k = -6; k <= 6; k++) {
            // A square inset and narrow shadow around each glazed tile.
            const c = k * 0.876
            box(face, 0xa29f91, c, 0.696, 0.122, 0.414, 0.419, 0.018)
            box(face, ink, c, 0.696, 0.131, 0.387, 0.391, 0.009)
            mesh(face, panelShape, paintings[(k + 6) % 5], c, 0.696, 0.138)
          }
        }
        box(inward, base, 0, 0.094, 0, d, 0.262, 0.35)
        for (let h of [0.283, 1.11]) box(inward, trim, 0, h, 0, d, 0.121, 0.307)
        for (let k of [-1, 0, 1]) {
          const cx = k * (d / 2 - 0.127)
          mesh(inward, urnShape, vessel, cx, 1.169, 0).rotation.y = k * 0.54
        }
      } else {
        const n = Math.max(2, Math.ceil(d / 2.4)),
          timber = deck < 3
        const rail = timber ? 0x5d4330 : 0x61625f
        for (let j = 0; j <= n; j++) {
          const q = d * (j / n - 0.5)
          box(g, rail, 0, 0.543, q, 0.115, 1.132, 0.125)
          if (j === 0 || j === n) box(g, coping, 0, 0.472, q, 0.24, 0.98, 0.265)
        }
        for (let h of [0.468, 0.79, 1.072])
          box(g, rail, 0, h, 0, 0.101, 0.082, d + 0.16)
      }
      bake(g)
    }
  }
}
