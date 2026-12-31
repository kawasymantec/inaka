import { counters } from './fair/program.js'
import { cargoProp } from './streetCargo.js'
import { gradeMemorial, buildMemorial, isMemorialTree } from './memorial.js'
import { gradeKiyomasa, buildKiyomasa, isKiyomasaTree } from './kiyomasa.js'
import { plantRoom, reserveGround } from './planting.js'
import { homeId, prepareHome, buildHome } from './haruHome/index.js'
import { prepareGardens } from './gardening/plots.js'
import { gradePracticePlots } from './farming/plots.js'
import { buildPropertyEdges } from './propertyEdges.js'
import { gradeFarmyards, buildFarmyards, farmLots } from './farmyards.js'
import { gradeShrine, createShrine, isShrineTree } from './shrine.js'
import {
  registerGardenTree,
  shadeGardenTree,
  bindTreeDepth,
} from './nearTrees.js'
import {
  frontage,
  slopeDetails,
  slopeEnd,
  approachWalls,
} from './kilnStreet.js'
// World-space coordinates are metres east and south from the OSM extract origin.
import {
  T,
  scene,
  camera,
  sun,
  panorama,
  pi,
  rand,
  pick,
  mesh,
  group,
  place,
  ball,
  box,
  cyl,
  line,
  sign,
  shadow,
  bake,
  mergedMat,
  photo,
  cladding,
  ground,
  texture,
  checkpoint,
} from './engine.js'
export const bells = [],
  lights = [],
  smoke = [],
  breakables = []
const dark = 0x3a281e,
  blue = 0x163568,
  white = 0xfffae7
import { osm, nearest, mainRoad } from './terrain.js'
import rawLayout from './data/layout.json'
export const roads = osm.roads,
  cross = []
import {
  buildingType,
  woodwork,
  roofscape,
  storehouseSide,
  chimney,
  wallBetween,
  kilnGarden,
} from './architecture.js'
import { gallery } from './gallery.js'
import { glaze } from './reflections.js'
import { block, collides, roadMargin, overhang } from './collision.js'
export { collides, blocks, houses } from './collision.js'
import { landscape, waterLayer, finishLandscapeShade } from './landscape.js'
export { waterLayer }
import { bellRow } from './furin.js'
import { stall, vending } from './market.js'
import { bridges } from './bridges.js'
import {
  fitDwellings,
  gradeDwellings,
  isPottery,
  treeSite,
} from './residentialLots.js'
const layout = fitDwellings(rawLayout)
await checkpoint(0.08, '山と川の地形を読み込み中')
let residentialMask = gradeDwellings(layout)
prepareHome()
gradeFarmyards(residentialMask)
gradePracticePlots()
prepareGardens()
gradeShrine()
gradeMemorial(residentialMask)
gradeKiyomasa(residentialMask)
import { gradeRavine } from './ravine.js'
gradeRavine()
reserveGround(47.5, 187, 0, 6.6, 6.1)
// Match the mill's flagstone walk and the paved festival square.
reserveGround(
  47.553,
  191.3205,
  Math.atan2(0.106, 3.679),
  1.59,
  Math.hypot(0.106, 3.679),
  'stone',
)
reserveGround(52, -8.5, 0, 38, 23, 'stone')
bridges()
const treeM = ['maple', 'sugi'].map((k, i) => {
  let mat = photo(k, 1, 1, i ? 0xcddaca : 0xd4d5bb)
  mat.side = T.DoubleSide
  mat.alphaTest = 0.47
  shadeGardenTree(mat)
  return mat
})
let plane = new T.PlaneGeometry()
const groves = new Map()
for (const tree of layout.trees) {
  const [x, z, h] = treeSite(tree)
  if (
    isParkTree(x, z) ||
    isShrineTree(x, z) ||
    isMemorialTree(x, z) ||
    isKiyomasaTree(x, z) ||
    plantRoom(x, z) < 0.54
  ) {
    // Preserve the two orientation draws, and hence the rest of the town.
    rand()
    rand()
    continue
  }
  if (roadMargin(x, z) < -0.8)
    block(
      x,
      z,
      Math.min(0.55, h * 0.031),
      Math.min(0.55, h * 0.031),
      false,
      0,
      1.9,
    )
  let key = Math.floor(x / 92) * 10000 + Math.floor(z / 92)
  if (!groves.has(key)) groves.set(key, [])
  groves.get(key).push([x, z, h])
}
import { woodland } from './forest.js'
import { reserveEntrances } from './propertyPlots.js'
reserveEntrances(layout, farmLots)
for (const trees of groves.values()) woodland(trees)
import { fallsTrees } from './fallsProfile.js'
let streamSeed = 538
woodland(
  fallsTrees,
  () =>
    (streamSeed = (Math.imul(streamSeed, 1664525) + 1013904223) >>> 0) /
    4294967296,
)
for (const [x, z, h] of fallsTrees)
  block(x, z, 0.012 * h, 0.012 * h, false, 0, 2.67)
const wood = woodwork(1.26, 2.46)
function lampPaper(light) {
  const map = texture(128, 192, (a, w, h) => {
    a.fillStyle = light ? '#ffedd0' : '#f15429'
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < h; i += 9) {
      a.fillStyle = light ? '#b77f5694' : '#74291995'
      a.fillRect(0, i, w, 1.82)
      a.fillStyle = '#ffffff45'
      a.fillRect(0, i + 1.82, w, 1)
    }
    a.fillStyle = '#532c1d'
    a.fillRect(0, 0, w, 23)
    a.fillRect(0, h - 23, w, 23)
  })
  const m = new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: light ? 0xffcf95 : 0xffce92,
  })
  lights.push(m)
  return m
}
const lamp = lampPaper(false),
  ivory = lampPaper(true)
export function chimes(p, n, w, y, z, reserve = -1) {
  let beam = group(p, 0, y, z)
  box(beam, dark, 0, 0, 0, w, 0.075, 0.075)
  let start = group(beam),
    positions = []
  for (let i = 0; i < n; i++) {
    let x = ((i - (n - 1) / 2) * w) / n,
      b = -0.22 - rand() * 0.18
    positions.push([x, b, Math.floor(rand() * 8), rand()])
  }
  // Leave the last family chime its own hook. Consume the same random
  // draws so that everything generated after this gate stays in place.
  if (reserve >= 0) positions.splice(reserve, 1)
  bellRow(start, positions)
  bells.push(start)
}
let count = 0
const shrub = [0, 1, 2].map((i) => {
  let mat = photo('flower' + i, 1, 1, 0xd6d3d6)
  mat.alphaTest = 0.43
  mat.side = T.DoubleSide
  return mat
})
function garden(p, x, z, w, i) {
  const root = p.localToWorld(new T.Vector3(x, 0, z))
  const scale = p.getWorldScale(new T.Vector3())
  w = Math.min(
    w,
    ((plantRoom(root.x, root.z) - 0.035) * 2) / Math.max(scale.x, scale.z),
  )
  if (w < 0.11) return
  let h = w * (i === 2 ? 0.59 : 0.69)
  for (let j = 0; j < 2; j++) {
    let o = mesh(p, plane, shrub[i], x, h * 0.44, z, w, h, 1)
    if (p.parent !== scene) o.userData.soilY = root.y
    o.rotation.y = (j - 0.5) * 1.48
  }
  shadow(p, w * 1.45, w, x, z)
}
const walls = [0, 1, 2, 3].map((i) => glaze(photo('home' + i), 'side', i))
const baseStone = cladding('m0', 1.75, 1.86, 0x868379)
function registerEaves(g, w, d, h, shop, dist) {
  const { x, y, z } = g.position,
    r = g.rotation.y
  overhang(x, z, w + 1.65, d + 1.65, r, y + h - 0.37, y + h + 2.99)
  if (shop || dist < 24) {
    const offset = d * 0.5 + (shop ? 0.71 : 0.477)
    overhang(
      x + Math.sin(r) * offset,
      z + Math.cos(r) * offset,
      w + 0.67,
      shop ? 1.75 : 1.33,
      r,
      y + (shop ? 2.66 : 2.398),
      y + (shop ? 3.39 : 2.98),
    )
  }
}
function house([id, x, z, r, w, d, dist, wing]) {
  let g = place(x, z, r),
    f = d / 2,
    h = pick([3.55, 4.7, 5.6, 5.95]),
    idx = count++ % 4
  let sx = x + Math.sin(r) * f,
    sz = z + Math.cos(r) * f
  let floor = ground(sx, sz)
  g.position.y = floor - 0.05
  const shop = isPottery(id, sx, sz, w, z)
  let small = w < 6 || d < 5
  const type = buildingType(id, shop, dist)
  if (small) h = 3.22
  if (type === 'storehouse') h = small ? 3.38 : 5.32
  if (type === 'gallery') h = 5.48
  if (id === 1219538113) h = 4.91
  if (frontage(id)) h = frontage(id).h
  if (!shop) {
    block(x, z, w, d, true, r)
    box(g, wood, 0, h / 2 - 0.56, 0, w, h + 1.1, d)
  }
  box(g, baseStone, 0, -4.94, 0, w + 0.16, 10.077, d + 0.19)
  box(g, 0x908475, 0, 0.097, 0, w + 0.18, 0.107, d + 0.217)
  roofscape(g, w, d, h, id, type, dist, z)
  registerEaves(g, w, d, h, shop, dist)
  contactLine(g, w, d, shop, dist)
  if (!shop) {
    rand() // preserve the sequence for gardens, awnings and flags
    residence(g, { id, w, h, r, f, sx, sz, floor, type, dist })
    if (wing) riversideWing(g, w, d, wing)
  } else {
    gallery(g, { id, w, d, r, h, style: idx, type, frontX: sx, frontZ: sz })
    if (
      !frontage(id) &&
      (type === 'timber' || type === 'gallery') &&
      count % 3 !== 0
    ) {
      let a = group(g, -w * 0.33, 2.3, f + 1.02, pi / 2)
      a.scale.setScalar(0.74)
      box(a, dark, 0, 0, 0, 0.68, 2.05, 0.098)
      for (let j of [-1, 1])
        sign(
          group(a, 0, 0, 0, j < 0 ? pi : 0),
          ['鍋島焼', '秘窯の里', '伊万里焼', '陶芸工房'][idx],
          0,
          0,
          0.052,
          0.61,
          1.98,
          '#efe3c1',
          '#31231b',
        )
    }
    if (!frontage(id) && type === 'timber' && id % 3 === 0) {
      let l = group(g, w * 0.34, 2.473, f + 0.84)
      l.scale.setScalar(0.75)
      cyl(l, dark, 0, 0, 0, 0.15, 0.86)
      ball(l, lamp, 0, 0, 0, 0.295, 0.389, 0.295, true)
      for (let j = -3; j <= 3; j++)
        cyl(
          l,
          0x942f19,
          0,
          j * 0.085,
          0,
          0.29 * Math.sqrt(1 - (j * 0.22) ** 2),
          0.009,
        )
    }
    // Keep a clear path all the way from the street to the rear display.
    if (count % 2) for (let j = 0; j < 5; j++) rand()
    if (!slopeDetails(g, w, d, id, garden)) frontGarden(g, w, f, id, garden)
  }
  // A downspout, raised concrete footing, compressor grille and drain hose.
  // The OSM footprint sets the width, depth and orientation of each wall.
  for (let face of [-1, 1, 2]) {
    let side = face !== 2,
      length = side ? d : w
    if (type === 'storehouse') {
      storehouseSide(
        g,
        length,
        h,
        side ? face * (w / 2 + 0.057) : 0,
        side ? 0 : -f - 0.064,
        (face * pi) / 2,
        !side && id === 1219538114,
      )
      continue
    }
    let wall = group(
      g,
      side ? face * (w / 2 + 0.023) : 0,
      0,
      side ? 0 : -f - 0.033,
      (face * pi) / 2,
    )
    if (slopeEnd(wall, id, face, length, h)) continue
    if (domesticSide(wall, length, h, id, type, face, shop, dist)) continue
    let n = Math.max(1, Math.round(length / 6.8))
    for (let i = 0; i < n; i++) {
      let style = shop ? ((i + idx) % 2) * 2 : (i + idx + face + 4) % 4
      mesh(
        wall,
        plane,
        walls[style],
        length * ((i + 0.5) / n - 0.5),
        h * 0.5 + 0.03,
        0.012,
        length / n,
        h - 0.11,
        1,
      )
    }
    box(wall, 0x534236, 0, h - 0.13, 0.06, length, 0.143, 0.122)
    for (let s of [-1, 1])
      box(
        wall,
        0x4b3c32,
        s * (length / 2 - 0.065),
        h * 0.45,
        0.074,
        0.105,
        h * 1.1,
        0.12,
      )
  }
  if (shop || (dist < 21 && z > -300)) {
    for (let k of [-1, 1]) {
      const bottom = Math.min(0.1, levelAt(g, k * w * 0.49, f + 0.172)) - 0.126
      const length = h - 0.232 - bottom
      cyl(
        g,
        0x655544,
        k * w * 0.49,
        bottom + length * 0.5,
        f + 0.173,
        0.049,
        length,
        0.049,
        8,
      )
      for (let y of [h - 0.626, 1.893, 0.51])
        cyl(g, 0x82776f, k * w * 0.49, y, f + 0.173, 0.055, 0.062, 0.055, 8)
      line(
        g,
        0x625447,
        [k * w * 0.49, h - 0.43, f + 0.145],
        [k * w * 0.49, h - 0.15, f + 0.5],
        0.061,
      )
    }
  }
  if (
    shop ? !frontage(id) && id % 5 === 4 : dist < 21 && z > -300 && id % 3 !== 0
  ) {
    block(
      x - Math.cos(r) * w * 0.41 + Math.sin(r) * (f + 0.34),
      z + Math.sin(r) * w * 0.41 + Math.cos(r) * (f + 0.34),
      0.95,
      0.48,
      false,
      r,
      0.75,
    )
    const y = levelAt(g, -w * 0.41, f + 0.34)
    let a = group(g, -w * 0.41, y + 0.449, f + 0.34)
    for (let k of [-1, 1])
      box(a, 0x827970, k * 0.322, -0.466, 0, 0.134, 0.254, 0.444)
    box(a, 0xbeb9a7, 0, 0, 0, 0.95, 0.68, 0.44)
    cyl(a, 0x54585a, 0.094, 0, 0.232, 0.27, 0.039, 0.27, 18).rotation.x = pi / 2
    for (let j = -6; j <= 6; j++)
      box(a, 0xadaba2, 0.094, j * 0.04, 0.263, 0.56, 0.014, 0.018)
    line(
      g,
      0xa79a86,
      [-w * 0.41, 0.51, f + 0.09],
      [-w * 0.41, 1.78, f + 0.09],
      0.036,
    )
  }
  bake(g)
  if (shop) {
    const n = type === 'gallery' ? 13 : type === 'storehouse' ? 6 : 9
    const side = w > 10.4 && (type === 'cedar' || type === 'gallery')
    const row = side ? group(g, w * 0.281, 0, 0) : g
    if (frontage(id)) {
      const count =
        { arches: 4, showroom: 5, cloth: 3, cedar: 4 }[frontage(id).front] || 0
      if (count)
        chimes(group(g, w * 0.26, 0, 0), count, count * 0.461, 2.888, f + 1.036)
      for (let j = count; j < n; j++) {
        rand()
        rand()
        rand()
      }
    } else
      chimes(
        row,
        n,
        Math.min(w * (side ? 0.393 : 0.74), n * 0.533),
        side ? 2.874 : 2.945,
        f + 1.21,
      )
  }
  g.userData.tile = [x, z, 160]
}
import {
  residence,
  riversideWing,
  domesticSide,
  levelAt,
  frontGarden,
} from './houses.js'
import { finishRoofscape, contactLine } from './architecture.js'
await checkpoint(0.19, '窯元通りの建物を組み立て中')
let batchStart = performance.now()
for (const [i, item] of layout.houses.entries()) {
  if (item[0] !== homeId) house(item)
  else {
    // The home replaces a house without changing the order of shop
    // finishes, the sampled roof height or the decoration draws downstream.
    count++
    rand()
    rand()
  }
  if ((i & 7) === 7 && performance.now() - batchStart > 68) {
    await checkpoint(0.19 + (0.29 * (i + 1)) / layout.houses.length)
    batchStart = performance.now()
  }
}
finishRoofscape()
buildFarmyards()
await checkpoint(0.49, '石畳と川辺を整備中')
landscape(residentialMask)
residentialMask = null
// Anchors along the approach, kiln slope, and the corner of the gallery.
// Only the Seizan kiln vicinity is tagged as such in the extract.
chimney(88.11, 205.2, 2.84, 11.25, '青山窯')
chimney(112.18, 95.64, -2.48, 12.14, '伊万里焼')
smoke.push(chimney(95, 105, 2.59, 13.64, ''))
chimney(89, 159, 2.77, 14.6, '')
smoke.push(chimney(61, 284.7, 2.41, 12.83, ''))
approachWalls()

wallBetween(87.7, 206.21, 83.3, 204.96, 1.05, 'fired')

wallBetween(99.85, 95.04, 102.35, 98.16, 1.02, 'fired')
wallBetween(98.64, 93.53, 99.85, 95.04, 0.88, 'white')
wallBetween(81.47, 65.96, 83.85, 71.12, 0.52, 'planter')
wallBetween(90.79, 64.83, 93.54, 69.78, 0.453, 'planter')
wallBetween(95.27, 72.4, 99.26, 78.39, 1.18, 'white')
kilnGarden()
// Fill the wooded ridge above the eastern kilns, keeping the residential lots clear.
for (let k = 0; k < 240; k++) {
  const x = 141 + (k % 15) * 6.3 + Math.sin(k) * 3.8,
    z = 221 + Math.floor(k / 15) * 5.4 + Math.cos(k) * 3.7
  if (
    collides(x, z, 1.5, true) ||
    nearest(x, z, mainRoad) < 15 ||
    plantRoom(x, z) < 3.45
  )
    continue
  let g = place(x, z),
    h = 10 + Math.cos(k * 3.63) * 3.7,
    width = Math.min(h * 1.2, (plantRoom(x, z) - 0.34) * 2)
  const cedar = k % 3 === 0
  // The ridge cards sit deeper in the slope than the roadside trees.
  registerGardenTree(x, z, h * 0.88, 0.53 + 0.19 * Math.sin(k), cedar ? 7 : 6)
  for (let r of [0, pi / 2])
    mesh(
      g,
      plane,
      treeM[cedar ? 1 : 0],
      0,
      h * 0.35,
      0,
      width,
      h,
      1,
    ).rotation.y = r + 0.53
}
// Verge planting, household details and drainage along the pottery district.
for (let [x, z, r] of [
  [90.5, 63, 1.84],
  [81.7, 65, -1.03],
  [99.5, 76, -0.9],
  [74, 38, -1],
  [96, 92, 1.4],
  [89.42, 59.31, 1.75],
]) {
  let g = place(x, z, r)
  for (let i = -1; i <= 1; i++) {
    let h = 1.14 + rand() * 0.61
    garden(g, i, 0, h, i === 0 ? 0 : 2)
  }
}
// The fabric, unlike its post, can give way to a pedestrian. Keep the
// third-person camera on the near side, including in close conversations.
function bannerCloth(g, y, w, h) {
  const { x, y: level, z } = g.position,
    r = g.rotation.y
  overhang(
    x + 0.41 * Math.cos(r),
    z - 0.41 * Math.sin(r),
    w,
    0.05,
    r,
    level + y - h / 2,
    level + y + h / 2,
  )
}
for (let [x, z, r] of [
  [79.8, 65.7, 3.47],
  [95.2, 72, 3.84],
]) {
  let g = place(x, z, r)
  block(x, z, 0.084, 0.084, false, 0, 3.48)
  bannerCloth(g, 2.19, 0.75, 2.32)
  cyl(g, dark, 0, 1.74, 0, 0.023, 3.48)
  box(g, dark, 0.4, 3.36, 0, 0.87, 0.035, 0.04)
  sign(
    g,
    '風鈴まつり',
    0.41,
    2.19,
    0,
    0.75,
    2.32,
    x < 85 ? '#9a3624' : '#173260',
  )
  bake(g)
}
const roadside = (x, z, r, s, d) => [
  x + s * d * Math.cos(r),
  z - s * d * Math.sin(r),
]
import { riceFields } from './plants.js'
await checkpoint(0.69, '田んぼと草木を配置中')
riceFields()
import { streetDetails, roadsideSafety, powerLine } from './streets.js'
import { streetInstances } from './streetInstances.js'
const roadFurniture = streetInstances(scene)
streetDetails()
roadsideSafety(roadFurniture)
import { shoreline } from './landscape.js'
import { castsOnBank } from './summerLight.js'
import { solar } from './vista.js'
import { verges } from './verges.js'
let bankCasters
const nearbyBanks = []
{
  const finishBanks = shoreline()
  const clumps = []
  verges(treeM, shrub)
  // Larger clumps of grass beyond the stone course.
  for (let [, points, w] of osm.water) {
    if (w < 3) continue
    for (let i = 1; i < points.length; i++) {
      let [x, z] = points[i - 1],
        [X, Z] = points[i],
        a = Math.atan2(X - x, Z - z)
      for (let j = 0; j < Math.hypot(X - x, Z - z); j += 3.7) {
        let [u, v] = roadside(
          x + j * Math.sin(a),
          z + j * Math.cos(a),
          a,
          rand() < 0.5 ? -1 : 1,
          w * 0.56,
        )
        if (
          u < -790 ||
          u > 590 ||
          v < -1390 ||
          v > 590 ||
          nearest(u, v, mainRoad) < 5 ||
          collides(u, v, 0.12, true)
        )
          continue
        // Two sizing samples keep the rest of the village's seeded layout.
        clumps.push([u, v, a, 0.72 + rand() * 1.42, 0.72 + rand() * 1.42])
      }
    }
  }
  bankCasters = finishBanks(clumps)
}
const addPole = powerLine(roadFurniture)
for (let j = 1; j < mainRoad.length; j++) {
  let [x, z] = mainRoad[j - 1],
    [X, Z] = mainRoad[j],
    r = Math.atan2(X - x, Z - z),
    len = Math.hypot(X - x, Z - z)
  if (len > 150) continue
  for (let l = 0; l < len; l += 1.8) {
    let u = x + Math.sin(r) * l,
      v = z + Math.cos(r) * l
    if (v < -1380 || v > 588 || (v > 13 && v < 33)) continue
    for (let s of [-1, 1]) {
      let [a, b] = roadside(u, v, r, s, 4.52 + rand() * 0.6)
      if (rand() < (v > 30 ? 0.52 : 0.9)) {
        let g = place(a, b, r)
        g.userData.tile = [a, b, 68]
        for (let k = 0; k < 4; k++) {
          const w = 0.115 + rand() * (v > 30 ? 0.237 : 0.462)
          const dx = s * (rand() * 0.85 - 0.094),
            dz = k * 0.373
          const rot = rand() * pi
          const X = a + Math.cos(r) * dx + Math.sin(r) * dz,
            Z = b - Math.sin(r) * dx + Math.cos(r) * dz
          if (
            roadMargin(X, Z) > -0.52 ||
            // Shop windows can stand proud of the wall by 24 cm.
            plantRoom(X, Z) < w * 0.53 + 0.27 ||
            Math.sin(x + 0.78 * Z + 3.13 * k) < -0.24
          )
            continue
          const h = w * 0.634,
            root = ground(X, Z) - g.position.y
          for (let j of [0, 1])
            mesh(
              g,
              plane,
              shrub[2],
              dx,
              root + h * 0.357,
              dz,
              w,
              h,
              1,
            ).rotation.y = rot + j * pi * 0.5
        }
      }
      if (
        v > 30 &&
        v < 315 &&
        (v < 122 || v > 244) &&
        l === 0 &&
        j % 2 === 0 &&
        j !== 56 &&
        roadMargin(a, b) < -0.16 &&
        plantRoom(a, b) > 0.2
      ) {
        let g = place(a, b, r + pi - s * 0.38)
        g.userData.tile = [a, b, 90]
        block(a, b, 0.08, 0.08, false, 0, 3.7)
        bannerCloth(g, 2.33, 0.78, 2.45)
        cyl(g, 0x4e4235, 0, 1.85, 0, 0.031, 3.7)
        box(g, dark, 0.41, 3.56, 0, 0.91, 0.034, 0.05)
        sign(
          g,
          '風鈴まつり',
          0.41,
          2.33,
          0,
          0.78,
          2.45,
          s === 1 ? '#a93521' : '#163669',
        )
        // The west planter below the Seizan chimney sits behind its wall.
        if (z !== 210 || s !== -1) garden(g, -0.2, 0, 1.49, s > 0 ? 0 : 1)
        bake(g)
      }
      if (s === -1 && (v < 120 || v > 248)) addPole(a, b, r)
    }
  }
}
const showRoadFurniture = roadFurniture.finish()
import { landmarks, isParkTree } from './park.js'
await checkpoint(0.8, '藩窯公園とまつり広場を準備中')
export const wheel = landmarks(chimes, treeM, shrub)
createShrine()
buildMemorial()
buildKiyomasa()
export const festival = place(52, -13)
for (let s of [-1, 1]) {
  block(52 + 4 * s, -13, 0.34, 0.34, false, 0, 4.52)
  box(festival, 0xa23519, 4 * s, 2.26, 0, 0.34, 4.52, 0.34)
  for (let i = 0; i < 4; i++)
    ball(
      festival,
      i % 2 ? lamp : ivory,
      s * (1 + i * 0.81),
      3.59,
      0,
      0.262,
      0.348,
      0.262,
      true,
    )
}
box(festival, dark, 0, 4.34, 0, 10, 0.29, 0.35)
box(festival, 0xad3723, 0, 3.17, 0, 8, 0.18, 0.22)
sign(
  festival,
  '大川内山　風鈴まつり',
  0,
  4.39,
  0.21,
  4.6,
  0.91,
  '#193d55',
  '#fff4d4',
  false,
)
bake(festival)
chimes(festival, 14, 7.7, 3.17, 0, 7)
for (let [x, z] of [
  [89, 79],
  [99.6, 79],
  [123, 123],
  [115.88, 118.47],
  [72, 48],
  [75, -49],
  [82, 203],
  [74, 247],
  [47, 294.3],
  [-219, -570],
  [-334, -862],
  [121, 72],
]) {
  for (let i = 0; i < 4; i++) {
    let can = i > 1,
      g = place(x + (i % 2) * 0.58, z + (can ? 0.52 : 0), rand() * 0.23)
    cargoProp(g, i)
    bake(g)
    const solid = block(
      g.position.x,
      g.position.z,
      can ? 0.24 : 0.55,
      can ? 0.24 : 0.55,
      false,
      g.rotation.y,
      can ? 0.37 : 0.59,
    )
    solid.breakable = g
    breakables.push({ g, x: g.position.x, z: g.position.z, can })
  }
}
// Festival booths and the riverside rest area.
export const vendors = []
for (let [x, z, r] of [
  [88, 57.53, -1.3],
  [68.5, 10.5, 0.354],
  [-211, -554, -1.5],
  [107.71, 157.83, 1.19],
]) {
  let g = place(x, z, r)
  box(g, 0x882021, 0, 1, 0, 1.17, 2, 0.83)
  box(g, 0x48433e, 0, 0.076, 0, 1.22, 0.15, 1)
  vending(g)
  shadow(g, 2, 2)
  block(x, z, 1.22, 1, false, r, 2)
  bake(g)
  vendors.push(g.position)
}
for (const { origin: x, yaw, kind } of counters) {
  const g = place(x, -14, yaw)
  stall(g, kind, lamp)
  block(x, -14, 4.16, 2.73, true, yaw, 3)
  bake(g)
  if (kind === 1) {
    chimes(g, 11, 3.46, 2.32, 1.19)
    chimes(g, 9, 3.21, 2.01, 0.55)
  } else if (kind === 4) {
    // This booth used to duplicate the 20 bells, three draws per bell.
    for (let i = 0; i < 60; i++) rand()
  }
  g.userData.tile = [x, -14, 98]
}
const cable = group(scene)
for (let j = 0; j < 2; j++)
  for (let i = 0; i <= 24; i++) {
    let x = i * 1.34 + 36,
      z = -9.86 - j * 7.38,
      y = ground(50, z) + (j ? 4.19 : 5.38) + 0.006 * (x - 50) ** 2
    if (i > 0)
      line(
        cable,
        dark,
        [
          x - 1.34,
          ground(50, z) + (j ? 4.19 : 5.38) + 0.006 * (x - 51.34) ** 2,
          z,
        ],
        [x, y, z],
        0.019,
      )
    if (i % 24 === 0) cyl(cable, dark, x, y - 4, z, 0.08, 8)
    cyl(cable, 0x272625, x, y - 0.23, z, 0.093, 0.47)
    ball(cable, i % 2 ? lamp : ivory, x, y - 0.25, z, 0.186, 0.221, 0.186, true)
  }
bake(cable)
export const depot = place(70, 8, pi * 0.5)
box(depot, wood, 0, 0.62, 0, 1.54, 1.25, 1.1)
for (let y of [0.1, 1.16]) box(depot, 0x694322, 0, y, 0, 1.65, 0.123, 1.17)
sign(depot, '取扱注意', 0, 0.65, 0.56, 1.16, 0.44, '#d2bd8f', '#82261b', false)
block(70, 8, 1.54, 1.1, false, pi * 0.5, 1.25)
bake(depot)
buildPropertyEdges(layout, new Set([...farmLots, homeId]))
// Join static props by geometry and material. Dynamic items keep their own transforms.
export const glow = new T.MeshBasicMaterial({
  map: texture(64, 64, (a) => {
    let gradient = a.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,224,163,.97)')
    gradient.addColorStop(0.32, 'rgba(255,146,49,.35)')
    gradient.addColorStop(1, 'rgba(255,107,0,0)')
    a.fillStyle = gradient
    a.fillRect(0, 0, 64, 64)
  }),
  blending: T.AdditiveBlending,
  transparent: true,
  opacity: 0,
  depthWrite: false,
})
// All lanterns share the same additive halo. Expand a camera-facing quad
// around each world position, including in the window and river cameras.
glow.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <project_vertex>',
    `vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
     mvPosition.xy += transformed.xy;
     gl_Position = projectionMatrix * mvPosition;`,
  )
}
import { detailBatch, showDetails } from './detailBatches.js'
import { staticTiles } from './staticTiles.js'
import { bindFragile, detailRevision } from './shatter.js'
import { gardenPlots, focusGarden, plantFocus } from './gardenFlowers.js'
const details = []
function optimize() {
  const gardens = gardenPlots(shrub)
  const batch = new Map(),
    dynamic = new Set([wheel, ...bells, ...breakables.map((b) => b.g)]),
    lamps = []
  scene.updateMatrixWorld(true)
  function walk(o) {
    if (o.userData.grassRows || o.material?.userData?.garden !== undefined)
      gardens.capture(o)
    if (dynamic.has(o)) return
    // bake() preserves UVs until a builder has the chance to apply wood,
    // pottery or foliage. The plain vertex-colour batches never sample them.
    if (o.material === mergedMat) o.geometry.deleteAttribute('uv')
    if (o.isInstancedMesh) return
    if (o.material === lamp || o.material === ivory)
      lamps.push(o.getWorldPosition(new T.Vector3()))
    if (o.isMesh && !o.material.vertexColors) {
      const size = o.material.userData.fine ? 256 : 95
      let k =
        Math.floor(o.matrixWorld.elements[12] / size) +
        'x' +
        Math.floor(o.matrixWorld.elements[14] / size) +
        '-' +
        o.material.id +
        '/' +
        o.geometry.id
      if (!batch.has(k)) batch.set(k, [])
      batch.get(k).push(o)
    }
    for (let child of o.children) walk(child)
  }
  walk(scene)
  gardens.finish(details)
  for (let list of batch.values()) {
    if (list.length < 3 && !list[0].material.userData.fine) {
      bindFragile(list)
      continue
    }
    const first = list[0]
    const range = first.material.userData.fine
    let combined
    if (range) {
      const detail = detailBatch(list, range)
      details.push(detail)
      combined = detail.object
      bindFragile(list, combined, detail)
    } else {
      combined = new T.InstancedMesh(
        first.geometry,
        first.material,
        list.length,
      )
      combined.castShadow = first.castShadow
      combined.receiveShadow = first.receiveShadow
      list.forEach((o, i) => combined.setMatrixAt(i, o.matrixWorld))
      combined.computeBoundingSphere()
      bindFragile(list, combined)
    }
    for (const o of list) o.removeFromParent()
    // Close-up props already cull against their own eye and lens. A second
    // player-centred cutoff would hide the ends of long rows of roof tiles.
    if (!range) {
      const center = combined.boundingSphere.center
      combined.userData.tile = [
        center.x,
        center.z,
        first.material.isMeshPhongMaterial ||
        first.material.isMeshStandardMaterial
          ? combined.boundingSphere.radius + 35
          : treeM.includes(first.material)
            ? 320
            : 165,
      ]
    }
    scene.add(combined)
  }
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1.346, 1.346),
    glow,
    lamps.length,
  )
  const matrix = new T.Matrix4()
  lamps.forEach((p, i) => halos.setMatrixAt(i, matrix.setPosition(p)))
  halos.name = 'Lantern halos'
  halos.computeBoundingSphere()
  scene.add(halos)
}
await checkpoint(0.91, '描画の準備中')
optimize()
scene.updateMatrixWorld(true)
function freeze(o) {
  if (o.isMesh) bindTreeDepth(o)
  if (o === panorama || o === wheel || o.isLight || o.isCamera) return
  if (o.isMesh || o.isGroup || o.isSprite || o.isLOD) {
    // World matrices are already complete. Keep visibility, shader wind and
    // distance levels live without recalculating fixed transforms per pass.
    o.matrixAutoUpdate = false
    o.matrixWorldAutoUpdate = false
  }
  for (const child of o.children) freeze(child)
}
for (const o of scene.children) freeze(o)
// Most of the source hierarchy is empty after instance packing. Remove
// only empty static groups and freeze world transforms on their children.
function trim(parent) {
  for (let i = parent.children.length - 1; i >= 0; i--) {
    const child = parent.children[i]
    if (!child.isGroup || bells.includes(child) || child === wheel) continue
    trim(child)
    if (!child.children.length) child.removeFromParent()
  }
}
trim(scene)
export const haruHome = buildHome()
// Compile the shared ground mask only once, after the park, shrine,
// hall and festival booths have registered their roofs.
finishLandscapeShade()
await checkpoint(1, '素材を読み込み中')
export const bellLocations = bells.map((b) =>
  b.getWorldPosition(new T.Vector3()),
)
const cells = staticTiles(scene)
const scenery = [...scene.children, ...waterLayer.children].filter(
  (o) => o.userData.tile,
)
const detailFrustum = new T.Frustum(),
  detailProjection = new T.Matrix4()
const detailPosition = new T.Vector3(1e5, 1e5, 1e5),
  detailView = new T.Quaternion()
let previousDetails = 0,
  angleOfView = 0,
  previousAspect = 0
let lastX = -10000,
  lastZ = -10000
export function cull(x, z) {
  plantFocus.value.set(x, z)
  // Close detail only appears in the main view, so we can remove unseen
  // dishes, roof caps and fittings from each draw, not just hide their tile.
  const eye = camera.position
  if (
    previousDetails !== detailRevision ||
    detailPosition.distanceToSquared(eye) > 0.0225 ||
    Math.abs(detailView.dot(camera.quaternion)) < 0.999918 ||
    angleOfView !== camera.fov ||
    previousAspect !== camera.aspect
  ) {
    previousDetails = detailRevision
    detailPosition.copy(eye)
    detailView.copy(camera.quaternion)
    if (angleOfView !== camera.fov) focusGarden(camera.fov)
    angleOfView = camera.fov
    previousAspect = camera.aspect
    detailFrustum.setFromProjectionMatrix(
      detailProjection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    )
    for (const detail of details) showDetails(detail, eye, detailFrustum)
  }
  if (Math.hypot(lastX - x, lastZ - z) >= 4) focusTiles(x, z)
  if (sun.shadow.needsUpdate) {
    for (const batch of nearbyBanks)
      batch.castShadow = castsOnBank(
        batch.boundingBox,
        solar.sunRay.value,
        detailFrustum,
      )
  }
}
function focusTiles(x, z) {
  lastX = x
  lastZ = z
  showRoadFurniture(x, z)
  for (const cell of cells) cell.focus(x, z)
  nearbyBanks.length = 0
  for (const batch of bankCasters) if (batch.visible) nearbyBanks.push(batch)
  for (let i = 0; i < bells.length; i++) {
    const at = bellLocations[i]
    bells[i].visible = (x - at.x) ** 2 + (z - at.z) ** 2 < 42 * 42
  }
  for (let o of scenery) {
    let [a, b, r] = o.userData.tile
    o.visible = (x - a) ** 2 + (z - b) ** 2 < r * r
  }
}
