import { frontage, slopeBay, slopeUpper } from './kilnStreet.js'
import {
  T,
  pi,
  texture,
  group,
  box,
  cyl,
  line,
  ball,
  mesh,
  cladding,
  sign,
} from './engine.js'
import { registerFloor, footing } from './terrain.js'
import { shadeGround } from './groundShade.js'
import { reserveGround } from './planting.js'
import { block } from './collision.js'
import { windowFrame } from './windowFrame.js'
import { glass, glassFront, darkGlass } from './reflections.js'
import { plaster, clusterSurface, woodwork } from './architecture.js'
import { pottery } from './ceramics.js'
import { finishRoom, insideBay, displayTable } from './showroom.js'

export const galleries = []
const beam = 0x402a21,
  rail = 0x5b3826,
  iron = 0x25221f
const oldBeam = woodwork(1.12, 2.34, 0xbeaa94),
  boards = woodwork(1.27, 2.63, 0xc1a992)
const planks = woodwork(1.25, 2.46, 0xd4b595)
const panel = new T.PlaneGeometry()
function surface(g, mat, x, y, z, w, h) {
  const o = mesh(g, panel, mat, x, y, z, w, h, 1)
  o.castShadow = false
  return o
}
// A shaded rear panel and light under each shelf give the porcelain visual
// separation at night without adding a point light for every shop in town.
const inset = texture(256, 128, (a, w, h) => {
  a.fillStyle = '#42281a'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 2; i++) {
    const grad = a.createRadialGradient(64 + i * 128, 3, 5, 64 + i * 128, 0, 95)
    grad.addColorStop(0, '#ffdda2d6')
    grad.addColorStop(0.49, '#ab6b38a6')
    grad.addColorStop(1, '#713f1e00')
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
  }
  for (let i = 0; i < w; i++) {
    a.fillStyle = 'rgba(49,25,14,' + (0.08 + 0.056 * Math.sin(i * 7.26)) + ')'
    a.fillRect(i, 0, 1, h)
  }
  for (let i = 0; i < w; i += 32) {
    a.fillStyle = '#1c0e0927'
    a.fillRect(i, 0, 1, h)
  }
  const shade = a.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#210e06a2')
  shade.addColorStop(0.09, '#f6af6000')
  shade.addColorStop(0.78, '#2b180b37')
  shade.addColorStop(1, '#160e0ac9')
  a.fillStyle = shade
  a.fillRect(0, 0, w, h)
})
const backing = new T.MeshBasicMaterial({ map: inset, color: 0xe2c5a9 })
const light = new T.MeshBasicMaterial({ color: 0xffdc99 })
const cords = new T.MeshLambertMaterial({ color: 0x59473a })
const fabrics = [
  ['#152944', '#d1d2c3', '染付'],
  ['#dac9a4', '#273650', '窯元'],
  ['#78332a', '#eee3c6', '陶房'],
  ['#273737', '#d9c79c', '手描'],
].map(([base, paint, mark]) => {
  const map = texture(768, 256, (a, w, h) => {
    a.fillStyle = base
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i++) {
      a.fillStyle =
        'rgba(18,16,14,' +
        (0.15 + 0.13 * Math.sin(i * 0.033 + 0.65 * Math.cos(i * 0.09))) +
        ')'
      a.fillRect(i, 0, 1, h)
    }
    a.strokeStyle = paint
    a.fillStyle = paint
    a.font = '500 72px "Noto Serif CJK JP",serif'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillText(mark, 384, 132)
    for (let u of [126, 638]) {
      a.save()
      a.translate(u, 120)
      a.lineWidth = 3
      for (let r of [57, 63]) {
        a.beginPath()
        a.arc(0, 0, r, 0, pi * 2)
        a.stroke()
      }
      for (let k = 0; k < 12; k++) {
        a.rotate(pi / 6)
        a.beginPath()
        a.ellipse(0, 30, 6.4, 21, 0, 0, 2 * pi)
        a.fill()
      }
      a.restore()
    }
    for (let i = 0; i < w; i += 2) {
      a.fillStyle = i % 8 ? '#e2c9b115' : '#160a0240'
      a.fillRect(i, 0, 1, h)
    }
    for (let i = 0; i < h; i += 3) {
      a.fillStyle = '#27110319'
      a.fillRect(0, i, w, 1)
    }
    for (let i of [9, 26, h - 10, h - 14]) {
      a.fillStyle = '#130e0d63'
      a.fillRect(0, i, w, 2)
    }
  })
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor *= texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));',
    )
  }
  return mat
})
// Split fabric hangs forward of the recessed sliding screens.
const parts = [0, 1, 2].map((k) => {
  const geo = new T.PlaneGeometry(1, 1, 12, 5)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    uv.setX(i, (u + k) / 3)
    position.setZ(
      i,
      0.043 * Math.sin((u + k) * 10.8) +
        0.016 * Math.sin(u * 19) +
        0.066 * (1 - v) ** 2,
    )
    position.setY(i, v - 0.5 + 0.012 * Math.sin(u * 9 + k) * (1 - v))
  }
  geo.computeVertexNormals()
  return geo
})
function screens(g, style, width, depth, type) {
  const r = width * 0.5
  line(g, rail, [-r - 0.13, 2.76, -0.14], [r + 0.13, 2.76, -0.14], 0.027)
  if (type !== 'storehouse' && type !== 'gallery')
    for (let k = 0; k < 3; k++) {
      const o = mesh(
        g,
        parts[k],
        fabrics[style],
        ((k - 1) * width) / 3,
        2.407,
        -0.14,
        width / 3 - 0.013,
        0.7,
        1,
      )
      o.rotation.x = -0.06 - 0.03 * k
    }
  for (let s of [-1, 1]) {
    let u = s * (r + 0.47)
    box(g, oldBeam, s * r, 1.48, -0.03, 0.162, 2.91, 0.38)
    box(g, oldBeam, s * r, 1.46, -depth, 0.15, 2.7, 0.17)
    // Dark lintel and the leaves parked inside each jamb.
    box(g, boards, u, 1.47, -depth, 0.9, 2.54, 0.08)
    box(g, iron, u, 1.56, -depth + 0.071, 0.78, 1.98, 0.04)
    for (let i = -3; i <= 3; i++)
      box(g, rail, u + 0.104 * i, 1.56, -depth + 0.113, 0.032, 2.04, 0.049)
    for (let y of [0.54, 1.47, 2.54])
      box(g, beam, u, y, -depth + 0.12, 0.81, 0.054, 0.08)
    cyl(g, 0x958065, s * (r + 0.13), 1.24, -depth + 0.177, 0.018, 0.35)
    for (let y of [1.07, 1.41])
      box(g, iron, s * (r + 0.13), y, -depth + 0.135, 0.04, 0.033, 0.09)
  }
  box(g, oldBeam, 0, 2.79, -depth, width + 0.26, 0.31, 0.2)
  for (let z of [-0.15, 0.07, -depth])
    box(g, 0x927357, 0, 0.207, z, width, 0.017, 0.035)
}
const cards = ['色絵', '染付', '青磁', '手描'].map((label) => {
  const map = texture(144, 72, (a, w, h) => {
    a.fillStyle = '#efe5cb'
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#ab9361'
    a.strokeRect(4, 4, w - 8, h - 8)
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = '#413428'
    a.font = 'bold 44px "Noto Serif CJK JP", serif'
    a.fillText(label, w * 0.5, h * 0.5 + 1)
  })
  const m = new T.MeshLambertMaterial({ map })
  m.userData.fine = 11
  return m
})
function shelf(g, x, z, w, bottom, rows, seed, isFront, open = false) {
  const pitch = isFront ? 0.585 : 0.653
  const n = Math.max(1, Math.round(w / 2.05))
  for (let i = 0; i <= rows; i++) {
    box(g, oldBeam, x, bottom + i * pitch, z, w, 0.054, 0.48)
    box(g, rail, x, bottom + i * pitch - 0.015, z + 0.255, w, 0.06, 0.035)
    if (i > 0)
      box(
        g,
        light,
        x,
        bottom + i * pitch - 0.032,
        z + 0.125,
        w - 0.08,
        0.012,
        0.032,
      )
  }
  for (let i = 0; i <= n; i++)
    box(
      g,
      oldBeam,
      x + w * (i / n - 0.5),
      bottom + pitch * rows * 0.5,
      z,
      0.068,
      pitch * rows + 0.09,
      0.5,
    )
  for (let i = 0; i < n; i++) {
    const width = w / n,
      c = x + w * ((i + 0.5) / n - 0.5)
    for (let row = 0; row < rows; row++) {
      const k = seed + row * 5 + i * 7,
        y = bottom + row * pitch + 0.027
      if (!open)
        surface(g, backing, c, y + pitch * 0.48, z - 0.234, width, pitch - 0.01)
      // A varied rhythm of standing dishes, pairs and tea sets.
      let type = k % 4
      const count = type === 1 ? 5 : 3
      for (let j = 0; j < count; j++) {
        let xx = c + width * ((j + 0.5) / count - 0.5) * 0.92
        const model =
          type === 1
            ? j === 2
              ? 'jar'
              : 'cup'
            : j === 1
              ? type === 0
                ? 'plate'
                : type === 2
                  ? 'vase'
                  : 'jar'
              : type === 0
                ? 'vase'
                : type === 2
                  ? 'bowl'
                  : 'cup'
        const h =
          model === 'cup'
            ? 0.133
            : model === 'bowl'
              ? 0.118
              : model === 'vase'
                ? 0.39
                : model === 'plate'
                  ? 0.47
                  : 0.33
        const size = Math.min(
          ((width / count) * 0.77) /
            (model === 'bowl' ? 3.1 : model === 'cup' ? 1.56 : 1),
          h * (0.92 + 0.073 * Math.cos(k * 11 + j * 8)),
        )
        pottery(
          g,
          xx,
          y,
          z + 0.014 + 0.04 * Math.cos(j * 13 + k),
          model,
          size,
          k + j,
        )
      }
      if (row < 2 && (isFront || k % 2 === 1)) {
        const centerStyle = (k + Math.floor(count * 0.5)) % 8
        const tag = surface(
          g,
          cards[type === 0 ? 0 : [1, 0, 1, 2, 3, 1, 0, 2][centerStyle]],
          c + width * 0.133,
          y + 0.041,
          z + 0.203,
          0.139,
          0.069,
        )
        tag.rotation.x = -0.28
      }
    }
  }
}
function bay(g, x, w, style, lattice, type) {
  const white = type === 'storehouse'
  const broad = type === 'gallery' || white
  const wing = group(g, x, 0, 0)
  box(wing, white ? plaster : planks, 0, 0.453, -0.122, w, 0.59, 0.47)
  box(wing, oldBeam, 0, 0.741, 0.015, w + 0.078, 0.115, 0.51)
  box(wing, white ? plaster : oldBeam, 0, 2.676, 0.017, w, 0.17, 0.32)
  for (let s of [-1, 1])
    box(
      wing,
      white ? plaster : oldBeam,
      s * (w * 0.5 - 0.056),
      1.49,
      0.015,
      0.15,
      2.82,
      0.28,
    )
  const opening = w - 0.24
  const open = !lattice && (type === 'gallery' || style % 3 === 2)
  if (!lattice) {
    shelf(wing, 0, -0.382, opening - 0.025, 0.8, 3, style, true, open)
    if (!open) box(wing, boards, 0, 1.69, -0.66, opening, 1.91, 0.06)
  } else {
    box(wing, boards, 0, 1.61, -0.413, opening, 2.17, 0.077)
    surface(wing, darkGlass, 0, 1.719, -0.17, opening, 1.87).userData.backing =
      true
  }
  if (!open) insideBay(group(wing, 0, 0, 0, pi), w - 0.186)
  surface(wing, glass, 0, 1.69, 0.013, opening, 1.85)
  const n = Math.ceil(opening / (lattice ? 0.154 : broad ? 1.61 : 1.04))
  for (let i = 1; i < n; i++)
    box(
      wing,
      lattice ? oldBeam : beam,
      opening * (i / n - 0.5),
      1.697,
      0.076,
      lattice ? 0.032 : 0.064,
      1.79,
      lattice ? 0.06 : 0.072,
    )
  if (!broad)
    for (let y of lattice ? [1.26, 2.19] : [1.38, 1.969])
      box(wing, rail, 0, y, 0.08, opening, 0.046, 0.066)
  const plinth = Math.ceil(w / 0.243)
  if (!white)
    for (let i = 1; i < plinth; i++)
      box(wing, beam, w * (i / plinth - 0.5), 0.433, 0.124, 0.027, 0.486, 0.044)
}
function lamp(g, x, z) {
  cyl(g, cords, x, 2.686, z, 0.011, 0.543)
  cyl(g, iron, x, 2.463, z, 0.061, 0.18)
  cyl(g, 0x755743, x, 2.351, z, 0.073, 0.177, 0.235, 18)
  cyl(g, light, x, 2.26, z, 0.224, 0.024, 0.223, 18)
  ball(g, light, x, 2.235, z, 0.066)
}
const granite = shadeGround(cladding('m0', 1.21, 1.71, 0xb0aca7))
// Match footing() at the wood-to-stone transition and at the street. At the
// steepest lots the two outer corners land at quite different elevations.
function landing(g, f, opening) {
  const pos = [],
    uv = [],
    idx = []
  const half = Math.min(1.435, opening * 0.5 + 0.39)
  const n = 6
  const treads = [0.11, 0.25, 0.41, 0.59, 0.75]
  // The granite doorstep projects beyond the wooden floor. Its centre
  // has no collision box because it is the way into the shop.
  const depth = treads.at(-1)
  reserveGround(
    f.x + f.s * depth * 0.5,
    f.z + f.c * depth * 0.5,
    Math.atan2(f.s, f.c),
    half * 2,
    depth,
    'stone',
  )
  for (let row = 0; row < treads.length; row++) {
    const v = treads[row]
    for (let i = 0; i <= n; i++) {
      const u = half * ((i * 2) / n - 1)
      const x = f.x + f.c * u + f.s * v,
        z = f.z - f.s * u + f.c * v
      const k = pos.length / 3
      const h = footing(x, z) - f.y + 0.199
      pos.push(u, h, v)
      uv.push(u, v)
      if (i && row) idx.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k)
    }
  }
  function skirt(a, b) {
    const k = pos.length / 3
    for (let s of [0, -0.662])
      for (let i of [a, b]) {
        pos.push(pos[i * 3], pos[i * 3 + 1] + s, pos[i * 3 + 2])
        uv.push(pos[i * 3] + pos[i * 3 + 2], s)
      }
    idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
  }
  for (let j = 0; j < treads.length - 1; j++) {
    skirt(j * (n + 1), (j + 1) * (n + 1))
    skirt((j + 1) * (n + 1) + n, j * (n + 1) + n)
  }
  const front = (n + 1) * (treads.length - 1)
  for (let i = 0; i < n; i++) skirt(front + i, front + i + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  clusterSurface(g, geo, granite)
}

// All local coordinates use the outside edge of the entrance as z=0.
export function gallery(
  parent,
  { id, w, d, r, h, style, type, frontX, frontZ },
) {
  const white = type === 'storehouse',
    modern = type === 'gallery',
    cedar = type === 'cedar'
  const depth = Math.min(4.55, d - 0.24),
    opening = w < 7.4 ? 1.72 : 1.91
  const g = group(parent, 0, 0, d / 2)
  const world = (u, v) => [
    frontX + Math.cos(r) * u + Math.sin(r) * v,
    frontZ - Math.sin(r) * u + Math.cos(r) * v,
  ]
  const obstacle = (u, v, width, length, height = 3.1) =>
    block(...world(u, v), width, length, true, r, height)
  const floor = registerFloor(
    frontX,
    frontZ,
    r,
    w,
    depth,
    parent.position.y + 0.194,
  )
  glassFront(
    ...[
      frontX + Math.sin(r) * 0.013,
      floor.y + 1.54,
      frontZ + Math.cos(r) * 0.013,
      r,
      w,
    ],
  )
  // A solid back volume, side walls, upper floor and ceiling enclose the room.
  // Movement blocks include the full depth of shelves, not just the rear
  // board. A projectile can reach the actual glazing and pieces inside.
  obstacle(0, -(d + depth) / 2 + 0.375, w, d - depth + 0.75).display = true
  box(g, boards, 0, h * 0.5 - 0.35, -(d + depth) / 2, w, h + 0.68, d - depth)
  box(g, oldBeam, 0, (h + 2.86) * 0.5, -depth * 0.5, w, h - 2.84, depth)
  box(g, planks, 0, 2.868, -depth * 0.5, w, 0.124, depth)

  landing(g, floor, opening)
  // End the sill on the level part of the granite. A long bottom rail
  // cuts through the face when one end of the frontage falls away.
  box(g, 0x917758, 0, 0.17, 0.057, opening + 0.16, 0.065, 0.178)
  const side = (w - opening) * 0.5
  const recess = Math.min(depth * 0.29, 0.97)
  screens(g, style, opening, recess, type)
  for (let s of [-1, 1]) {
    const u = s * (w * 0.5 - 0.068)
    box(g, boards, u, 1.43, -depth * 0.5, 0.128, 2.91, depth)
    obstacle(u, -depth * 0.5, 0.16, depth)
    obstacle(s * (opening + side) * 0.5, -0.318, side + 0.096, 0.967).display =
      true
    const n = Math.max(1, Math.round(side / 3.58))
    for (let j = 0; j < n; j++) {
      const xx = s * (opening * 0.5 + (side * (j + 0.5)) / n)
      if (slopeBay(g, id, s, xx, side / n, j)) continue
      bay(
        g,
        xx,
        side / n,
        (id + j + (s < 0 ? 3 : 0)) % 8,
        (s < 0 && j === n - 1 && cedar) || (type === 'timber' && s > 0),
        id === 1219538034 || id === 1219538063 ? 'storehouse' : type,
      )
    }
    for (let i = 0; i < Math.min(3, Math.floor(side / 1.55)); i++) {
      const lx = s * (opening / 2 + 0.96 + 1.56 * i)
      box(g, oldBeam, lx, 2.79, -depth * 0.48, 0.108, 0.12, depth + 0.056)
    }
  }
  const rear = Math.min(w - 0.55, 7.95)
  const exhibition = finishRoom(g, w, depth, rear, id, modern, recess)
  // Keep the same object returned by shopAt. The seller and the visitor
  // use the actual counter centres, including the shallower galleries.
  const table =
    depth > 3.75 ? { u: Math.min(2.2, w * 0.5 - 1.2), v: -depth * 0.48 } : null
  Object.assign(floor, {
    id,
    opening,
    kind: exhibition?.kind ?? 'mixed',
    side: exhibition?.side ?? 1,
    table,
  })
  galleries.push(floor)
  box(g, planks, 0, 0.414, -depth + 0.28, rear, 0.58, 0.57)
  if (!exhibition) shelf(g, 0, -depth + 0.32, rear, 0.69, 3, id % 8, false)
  for (let i = -1; i <= 1; i++)
    lamp(g, i * Math.min(w * 0.32, 2.3), -depth * 0.45)
  if (table) {
    for (let s of [-1, 1]) {
      const u = s * table.u,
        v = table.v
      obstacle(u, v, 1.62, 0.88, 0.86)
      displayTable(g, u, v, id + s, exhibition)
      box(g, planks, u, 0.824, v, 1.62, 0.103, 0.88)
      for (let k of [-1, 1])
        box(g, oldBeam, u + k * 0.69, 0.47, v, 0.127, 0.66, 0.59)
      if (exhibition) continue
      for (let j = -1; j <= 1; j++)
        pottery(
          g,
          u + 0.46 * j,
          j === 0 ? 0.884 : 0.877,
          v,
          j === 0 ? (s > 0 ? 'jar' : 'plate') : 'bowl',
          j === 0 ? 0.405 : 0.118,
          (id % 8) + j + 1,
        )
    }
  }
  // Deep lintels, corbels, a weathered vertical sign and a brass track.
  box(g, oldBeam, 0, 2.818, 0.077, w + 0.065, 0.27, 0.31)
  for (let s of [-1, 1]) {
    box(g, rail, s * (opening / 2 + 0.05), 2.693, 0.402, 0.109, 0.1, 0.928)
    box(
      g,
      rail,
      s * (opening / 2 + 0.05),
      2.507,
      0.349,
      0.094,
      0.073,
      0.705,
    ).rotation.x = -0.51
  }
  if (!frontage(id)) {
    const plate = group(g, -opening / 2 - 0.27, 1.767, 0.216)
    plate.scale.set(white ? 0.74 : 0.82, white ? 1.09 : 0.933, 1)
    box(plate, oldBeam, 0, 0, 0, 0.557, 1.562, 0.16)
    sign(
      plate,
      ['染付の器', '鍋島焼', '絵付工房', '伊万里焼'][style],
      0,
      0,
      0.083,
      0.46,
      1.46,
      white ? '#171716' : '#35241a',
      white ? '#efead7' : '#e5c88c',
    )
    for (let k of [-1, 1])
      cyl(plate, 0xa48760, 0, k * 0.736, 0.097, 0.018, 0.03).rotation.x = pi / 2
  }
  if (slopeUpper(g, id, w, h)) return
  if (h > 4.08) {
    const y = (h + 3.05) * 0.5
    box(g, cedar ? boards : plaster, 0, y, 0.036, w, h - 3, 0.12)
    const n = Math.max(2, Math.round(w / (cedar ? 2.4 : white ? 3.41 : 3.05)))
    for (let j = 0; j < n; j++) {
      const xx = w * ((j + 0.5) / n - 0.5),
        ww = Math.min(2.62, (w / n) * 0.83)
      if (white) {
        windowFrame(g, plaster, xx, y, 0.108, 0.986, 1.159, 0.114, 0.1325, 0.25)
        surface(g, darkGlass, xx, y, 0.239, 0.986, 1.159)
        for (let k = -2; k <= 2; k++)
          box(g, 0x383831, xx + k * 0.181, y, 0.282, 0.047, 1.21, 0.071)
        box(g, 0x434343, xx, y + 0.682, 0.25, 1.425, 0.123, 0.423).rotation.x =
          0.22
      } else if (cedar) {
        surface(g, darkGlass, xx, y + 0.12, 0.134, ww, 1.18)
        for (let k of [-1, 0, 1])
          box(g, beam, xx + ww * 0.5 * k, y + 0.12, 0.171, 0.066, 1.19, 0.067)
        const cnt = Math.ceil(ww / 0.14)
        for (let k = 0; k <= cnt; k++)
          box(
            g,
            planks,
            xx + ww * (k / cnt - 0.5),
            3.587,
            0.234,
            0.122,
            0.789,
            0.07,
          )
        for (let dy of [-0.427, 0.427])
          box(g, oldBeam, xx, 3.587 + dy, 0.186, ww + 0.182, 0.08, 0.25)
      } else {
        if (!modern || j % 3 === 1) {
          surface(g, darkGlass, xx, y, 0.13, ww, 1.22)
          for (let k = -2; k <= 2; k++)
            box(g, beam, xx + ww * 0.25 * k, y, 0.2, 0.053, 1.29, 0.061)
          for (let dy of [-0.64, 0.64])
            box(g, oldBeam, xx, y + dy, 0.2, ww + 0.17, 0.096, 0.237)
        }
        box(
          g,
          oldBeam,
          xx - (w * 0.5) / n + 0.072,
          y,
          0.151,
          0.139,
          h - 3.14,
          0.186,
        )
      }
    }
    if (modern)
      for (let dy of [3.56, 4.89]) box(g, oldBeam, 0, dy, 0.14, w, 0.14, 0.18)
  }
}
