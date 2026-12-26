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
import { crossingSections, drain, eastFootpath } from './crossingWorks.js'
import { reserveGround } from './planting.js'
import { block } from './collision.js'
import { bridgeFrames, railSegments, endAtShoulder } from './bridgePath.js'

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

// A beam follows the grade, while the uprights remain vertical. Using just
// the two abutments is inaccurate on a bend or a dip in the elevation grid.
function beam(parent, material, h, y0, y1, start, end, w, height) {
  const length = end - start
  const girder = box(
    parent,
    material,
    0,
    h + (y0 + y1) * 0.5,
    (start + end) * 0.5,
    w,
    height,
    Math.hypot(length, y1 - y0) + 0.009,
  )
  girder.rotation.x = Math.atan2(y0 - y1, length)
}
function railing(segment, width, decorated) {
  const { start, end, length, angle, side, first, last } = segment
  const x = (start.x + end.x) * 0.5,
    z = (start.z + end.z) * 0.5
  const y = ground(x, z)
  const g = group(scene, x, y, z, angle)
  g.userData.tile = [x, z, 149]
  const at = (d) => ground(x + Math.sin(angle) * d, z + Math.cos(angle) * d) - y
  // Collision uses the same local origin, bearing and side length as the
  // coping. Never connect the ends of the whole road with a single chord.
  const b = block(x, z, decorated ? 0.31 : 0.194, length, false, angle, 1.17)
  b.rail = true
  // The shallow sill is buried in the deck, leaving the opening under it
  // clear. Re-sample along the bank so the sill cannot float above a dip.
  const sections = Math.ceil(length / 1.25)
  for (let j = 0; j < sections; j++) {
    const a = length * (j / sections - 0.5),
      b = length * ((j + 1) / sections - 0.5)
    beam(g, 0x827f78, -0.074, at(a), at(b), a, b, 0.321, 0.29)
    beam(g, 0xaba69a, 0.088, at(a), at(b), a, b, 0.338, 0.051)
  }
  if (decorated) {
    const d = length - 0.23
    const rise = at(d * 0.5) - at(-d * 0.5)
    const mounting = group(g, 0, (at(d * 0.5) + at(-d * 0.5)) * 0.5, 0)
    mounting.rotation.x = -Math.atan2(rise, d)
    const inward = group(mounting, 0, 0, 0, -side * pi * 0.5)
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
    const timber = width < 3
    const paint = timber ? 0x60462e : 0x626461
    const trim = timber ? 0x443225 : 0x535652
    const cap = timber ? 0x82684d : 0x818782
    const lo = -length / 2 + (first ? 0.125 : 0),
      hi = length / 2 - (last ? 0.125 : 0)
    const n = Math.max(2, Math.ceil((hi - lo) / 2.13))
    let before = lo,
      level = at(lo)
    for (let i = 0; i <= n; i++) {
      const q = lo + ((hi - lo) * i) / n
      const h = at(q)
      if (i !== 0 || first) {
        const tip = (first && i === 0) || (last && i === n)
        if (tip) {
          box(g, coping, 0, h + 0.519, q, 0.226, 0.992, 0.266)
          box(g, 0xaaa598, 0, h + 1.018, q, 0.241, 0.052, 0.284)
          box(
            g,
            0x494845,
            0,
            h + 0.744,
            q + (i === 0 ? -0.134 : 0.134),
            0.154,
            0.121,
            0.015,
          )
          box(
            g,
            0xeadebb,
            0,
            h + 0.755,
            q + (i === 0 ? -0.143 : 0.143),
            0.105,
            0.021,
            0.008,
          )
        } else {
          box(g, trim, 0, h + 0.145, q, 0.174, 0.075, 0.207)
          box(g, cap, 0, h + 0.189, q, 0.15, 0.023, 0.183)
        }
        box(g, paint, 0, h + 0.601, q, 0.109, 1.049, 0.116)
        box(g, cap, 0, h + 1.128, q, 0.119, 0.033, 0.127)
        for (const bar of [0.439, 0.746]) {
          box(g, trim, 0, h + bar, q, 0.123, 0.118, 0.158)
          box(g, cap, -side * 0.065, h + bar, q, 0.016, 0.037, 0.04)
        }
      }
      if (i) {
        for (const bar of [0.439, 0.746, 1.067]) {
          const top = bar > 1
          beam(
            g,
            paint,
            bar,
            level,
            h,
            before,
            q,
            top ? 0.108 : 0.073,
            top ? 0.076 : 0.064,
          )
          if (top) beam(g, cap, 1.105, level, h, before, q, 0.088, 0.012)
        }
      }
      before = q
      level = h
    }
  }
  bake(g)
}

export function bridges() {
  reserveGround(drain.x, drain.z, drain.r, 7.42, 2.8, 'stone')
  for (const [id, path, , width, , , bridge] of crossingSections) {
    // The lanes and the two footways of the Nabeshima bridge share one deck.
    if (!bridge || id < 0 || id === 777419306 || id === 777427602) continue
    if (id === eastFootpath) {
      const [[x, z], [a, b]] = path
      reserveGround(
        (x + a) * 0.5,
        (z + b) * 0.5,
        Math.atan2(a - x, b - z),
        width + 0.58,
        Math.hypot(a - x, b - z) + 4.68,
        'wood',
      )
    }
    const decorated = id === 161838073
    const deck = decorated ? 12.19 : width
    for (const segment of railSegments(bridgeFrames(path), deck))
      railing(
        decorated ? segment : endAtShoulder(segment, path, crossingSections),
        deck,
        decorated,
      )
  }
}
