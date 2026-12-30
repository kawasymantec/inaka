// Architectural families seen on the slope. The extract supplies footprints.
// Elevations, fittings and colour are reconstructed, not surveyed.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  T,
  pi,
  texture,
  mesh,
  box,
  cyl,
  group,
  cladding,
  photo,
  sign,
  place,
  ground,
  scene,
} from './engine.js'
import { darkGlass, glassFront, glass } from './reflections.js'
import { pottery } from './ceramics.js'
import { cedarPanels, roofCourses } from './buildingFinishes.js'
import { block } from './collision.js'
import { shopAt } from './terrain.js'
export { kilnGarden } from './kilnGarden.js'
const rafters = 0x3c2e27,
  slate = 0x44474c,
  drain = 0x443e39
// Cut the grain along the length of the beam. Neighbouring pieces sample a
// different patch of cedar so that shutters and shelf ends do not clone the
// same knot. The outline and density are stable under static instancing.
export function woodwork(width, height, color = 0xffffff) {
  const m = photo('m2', 1 / width, 1 / height, color)
  m.userData.cedar = true
  m.onBeforeCompile = cedarPanels
  return m
}
const cedar = woodwork(1.28, 2.67, 0xbda38a)
const kilnBrick = cladding('m3', 0.81, 0.69, 0xb88b69)
const porcelain = 0xf1eeda
export function buildingType(id, shop) {
  if (shop && id === 1219538062) return 'cedar'
  if (!shop)
    return [1219538114, 1219538111, 1219538085].includes(id)
      ? 'storehouse'
      : 'home'
  if (
    [
      1219538112, 1219537963, 1219538061, 1219538062, 1219537989, 1219538089,
      1219538050, 1219538034,
    ].includes(id)
  )
    return 'storehouse'
  if ([777419301, 1219538054, 1219537968, 1219537981, 1219538037].includes(id))
    return 'gallery'
  if ([1219538113, 1219538053, 1219538038, 1219538063].includes(id))
    return 'cedar'
  return ['cedar', 'gallery', 'storehouse', 'timber'][id % 4]
}
// Plastered walls pick up fine aggregate, a little darkening at the ground
// and subtle streaks under the eaves. This is shared by all white surfaces.
function plasterMaterial() {
  const map = texture(512, 512, (a, w, h) => {
    let state = 104731
    const rand = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    const pixels = a.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let k = (y * w + x) * 4
        const c = 229 + (rand() - 0.5) * 31 + (rand() - 0.5) * 7
        pixels.data[k] = c
        pixels.data[k + 1] = c - 0.9
        pixels.data[k + 2] = c - 5
        pixels.data[k + 3] = 255
      }
    a.putImageData(pixels, 0, 0)
    for (let i = 0; i < 335; i++) {
      const px = w * rand(),
        py = h * rand(),
        r = 4 + rand() * 42
      const dye = a.createRadialGradient(px, py, 0, px, py, r)
      dye.addColorStop(0, i % 4 ? '#72584606' : '#efe4b81c')
      dye.addColorStop(1, '#96774b00')
      a.fillStyle = dye
      a.fillRect(px - r, py - r, r * 2, r * 2)
    }
    for (let i = 0; i < 1450; i++) {
      a.fillStyle = 'rgba(99,87,77,' + rand() * 0.05 + ')'
      a.fillRect(rand() * 512, rand() * 512, 0.3 + rand() * 3, 5 + rand() * 175)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(0.64, 0.64)
  const m = cladding('m2', 1, 1)
  m.map = map
  const base = m.onBeforeCompile
  m.onBeforeCompile = (shader) => {
    base(shader)
    shader.vertexShader =
      'varying vec2 plasterUV;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nplasterUV=uv;',
      )
    shader.fragmentShader =
      'varying vec2 plasterUV;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     float topShade=.34*smoothstep(.79,1.,plasterUV.y);
     float edgeShade=.16*(1.-smoothstep(.0,.05,min(plasterUV.x,1.-plasterUV.x)));
     float footShade=.16*(1.-smoothstep(.0,.19,plasterUV.y));
     diffuseColor.rgb*=1.-topShade-edgeShade-footShade;
    `,
      )
  }
  return m
}
export const plaster = plasterMaterial()
// Gable UVs measure metres, unlike the unit UVs of a rectangular wall.
// Give the shaded pediment a uniform cast below its real barge boards.
const gableLime = cladding('m2', 1, 1, 0xd1cfc9)
gableLime.map = plaster.map
const tiles = new T.MeshStandardMaterial({
  map: photo('m1').map,
  color: 0xa2aaad,
  // A roof slope shares one normal across many weathered tiles. Keep its
  // broad reflection below the contrast of the individual courses.
  roughness: 0.64,
  side: T.DoubleSide,
})
// Profiled ceramic tile at the nose of each eave. This avoids a flat black
// slab silhouetted against the sky. Ridge caps are modelled separately.
const cap = new T.CylinderGeometry(0.055, 0.057, 0.243, 8)
cap.rotateX(pi / 2)
const round = new T.CylinderGeometry(0.059, 0.06, 0.019, 10)
round.rotateX(pi / 2)
const capTone = new T.MeshStandardMaterial({
  color: 0x44484a,
  roughness: 0.42,
})
capTone.userData.fine = 21
function tileEdge(g, u, y, z) {
  mesh(g, cap, capTone, u, y, z - 0.062)
  mesh(g, round, capTone, u, y, z + 0.057)
}
// Group individual roof slopes in small static clusters. Trimming roof
// pieces are instanced separately so their near-camera distance still works.
const roofs = []
export function clusterSurface(g, geo, mat) {
  const o = mesh(g, geo, mat, 0, 0, 0)
  roofs.push(o)
  return o
}
// A narrow contact band follows the real terrain triangles instead of
// floating as a horizontal shadow card on the hillside.
const wallShade = new T.MeshBasicMaterial({
  map: texture(24, 96, (a, w, h) => {
    const grad = a.createLinearGradient(0, h, 0, 0)
    grad.addColorStop(0, '#130f0bd0')
    grad.addColorStop(0.15, '#1b161062')
    grad.addColorStop(0.5, '#20180f26')
    grad.addColorStop(1, '#1d160f00')
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
  }),
  depthWrite: false,
  transparent: true,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -2,
})
const lots = []
export function contactLine(g, w, d, shop, dist) {
  if (!shop && (dist > 17 || g.position.z < -325)) return
  lots.push([g, w, d, shop])
}
function plotShade() {
  function pointY(x, z) {
    const lot = shopAt(x, z, 0.56)
    const level = ground(x, z)
    return lot ? Math.min(lot.y - 0.132, level) : level
  }
  function height(x, z) {
    const a = Math.floor(x),
      b = Math.floor(z),
      u = x - a,
      v = z - b
    if (u + v < 1)
      return (
        pointY(a, b) * (1 - u - v) + pointY(a + 1, b) * u + pointY(a, b + 1) * v
      )
    return (
      pointY(a + 1, b + 1) * (u + v - 1) +
      pointY(a, b + 1) * (1 - u) +
      pointY(a + 1, b) * (1 - v)
    )
  }
  for (const [g, w, d, shop] of lots) {
    const { x, y, z } = g.position
    const pos = [],
      uv = [],
      idx = []
    for (let i = 0; i < 4; i++) {
      const h = g.rotation.y + i * pi * 0.5,
        si = Math.sin(h),
        co = Math.cos(h)
      const width = i % 2 ? d : w,
        offset = (i % 2 ? w : d) * 0.5
      const radius = i === 0 && shop ? 1.27 : 0.694
      const n = Math.ceil(width / 0.63)
      for (let j = 0; j <= n; j++) {
        for (let k = 0; k <= 2; k++) {
          const f = k / 2,
            u = (j / n - 0.5) * (width + 0.23 + f * 0.66),
            v = offset + 0.031 + f * radius
          const X = x + u * co + v * si,
            Z = z - u * si + v * co
          const vtx = pos.length / 3
          pos.push(
            Math.cos(i * pi * 0.5) * u + Math.sin(i * pi * 0.5) * v,
            height(X, Z) - y + 0.008,
            -Math.sin(i * pi * 0.5) * u + Math.cos(i * pi * 0.5) * v,
          )
          uv.push(j / n, f)
          if (j && k) idx.push(vtx - 4, vtx - 3, vtx - 1, vtx - 3, vtx, vtx - 1)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    const o = clusterSurface(g, geo, wallShade)
    o.updateWorldMatrix(true, false)
  }
  lots.length = 0
}

export function finishRoofscape() {
  plotShade()
  const tiles = new Map()
  for (const roof of roofs) {
    const m = roof.matrixWorld
    const x = Math.floor(m.elements[12] / 46),
      z = Math.floor(m.elements[14] / 46)
    const key = x + '/' + z + '/' + roof.material.id
    if (!tiles.has(key)) tiles.set(key, { mat: roof.material, list: [] })
    const geo = roof.geometry
    // Shift by complete courses before merging. Neighbours keep their
    // ridge and eave alignment without sharing a pattern of stained tiles.
    if (roof.material.onBeforeCompile === roofCourses) {
      const uv = geo.attributes.uv
      const x = Math.round(m.elements[12]) % 97,
        z = Math.round(m.elements[14]) % 97
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) + x, uv.getY(i) + z)
    }
    geo.applyMatrix4(m)
    tiles.get(key).list.push(geo)
    roof.removeFromParent()
  }
  for (const { mat, list } of tiles.values()) {
    const geo = list.length === 1 ? list[0] : mergeGeometries(list)
    geo.computeBoundingSphere()
    const { center, radius } = geo.boundingSphere
    const o = mesh(scene, geo, mat, 0, 0, 0)
    if (mat === wallShade) o.castShadow = o.receiveShadow = false
    o.userData.tile = [
      center.x,
      center.z,
      (mat === wallShade ? 42 : 143) + radius,
    ]
  }
  roofs.length = 0
}
const darkTiles = tiles.clone()
darkTiles.color.setHex(0x848e94)
const warmTiles = tiles.clone()
warmTiles.color.setHex(0xad9383)
const glazes = [tiles, darkTiles, warmTiles]
for (const m of glazes) m.onBeforeCompile = roofCourses

// After a shower the eaves keep catching the sky as the road dries.
export function wetTiles(wet) {
  for (const m of glazes) m.roughness = 0.64 - wet * 0.26
  capTone.roughness = 0.42 - wet * 0.14
}

export function tiledBox(width, height, color) {
  const m = cladding('m1', width, height, color)
  const base = m.onBeforeCompile
  m.onBeforeCompile = (shader) => {
    base(shader)
    roofCourses(shader)
  }
  return m
}
// Four sloping tile faces merge into a ridge with diagonal hip caps.
// Face UVs remain in real-world tile courses even when the ridge is short.
function hipRoof(parent, w, d, h, id, detail) {
  const g = group(parent, 0, h, 0, d > w ? pi / 2 : 0)
  if (d > w) [w, d] = [d, w]
  const a = w * 0.5 + 0.72,
    b = d * 0.5 + 0.71
  const ridge = Math.max(0, a - b * 0.872),
    rise = Math.min(2.79, b * (id % 2 ? 0.407 : 0.459))
  const mat = id % 5 === 3 ? warmTiles : darkTiles
  const pos = [],
    uv = [],
    idx = []
  for (let i = 0; i < 4; i++) {
    const k = i * pi * 0.5,
      c = Math.cos(k),
      s = Math.sin(k)
    const half = i % 2 ? b : a,
      r = i % 2 ? 0 : ridge,
      len = i % 2 ? a : b,
      t = i % 2 ? ridge : 0
    const height = Math.hypot(rise, len - t)
    const v = pos.length / 3
    for (const [x, y, z, u] of [
      [-half, 0, len, 0],
      [half, 0, len, 0],
      [r, rise, t, height],
      [-r, rise, t, height],
    ]) {
      pos.push(x * c + z * s, y, -x * s + z * c)
      uv.push(x / 1.662, u / 1.142)
    }
    idx.push(v, v + 1, v + 2)
    if (r > 0.01) idx.push(v, v + 2, v + 3)
    const side = group(g, 0, 0, 0, k)
    box(side, rafters, 0, -0.121, len - 0.095, 2 * half - 0.014, 0.183, 0.171)
    box(side, drain, 0, -0.119, len + 0.011, 2 * half + 0.082, 0.125, 0.125)
    if (detail) {
      for (let j = 0, n = Math.round(half / 0.14); j <= n; j++)
        tileEdge(side, half * ((2 * j) / n - 1), 0.006, len)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  clusterSurface(g, geo, mat)
  box(g, cedar, 0, -0.101, 0, 2 * a - 0.208, 0.071, 2 * b - 0.192)
  box(g, slate, 0, rise + 0.09, 0, ridge * 2 + 0.33, 0.214, 0.279)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      const top = new T.Vector3(i * ridge, rise + 0.039, 0),
        bottom = new T.Vector3(i * a, 0.021, j * b)
      const center = top.clone().lerp(bottom, 0.5)
      const beam = box(
        g,
        slate,
        ...center,
        0.184,
        0.128,
        top.distanceTo(bottom) + 0.086,
      )
      beam.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        top.sub(bottom).normalize(),
      )
    }
}
function gable(g, w, d, rise, h, mat) {
  const points = [],
    face = [],
    uv = []
  for (const s of [-1, 1]) {
    let k = points.length / 3
    points.push(
      (s * w) / 2,
      h - 0.05,
      -d / 2,
      (s * w) / 2,
      h - 0.05,
      d / 2,
      (s * w) / 2,
      h + rise,
      0,
    )
    uv.push(0, 0, d, 0, d / 2, rise)
    if (s === 1) face.push(k, k + 2, k + 1)
    else face.push(k, k + 1, k + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(face)
  geo.computeVertexNormals()
  clusterSurface(g, geo, mat)
}
function tiledPlane(g, width, depth, detail) {
  const verts = [],
    uv = [],
    idx = []
  const columns = detail ? Math.max(1, Math.round(width / 0.278)) : 1
  const n = detail ? columns * 4 : 1
  for (let j = 0; j <= 1; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        x = width * (u - 0.5)
      const y = detail ? 0.017 * Math.cos((i * pi) / 2) : 0
      verts.push(x, y, depth * (j - 0.5))
      uv.push(
        detail ? (columns * u) / 6 : (u * width) / 1.66,
        (depth * (1 - j)) / 1.13,
      )
      const k = verts.length / 3 - 1
      if (i && j) idx.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  clusterSurface(g, geo, tiles)
  if (detail)
    for (let i = 0; i <= columns; i++)
      tileEdge(g, width * (i / columns - 0.5), 0.002, depth * 0.5)
}
function slope(parent, w, h, z, len, angle, detail, white) {
  const g = group(parent, 0, h, z)
  g.rotation.x = angle
  box(g, white ? plaster : cedar, 0, -0.12, 0, w - 0.13, 0.17, len - 0.08)
  tiledPlane(g, w, len, detail)
  // Close the hollow under the first row of curved tiles. Seen from
  // street level, the sunlit plaster should stop below the dark drip edge.
  if (detail)
    box(g, slate, 0, -0.03, len * 0.5 - 0.026, w - 0.067, 0.069, 0.056)
  box(
    g,
    white ? porcelain : rafters,
    0,
    -0.139,
    len * 0.5 - 0.035,
    w - 0.12,
    0.153,
    0.076,
  )
  if (detail)
    for (let k of [-1, 1]) {
      const x = k * (w / 2 - 0.051)
      box(g, slate, x, 0.022, 0, 0.128, 0.096, len + 0.065)
      box(g, white ? porcelain : rafters, x, -0.099, 0, 0.102, 0.186, len)
    }
  return g
}
// Low stone breast walls and the plaster's splash zone face a narrow lane.
// The upper edge is level, the exposed bottom is cut by the real slope.
function rubbleMaterial() {
  const map = texture(768, 512, (a, w, h) => {
    let state = 9120
    const random = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    a.fillStyle = '#584f42'
    a.fillRect(0, 0, w, h)
    for (let j = 0; j < 6; j++) {
      let x = -random() * 112
      while (x < w) {
        const dx = 95 + random() * 106,
          dy = h / 6
        const y = j * dy
        const points = [
          [x + 4, y + 10],
          [x + 13, y + 3],
          [x + dx - 12, y + 3 + random() * 6],
          [x + dx - 3, y + 12],
          [x + dx - 4, y + dy - 12],
          [x + dx - 18, y + dy - 3],
          [x + 13, y + dy - 4],
          [x + 3, y + dy - 13],
        ]
        a.save()
        a.beginPath()
        for (const [u, v] of points) a.lineTo(u, v)
        a.closePath()
        a.clip()
        const hue = 28 + random() * 41,
          l = 27 + 19 * random()
        const grad = a.createLinearGradient(0, y, 0, y + dy)
        for (const [t, b] of [
          [0, 13],
          [0.14, 4],
          [0.77, 0],
          [1, -11],
        ])
          grad.addColorStop(t, 'hsl(' + hue + ',8%,' + (l + b) + '%)')
        a.fillStyle = grad
        a.fillRect(x, y, dx, dy)
        for (let i = 0; i < 120; i++) {
          a.fillStyle = i % 2 ? '#14181318' : '#d4c7aa19'
          a.beginPath()
          a.ellipse(
            x + random() * dx,
            y + random() * dy,
            1 + 9 * random(),
            1 + 6 * random(),
            random() * pi,
            0,
            pi * 2,
          )
          a.fill()
        }
        a.restore()
        x += dx
      }
    }
    const img = a.getImageData(0, 0, w, h)
    for (let i = 0; i < w * h * 4; i += 4) {
      const add = (random() - 0.5) * 42
      for (let k = 0; k < 3; k++) img.data[i + k] += add
    }
    a.putImageData(img, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1 / 2.85, 1 / 1.72)
  const mat = cladding('m0', 1, 1)
  mat.map = map
  return mat
}
const rubble = rubbleMaterial()
const plinth = cladding('land0', 1.79, 1.89, 0xe2dfd8)
function hardware(color) {
  const m = new T.MeshStandardMaterial({
    color,
    metalness: 0.46,
    roughness: 0.57,
  })
  m.userData.fine = 39
  return m
}
const zinc = hardware(0x655d53)
const metalCream = hardware(0xd0c7b5)
const oxidised = hardware(0x423b34)
const runoff = texture(256, 256, (a, w, h) => {
  let seed = 164
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 690; i++) {
    const x = w * (0.02 + 0.96 * random())
    const top = (0.15 + 0.74 * random() ** 3) * h
    const color = a.createLinearGradient(0, 0, 0, top)
    color.addColorStop(0, '#33211619')
    color.addColorStop(1, '#3e312100')
    a.fillStyle = color
    a.fillRect(x, 0, 0.7 + random() * 2.9, top)
  }
  for (let k of [-1, 1]) {
    const grad = a.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#432e1673')
    grad.addColorStop(1, '#553c2300')
    a.fillStyle = grad
    for (let i = 0; i < 3; i++)
      a.fillRect(
        w * (0.5 + k * 0.449) + random() * 15 - 7,
        0,
        random() * 5 + 2,
        h,
      )
  }
})
const stain = new T.MeshBasicMaterial({
  map: runoff,
  transparent: true,
  depthWrite: false,
})
stain.userData.fine = 32
const dripPlane = new T.PlaneGeometry()
export function streak(g, x, y, z, w, h = 0.547) {
  const layer = mesh(g, dripPlane, stain, x, y - h * 0.5, z, w, h)
  layer.castShadow = layer.receiveShadow = false
}
function tapHeight(g, x, z) {
  const p = g.localToWorld(new T.Vector3(x, 0, z))
  return ground(p.x, p.z) - p.y
}
export function dressedBase(g, w, white) {
  const drop = Math.min(
    tapHeight(g, -w * 0.484, 0.161),
    tapHeight(g, 0, 0.161),
    tapHeight(g, w * 0.484, 0.161),
  )
  if (drop < -0.36)
    box(
      g,
      rubble,
      0,
      drop * 0.5 - 0.073,
      0.065,
      w + 0.048,
      -drop + 0.376,
      0.128,
    )
  // A narrow aluminium drip flashing keeps rain off the rendered plinth.
  if (white) {
    box(g, plinth, 0, 0.301, 0.072, w + 0.042, 0.488, 0.121)
    box(g, zinc, 0, 0.563, 0.109, w + 0.064, 0.038, 0.102)
  }
  box(g, plinth, 0, 0.102, 0.096, w + 0.073, 0.113, 0.111)
  if (drop < -0.73) {
    const count = Math.max(1, Math.floor(w / 2.35))
    for (let i = 0; i < count; i++) {
      const x = w * ((i + 0.49) / count - 0.5)
      box(g, oxidised, x, -0.154, 0.136, 0.334, 0.124, 0.041)
      for (let k of [-1, 1])
        box(g, zinc, x, -0.151 + k * 0.024, 0.163, 0.324, 0.015, 0.022)
    }
  }
}
// The cylinders and plates use the same geometry and three shared fine
// materials across the village. Small fittings drop out of the mirror pass.
function pipe(g, a, b, r = 0.034, finish = zinc) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b)
  const m = p.clone().lerp(q, 0.5)
  const o = cyl(g, finish, ...m, r, p.distanceTo(q) + r * 0.4, r, 8)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
}
const gutters = new WeakMap()
export function drainRun(g, length, h, side, s = 1) {
  const u = s * (length * 0.5 - 0.291)
  const y = tapHeight(g, u, 0.202)
  const { ext, hip, turn } = gutters.get(g.parent)
  const top = h - (hip ? 0.183 : 0.278)
  const acrossGable = !hip && (side === 2 ? turn : !turn)
  const outlet = acrossGable
    ? [s * (length * 0.5 + ext), top, 0.184]
    : [u, top, ext - 0.041]
  box(g, oxidised, ...outlet, 0.175, 0.145, 0.18)
  pipe(g, outlet, [u, top - 0.416, 0.191], 0.049)
  pipe(g, [u, top - 0.416, 0.191], [u, y - 0.09, 0.191], 0.042)
  for (let j of [top - 0.433, (top + y) * 0.49, y + 0.36]) {
    box(g, oxidised, u, j, 0.096, 0.137, 0.055, 0.19)
    cyl(g, zinc, u, j, 0.191, 0.056, 0.064, 0.056, 8)
  }
  pipe(g, [u, y + 0.1, 0.191], [u, y + 0.238, 0.191], 0.055, oxidised)
}
function louvre(g, x, y, z, w, h, cover) {
  box(g, oxidised, x, y, z, w, h, 0.084)
  for (let i = 0; i < 5; i++)
    box(
      g,
      cover,
      x,
      y + (i - 2) * h * 0.176,
      z + 0.064,
      w - 0.044,
      h * 0.125,
      0.078,
    ).rotation.x = -0.24
  for (let s of [-1, 1])
    box(g, cover, x + s * w * 0.49, y, z + 0.027, 0.035, h + 0.052, 0.122)
  box(
    g,
    cover,
    x,
    y + h * 0.513,
    z + 0.065,
    w + 0.064,
    0.046,
    0.192,
  ).rotation.x = 0.228
}
export function meterBay(g, x, h) {
  const y = Math.min(1.394, h * 0.38)
  const height = tapHeight(g, x, 0.19)
  louvre(
    g,
    x - 0.167,
    Math.min(h - 0.84, y + 0.893),
    0.12,
    0.57,
    0.366,
    metalCream,
  )
  streak(g, x - 0.167, Math.min(h - 1.03, y + 0.701), 0.057, 0.61, 0.7)
  pipe(
    g,
    [x + 0.309, h - 0.14, 0.134],
    [x + 0.309, height - 0.086, 0.134],
    0.027,
    zinc,
  )
  for (let i = 0; i < 2; i++) {
    const u = x - 0.272 + i * 0.291
    box(g, zinc, u, y, 0.094, 0.245, 0.347, 0.167)
    box(g, metalCream, u, y - 0.038, 0.186, 0.218, 0.235, 0.051)
    box(g, oxidised, u, y + 0.043, 0.218, 0.14, 0.061, 0.029)
    box(g, metalCream, u, y + 0.19, 0.15, 0.283, 0.069, 0.207).rotation.x = 0.28
    pipe(g, [u, y - 0.179, 0.136], [u, height - 0.046, 0.136], 0.019)
    pipe(g, [u, y + 0.168, 0.13], [u, y + 0.371, 0.13], 0.019, metalCream)
  }
  pipe(
    g,
    [x - 0.272, y + 0.371, 0.13],
    [x + 0.309, y + 0.371, 0.13],
    0.02,
    metalCream,
  )
}
export function condenser(g, x, y) {
  // Wall-mounted compressor, looped conduit, fan and stand-off brackets.
  box(g, metalCream, x, y, 0.285, 0.903, 0.624, 0.372)
  for (let s of [-1, 1]) {
    const u = x + s * 0.326
    box(g, zinc, u, y - 0.334, 0.281, 0.076, 0.059, 0.503)
    box(g, zinc, u, y - 0.446, 0.087, 0.067, 0.282, 0.081)
    box(g, zinc, u, y - 0.468, 0.272, 0.046, 0.049, 0.471).rotation.x = -0.556
  }
  const disk = cyl(g, oxidised, x - 0.123, y, 0.48, 0.259, 0.041, 0.259, 18)
  disk.rotation.x = pi / 2
  for (let i = 0; i < 4; i++) {
    const a = pi * 0.5 * i + 0.31
    box(
      g,
      zinc,
      x - 0.123 + Math.sin(a) * 0.113,
      y + Math.cos(a) * 0.113,
      0.51,
      0.081,
      0.201,
      0.015,
    ).rotation.z = -a - 0.56
  }
  for (let j = -5; j <= 5; j++)
    box(g, metalCream, x - 0.123, y + 0.044 * j, 0.538, 0.571, 0.014, 0.023)
  for (let j of [-1, 1])
    box(g, metalCream, x - 0.123 + j * 0.114, y, 0.539, 0.012, 0.522, 0.024)
  box(g, zinc, x + 0.254, y + 0.179, 0.474, 0.226, 0.057, 0.02)
  pipe(
    g,
    [x + 0.448, y - 0.173, 0.294],
    [x + 0.577, y - 0.146, 0.139],
    0.034,
    metalCream,
  )
  pipe(
    g,
    [x + 0.577, y - 0.146, 0.139],
    [x + 0.577, y + 0.84, 0.139],
    0.034,
    metalCream,
  )
  box(g, metalCream, x + 0.577, y + 0.862, 0.097, 0.129, 0.129, 0.133)
  streak(g, x, y - 0.372, 0.058, 0.871, 0.786)
}
function barge(g, w, d, h, ext, rise, pitch, white) {
  const half = d * 0.5
  for (let side of [-1, 1]) {
    const face = group(g, side * w * 0.5, h, 0, side * pi * 0.5)
    const timber = white ? 0xc2bba9 : rafters
    box(face, timber, 0, -0.086, 0.062, d + 0.42, 0.166, 0.19)
    box(face, timber, 0, 0.46 * rise, 0.084, 0.153, 0.99 * rise, 0.132)
    for (let k of [-1, 1]) {
      const r = box(
        face,
        timber,
        k * (half + ext) * 0.5,
        rise * 0.5 - 0.192,
        0.121,
        Math.hypot(half + ext, rise + 0.16),
        0.153,
        0.136,
      )
      r.rotation.z = -k * pitch
      if (rise > 1.26) {
        const y = rise * 0.54 - 0.218
        box(face, timber, k * half * 0.421, y * 0.5, 0.081, 0.105, y, 0.146)
      }
    }
    if (rise > 1.18 && d > 4.45) {
      const limit = Math.min(1.21, d * 0.15)
      const y = rise * 0.414
      if (white) box(face, plaster, 0, y, 0.163, limit + 0.282, 0.793, 0.167)
      louvre(
        face,
        0,
        y,
        0.247,
        limit,
        Math.min(0.532, rise * 0.266),
        white ? zinc : oxidised,
      )
    }
  }
}

export function roofscape(parent, w, d, h, id, type, dist, z) {
  const shop =
    type !== 'home' &&
    id !== 1219538114 &&
    id !== 1219538111 &&
    id !== 1219538085
  const white = type === 'storehouse',
    detail = dist < 26 && z > -105 && z < 378
  if (id === 1219538063) {
    gutters.set(parent, { ext: 0.722, hip: true })
    return hipRoof(parent, w, d, h, id, detail)
  }
  if (type === 'home' && w > 6.2 && d > 4.7 && [0, 1, 3].includes(id % 7)) {
    gutters.set(parent, { ext: 0.722, hip: true })
    return hipRoof(parent, w, d, h, id, detail)
  }
  const turn =
    (id % 5 === 2 && w < 11 && d > w * 0.86 && type === 'home') ||
    id === 1219538112
  const g = group(parent, 0, 0, 0, turn ? pi / 2 : 0)
  if (turn) [w, d] = [d, w]
  const half = d * 0.5,
    ext = white ? 0.64 : 0.77
  gutters.set(parent, { ext: ext + 0.03, turn })
  const pitch = Math.atan(Math.min(0.52, Math.max(0.21, 2.2 / half)))
  const rise = Math.min(2.92, Math.tan(pitch) * half)
  const slopeAngle = Math.atan2(rise + 0.16, half + ext)
  const width = w + 1.12
  gable(g, w, d, rise, h, white ? gableLime : cedar)
  if (detail) barge(g, w, d, h, ext, rise, slopeAngle, white)
  for (let s of [-1, 1]) {
    const side = group(g, 0, 0, 0, s < 0 ? pi : 0)
    slope(
      side,
      width,
      h + rise * 0.5 + 0.035,
      (half + ext) * 0.5,
      Math.hypot(half + ext, rise + 0.16),
      slopeAngle,
      detail,
      white,
    )
    box(
      side,
      drain,
      0,
      h - 0.234,
      half + ext + 0.03,
      width - 0.03,
      0.108,
      0.113,
    )
    if (detail) {
      const n = Math.ceil(w / 0.88)
      for (let i = 0; i <= n; i++)
        box(
          side,
          white ? porcelain : rafters,
          w * (i / n - 0.5),
          h - 0.226,
          half + 0.281,
          0.103,
          0.124,
          0.79,
        ).rotation.x = slopeAngle
    }
  }
  for (let j = 0; j < 3; j++)
    box(
      g,
      j === 1 ? 0x5d5f5a : slate,
      0,
      h + rise + 0.139 + j * 0.091,
      0,
      width + 0.13 + 0.068 * j,
      0.093,
      0.37 - j * 0.054,
    )
  if (detail)
    for (let k of [-1, 1]) {
      const x = k * (width * 0.5 + 0.086)
      box(g, slate, x, h + rise + 0.28, 0, 0.214, 0.35, 0.38)
      cyl(
        g,
        capTone,
        x + k * 0.127,
        h + rise + 0.298,
        0,
        0.119,
        0.061,
        0.125,
        12,
      ).rotation.z = pi / 2
    }
  if (shop) {
    const awning = group(parent, 0, 0, (turn ? w : d) * 0.5)
    const span = turn ? d : w
    const frontWidth = span + 0.56
    const roof = slope(
      awning,
      frontWidth,
      3.187,
      0.62,
      1.62,
      0.258,
      true,
      white,
    )
    // Plastered soffits enclose the rafters. Exposed timber follows the
    // underside in roof coordinates, so the tips cannot pierce it diagonally.
    if (!white) {
      const n = Math.ceil(span / 0.595)
      for (let i = 0; i <= n; i++)
        box(
          roof,
          rafters,
          span * (i / n - 0.5),
          -0.232,
          0.039,
          0.083,
          0.097,
          1.35,
        )
    }
    box(
      awning,
      white ? plaster : cedar,
      0,
      2.872,
      0.064,
      frontWidth - 0.31,
      0.238,
      0.36,
    )
    box(awning, drain, 0, 2.892, 1.48, frontWidth, 0.093, 0.114)
  }
}

// A closed corner storehouse still has a shallow lit window. Roller blinds,
// dish stands and sash rails sit behind the same reflective pane.
const pane = new T.PlaneGeometry()
const shadeMap = texture(96, 256, (a, w, h) => {
  const grad = a.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#423426')
  grad.addColorStop(0.19, '#ab946f')
  grad.addColorStop(0.7, '#5c5142')
  grad.addColorStop(1, '#302821')
  a.fillStyle = grad
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < h; i += 7) {
    a.fillStyle = '#34200e55'
    a.fillRect(0, i, w, 1.5)
    a.fillStyle = '#f6e4b933'
    a.fillRect(0, i + 2, w, 1.5)
  }
})
const curtain = new T.MeshLambertMaterial({ map: shadeMap })
const lit = new T.MeshBasicMaterial({ color: 0xffe4b4 })
function cornerWindow(g, u, y, w, h, seed) {
  const wing = group(g, u, y, 0)
  const half = h * 0.5
  mesh(wing, pane, curtain, 0, 0, 0.041, w, h)
  for (let s of [-1, 1]) {
    box(wing, cedar, s * (0.5 * w + 0.044), 0, 0.132, 0.097, h + 0.141, 0.23)
    box(wing, cedar, 0, s * (half + 0.034), 0.138, w + 0.184, 0.079, 0.252)
  }
  for (let j of [0, 1]) {
    const level = -half + 0.169 + 0.588 * j
    box(wing, cedar, 0, level, 0.145, w, 0.049, 0.231)
    box(wing, lit, 0, level - 0.023, 0.162, w - 0.13, 0.014, 0.031)
    for (let i = 0; i < 5; i++) {
      const variant = seed + 3 * i + j
      const kind = ['plate', 'cup', 'vase', 'bowl', 'plate', 'jar'][variant % 6]
      const size = {
        plate: 0.355,
        cup: 0.103,
        bowl: 0.074,
        jar: 0.196,
        vase: 0.246,
      }[kind]
      pottery(
        wing,
        (i - 2) * w * 0.2,
        level + 0.026,
        0.134,
        kind,
        size,
        variant,
      )
    }
  }
  mesh(wing, pane, glass, 0, 0, 0.277, w, h).castShadow = false
  box(wing, 0x423729, 0, 0, 0.294, 0.059, h + 0.095, 0.086)
  box(wing, 0x5b4b39, 0, half - 0.12, 0.279, w + 0.04, 0.078, 0.067)
}

// A white, fire-resistant storehouse facade with narrow upper openings and
// broad glazed ground floor, also used on the street side of the corner lot.
export function storehouseSide(parent, length, h, x, z, angle, back = false) {
  const g = group(parent, x, 0, z, angle)
  box(g, plaster, 0, h * 0.5, 0, length, h - 0.08, 0.063)
  dressedBase(g, length, true)
  const side = Math.round(angle / (pi * 0.5))
  if (side !== 2 || back) drainRun(g, length, h, side, side === 1 ? -1 : 1)
  for (let s of [-1, 1])
    box(
      g,
      plaster,
      s * (length * 0.5 - 0.119),
      h * 0.5,
      0.064,
      0.215,
      h - 0.153,
      0.116,
    )
  box(g, 0x4c4139, 0, h - 0.148, 0.054, length, 0.145, 0.146)
  // Set the end windows from the outside corners. A wide window bay
  // still leaves room for its projecting hood and the wall drain beside it.
  const n = Math.max(1, Math.round(length / (back ? 2.9 : 3.85)))
  const w = Math.min((length / n) * (back ? 0.866 : 0.594), back ? 2.8 : 1.85)
  const spacing =
    n <= 1 || back
      ? length / n
      : Math.min((length - w - 1.29) / (n - 1), length / n + 0.9)
  for (let j = 0; j < n; j++) {
    const xx = spacing * (j - (n - 1) * 0.5)
    const center = back ? 1.5 : 1.47,
      height = back ? 1.779 : 1.237
    if (back) cornerWindow(g, xx, center, w, height, j * 7)
    else {
      const sill = center - height * 0.5 - 0.073
      box(g, plaster, xx, center, 0.081, w + 0.297, height + 0.315, 0.129)
      box(g, cedar, xx, center, 0.132, w + 0.167, height + 0.128, 0.058)
      box(g, plinth, xx, sill, 0.162, w + 0.303, 0.115, 0.316)
      box(g, zinc, xx, sill + 0.052, 0.23, w + 0.274, 0.038, 0.24)
      box(
        g,
        slate,
        xx,
        center + height * 0.5 + 0.112,
        0.194,
        w + 0.35,
        0.079,
        0.439,
      ).rotation.x = 0.19
      for (let k of [-1, 1])
        box(
          g,
          metalCream,
          xx + k * w * 0.442,
          center + height * 0.5 + 0.024,
          0.163,
          0.084,
          0.115,
          0.237,
        )
      streak(g, xx, sill - 0.066, 0.034, w + 0.302, 0.43)
      box(g, darkGlass, xx, center, 0.156, w, height, 0.06)
      for (let k of [-1, 0, 1])
        box(
          g,
          zinc,
          xx + k * w * 0.44,
          center - 0.419,
          0.261,
          0.043,
          0.414,
          0.057,
        )
      for (let k of [-1, 1])
        box(
          g,
          zinc,
          xx,
          center - 0.404 + 0.171 * k,
          0.267,
          w + 0.082,
          0.034,
          0.065,
        )
      for (let k of [-1, 0, 1])
        box(g, 0x453b31, xx + k * w * 0.5, center, 0.171, 0.049, height, 0.061)
      box(
        g,
        0x685549,
        xx,
        center - height * 0.5,
        0.152,
        w + 0.175,
        0.078,
        0.214,
      )
    }
    if (h > 4.31) {
      const u = Math.min(1.08, w * 0.67)
      box(g, plaster, xx, 3.933, 0.166, u + 0.287, 1.52, 0.224)
      box(g, darkGlass, xx, 3.933, 0.294, u, 1.23, 0.086)
      for (let i = -2; i <= 2; i++)
        box(g, 0x3a332c, xx + u * i * 0.236, 3.933, 0.37, 0.046, 1.26, 0.059)
      box(g, slate, xx, 4.677, 0.232, u + 0.433, 0.097, 0.47).rotation.x = 0.16
      box(g, plinth, xx, 3.187, 0.211, u + 0.361, 0.119, 0.369)
      streak(g, xx, 3.128, 0.039, u + 0.356, 0.481)
    }
  }
  if (back) {
    const o = g.localToWorld(new T.Vector3(0, 1.56, 0.277))
    glassFront(o.x, o.y, o.z, parent.rotation.y + angle, length)
    slope(g, length + 0.27, 2.88, 0.47, 1.25, 0.261, true, true)
    box(g, porcelain, 0, 2.592, 0.342, length, 0.194, 0.634)
    let signboard = group(g, -length * 0.482, 1.662, 0.396)
    box(signboard, cedar, 0, 0, 0, 0.482, 1.94, 0.163)
    for (let offset of [-1, 1])
      box(signboard, rafters, 0, offset * 0.728, -0.163, 0.296, 0.081, 0.319)
    sign(signboard, '鍋島染付', 0, 0, 0.085, 0.44, 1.847, '#211d1a', '#ede1c7')
  }
}

const stackMaterial = new T.MeshLambertMaterial({
  map: photo('m3', 1.54, 1).map,
  color: 0xbb9d85,
})
// A tapering brick flue. UVs count real courses instead of stretching one
// wall photograph over the full height.
export function chimney(x, z, angle, h, name) {
  const g = place(x, z, angle)
  const pos = [],
    uv = [],
    idx = []
  const size = 1.34
  for (let k = 0; k < 4; k++) {
    const a = k * pi * 0.5,
      s = Math.sin(a),
      c = Math.cos(a),
      base = pos.length / 3
    for (let j = 0; j < 2; j++)
      for (let u of [-1, 1]) {
        const w = (size - 0.37 * j) * 0.5
        pos.push(w * (u * c + s), j ? h : -1, w * (-u * s + c))
        uv.push(u > 0 ? 1 : 0, j ? (h + 1) / 0.61 : 0)
      }
    idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g, geo, stackMaterial, 0, 0, 0)
  for (let y of [1.35, 2.1, h * 0.43, h * 0.72, h - 0.62]) {
    const w = size + 0.024 - (0.37 * (y + 1)) / (h + 1)
    box(g, 0x47433e, 0, y, 0, w, 0.049, w)
  }
  for (let i of [0, 1, 2]) {
    const w = 1.04 + (i === 1 ? 0.106 : 0.012)
    box(g, kilnBrick, 0, h - 0.23 + 0.11 * i, 0, w, 0.12, w)
  }
  box(g, 0x201a16, 0, h + 0.061, 0, 0.79, 0.02, 0.79)
  if (name) {
    const map = texture(256, 960, (a, w, H) => {
      a.fillStyle = '#eeeae0'
      a.textAlign = 'center'
      a.textBaseline = 'middle'
      a.font = '900 204px "Noto Serif CJK JP",serif'
      for (let i = 0; i < name.length; i++)
        a.fillText(name[i], w * 0.5, ((i + 0.5) * H) / name.length)
      a.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < H; i += 22) {
        a.fillStyle = '#20171472'
        a.fillRect(0, i, w, 3)
        a.fillRect((i * 23) % 48, i, 1.5, 22)
      }
    })
    const mat = new T.MeshLambertMaterial({
      map,
      alphaTest: 0.36,
      transparent: true,
    })
    for (let k of [0, pi * 0.5]) {
      const side = group(g, 0, 0, 0, k)
      mesh(
        side,
        new T.PlaneGeometry(0.9, 3.25),
        mat,
        0,
        h - 2.23,
        0.497 + (0.185 * 2.23) / (h + 1),
      ).rotation.x = -0.185 / (h + 1)
    }
  }
  block(x, z, size, size, true, angle, h)
  return g.localToWorld(new T.Vector3(0, h, 0))
}
const tileRim = tiledBox(1.66, 1.12, 0x999da3)
// Kiln brick acquires dark vitrified patches and chipped edges after repeated
// firings. The courses are staggered and step with the pitch of the street.
const clinkerMap = texture(384, 192, (a, w, h) => {
  let seed = 581
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pixels = a.createImageData(w, h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const border = Math.min(x, w - x, y, h - y)
      const ridge = border < 7 ? (x < 6 || y < 6 ? 25 : -53) : 0
      let v =
        210 +
        32 * (rnd() - 0.5) +
        ridge +
        9 * Math.sin(x * 0.057 + Math.sin(y * 0.063)) +
        7 * Math.cos(y * 0.21 + Math.sin(x * 0.077))
      if (border < rnd() * 4) v *= 0.531
      pixels.data[i] = v
      pixels.data[i + 1] = v - 5
      pixels.data[i + 2] = v - 12
      pixels.data[i + 3] = 255
    }
  a.putImageData(pixels, 0, 0)
  for (let j = 0; j < 740; j++) {
    const r = 1 + Math.pow(rnd(), 5) * 13
    a.beginPath()
    a.fillStyle =
      j % 7
        ? 'rgba(32,25,14,' + rnd() * 0.31 + ')'
        : 'rgba(249,235,196,' + rnd() * 0.36 + ')'
    a.ellipse(rnd() * w, rnd() * h, r * 0.59, r, rnd() * pi, 0, pi * 2)
    a.fill()
  }
  for (let j = 0; j < 24; j++) {
    let x = rnd() * w,
      y = j % 2 ? h : 0
    a.beginPath()
    a.moveTo(x, y)
    for (let i = 0; i < 13; i++) {
      x += rnd() * 13 - 6
      y += (j % 2 ? -1 : 1) * rnd() * 6
      a.lineTo(x, y)
    }
    a.strokeStyle = '#4d352264'
    a.lineWidth = rnd() * 1.75
    a.stroke()
  }
})
const clinker = [
  0xa67259, 0x876553, 0x715949, 0xc4a378, 0x985f3e, 0x64554b,
].map((color) => new T.MeshLambertMaterial({ map: clinkerMap, color }))

const stoneSkin = cladding('m0', 1.61, 1.84, 0x79766a)
// Tonbai walls reuse fired kiln brick. Short stepped sections follow the slope.
export function wallBetween(x, z, X, Z, h, style, slope = false) {
  const len = Math.hypot(X - x, Z - z),
    r = Math.atan2(z - Z, X - x)
  const count = Math.ceil(len / 2.71)
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5) / count,
      a = x + t * (X - x),
      b = z + t * (Z - z)
    const g = place(a, b, r)
    let w = len / count
    if (slope) {
      // Align the ceramic ridge and both courses of lime plaster to the
      // same endpoints. Separate horizontal pieces used to form a sawtooth.
      const dx = ((X - x) * 0.5) / count,
        dz = ((Z - z) * 0.5) / count
      const y0 = ground(a - dx, b - dz),
        y1 = ground(a + dx, b + dz)
      g.position.y = (y0 + y1) * 0.5
      g.rotation.z = Math.atan2(y1 - y0, w)
      w = Math.hypot(w, y1 - y0) + 0.012
    }
    block(a, b, w, 0.337, false, r, h + 0.15)
    // Raise the stone facing to screen the dense bed behind the tall
    // plaster wall. The low parapets by the bridge keep their old base.
    if (style === 'white' && h > 1.3)
      box(g, stoneSkin, 0, -0.074, 0, w + 0.013, 1.358, 0.456)
    else box(g, stoneSkin, 0, -0.274, 0, w + 0.013, 0.95, 0.351)
    if (slope) {
      const y = h > 1.3 ? 0.453 : 0.227
      box(g, 0x9f9a8b, 0, y, 0, w + 0.036, 0.061, 0.487)
      box(g, stoneSkin, 0, y - 0.348, 0, w + 0.011, 0.66, 0.458)
    }
    if (style === 'fired') {
      box(g, 0x6c5b4b, 0, h * 0.49, 0, w, 0.964 * h, 0.339)
      const n = Math.ceil(w / 0.393),
        layers = Math.max(2, Math.round((h - 0.148) / 0.184))
      const module = w / n,
        step = (h - 0.148) / layers
      for (let k = 0; k < layers; k++) {
        const shift = k % 2 ? 0.5 : 0
        for (let l = 0; l < n + (shift > 0.1 ? 1 : 0); l++) {
          const x0 = Math.max(0, l - shift) * module,
            x1 = Math.min(n, l + 1 - shift) * module
          const c = clinker[(l * 7 + k * k + 3 * j + l * k) % clinker.length]
          const bump = 0.5 + 0.5 * Math.sin(l * 22.74 + k)
          box(
            g,
            c,
            (x0 + x1 - w) * 0.5,
            0.108 + (k + 0.5) * step,
            0,
            x1 - x0 - 0.012,
            step - 0.014,
            0.357 + 0.037 * bump,
          )
        }
      }
    } else
      box(
        g,
        style === 'white' ? plaster : kilnBrick,
        0,
        h * 0.52,
        0,
        w,
        h,
        0.366,
      )
    box(g, slate, 0, h - 0.025, 0, w + 0.032, 0.109, 0.454)
    if (style !== 'planter') {
      for (let s of [-1, 1])
        box(
          g,
          tileRim,
          0,
          h + 0.054,
          s * 0.116,
          w + 0.053,
          0.076,
          0.342,
        ).rotation.x = s * 0.39
      box(g, slate, 0, h + 0.138, 0, w + 0.073, 0.108, 0.178)
      for (let k = 0; k < w; k += 0.218)
        for (let m of [-1, 1])
          mesh(g, round, capTone, k - w / 2 + 0.099, h + 0.017, m * 0.282)
    }
  }
}

export function eave(g, width, y, z, length) {
  slope(g, width, y, z, length, 0.257, true, true)
}
