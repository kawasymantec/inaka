// The eight views up the slope between the two T-junctions show individual
// properties. Keep the OSM footprints, but vary the public face of each lot.
// Dimensions, signs and the uses of rooms here are visual reconstructions.
import {
  T,
  group,
  mesh,
  texture,
  ground,
  place,
  box,
  cyl,
  line,
  cladding,
  sign,
  shadow,
  bake,
  pi,
  scene,
} from './engine.js'
import { block } from './collision.js'
import { woodwork, plaster, wallBetween, eave } from './architecture.js'
import { windowFrame } from './windowFrame.js'
import { glass, darkGlass } from './reflections.js'
import { pottery } from './ceramics.js'

const buildings = {
  1219538050: { h: 5.33, sign: '虎仙窯', front: 'cloth' },
  1219538051: { h: 4.63, front: 'screen' },
  1219538063: { h: 6.28, sign: '翠山窯', front: 'arches' },
  1219538034: { h: 3.47, sign: '寛右エ門窯', front: 'showroom' },
  1219538052: { h: 3.99, front: 'screen' },
  1219538038: { h: 4.76, front: 'stone' },
  1219538053: { h: 3.51, sign: '青山窯', front: 'kiln' },
  1219538062: { h: 4.28, sign: '富永窯', front: 'cedar' },
  1219538061: { h: 5.06, front: 'cedar' },
  1219538054: { h: 4.24, front: 'vents' },
  1219538037: { h: 5.61, front: 'namako' },
}
export const frontage = (id) => buildings[id]
const timber = woodwork(1.22, 2.32, 0xad9a84)
const mellow = woodwork(1.18, 2.26, 0xddc2ae)
const lime = 0xe8e2d1,
  frame = 0x34271f,
  lead = 0x404040
const rock = cladding('m0', 1.73, 1.56, 0x75716b)
const bricks = cladding('m3', 0.97, 0.78, 0xb56a49)
const board = 0x463326
const pane = new T.PlaneGeometry()
const slate = 0x292d31
const blockwork = cladding('land1', 1.58, 1.38, 0x8a8782)

function window(g, u, y, v, w, h, cols = 2) {
  windowFrame(g, frame, u, y, v, w, h, 0.0585, 0.065, 0.087)
  mesh(g, pane, darkGlass, u, y, v + 0.046, w, h).castShadow = false
  for (let j = 0; j < cols; j++) {
    const x = u + ((j + 0.5) / cols - 0.5) * w
    box(g, 0x7d7569, x, y + h * 0.18, v + 0.061, w / cols, 0.027, 0.022)
    if (j > 0) box(g, board, x - w / (2 * cols), y, v + 0.067, 0.039, h, 0.043)
  }
  box(g, timber, u, y - h * 0.5 - 0.05, v + 0.063, w + 0.173, 0.091, 0.173)
}
function lancet(w, h) {
  const half = w * 0.5
  const outline = new T.Shape()
  outline.moveTo(-half, 0)
  outline.lineTo(half, 0)
  outline.lineTo(half, h - half)
  outline.absarc(0, h - half, half, 0, pi, false)
  outline.closePath()
  return new T.ShapeGeometry(outline, 18)
}
const archPane = lancet(1.096, 2.027),
  archFrame = lancet(1.234, 2.16)
function arch(g, x) {
  mesh(g, archFrame, 0x938e80, x, 3.786, 0.114)
  mesh(g, archPane, darkGlass, x, 3.849, 0.132)
  box(g, 0x4e4b44, x, 5.268, 0.157, 1.097, 0.057, 0.041)
  box(g, 0x776d60, x, 5.206, 0.146, 1.097, 0.018, 0.025)
  box(g, 0xaca490, x, 3.803, 0.175, 1.28, 0.088, 0.148)
  for (let i = 0; i < 6; i++)
    box(g, 0x3b3733, x - 0.464 + i * 0.185, 4.338, 0.176, 0.015, 0.957, 0.026)
  box(g, frame, x, 4.836, 0.175, 1.11, 0.052, 0.034)
}
// Lower white mortar joints stand proud of the dark tiles on the store wall.
function diamonds(g, width, y) {
  const n = Math.ceil(width / 0.52)
  box(g, slate, 0, y, 0.152, width, 0.854, 0.1)
  for (let i = 0; i < n; i++) {
    for (const s of [-1, 1]) {
      const u = width * ((i + 0.5) / n - 0.5)
      box(g, lime, u, y, 0.211, 0.052, 0.94, 0.028).rotation.z = s * 0.506
    }
  }
  for (let s of [-1, 1])
    box(g, lime, 0, y + s * 0.438, 0.2, width, 0.063, 0.066)
}
export function slopeEnd(g, id, side, w, h) {
  const property = frontage(id)?.front
  if (property === 'arches' && side === -1) {
    box(g, plaster, 0, 3.06, 0.024, w + 0.072, 6.48, 0.173)
    const centre = w * 0.5 - 2.476
    arch(g, centre - 0.979)
    arch(g, centre + 0.979)
    // Recessed returns at the ends of a two-storey white corner.
    for (let s of [-1, 1]) {
      const u = s * (w * 0.5 - 0.081)
      box(g, frame, u, 3.077, 0.149, 0.099, h, 0.094)
    }
    cyl(g, 0x60584e, w * 0.48, 3.096, 0.254, 0.047, 6.27)
    box(g, rock, 0, -0.239, 0.177, w + 0.08, 1.29, 0.204)
    window(g, -w * 0.5 + 0.672, 1.557, 0.145, 0.746, 1.822, 1)
    window(g, w * 0.5 - 0.88, 1.537, 0.142, 1.168, 1.667, 2)
    eave(g, w + 0.348, 3.126, 0.41, 0.966)
    box(g, timber, 0, 2.941, 0.683, w + 0.493, 0.104, 0.126)
    return true
  }
  if (property === 'namako' && side === -1) {
    box(g, plaster, 0, 1.382, 0.01, w, 3.48, 0.187)
    diamonds(g, w, 0.902)
    claddingPanels(g, w, 3.085, h, 0.076)
    eave(g, w + 0.32, 3.116, 0.5, 1.12)
    return true
  }
  if (property === 'cedar' && side === -1) {
    box(g, rock, 0, -0.326, 0.087, w, 1.123, 0.19)
    claddingPanels(g, w, 0.2, h, 0.04)
    for (let k of [-1, 1])
      box(g, frame, k * w * 0.491, h * 0.482, 0.151, 0.123, h, 0.143)
    if (w > 10) window(g, w * 0.11, 1.624, 0.187, 1.416, 1.175, 3)
    return true
  }
  return false
}
function claddingPanels(g, w, bottom, top, v) {
  const n = Math.ceil(w / 0.167)
  const y = (top + bottom) / 2,
    h = top - bottom
  box(g, mellow, 0, y, v, w, h, 0.141)
  for (let i = 0; i <= n; i++) {
    const x = w * (i / n - 0.5)
    box(g, i % 6 ? board : frame, x, y, v + 0.078, 0.021, h, 0.023)
  }
  box(g, timber, 0, bottom + 0.049, v + 0.087, w, 0.08, 0.052)
}
function vent(g, x) {
  windowFrame(g, 0xe9e2d7, x, 2.01, 0.142, 0.636, 0.844, 0.059, 0.069, 0.279)
  mesh(g, pane, darkGlass, x, 2.01, 0.284, 0.636, 0.844)
  for (let j = -1; j < 2; j++)
    box(g, lime, x + 0.158 * j, 2.01, 0.326, 0.068, 0.914, 0.13)
  box(g, 0xc3bba8, x, 1.548, 0.32, 0.736, 0.079, 0.193)
  eave(group(g, x, 0, 0.055), 0.999, 2.542, 0.249, 0.594)
}
// Selected closed wings contrast with the open porcelain windows. The
// entrances and free space down the middle remain continuous and walkable.
export function slopeBay(g, id, s, u, w, j) {
  const f = frontage(id)?.front
  if (f === 'vents' || (f === 'kiln' && s < 0)) {
    const wing = group(g, u, 0, 0)
    box(wing, plaster, 0, 1.434, -0.08, w + 0.003, 2.824, 0.485)
    claddingPanels(wing, w, 0.145, 1.173, 0.17)
    box(wing, timber, 0, 1.227, 0.197, w + 0.04, 0.119, 0.232)
    vent(wing, 0.054)
    return true
  }
  if (f === 'screen' || (f === 'cedar' && s === -1 && j > 0)) {
    const wing = group(g, u, 0, 0)
    box(wing, timber, 0, 1.426, -0.027, w + 0.005, 2.865, 0.238)
    window(wing, 0, 1.677, 0.133, w * 0.868, 1.757, 3)
    box(wing, rock, 0, 0.32, 0.122, w, 0.651, 0.179)
    for (let j = 1, n = Math.round(w / 0.136); j < n; j++)
      box(wing, mellow, (j / n - 0.5) * w, 1.208, 0.238, 0.077, 1.103, 0.078)
    for (const y of [0.739, 1.81])
      box(wing, board, 0, y, 0.234, w, 0.085, 0.128)
    return true
  }
  if (f === 'namako') {
    const wing = group(g, u, 0, 0)
    box(wing, plaster, 0, 1.451, -0.093, w, 2.901, 0.35)
    diamonds(wing, w, 0.72)
    return true
  }
  return false
}
export function slopeUpper(g, id, w, h) {
  const f = frontage(id)?.front
  if (!f || h <= 3.08) return false
  if (f === 'cedar' || f === 'namako') {
    claddingPanels(g, w, 3, h, 0.059)
    if (f === 'cedar')
      window(g, -1.16, (h + 3) / 2, 0.166, 2.32, (h - 3) * 0.51, 4)
    return true
  }
  if (['arches', 'vents', 'cloth', 'screen', 'stone'].includes(f)) {
    box(g, plaster, 0, (h + 3) / 2, 0.054, w, h - 3, 0.147)
    if (f === 'arches') {
      for (const s of [-1, 1]) {
        box(g, timber, s * w * 0.49, (h + 3) / 2, 0.17, 0.107, h - 3, 0.123)
        window(g, s * w * 0.264, 4.776, 0.158, 1.532, 1.329, 2)
      }
    }
    if (f === 'cloth') {
      for (const x of [-w * 0.258, w * 0.234])
        window(g, x, h - 0.942, 0.145, w * 0.382, 0.968, 5)
      for (const s of [-1, 0, 1])
        box(g, timber, s * w * 0.49, (h + 3) / 2, 0.173, 0.123, h - 3, 0.125)
    }
    if (f === 'stone')
      for (const s of [-1, 1])
        window(g, w * 0.21 * s, (h + 3) / 2, 0.171, w * 0.307, 0.856)
    return true
  }
  return false
}
const scallops = new T.Shape()
scallops.moveTo(-0.45, 0.11)
scallops.lineTo(0.45, 0.11)
scallops.lineTo(0.45, -0.046)
for (let i = 0; i < 8; i++)
  scallops.quadraticCurveTo(
    0.45 - (i + 0.5) * 0.1125,
    -0.164,
    0.45 - (i + 1) * 0.1125,
    -0.046,
  )
scallops.closePath()
const valance = new T.ShapeGeometry(scallops, 5)
const canvas = new T.MeshLambertMaterial({
  color: 0xe3dfc9,
  side: T.DoubleSide,
})
function canvasAwning(g, w) {
  const n = Math.round(w / 0.92)
  box(g, canvas, 0, 2.72, 0.784, w, 0.046, 1.59).rotation.x = 0.209
  box(g, lead, 0, 2.551, 1.562, w, 0.056, 0.062)
  for (let j = 0; j < n; j++)
    mesh(
      g,
      valance,
      canvas,
      w * ((j + 0.5) / n - 0.5),
      2.469,
      1.602,
      w / n / 0.9,
    )
  for (const s of [-1, 1])
    line(
      g,
      lead,
      [s * w * 0.473, 2.114, 0.109],
      [s * w * 0.473, 2.558, 1.539],
      0.025,
    )
}
function boardSign(g, name, x, y, w, h, bg, fg) {
  box(g, 0x382b1f, x, y, 0.253, w + 0.045, h + 0.057, 0.12)
  sign(g, name, x, y, 0.318, w, h, bg, fg)
}
export function slopeDetails(parent, w, d, id, garden) {
  const property = frontage(id)
  if (!property) return false
  const g = group(parent, 0, 0, d * 0.5),
    r = parent.rotation.y
  const f = property.front
  function onGround(u, v, width, depth, height) {
    const x = parent.position.x + Math.cos(r) * u + Math.sin(r) * (v + d * 0.5)
    const z = parent.position.z - Math.sin(r) * u + Math.cos(r) * (v + d * 0.5)
    if (width > 0) block(x, z, width, depth, false, r, height)
    return group(g, u, ground(x, z) - parent.position.y, v)
  }
  if (f === 'arches') {
    boardSign(g, '翠山窯', -1.326, 1.72, 0.423, 1.968, '#1c1818', '#efe8d7')
    const pot = onGround(-1.391, 0.66, 0.416, 0.419, 0.606)
    pottery(pot, 0, 0.009, 0, 'jar', 0.523, 6)
    for (const s of [-1, 1]) {
      const bed = onGround(s * 3.222, 0.59, 2.624, 0.762, 0.54)
      box(bed, bricks, 0, 0.012, 0, 2.648, 0.277, 0.708)
      for (let j = -2; j <= 2; j++)
        garden(bed, j * 0.497, 0.02, 0.57, j % 3 === 0 ? 0 : 2)
      box(bed, timber, 0, 0.698, 0.35, 2.72, 0.071, 0.069)
      box(bed, frame, 0, 0.29, 0.351, 2.72, 0.05, 0.039)
      for (const j of [-1, 0, 1])
        box(bed, timber, j * 1.21, 0.32, 0.35, 0.079, 0.804, 0.063)
    }
  } else if (f === 'showroom') {
    boardSign(
      g,
      '寛右エ門窯',
      -1.339,
      1.817,
      0.337,
      1.551,
      '#35251e',
      '#f1d69c',
    )
    // The long white building has four recessed plate-glass windows and
    // stepped red-brick plinths, inset with green felt, along the street.
    for (const s of [-1, 1])
      for (const t of [2.333, 4.397, 6.452]) {
        const plinth = onGround(s * t, 0.447, 1.528, 0.598, 0.403)
        box(plinth, bricks, 0, 0.148, 0, 1.553, 0.507, 0.617)
        box(plinth, 0x477546, 0, 0.408, 0, 1.442, 0.016, 0.502)
        if (t > 6 || (s > 0 && t < 3)) {
          pottery(plinth, -0.171, 0.421, 0, 'vase', 0.319, t > 6 ? 3 : 4)
          pottery(plinth, 0.253, 0.42, 0.043, 'bowl', 0.095, 5)
        }
      }
  } else if (f === 'cloth') {
    canvasAwning(g, w - 0.71)
    const panel = onGround(w * 0.448, 0.406, 0.741, 0.313, 1.435)
    panel.rotation.y = 1.136
    box(panel, frame, 0, 0.726, 0, 0.842, 1.29, 0.152)
    sign(panel, '虎仙窯', 0, 0.746, 0.084, 0.789, 1.213, '#242428', '#f1eee6')
  } else if (f === 'cedar') {
    const side = id === 1219538061 ? -1 : 1
    const x = side * (w * 0.5 - 1.46)
    const bench = onGround(x, 0.527, 1.934, 0.455, 0.45)
    box(bench, timber, 0, 0.425, 0, 1.94, 0.081, 0.443)
    for (const u of [-0.766, 0.766])
      for (const v of [-0.163, 0.163])
        box(bench, board, u, 0.188, v, 0.053, 0.406, 0.071)
    if (property.sign) {
      box(g, mellow, -2.23, 2.333, 0.203, 2.17, 0.618, 0.091)
      sign(
        g,
        property.sign,
        -2.23,
        2.335,
        0.257,
        2.06,
        0.583,
        '#d9cfb8',
        '#211817',
        false,
      )
    }
  } else if (f === 'kiln' || f === 'vents') {
    const edge = onGround(-1.525, 0.641, 0.575, 0.55, 1.39)
    box(edge, 0x362a22, 0, 0.659, 0, 0.563, 1.267, 0.35)
    sign(
      edge,
      f === 'kiln' ? '青山窯' : '御用窯',
      0,
      0.641,
      0.194,
      0.497,
      1.172,
      '#ece8da',
      '#2f302e',
    )
    if (f === 'kiln') {
      const base = onGround(4.25, 0.495, 3.02, 0.354, 1.823)
      box(base, blockwork, 0, 0.778, 0, 3.016, 2.043, 0.306)
      box(base, lead, 0, 1.825, 0, 3.07, 0.066, 0.34)
      for (let i = 1; i < 9; i++)
        box(base, 0x68645e, 0, 0.018 + i * 0.197, 0.158, 3.03, 0.012, 0.011)
    }
  } else if (f === 'stone' || f === 'screen') {
    for (let s of [-1, 1]) {
      const trough = onGround(s * w * 0.34, 0.587, w * 0.273, 0.511, 0.434)
      box(trough, rock, 0, 0.094, 0, w * 0.273, 0.507, 0.53)
      for (let j of [-1, 0, 1])
        garden(trough, j * w * 0.082, 0, 0.671, j === 0 ? 0 : 1)
    }
  }
  return true
}

// Step the white walls up the grade. Leave both the service lane on the
// east and the alternating entries on the west passable.
export function approachWalls() {
  for (const [x, z, X, Z, h, style = 'white'] of [
    [126.55, 131.35, 123.45, 135.13, 1.36],
    [123.45, 135.13, 119.19, 144.65, 1.38],
    [119.19, 144.65, 121.55, 145.74, 1.33],
    [118.13, 147.05, 113.61, 157.31, 1.395],
    [113.61, 157.31, 119.75, 159.76, 1.379],
    [117.24, 136.04, 113.79, 143.53, 0.96],
    [113.79, 143.53, 111.74, 142.66, 1.22],
    [112.63, 146.86, 111.26, 149.84, 1.12],
    [96.28, 178.97, 95.01, 182.4, 0.865],
    [95.15, 188.39, 92.94, 194.61, 1.035, 'fired'],
    [90.76, 201.04, 89.05, 206.63, 1.39],
    [89.05, 206.63, 87.98, 210.02, 1.33],
    [86.85, 214.32, 85.97, 217.61, 1.29],
    [84.84, 220.81, 83.32, 225.45, 1.39],
    [95.453, 206.38, 95.21, 207.66, 0.43, 'planter'],
  ])
    wallBetween(x, z, X, Z, h, style, z < 160)
}
