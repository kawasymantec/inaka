// World-space coordinates are metres east and south from the OSM extract origin.
import {
  T,
  scene,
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
  photo,
  ground,
  texture,
} from './engine.js'
export const blocks = [],
  bells = [],
  lights = [],
  smoke = [],
  houses = [],
  breakables = []
const dark = 0x3a281e,
  gray = 0x6b6964,
  blue = 0x163568,
  white = 0xfffae7
import { osm, nearest, mainRoad } from './terrain.js'
import layout from './data/layout.json'
export const roads = osm.roads,
  cross = []
const cells = new Map()
const cell = (x, z) => Math.floor(x / 16) * 1000 + Math.floor(z / 16)
function block(x, z, w, d, house = false, r = 0, water = false) {
  const b = {
    x,
    z,
    w: w / 2,
    d: d / 2,
    s: Math.sin(r),
    c: Math.cos(r),
    house,
    water,
  }
  blocks.push(b)
  if (house) houses.push(b)
  const R = Math.hypot(w, d) / 2 + 2
  for (let i = Math.floor((x - R) / 16); i <= Math.floor((x + R) / 16); i++)
    for (let j = Math.floor((z - R) / 16); j <= Math.floor((z + R) / 16); j++) {
      let k = i * 1000 + j
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(b)
    }
}
const bridges = roads.filter((r) => r[6])
export function collides(x, z, r = 0.3, cam = false) {
  if (!cam && (x < -790 || x > 590 || z < -1390 || z > 590)) return true
  const list = cells.get(cell(x, z))
  if (!list) return false
  for (let b of list) {
    if (cam && !b.house) continue
    let dx = x - b.x,
      dz = z - b.z
    if (
      Math.abs(dx * b.c - dz * b.s) >= b.w + r ||
      Math.abs(dx * b.s + dz * b.c) >= b.d + r
    )
      continue
    if (
      b.water &&
      bridges.some((a) => nearest(x, z, a[1]) < Math.max(1.6, a[3] * 0.5) + 0.3)
    )
      continue
    return true
  }
  return false
}
const land = new T.MeshLambertMaterial()
const pattern = new T.TextureLoader().load('./surface.png')
pattern.anisotropy = 4
const maps = ['m0', 'land0', 'land1', 'land2', 'land3'].map((n) => photo(n).map)
land.onBeforeCompile = (shader) => {
  shader.uniforms.surf = { value: pattern }
  maps.forEach((m, i) => (shader.uniforms['layer' + i] = { value: m }))
  shader.vertexShader =
    'varying vec2 xz;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nxz = position.xz;',
    )
  shader.fragmentShader =
    'varying vec2 xz; uniform sampler2D surf,layer0,layer1,layer2,layer3,layer4;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
 vec3 types=texture2D(surf,vec2((xz.x+800.)/1400.,(600.-xz.y)/2000.)).rgb;
 if(xz.x>33.&&xz.x<71.&&xz.y> -20.&&xz.y<3.)types=vec3(1.,0.,0.);
 vec3 grass=texture2D(layer4,xz/5.).rgb;
 vec3 rice=texture2D(layer3,xz/4.).rgb;
 vec3 kerb=texture2D(layer2,xz/3.4).rgb*.86;
 vec3 asphalt=texture2D(layer1,xz/6.0).rgb;
 vec3 stone=texture2D(layer0,xz/6.0).rgb*.79;
 vec3 ground=mix(grass,rice*vec3(.98,1.22,.74)*types.b,smoothstep(.08,.61,types.b));
 float street=types.r+types.g;
 vec3 paving=mix(asphalt,stone,types.r/max(street,.0001));
 ground=mix(ground,mix(kerb,paving,smoothstep(.59,.9,street)),smoothstep(.09,.48,street));
 diffuseColor.rgb*=ground;
 `,
    )
}
for (let x = -800; x < 600; x += 100)
  for (let z = -1400; z < 600; z += 100) {
    let geo = new T.PlaneGeometry(100, 100, 25, 25)
    geo.rotateX(-pi / 2)
    geo.translate(x + 50, 0, z + 50)
    let a = geo.attributes.position
    for (let i = 0; i < a.count; i++) a.setY(i, ground(a.getX(i), a.getZ(i)))
    geo.computeVertexNormals()
    let tile = mesh(scene, geo, land, 0, 0, 0)
    tile.castShadow = false
    tile.userData.tile = [x + 50, z + 50, 255]
  }
// The water follows its mapped centreline. Main streams have solid banks except at bridges.
const waterMat = new T.MeshPhongMaterial({
  color: 0x34696b,
  specular: 0x719991,
  side: T.DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
})
for (let [, path, w] of osm.water) {
  if (w < 2) continue
  let pos = [],
    idx = []
  for (let j = 1; j < path.length; j++) {
    let [x, z] = path[j - 1],
      [X, Z] = path[j],
      l = Math.hypot(X - x, Z - z),
      n = Math.ceil(l / 2),
      r = Math.atan2(X - x, Z - z)
    if (!n) continue
    if (l < 200) block((x + X) / 2, (z + Z) / 2, w - 0.7, l, false, r, true)
    for (let i = 0; i <= n; i++) {
      let cx = x + ((X - x) * i) / n,
        cz = z + ((Z - z) * i) / n,
        k = pos.length / 3
      let bridged = bridges.some((b) => nearest(cx, cz, b[1]) < b[3] * 0.5 + 1)
      for (let s of [-0.5, 0, 0.5]) {
        let u = cx + Math.cos(r) * w * s,
          v = cz - Math.sin(r) * w * s
        pos.push(u, ground(u, v) + (bridged ? -0.13 : 0.064), v)
      }
      if (i)
        for (let a of [k, k + 1]) idx.push(a - 3, a, a - 2, a, a + 1, a - 2)
    }
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(scene, g, waterMat, 0, 0, 0).castShadow = false
}
function vase(p, x, y, z, s) {
  let g = group(p, x, y, z)
  g.scale.setScalar(s)
  cyl(g, white, 0, 0.34, 0, 0.32, 0.48, 0.19)
  ball(g, white, 0, 0.54, 0, 0.34, 0.27, 0.34, true)
  cyl(g, white, 0, 0.79, 0, 0.18, 0.19, 0.135)
  cyl(g, blue, 0, 0.9, 0, 0.2, 0.04)
  for (let i of [0.18, 0.22, 0.65, 0.7])
    cyl(
      g,
      blue,
      0,
      i,
      0,
      i > 0.5 ? 0.317 - (i - 0.65) * 0.44 : 0.225 + (i - 0.18) * 0.26,
      0.023,
    )
  for (let i = 0; i < 10; i++) {
    let a = (i * pi) / 5
    ball(
      g,
      blue,
      0.313 * Math.cos(a),
      0.5,
      0.313 * Math.sin(a),
      0.047,
      0.091,
      0.047,
    )
  }
}
for (let s of [-1, 1]) {
  let x = 78 + s * 4,
    g = place(x, 22.7, 0.059)
  g.rotation.x = -0.035
  block(x, 22.7, 0.32, 11, false, 0.059)
  box(g, white, 0, 0.4, 0, 0.22, 0.8, 11)
  box(g, blue, 0, 0.83, 0, 0.31, 0.09, 11)
  for (let i = -5; i <= 5; i++) {
    box(g, blue, 0, 0.44, i, 0.24, 0.42, 0.42).rotation.x = pi / 4
    ball(g, white, 0, 0.44, i, 0.14, 0.14, 0.14)
    if (i % 5 === 0) {
      box(g, gray, 0, 0.5, i, 0.6, 1, 0.6)
      box(g, white, 0, 1, i, 0.64, 0.1, 0.64)
      vase(g, 0, 1, i, 0.88)
    }
  }
  bake(g)
}
const treeM = ['maple', 'sugi'].map((k, i) => {
  let mat = photo(k, 1, 1, i ? 0xcddaca : 0xd4d5bb)
  mat.side = T.DoubleSide
  mat.alphaTest = 0.47
  return mat
})
let plane = new T.PlaneGeometry()
const groves = new Map()
for (let [x, z, h] of layout.trees) {
  let key = Math.floor(x / 92) * 10000 + Math.floor(z / 92)
  if (!groves.has(key)) groves.set(key, [])
  groves.get(key).push([x, z, h])
}
for (let trees of groves.values()) {
  for (let type of [0, 1]) {
    let subset = trees.filter((_, i) => Number(i % 4 !== 0) === type)
    if (!subset.length) continue
    let grove = new T.InstancedMesh(plane, treeM[type], subset.length * 2),
      o = new T.Object3D()
    subset.forEach(([x, z, h], i) => {
      o.position.set(x, ground(x, z) + h * 0.408, z)
      o.scale.set(h * (type ? 0.85 : 1.16), h, 1)
      for (let k = 0; k < 2; k++) {
        o.rotation.y = rand() * 0.4 + (k * pi) / 2
        o.updateMatrix()
        grove.setMatrixAt(i * 2 + k, o.matrix)
      }
    })
    grove.userData.tile = [trees[0][0], trees[0][1], 275]
    scene.add(grove)
  }
}
const roof = photo('m1', 3, 1),
  wood = photo('m2', 2, 1),
  brick = photo('m3', 1, 6)
const shops = [0, 1, 2, 3].map((i) => photo('shop' + i))
const lamp = new T.MeshLambertMaterial({
  color: 0xab351e,
  emissive: 0xff5f19,
  emissiveIntensity: 0.21,
})
lights.push(lamp)
export function chimes(p, n, w, y, z) {
  let beam = group(p, 0, y, z)
  box(beam, dark, 0, 0, 0, w, 0.075, 0.075)
  let start = group(beam)
  for (let i = 0; i < n; i++) {
    let x = ((i - (n - 1) / 2) * w) / n,
      b = -0.22 - rand() * 0.18
    line(start, dark, [x, 0, 0], [x, b - 0.45, 0], 0.007)
    ball(start, white, x, b, 0, 0.109, 0.12, 0.109)
    cyl(start, blue, x, b - 0.065, 0, 0.102, 0.026, 0.115)
    box(
      start,
      pick([0xf35832, 0xffedd1, 0x3d9db2, 0xf8ae38, 0x315496]),
      x,
      b - 0.56,
      0,
      0.105,
      0.35,
      0.014,
    ).rotation.y = rand() - 0.5
  }
  bake(start)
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
  let h = w * (i === 2 ? 0.59 : 0.69)
  for (let j = 0; j < 2; j++) {
    let o = mesh(p, plane, shrub[i], x, h * 0.44, z, w, h, 1)
    o.rotation.y = (j - 0.5) * 1.48
  }
  shadow(p, w * 1.45, w)
}
const walls = [0, 1, 2, 3].map((i) => photo('home' + i))
const siding = photo('m2', 2, 1, 0xbeb6ac)
function house([id, x, z, r, w, d, dist]) {
  let g = place(x, z, r),
    f = d / 2,
    h = pick([3.55, 4.7, 5.6, 5.95]),
    idx = count++ % 4
  block(x, z, w, d, true, r)
  let sx = x + Math.sin(r) * f,
    sz = z + Math.cos(r) * f
  let floor = ground(sx, sz)
  g.position.y = floor - 0.05
  let shop = z > 28 && z < 385 && nearest(sx, sz, mainRoad) < 10.7 && w > 6
  let small = w < 6 || d < 5
  if (small) h = 3.22
  box(g, wood, 0, h / 2 - 0.56, 0, w, h + 1.1, d)
  box(g, gray, 0, -1.6, 0, w + 0.16, 3.61, d + 0.19)
  for (let s of [-1, 1]) {
    let pitch = Math.atan2(1.53, f + 0.54),
      roofSide = group(g, 0, h + 0.67, (s * (f + 0.54)) / 2)
    roofSide.rotation.x = s * pitch
    box(
      roofSide,
      roof,
      0,
      0,
      0,
      w + 0.78,
      0.165,
      Math.hypot(f + 0.54, 1.53) + 0.1,
    )
    box(g, 0x49464a, 0, h - 0.097, s * (f + 0.5), w + 0.95, 0.136, 0.16)
  }
  box(g, 0x48484a, 0, h + 1.48, 0, w + 0.97, 0.24, 0.27)
  // Close the gable with timber panels.
  for (let i = 0; i < 5; i++)
    box(
      g,
      siding,
      0,
      h + 0.13 + i * 0.28,
      0,
      w,
      0.293,
      Math.max(0.16, d * (1 - i * 0.21)),
    )
  if (!shop) {
    let tint = pick([0xc8bda4, 0xa3937a, 0xdfd8c2, 0x928371])
    box(g, tint, 0, h * 0.5, 0, w + 0.018, h - 0.39, d + 0.04)
    for (let s of [-1, 1]) {
      for (let i = 0; i < (h > 4 ? 2 : 1); i++) {
        box(
          g,
          0x353b3c,
          s * w * 0.237,
          1.46 + i * 2.38,
          f + 0.047,
          w * 0.34,
          1.52,
          0.07,
        )
        box(
          g,
          0x594f44,
          s * w * 0.237,
          1.46 + i * 2.38,
          f + 0.1,
          0.052,
          1.6,
          0.1,
        )
        box(
          g,
          dark,
          s * w * 0.237,
          0.68 + i * 2.38,
          f + 0.1,
          w * 0.36,
          0.12,
          0.22,
        )
      }
    }
    box(g, dark, 0, 1.23, f + 0.11, Math.min(w * 0.133, 1.15), 2.39, 0.16)
    if (dist < 24)
      box(g, roof, 0, 2.69, f + 0.37, w + 0.27, 0.12, 1.23).rotation.x = 0.17
  } else {
    let n = Math.max(1, Math.round(w / 11))
    for (let j = 0; j < n; j++)
      mesh(
        g,
        plane,
        shops[(idx + j) % 4],
        w * ((j + 0.5) / n - 0.5),
        1.64,
        f + 0.027,
        w / n,
        2.83,
        1,
      )
    box(g, gray, 0, -0.07, f, w, 0.59, 0.72)
    for (let i of [-1, 1]) {
      box(g, dark, i * (w / 2 - 0.09), 1.52, f + 0.08, 0.18, 3.1, 0.2)
      if (h > 4) {
        box(g, 0xe2dac2, 0, 4, f + 0.03, w, 2.1, 0.07)
        box(g, 0x273036, i * w * 0.24, 4.09, f + 0.1, w * 0.35, 1.35, 0.09)
        for (let j = -5; j <= 5; j++)
          box(
            g,
            dark,
            i * w * 0.24 + w * j * 0.034,
            4.09,
            f + 0.18,
            0.056,
            1.45,
            0.08,
          )
      }
    }
    box(g, 0x3c3d43, 0, h + 1.68, 0, w + 1.3, 0.24, 0.26)
    box(g, dark, 0, 2.96, f + 0.12, w, 0.2, 0.38)
    box(g, roof, 0, 3.09, f + 0.57, w + 0.55, 0.16, 1.46).rotation.x = 0.21
    if (count % 3 !== 0) {
      let a = group(g, -w * 0.33, 2.26, f + 1.02, pi / 2)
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
    let l = group(g, w * 0.34, 2.42, f + 0.84)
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
    if (count % 2) {
      box(g, 0x633820, 0, 0.56, f + 0.75, 2.4, 0.12, 0.62)
      for (let j of [-1, 1]) box(g, dark, j, 0.28, f + 0.75, 0.13, 0.58, 0.48)
      for (let j = -2; j <= 2; j++)
        vase(g, j * 0.46, 0.62, f + 0.75, 0.37 + rand() * 0.32)
    }
    garden(g, w / 2 - 1.1, f + 0.74, 1.9, count % 2)
    if (count % 3 === 0 || id === 777419301 || id === 1219537968) {
      let H = 10 + rand() * 5
      box(g, brick, w * 0.3, H / 2, -1, 1.25, H, 1.25)
      for (let k = 0; k < 4; k++)
        box(g, 0x613c2b, w * 0.3, H - k * 2.4, -1, 1.35, 0.12, 1.35)
      smoke.push(g.localToWorld(new T.Vector3(w * 0.3, H, -1)))
    }
  }
  // A downspout, raised concrete footing, compressor grille and drain hose.
  // The OSM footprint sets the width, depth and orientation of each wall.
  for (let face of [-1, 1, 2]) {
    let side = face !== 2,
      length = side ? d : w
    let wall = group(
      g,
      side ? face * (w / 2 + 0.023) : 0,
      0,
      side ? 0 : -f - 0.033,
      (face * pi) / 2,
    )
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
      cyl(g, 0x655544, k * (w * 0.49), h * 0.472, f + 0.145, 0.062, h + 0.22)
      line(
        g,
        0x625447,
        [k * w * 0.49, h - 0.43, f + 0.145],
        [k * w * 0.49, h - 0.15, f + 0.5],
        0.061,
      )
    }
    let a = group(g, -w * 0.41, 0.37, f + 0.34)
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
  if (shop) chimes(g, 7, Math.min(w * 0.52, 6.8), 2.97, f + 1.13)
  g.userData.tile = [x, z, 160]
}
for (let item of layout.houses) house(item)
// Fill the wooded ridge above the eastern kilns, keeping the residential lots clear.
for (let k = 0; k < 240; k++) {
  const x = 141 + (k % 15) * 6.3 + Math.sin(k) * 3.8,
    z = 221 + Math.floor(k / 15) * 5.4 + Math.cos(k) * 3.7
  if (collides(x, z, 1.5, true) || nearest(x, z, mainRoad) < 15) continue
  let g = place(x, z),
    h = 10 + Math.cos(k * 3.63) * 3.7
  for (let r of [0, pi / 2])
    mesh(
      g,
      plane,
      treeM[k % 3 === 0 ? 1 : 0],
      0,
      h * 0.35,
      0,
      h * 1.2,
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
  [88.6, 58, 1.75],
]) {
  let g = place(x, z, r)
  for (let i = -1; i <= 1; i++) {
    let h = 1.14 + rand() * 0.61
    garden(g, i, 0, h, i === 0 ? 0 : 2)
  }
}
for (let [x, z, r] of [
  [79.8, 65.7, 3.47],
  [95.2, 72, 3.84],
]) {
  let g = place(x, z, r)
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
// Generate rows of rice inside farmland outlines. The crops themselves are an
// artistic interpretation because OSM farmland here does not specify crop type.
const riceTufts = photo('flower2', 1, 1, 0xbec855)
riceTufts.alphaTest = 0.48
riceTufts.side = T.DoubleSide
const rowsByTile = new Map()
for (let [, polygon, landuse] of osm.fields) {
  if (landuse !== 'farmland') continue
  const low = Math.min(...polygon.map((p) => p[1])),
    high = Math.max(...polygon.map((p) => p[1]))
  for (let z = Math.ceil(low) + 0.4; z < high; z += 1.04) {
    let hits = []
    for (let i = 1; i < polygon.length; i++) {
      let [x1, z1] = polygon[i - 1],
        [x2, z2] = polygon[i]
      if (z1 > z !== z2 > z) hits.push(x1 + ((z - z1) * (x2 - x1)) / (z2 - z1))
    }
    hits.sort((a, b) => a - b)
    for (let j = 0; j < hits.length - 1; j += 2) {
      for (let x = hits[j] + 0.73; x < hits[j + 1] - 0.69; x += 1.23) {
        if (
          x < -790 ||
          x > 590 ||
          z < -1390 ||
          z > 590 ||
          (x > 33 && x < 71 && z > -20 && z < 3)
        )
          continue
        let k = Math.floor(x / 48) * 1000 + Math.floor(z / 48)
        if (!rowsByTile.has(k)) rowsByTile.set(k, [])
        rowsByTile.get(k).push([x, z])
      }
    }
  }
}
for (let coords of rowsByTile.values()) {
  let patch = new T.InstancedMesh(plane, riceTufts, coords.length * 2),
    plant = new T.Object3D()
  coords.forEach(([x, z], i) => {
    plant.position.set(x, ground(x, z) + 0.201, z)
    plant.scale.set(1.59, 0.6 + 0.096 * Math.sin(x * z), 1)
    for (let k = 0; k < 2; k++) {
      plant.rotation.y = pi * 0.5 * k + 0.11 * Math.sin(x * z)
      plant.updateMatrix()
      patch.setMatrixAt(i * 2 + k, plant.matrix)
    }
  })
  patch.userData.tile = [coords[0][0], coords[0][1], 99]
  scene.add(patch)
}
rowsByTile.clear()
// Paint faded edge lines on the approach road. The alignment follows the OSM centreline.
for (let i = 1; i < mainRoad.length; i++) {
  let [x, z] = mainRoad[i - 1],
    [X, Z] = mainRoad[i]
  if (z > 11 || z < -1380) continue
  let len = Math.hypot(X - x, Z - z),
    angle = Math.atan2(X - x, Z - z),
    n = Math.ceil(len / 1.5)
  let ink = group(scene)
  for (let s of [-1, 1]) {
    let previous
    for (let j = 0; j <= n; j++) {
      let [u, v] = roadside(
        x + ((X - x) * j) / n,
        z + ((Z - z) * j) / n,
        angle,
        s,
        3.35,
      )
      let p = new T.Vector3(u, ground(u, v) + 0.03, v)
      if (previous) {
        let m = p.clone().lerp(previous, 0.5)
        let mark = box(
          ink,
          0xc9c6b4,
          m.x,
          m.y,
          m.z,
          0.115,
          0.012,
          p.distanceTo(previous) + 0.01,
        )
        mark.rotation.order = 'YXZ'
        mark.rotation.y = angle
        mark.rotation.x = -Math.atan2(p.y - previous.y, len / n)
      }
      previous = p
    }
  }
  bake(ink, false)
  ink.userData.tile = [x, z, 142]
}
// Riverbank shrubs break up the boundary between stone and water.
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
      let g = place(u, v, a)
      g.userData.tile = [u, v, 100]
      for (let s of [-1, 1]) {
        let size = 1 + rand() * 1.87
        let leaf = mesh(
          g,
          plane,
          shrub[2],
          0,
          size * 0.206,
          0,
          size,
          size * 0.58,
          1,
        )
        leaf.rotation.y = s * 0.72
      }
    }
  }
}
let lastPole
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
          let w = 0.23 + rand() * (v > 30 ? 0.45 : 1.05)
          let o = mesh(
            g,
            plane,
            shrub[2],
            rand() * 0.62,
            w * 0.27,
            k * 0.45,
            w,
            w * 0.68,
            1,
          )
          o.rotation.y = rand() * pi
        }
      }
      if (v > 30 && v < 315 && l === 0 && j % 2 === 0) {
        let g = place(a, b, r + pi - s * 0.38)
        g.userData.tile = [a, b, 90]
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
        garden(g, -0.2, 0, 1.49, s > 0 ? 0 : 1)
        bake(g)
      }
      if (
        s === -1 &&
        (!lastPole || Math.hypot(a - lastPole.x, b - lastPole.z) > 24)
      ) {
        let g = place(a, b, r),
          at = g.position
        cyl(g, 0x827c72, 0, 4.3, 0, 0.084, 9, 0.125)
        box(g, 0x353334, 0, 8.17, 0, 2.36, 0.09, 0.09)
        cyl(g, 0x555452, 0.41, 7, 0, 0.25, 0.78)
        for (let k = -1; k <= 1; k++) {
          cyl(g, white, k, 8.35, 0, 0.076, 0.27)
          if (lastPole) {
            let wire = group(scene)
            let point = (t) => [
              at.x + (lastPole.x - at.x) * t + k,
              at.y + (lastPole.y - at.y) * t + 8.41 - Math.sin(t * pi) * 0.61,
              at.z + (lastPole.z - at.z) * t,
            ]
            for (let m = 0; m < 8; m++)
              line(wire, 0x171c20, point(m / 8), point((m + 1) / 8), 0.018, 4)
            bake(wire, false)
            wire.userData.tile = [a, b, 145]
          }
        }
        block(a, b, 0.25, 0.25)
        lastPole = at
        bake(g)
        g.userData.tile = [a, b, 155]
      }
    }
  }
}
export const wheel = place(37, 191)
wheel.position.y += 1.66
for (let k = 0; k < 24; k++) {
  let a = group(wheel)
  a.rotation.x = (k * pi) / 12
  box(a, 0x784629, 0, 2.36, 0, 1.5, 0.14, 0.71)
  if (k % 2 === 0) box(a, dark, 0, 1.14, 0, 0.22, 2.34, 0.17)
  for (let s of [-1, 1]) box(a, dark, s * 0.65, 2.1, 0, 0.12, 0.22, 0.6)
}
bake(wheel)
const mill = place(30, 191)
box(mill, wood, 0, 1.5, 0, 6, 3.6, 5)
box(mill, roof, 0, 3.34, 0, 7, 0.27, 6)
block(30, 191, 6, 5, true)
bake(mill)
const kiln = place(0, 229)
for (let i = 0; i < 5; i++) {
  ball(kiln, brick, 0, i * 0.62, -i * 2, 3.1, 2.35, 1.98, true)
  ball(kiln, 0x221912, 0, i * 0.62, -i * 2 + 1, 0.98, 1.62, 1)
}
box(kiln, brick, 0, 4.2, -8, 1.55, 8, 1.55)
block(0, 225, 6, 11, true)
bake(kiln)
export const festival = place(52, -13)
for (let s of [-1, 1]) {
  box(festival, 0xa23519, 4 * s, 2.26, 0, 0.34, 4.52, 0.34)
  for (let i = 0; i < 4; i++)
    ball(festival, lamp, s * (1 + i * 0.81), 3.59, 0, 0.27, 0.39, 0.27, true)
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
chimes(festival, 14, 7.7, 3.17, 0)
for (let [x, z] of [
  [89, 79],
  [99.6, 79],
  [123, 123],
  [107, 155],
  [72, 48],
  [75, -49],
  [82, 203],
  [74, 247],
  [49, 293],
  [-219, -570],
  [-334, -862],
  [121, 72],
]) {
  for (let i = 0; i < 4; i++) {
    let can = i > 1,
      g = place(x + (i % 2) * 0.58, z + (can ? 0.52 : 0), rand() * 0.23)
    if (can) {
      cyl(g, i === 2 ? 0xdf2821 : blue, 0, 0.184, 0, 0.12, 0.36)
      cyl(g, 0xdbdcda, 0, 0.36, 0, 0.119, 0.035)
      cyl(g, white, 0, 0.15, 0, 0.124, 0.08)
    } else {
      box(g, 0xb67639, 0, 0.29, 0, 0.55, 0.58, 0.55)
      for (let s of [-1, 1]) {
        box(g, 0xe5a75c, 0, 0.3, s * 0.28, 0.071, 0.68, 0.034).rotation.z = 0.77
        box(g, 0xd8a05f, 0, 0.3 + s * 0.234, 0, 0.59, 0.07, 0.59)
      }
    }
    bake(g)
    breakables.push({ g, x: g.position.x, z: g.position.z, can })
  }
}
// Festival booths and the riverside rest area.
export const vendors = []
for (let [x, z, r] of [
  [88, 56, -1.3],
  [69, 14, 1.7],
  [-211, -554, -1.5],
  [81, 227, 1.6],
]) {
  let g = place(x, z, r)
  box(g, 0x882021, 0, 1, 0, 1.17, 2, 0.83)
  box(g, 0x48433e, 0, 0.076, 0, 1.22, 0.15, 1)
  mesh(g, plane, photo('fete0'), 0, 1.06, 0.42, 1.16, 1.87, 1)
  shadow(g, 2, 2)
  block(x, z, 0.91, 1.1)
  bake(g)
  vendors.push(g.position)
}
const stalls = []
for (let i = 0; i < 3; i++) stalls.push(photo('fete' + (1 + i)))
for (let s of [-1, 1])
  for (let j = 0; j < 3; j++) {
    let x = 52 + (7 + j * 4.4) * s,
      g = place(x, -14, -s * 0.18)
    box(g, dark, 0, 1.33, -0.22, 4.02, 2.69, 2.09)
    mesh(g, plane, stalls[s === 1 ? j : 2 - j], 0, 1.81, 0.84, 3.98, 1.91, 1)
    box(g, 0x72482c, 0, 0.89, 0.95, 4.21, 0.13, 0.83)
    box(g, wood, 0, 0.39, 0.84, 4, 0.81, 0.19)
    box(
      g,
      j % 2 ? 0x1b3343 : 0x8a241e,
      0,
      2.84,
      0,
      4.27,
      0.17,
      3.14,
    ).rotation.x = 0.09
    for (let k of [-1, 1]) {
      box(g, dark, k * 1.98, 1.33, 1, 0.08, 2.76, 0.09)
      ball(g, lamp, k * 1.8, 2.33, 1.25, 0.21, 0.29, 0.21, true)
    }
    block(x, -14, 4, 2.7, true)
    bake(g)
  }
const cable = group(scene)
for (let j = 0; j < 2; j++)
  for (let i = 0; i <= 24; i++) {
    let x = i * 1.34 + 36,
      z = -12 - j * 5,
      y = ground(50, z) + 4.2 + 0.006 * (x - 50) ** 2
    if (i > 0)
      line(
        cable,
        dark,
        [x - 1.34, ground(50, z) + 4.2 + 0.006 * (x - 51.34) ** 2, z],
        [x, y, z],
        0.019,
      )
    if (i % 24 === 0) cyl(cable, dark, x, y - 2.9, z, 0.08, 6)
    cyl(cable, 0x272625, x, y - 0.23, z, 0.093, 0.47)
    ball(
      cable,
      i % 2 ? lamp : 0xffe3bf,
      x,
      y - 0.25,
      z,
      0.186,
      0.221,
      0.186,
      true,
    )
  }
bake(cable)
export const depot = place(70, 8, pi * 0.5)
box(depot, wood, 0, 0.62, 0, 1.54, 1.25, 1.1)
for (let y of [0.1, 1.16]) box(depot, 0x694322, 0, y, 0, 1.65, 0.123, 1.17)
sign(depot, '取扱注意', 0, 0.65, 0.56, 1.16, 0.44, '#d2bd8f', '#82261b', false)
bake(depot)
// Join static props by geometry and material. Dynamic items keep their own transforms.
export const glow = new T.SpriteMaterial({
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
function optimize() {
  const batch = new Map(),
    dynamic = new Set([wheel, ...bells, ...breakables.map((b) => b.g)]),
    lamps = []
  scene.updateMatrixWorld(true)
  function walk(o) {
    if (dynamic.has(o) || o.isInstancedMesh) return
    if (o.material === lamp) lamps.push(o.getWorldPosition(new T.Vector3()))
    if (o.isMesh && !o.material.vertexColors) {
      let k =
        Math.floor(o.matrixWorld.elements[12] / 95) +
        'x' +
        Math.floor(o.matrixWorld.elements[14] / 95) +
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
  for (let list of batch.values()) {
    if (list.length < 3) continue
    let first = list[0],
      combined = new T.InstancedMesh(
        first.geometry,
        first.material,
        list.length,
      )
    combined.castShadow = first.castShadow
    combined.receiveShadow = first.receiveShadow
    list.forEach((o, i) => {
      combined.setMatrixAt(i, o.matrixWorld)
      o.removeFromParent()
    })
    combined.computeBoundingSphere()
    let center = combined.boundingSphere.center
    combined.userData.tile = [
      center.x,
      center.z,
      treeM.includes(first.material) ? 320 : 165,
    ]
    scene.add(combined)
  }
  for (let p of lamps) {
    let light = new T.Sprite(glow)
    light.position.copy(p)
    light.scale.setScalar(1.86)
    scene.add(light)
  }
}
optimize()
scene.updateMatrixWorld(true)
for (const o of scene.children) {
  if (o.userData.tile) {
    o.updateMatrix()
    o.matrixAutoUpdate = false
    o.matrixWorldAutoUpdate = false
  }
}
const scenery = scene.children.filter((o) => o.userData.tile)
let lastX = -10000,
  lastZ = -10000
export function cull(x, z) {
  if (Math.hypot(lastX - x, lastZ - z) < 7) return
  lastX = x
  lastZ = z
  for (let o of scenery) {
    let [a, b, r] = o.userData.tile
    o.visible = (x - a) ** 2 + (z - b) ** 2 < r * r
  }
}
