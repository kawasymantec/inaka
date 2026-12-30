import {
  T,
  pi,
  mesh,
  box,
  cyl,
  ball,
  photo,
  cladding,
  ground,
} from './engine.js'
import { registerRoofShade } from './groundShade.js'
import { stock } from './stallGoods.js'
import { gameFabric } from './fair/stallsFabric.js'
import { windSign } from './fair/stallsLabels.js'
import { woodwork } from './architecture.js'
import { glass } from './reflections.js'

const wood = cladding('m2', 1.19, 2.25, 0xd8b696)
const counter = woodwork(1.01, 2.81, 0xffd4ab)
const bright = new T.MeshBasicMaterial({ color: 0xffe0a1 })
const metal = new T.MeshPhongMaterial({
  color: 0x858479,
  specular: 0xaeafa9,
  shininess: 34,
})
const backBoard = 0x37261e
const panel = new T.PlaneGeometry()
const cloths = [1, 2, 3].map((id) => {
  const h = [0.296, 0.157, 0.314][id - 1]
  const mat = photo('fete' + id, 1, h)
  mat.map.offset.y = 1 - h
  mat.side = T.DoubleSide
  return mat
})
const skirt = [1, 2, 3].map((id) =>
  photo('fete' + id, 1, [0.21, 0.103, 0.158][id - 1]),
)
// The shop cloth hangs from a rod. Use only the real bands of cloth from
// each fabric map, leaving the counter and the hanging goods fully modelled.
function folded(upper) {
  const geo = new T.PlaneGeometry(1, 1, 68, 4)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const d = 0.5 - y
    p.setY(i, y - d * (0.022 * Math.sin(22 * x) + 0.014 * Math.cos(39 * x)))
    p.setZ(
      i,
      0.012 +
        d * 0.009 +
        (0.017 + 0.009 * d) * Math.cos(x * 84 + i * 0.004) +
        0.009 * Math.sin(x * 108 + 2 * d) +
        (upper ? d * 0.017 : 0),
    )
  }
  geo.computeVertexNormals()
  return geo
}
const valance = folded(true),
  hem = folded(false)
function strip(g, x, y, z, w, h, c) {
  const o = mesh(g, panel, c, x, y, z, w, h, 1)
  o.castShadow = false
  return o
}
export function stall(g, kind, lamp) {
  const blue = 0x273968,
    vermillion = 0x9b3624
  // The counter stays level while the pavement falls away beneath each
  // booth. Fit the timber sills separately at the rear, sides and front.
  const c = Math.cos(g.rotation.y),
    s = Math.sin(g.rotation.y)
  function bearer(x, z, w, d) {
    const nx = Math.ceil(w / 0.38),
      nz = Math.ceil(d / 0.38)
    let foot = -0.06
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const u = x + (i / nx - 0.5) * w,
          v = z + (j / nz - 0.5) * d
        const y = ground(
          g.position.x + c * u + s * v,
          g.position.z - s * u + c * v,
        )
        foot = Math.min(foot, y - g.position.y - 0.038)
      }
    box(g, backBoard, x, (foot + 0.017) * 0.5, z, w, 0.017 - foot, d)
    box(g, 0x5e4330, x, 0.029, z, w + 0.006, 0.03, d + 0.006)
  }
  bearer(0, -1.21, 4.103, 0.151)
  bearer(0, 0.85, 4.017, 0.786)
  for (const side of [-1, 1]) {
    bearer(side * 1.97, -0.697, 0.116, 0.904)
    bearer(side * 1.97, 0.97, 0.123, 0.128)
  }
  box(g, wood, 0, 1.397, -1.21, 4.07, 2.901, 0.12)
  box(g, backBoard, 0, 2.696, -1.087, 4.08, 0.133, 0.174)
  for (let k = -3; k <= 3; k++)
    box(g, backBoard, k * 0.46, 2.726, -0.039, 0.056, 0.086, 2.657).rotation.x =
      0.08
  for (let u of [-1, 1]) {
    box(g, wood, u * 1.97, 1.35, -0.73, 0.085, 2.75, 0.94)
    box(g, backBoard, u * 1.96, 2.72, -0.042, 0.117, 0.166, 2.652).rotation.x =
      0.08
    box(g, backBoard, u * 1.96, 2.481, 0.724, 0.093, 0.104, 0.606).rotation.x =
      0.739
    box(g, wood, u * 1.97, 1.33, 0.97, 0.105, 2.82, 0.101)
    ball(g, lamp, u * 1.74, 2.025, 1.21, 0.138, 0.189, 0.138, true)
    cyl(g, backBoard, u * 1.74, 2.037, 1.21, 0.067, 0.45)
  }
  box(g, backBoard, 0, 0.38, 0.85, 4, 0.88, 0.78)
  box(g, counter, 0, 0.881, 0.88, 4.17, 0.134, 0.94)
  box(g, 0x724223, 0, 0.902, 1.351, 4.166, 0.071, 0.016)
  box(g, 0x3d2a19, 0, 0.848, 1.34, 4.172, 0.024, 0.041)
  if (kind >= 3) gameFabric(g, kind, valance, hem)
  else mesh(g, hem, skirt[kind], 0, 0.433, 1.268, 3.98, 0.809)
  const awning = box(
    g,
    [blue, blue, vermillion, 0x195675, 0x422142, 0x7e2018][kind],
    0,
    2.792,
    0,
    4.23,
    0.093,
    3.04,
  )
  awning.rotation.x = 0.08
  const top = g.position.y + awning.position.y + awning.scale.y / 2
  registerRoofShade(
    g.position.x,
    g.position.z,
    awning.scale.x,
    awning.scale.z,
    g.rotation.y,
    top - 0.26,
    top,
  )
  if (kind < 3) mesh(g, valance, cloths[kind], 0, 2.449, 1.38, 4.15, 0.557)
  if (kind === 1) windSign(g)
  box(g, backBoard, 0, 2.749, 1.39, 4.17, 0.047, 0.051)
  for (let j of [-1, 1]) {
    cyl(g, 0x2a2622, j, 2.485, 0.053, 0.015, 0.61)
    ball(g, bright, j, 2.152, 0.053, 0.09, 0.118, 0.09, true)
    box(g, counter, 0, 1.54 + j * 0.352, -0.96, 3.98, 0.08, 0.382)
    for (const side of [-1, 1]) {
      box(
        g,
        backBoard,
        side * 1.62,
        1.43 + j * 0.352,
        -0.975,
        0.056,
        0.064,
        0.395,
      ).rotation.x = -0.34
      box(
        g,
        backBoard,
        side * 1.62,
        1.487 + j * 0.352,
        -1.113,
        0.074,
        0.191,
        0.055,
      )
    }
  }
  stock(g, kind)
}
const products = photo('fete0')
export function vending(g) {
  strip(g, 0, 1.06, 0.42, 1.16, 1.87, products)
  const window = strip(g, 0, 1.384, 0.435, 1.063, 1.073, glass)
  window.renderOrder = 1
  for (let x of [-1, 1])
    box(g, 0xb1b0a6, x * 0.549, 1.389, 0.449, 0.032, 1.11, 0.06)
  for (let j = 0; j < 3; j++) {
    const y = 0.824 + j * 0.354
    box(g, metal, 0, y, 0.458, 1.089, 0.027, 0.047)
    for (let i = -4; i <= 4; i++)
      box(g, 0x302e32, i * 0.118, y + 0.022, 0.489, 0.067, 0.022, 0.016)
  }
  box(g, 0x292828, -0.145, 0.512, 0.432, 0.559, 0.208, 0.039)
  box(g, metal, -0.145, 0.482, 0.465, 0.541, 0.036, 0.066)
  box(g, 0x28292a, 0.413, 0.648, 0.447, 0.186, 0.162, 0.042)
  cyl(g, metal, 0.407, 0.688, 0.471, 0.042, 0.018).rotation.x = pi / 2
}
