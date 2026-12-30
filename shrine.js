// 岳神社, Imari • OSM node 7254755078 / stairs way 163461708.
// Plan and construction: https://www.city.imari.lg.jp/2942.htm
// Approach and interior: https://imari-ookawachiyama.com/history-walk/gongendake-temple/
// The shaded trail follows the local DEM. Its landings and the shape of the
// outcrop are approximations, not a survey of individual steps or of the rock.
import {
  T,
  scene,
  group,
  mesh,
  shadow,
  box,
  cyl,
  line,
  ball,
  bake,
  sign,
  photo,
  texture,
  ground,
} from './engine.js'
import { osm, nearest, adjustGround, registerFloor } from './terrain.js'
import { shadeGround } from './groundShade.js'
import { block, overhang, collides, roadMargin } from './collision.js'
import { flights, layStairs, stairLevel } from './shrineSteps.js'
import { underTree } from './nearTrees.js'

const { sin, cos, abs, max, min, hypot, PI } = Math
const sides = [-1, 1]
const path = osm.roads.find(([id]) => id === 163461708)[1]
const X = 452.8,
  Z = 393.2,
  terrace = 180.84,
  deck = 0.24
export const shrine = { x: X + 0.875, z: Z + 0.45, y: terrace + deck }
let seed = 7254755078
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const pick = (a) => a[Math.floor(rand() * a.length)]
const smooth = T.MathUtils.smoothstep

export function isShrineTree(x, z) {
  if (x < 414 || x > 472 || z < 308 || z > 414) return false
  return (
    hypot(x - X, z - Z) < 16.7 ||
    hypot(x - 430, z - 317) < 6.4 ||
    nearest(x, z, path) < 3.96
  )
}

export function gradeShrine() {
  layStairs(path, ground, terrace)
  for (let z = 312; z <= 406; z++)
    for (let x = 419; x <= 468; x++) {
      const y = ground(x, z)
      const shelf = max(abs(x - X) - 9, abs(z - (Z + 0.81)) - 6.21)
      let h = y + (terrace - y) * (1 - smooth(shelf, 0, 5))
      let distance = Infinity,
        v,
        flight
      for (const f of flights) {
        const u = (x - f.x) * f.s + (z - f.z) * f.c
        const t = max(0, min(f.length, u))
        const d = hypot(x - f.x - f.s * t, z - f.z - f.c * t)
        if (d >= distance) continue
        distance = d
        flight = f
        v = u
      }
      if (distance < 4.7) {
        // Excavate beneath the slabs, leaving the cross street untouched.
        const lower = flight === flights[0]
        const a = lower ? smooth(v, 2.06, 3.17) : 1
        const b = 1 - smooth(distance, lower ? 2.26 : 1.79, lower ? 4.7 : 3.31)
        const level = stairLevel(flight, v, 0.38)
        const apron =
          flight === flights.at(-1)
            ? smooth(v, flight.end - 0.212, flight.length + 0.476)
            : 0
        h += (level - 0.185 + 0.185 * apron - h) * a * b
      }
      if (abs(h - y) > 0.0004) adjustGround(x, z, h - y)
    }
  // The floor is open to visitors. Give it the close indoor camera, but no
  // pottery-shop interaction. The entrance lies in bay two from the east.
  registerFloor(X, Z - 2.2, PI, 7, 4.4, terrace + deck).shrine = true
}

function tile(x, y, z, radius, angle = 0) {
  const g = group(scene, x, y, z, angle)
  g.userData.tile = [x, z, radius]
  return g
}

// Use the existing timber and road scans at their physical scale. Attenuate
// contrast in the wood grain so mortar, board edges, end grain and the colour
// of each piece carry the detail. On the cavern the faces point in every
// direction; three projections keep the rock from stretching under the lip.
const finishes = new Map()
function surface(kind) {
  if (finishes.has(kind)) return finishes.get(kind)
  const bark = kind === 'bark',
    wood = kind === 'wood' || bark,
    cliff = kind === 'crag'
  const m = photo(wood ? 'm2' : 'land0')
  m.vertexColors = true
  if (!cliff) {
    m.bumpMap = m.map
    m.bumpScale = bark ? 0.00231 : wood ? 0.00046 : 0.00181
  }
  m.customProgramCacheKey = () => 'shrine-' + kind
  m.onBeforeCompile = (shader) => {
    if (cliff) {
      const varying = 'varying vec3 rockPoint; varying vec3 rockSides;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          rockPoint=position*.441;
          rockSides=normal*normal;`,
        )
      shader.fragmentShader = varying + shader.fragmentShader
    }
    const sample = cliff
      ? `
      vec3 weights=rockSides*rockSides;
      weights/=dot(weights,vec3(1.));
      vec3 w=rockPoint+.043*sin(rockPoint.yzx*4.41);
      vec3 stone=texture2D(map,w.yz).rgb*weights.x+
                 texture2D(map,w.xz).rgb*weights.y+
                 texture2D(map,w.xy).rgb*weights.z;
      vec3 large=w*.27;
      float rockTone=texture2D(map,large.yz).g*weights.x+
                     texture2D(map,large.xz).g*weights.y+
                     texture2D(map,large.xy).g*weights.z;
    `
      : `
      vec3 stone=texture2D(map,vMapUv).rgb;
      float rockTone=texture2D(map,vMapUv*.372+.485).g;
    `
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      bark
        ? `
        vec2 barkUV=vMapUv*vec2(1.31,.733);
        barkUV.x+=.0053*sin(21.4*barkUV.y)+.0021*sin(41.82*barkUV.y);
        vec3 fibre=texture2D(map,barkUV).rgb;
        float spots=texture2D(map,barkUV.yx*1.682).g;
        vec3 tint=clamp(.283+fibre*vec3(8.3,10.2,11.8),.212,1.812);
        diffuseColor.rgb*=tint;
        diffuseColor.rgb+=vec3(.037,.055,.028)*smoothstep(.123,.212,spots);
      `
        : wood
          ? `
        vec3 grain=texture2D(map,vMapUv).rgb*vec3(10.,14.8,18.2);
        diffuseColor.rgb*=clamp(.647+.362*grain,.645,1.46);
      `
          : sample +
            `
        float moss=1.-smoothstep(.054,.119,rockTone*.846+.154*stone.r);
        vec3 base=stone*vec3(6.29,6.86,7.45)+vec3(.197,.222,.264);
        diffuseColor.rgb*=mix(base,vec3(.41,.491,.165),.802*moss);
        float bloom=smoothstep(.176,.292,rockTone+.169*stone.g);
        diffuseColor.rgb+=vec3(.146,.173,.151)*bloom;
      `,
    )
  }
  if (kind === 'paving') shadeGround(m)
  finishes.set(kind, m)
  return m
}
function finish(g, kind) {
  const grain = []
  if (kind === 'wood') {
    const q = new T.Quaternion(),
      v = new T.Vector3()
    let end = 0
    g.traverse((o) => {
      if (!o.isMesh || o.material.vertexColors) return
      // Rotate the long axis with every board, beam and rafter.
      const { x, y, z } = o.scale
      v.set(
        x >= y && x >= z ? 1 : 0,
        y > x && y >= z ? 1 : 0,
        z > x && z > y ? 1 : 0,
      ).applyQuaternion(o.getWorldQuaternion(q))
      const a = abs(v.x),
        b = abs(v.y),
        c = abs(v.z)
      end += o.geometry.attributes.position.count
      grain.push({ end, axis: a > b && a > c ? 0 : c > b ? 2 : 1 })
    })
  }
  const o = bake(g)
  if (!o || !kind) return
  o.material = surface(kind)
  if (kind === 'crag') return
  const geo = o.geometry
  const { position: p, normal: n } = geo.attributes
  const uv = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
  let piece = 0
  for (let i = 0; i < p.count; i++) {
    const nx = abs(n.getX(i)),
      ny = abs(n.getY(i)),
      nz = abs(n.getZ(i))
    const normal = ny > nx && ny > nz ? 1 : nx > nz ? 0 : 2
    if (kind === 'bark') {
      uv.setXY(i, geo.attributes.uv.getX(i) * 0.862, p.getY(i) / 2.046)
    } else if (grain.length) {
      if (i >= grain[piece].end) piece++
      const axis = grain[piece].axis
      const along = normal === axis ? (axis + 1) % 3 : axis,
        across = 3 - along - normal
      uv.setXY(
        i,
        p.getComponent(i, across) * 0.296 + ((piece * 0.539) % 1),
        p.getComponent(i, along) * 0.527 + ((piece * 0.311) % 1),
      )
    } else if (normal === 1) uv.setXY(i, p.getX(i) / 1.305, p.getZ(i) / 1.305)
    else
      uv.setXY(
        i,
        (normal === 0 ? p.getZ(i) : p.getX(i)) / 1.305,
        p.getY(i) / 1.305,
      )
  }
  geo.setAttribute('uv', uv)
}
const stones = [0x797669, 0x79786e, 0x787466, 0x7f7d73, 0x8a8779, 0x68685b]
const moss = [0x636235, 0x464c29, 0x524d35, 0x3c442a]
const timber = [0xa29380, 0x938271, 0x94836f, 0x867564, 0x8e7f70, 0x8e7966]
const beam = 0x75614e,
  beamEnd = 0x594534
const dark = 0x2d2a26,
  bronze = 0x564535,
  copper = 0x53655f
const oldRock = [0x55544b, 0x69655c, 0x656052, 0x716d5f]

function plank(g, c, a, b, w, d) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const o = box(
    g,
    c,
    ...start.clone().lerp(end, 0.5),
    w,
    start.distanceTo(end),
    d ?? w,
  )
  o.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    end.sub(start).normalize(),
  )
  return o
}

// A narrow grip on the downhill right, with breaks on the level landings.
function handrail(g, f, r) {
  const u = -0.931
  const runs = []
  let first = f.start
  for (const { v, d } of f.treads) {
    if (d < 1) continue
    runs.push([first, v + 0.32])
    first = v + d
  }
  runs.push([first, f.end])
  for (const [v, V] of runs) {
    const a = stairLevel(f, v, 0.3) - f.y + 0.81,
      b = stairLevel(f, V, 0.3) - f.y + 0.81
    line(g, 0x463b36, [u, a, v], [u, b, V], 0.034, 8)
    const n = Math.ceil((V - v) / 1.92)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        h = a + (b - a) * t,
        z = v + (V - v) * t
      const low = stairLevel(f, z, 0.1) - f.y - 0.3
      cyl(g, 0x8b8c84, u, (low + h) * 0.5, z, 0.026, h - low, 0.028, 7)
      cyl(g, 0x40413d, u, h - 0.04, z, 0.04, 0.056, 0.04, 7)
    }
    block(...f.at((v + V) * 0.5, u), 0.065, V - v, false, r, 0.91)
  }
}

function approach() {
  for (let i = 0; i < flights.length; i++) {
    const f = flights[i],
      r = Math.atan2(f.s, f.c)
    const g = tile(f.x, f.y, f.z, 90, r)
    const iron = group(g)
    const half = i === 0 ? 0.986 : 0.875
    for (const [j, { v, d, y }] of f.treads.entries()) {
      const end = y - f.y
      const n = d > 1 || (j + i) % 5 === 0 ? 1 : 2 + (j % 4 === 0 ? 1 : 0)
      const width = half + rand() * 0.026
      let u = -width
      for (let k = 0; k < n; k++) {
        const b =
          k === n - 1
            ? width
            : width * ((2 * (k + 1)) / n - 1) + (rand() - 0.5) * 0.2
        box(
          g,
          pick(stones),
          (b + u) / 2,
          end - 0.252,
          v + d / 2,
          b - u - 0.005,
          0.5,
          d,
        )
        if (k) box(g, 0x454439, u, end - 0.022, v + d / 2, 0.018, 0.028, d)
        u = b
      }
      box(g, 0x454538, 0, end - 0.021, v + d - 0.013, 2 * width, 0.041, 0.024)
      if (rand() < 0.84) {
        const side = pick(sides)
        ball(
          g,
          pick(moss),
          side * (width - 0.017),
          end - 0.024,
          v + 0.08,
          0.09,
          0.034,
          0.16,
        )
      }
      if (i > 0 && j % 2 === 0) {
        const side = pick(sides)
        const rad = 0.19 + rand() * 0.22
        const u = side * (rad + 1.12)
        const h = ground(...f.at(v, u)) - f.y
        ball(
          g,
          pick(oldRock),
          u,
          h,
          v,
          rad,
          rad * 0.84,
          rad * 1.62,
        ).rotation.x = rand() * 0.5 - 0.3
        ball(
          g,
          pick(moss),
          u,
          h + rad * 0.48,
          v,
          rad * 0.92,
          rad * 0.47,
          rad * 1.33,
        )
      }
    }
    // Across a change of direction the slab is centred on the shared node.
    // The substrate below it masks the shallow wedges on the outside bend.
    const rest = f.length - f.end
    const next = flights[i + 1]
    const turn = next ? Math.atan2(next.s, next.c) - r : 0
    const joint = group(g, 0, f.top - f.y, f.length, turn / 2)
    box(
      joint,
      pick(stones),
      0,
      -0.237,
      (0.655 - rest) / 2,
      1.816,
      0.465,
      rest + 0.68,
    )
    box(
      joint,
      pick(oldRock),
      0,
      -0.263,
      (0.655 - rest) / 2,
      1.89,
      0.48,
      rest + 0.927,
    )
    if (i) handrail(iron, f, r)
    if (!i) {
      box(g, pick(stones), 0, -0.163, f.start - 0.182, 2.01, 0.33, 0.36)
      box(
        g,
        pick(stones),
        0,
        f.top - f.y - 0.295,
        f.end + 0.662,
        3.81,
        0.54,
        1.31,
      )
    }
    if (!next) {
      box(g, 0x8a887e, 0, f.top - f.y - 0.176, f.length + 1.26, 2.3, 0.36, 1.23)
      box(g, 0x8f8b7e, 0, f.top - f.y - 0.178, f.length + 2.08, 2.29, 0.36, 0.4)
    }
    finish(iron)
    finish(g, 'paving')
  }
}
export function createShrine() {
  grove()
  understory()
  shelter()
  court()
  entrance()
  approach()
  copse()
}

// A hand-twisted rope sags between the collars. Straw skirts are made from
// short, irregular bundles so that the lower hem breaks up against the trees.
function straw(g, half, h, sag, z, spread = 0.47) {
  const point = (u, s) => [
    half * u,
    h - sag * (1 - u * u) + 0.014 * cos(s),
    z + 0.013 * sin(s),
  ]
  for (const k of [0, PI])
    for (let i = 0; i < 32; i++) {
      const theta = k + i * 0.98
      line(
        g,
        k ? 0xab824f : 0xc5a572,
        point(i / 16 - 1, theta),
        point((i + 1) / 16 - 1, theta + 0.98),
        0.029,
        5,
      )
    }
  for (const u of [-spread, 0, spread]) {
    const [x, y] = point(u, 0)
    cyl(g, 0xba9258, x, y - 0.21, z, 0.023, 0.337, 0.139, 10)
    cyl(g, 0x866541, x, y - 0.068, z, 0.042, 0.036)
    for (let k = 0; k < 11; k++) {
      const a = k * 0.57
      line(
        g,
        pick([0xb9975f, 0xc5a366, 0xdfc38a]),
        [x + 0.032 * sin(a), y - 0.09, z + 0.032 * cos(a)],
        [x + 0.146 * sin(a), y - 0.374 - rand() * 0.082, z + 0.146 * cos(a)],
        0.009,
        4,
      )
    }
  }
}

function lantern(g, x, y, z) {
  const a = group(g, x, y, z)
  box(a, pick(stones), 0, 0.047, 0, 0.828, 0.218, 0.828)
  for (const [h, t, b, d] of [
    [0.214, 0.318, 0.416, 0.174],
    [0.34, 0.22, 0.318, 0.116],
    [0.678, 0.133, 0.179, 0.616],
    [1.031, 0.198, 0.168, 0.104],
    [1.125, 0.342, 0.182, 0.11],
    [1.218, 0.346, 0.35, 0.085],
    [1.712, 0.483, 0.5, 0.06],
    [1.794, 0.229, 0.456, 0.107],
    [1.886, 0.114, 0.229, 0.124],
    [1.982, 0.171, 0.073, 0.096],
    [2.053, 0.149, 0.166, 0.081],
    [2.172, 0.027, 0.136, 0.173],
  ])
    cyl(a, pick(stones), 0, h, 0, t, d, b, 6).rotation.y = PI / 6
  for (let j = 0; j < 6; j++) {
    const u = group(a, 0, 0, 0, (j * PI) / 3)
    box(u, pick(stones), 0, 1.46, 0.21, 0.073, 0.429, 0.08)
    box(u, pick(moss), 0, 1.763, 0.372, 0.243, 0.035, 0.112).rotation.x = 0.37
  }
  cyl(a, 0x56554c, 0, 1.465, 0, 0.126, 0.412, 0.122, 6)
}

function komainu(g, side) {
  const a = group(g, side * 2.204, 0, -0.13)
  box(a, 0x7b7a71, 0, -0.318, 0, 1.071, 1.36, 1.063)
  box(a, 0xaba99d, 0, 0.539, 0, 0.772, 0.466, 0.741)
  box(a, 0x858278, 0, 0.79, 0, 0.885, 0.13, 0.85)
  const lion = group(a, 0, 0.853, 0, side * 0.76)
  const c = 0x9f9d92
  ball(lion, c, 0, 0.39, 0.036, 0.229, 0.38, 0.302).rotation.x = -0.329
  ball(lion, 0x98988e, 0, 0.676, -0.116, 0.234, 0.242, 0.238)
  ball(lion, c, 0, 0.655, -0.29, 0.166, 0.097, 0.129)
  ball(lion, 0x747568, 0, 0.705, -0.373, 0.091, 0.063, 0.051)
  ball(lion, 0x85857c, 0, 0.566, -0.287, 0.157, 0.052, 0.118).rotation.x =
    side * 0.17
  for (const s of sides) {
    ball(lion, 0x89897e, s * 0.159, 0.213, 0.172, 0.133, 0.173, 0.147)
    cyl(lion, c, s * 0.117, 0.215, -0.182, 0.085, 0.37, 0.064, 7).rotation.x =
      -0.16
    ball(lion, 0x959589, s * 0.117, 0.056, -0.245, 0.089, 0.062, 0.123)
    ball(lion, 0x66685b, s * 0.099, 0.752, -0.288, 0.042, 0.028, 0.035)
    ball(lion, c, s * 0.12, 0.79, -0.272, 0.096, 0.037, 0.059).rotation.z =
      s * 0.34
    for (let j = 0; j < 6; j++) {
      const a = j * 0.452 - 0.94
      ball(
        lion,
        j % 2 ? c : 0x8e8c83,
        s * 0.223 * cos(a),
        0.686 + 0.216 * sin(a),
        -0.102,
        0.087,
        0.096,
        0.116,
      )
    }
  }
  ball(lion, 0x858678, 0, 0.422, 0.33, 0.118, 0.222, 0.092).rotation.x = 0.33
  ball(lion, c, 0, 0.632, 0.326, 0.127, 0.155, 0.118).rotation.x = -0.51
}

function entrance() {
  const f = flights[0],
    r = Math.atan2(f.s, f.c),
    v = f.length - 0.8
  const [x, z] = f.at(v)
  const root = tile(x, f.top, z, 128, r)
  const stone = group(root),
    fittings = group(root)
  const solid = (u, t, w, d, h) => block(...f.at(v + t, u), w, d, false, r, h)
  for (const side of sides) {
    const pillar = group(stone, side * 1.412, 0, 0)
    pillar.rotation.z = side * 0.041
    cyl(pillar, 0x98968d, 0, 1.47, 0, 0.167, 3.56, 0.205, 15)
    cyl(pillar, 0x81817a, 0, 3.188, 0, 0.216, 0.073, 0.181)
    cyl(pillar, 0xa8a698, 0, 3.243, 0, 0.218, 0.059)
    cyl(stone, 0x888982, side * 1.405, 0.026, 0, 0.316, 0.158, 0.344)
    // Tapered wedges lock the lower tie beam into the stone uprights.
    box(
      stone,
      0x79746b,
      side * 1.541,
      2.912,
      0,
      0.218,
      0.089,
      0.151,
    ).rotation.z = -side * 0.095
    solid(side * 1.408, 0, 0.515, 0.527, 3.6)
    komainu(stone, side)
    solid(side * 2.204, -0.13, 1, 0.98, 2.15)
    const [lx, lz] = f.at(v + 2.7, side * 1.74)
    lantern(stone, side * 1.74, ground(lx, lz) - f.top, 2.7)
    solid(side * 1.74, 2.7, 0.785, 0.785, 2.17)
    for (let k = 0; k < 5; k++) {
      const t = k * 0.675 - 3.473,
        u = side * (1.584 + rand() * 0.145)
      const y = ground(...f.at(v + t, u)) - f.top
      const top = -0.32 + 0.235 * (t + 1.8)
      const h = max(0.24, top - y + 0.34)
      const stoneH = pick([0.57, 0.69, 0.86]) * h
      const tilt = rand() * 0.45 - 0.225
      for (let j = 0; j < 2; j++) {
        const rock = ball(
          stone,
          pick(oldRock),
          u + (j - 0.45) * 0.266,
          y + (j + 0.21) * h * 0.453,
          t,
          0.613 + rand() * 0.167,
          stoneH * 0.69,
          0.468 + rand() * 0.172,
        )
        rock.rotation.set(tilt + j * 0.223, k * 1.21 + j * 0.687, tilt)
      }
      ball(
        stone,
        pick(moss),
        u,
        y + 0.83 * h,
        t,
        0.445,
        h * 0.114,
        0.328,
      ).rotation.set(tilt + 0.291, k * 0.321, tilt)
    }
    solid(side * 1.748, -2.12, 1.19, 3.08, 1.23)
    const [ox, oz] = f.at(v + 1.03, side * 3.16)
    const h = ground(ox, oz) - f.top
    if (side < 0) {
      box(stone, 0x838279, side * 3.16, h + 0.71, 1.03, 0.286, 1.586, 0.284)
      solid(side * 3.16, 1.03, 0.291, 0.288, 1.59)
    } else {
      // のど地蔵, on the left as visitors enter (市広報 2002年6月 p.21).
      const altar = group(stone, 3.16, h, 0.667, 0.28)
      box(altar, 0x69685e, 0, 0.264, 0, 0.888, 0.852, 0.719)
      box(altar, 0x7e7b70, 0, 0.713, 0, 0.947, 0.116, 0.742)
      ball(altar, 0x595951, 0, 1.217, 0.106, 0.31, 0.667, 0.127, true)
      ball(altar, 0x858276, 0, 0.831, -0.054, 0.258, 0.127, 0.213)
      cyl(altar, 0x948e7e, 0, 1.097, -0.013, 0.111, 0.402, 0.193, 8)
      ball(altar, 0x989382, 0, 1.427, -0.062, 0.117, 0.138, 0.111, true)
      for (const s of sides)
        line(
          altar,
          0x918976,
          [s * 0.128, 1.057, -0.081],
          [s * 0.018, 1.188, -0.163],
          0.049,
          6,
        )
      solid(3.16, 0.667, 0.932, 0.755, 1.929)
      sign(
        root,
        'のど地蔵',
        3.056,
        h + 0.414,
        0.304,
        0.169,
        0.462,
        '#4c4c46',
        '#d7ccb0',
      ).rotation.y = PI + 0.28
    }
  }
  box(stone, 0x98938a, 0, 2.72, 0, 4.208, 0.284, 0.215)
  box(stone, 0x605b52, 0, 3.273, 0, 3.987, 0.122, 0.303)
  // Two distinct curved courses, with the kasagi rising toward its tips.
  for (let i = -6; i < 6; i++) {
    const p = (j, h) => [j * 0.398, h + 0.277 * (j / 6) ** 4, 0]
    plank(stone, 0x85847a, p(i, 3.401), p(i + 1, 3.401), 0.16, 0.356)
    plank(stone, 0x939184, p(i, 3.549), p(i + 1, 3.549), 0.188, 0.448)
  }
  box(stone, 0x706f67, 0, 3.104, -0.148, 0.57, 0.919, 0.112)
  sign(
    root,
    '岳神社',
    0,
    3.111,
    -0.208,
    0.424,
    0.797,
    '#55554d',
    '#c5ad78',
  ).rotation.y = PI
  for (const s of sides) {
    box(stone, 0x87857b, s * 0.256, 3.11, -0.207, 0.071, 0.972, 0.092)
    box(stone, 0x7d7b71, 0, 3.11 + s * 0.437, -0.208, 0.636, 0.068, 0.093)
  }
  straw(fittings, 1.314, 2.831, 0.372, -0.174)
  overhang(x, z, 4.586, 0.454, r, f.top + 2.57, f.top + 3.873)
  // Small vermilion votive cabinet beside the lower flight.
  const red = group(fittings, -1.465, 0.035, 1.376, 0.42)
  box(stone, 0x68665c, -1.466, -0.048, 1.376, 0.822, 0.645, 0.66)
  box(red, 0x843222, 0, 0.655, 0, 0.644, 0.793, 0.405)
  box(red, dark, 0, 0.733, -0.211, 0.453, 0.453, 0.04)
  for (const s of sides)
    box(red, 0x9b3828, s * 0.111, 0.723, -0.241, 0.028, 0.477, 0.036)
  box(red, 0x723422, 0, 0.413, -0.207, 0.578, 0.048, 0.147)
  for (const s of sides)
    box(red, 0x3d3c36, s * 0.214, 1.059, 0, 0.468, 0.073, 0.584).rotation.z =
      -s * 0.372
  solid(-1.466, 1.376, 0.866, 0.718, 1.223)
  // A roadside waymarker, separate from the carved lintel tablet.
  const t = 3.47,
    u = -3.476
  const [sx, sz] = f.at(t, u)
  const h = ground(sx, sz) - f.top
  box(fittings, 0x534436, u, h + 0.617, t - v + 0.097, 0.103, 1.42, 0.106)
  box(fittings, 0x4d3d34, u, h + 1.118, t - v, 1.25, 0.337, 0.076)
  sign(
    root,
    '岳神社入口',
    u,
    h + 1.118,
    t - v - 0.041,
    1.202,
    0.288,
    '#40352d',
    '#e1d8c4',
    false,
  ).rotation.y = PI
  solid(u, t - v, 0.177, 0.172, 1.32)
  finish(stone, 'stone')
  finish(fittings)
}

// Flat faces of the sheet roof and gable boards share a two-sided batch.
function sheet(g, c, points) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  geo.setIndex(points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3])
  geo.computeVertexNormals()
  mesh(g, geo, c, 0, 0, 0)
}
function finishSheets(g) {
  const metal = bake(g)
  metal.material = metal.material.clone()
  metal.material.side = T.DoubleSide
}

function roofs(g, wood) {
  // Hipped on the east. At the west end the hip stops part way up,
  // exposing the triangular gable and a pair of projecting bargeboards.
  const low = 2.93,
    ridge = 4.436
  const edge = (t, side, west) => [
    west ? -4.269 + 0.811 * min(1, t * 2) : 4.269 - 2.941 * t,
    low + (ridge - low) * t - 0.164 * sin(PI * t),
    side * 2.995 * (1 - t),
  ]
  const panels = [0x59615f, 0x5d6461, 0x606867, 0x596463]
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const a = j / 4,
        b = (j + 1) / 4
      const l = edge(a, s, true),
        r = edge(a, s, false)
      const L = edge(b, s, true),
        R = edge(b, s, false)
      sheet(g, pick(panels), [l, r, R, L])
      if (j < 2) sheet(g, 0x555d5c, [l, L, edge(b, 0, true), edge(a, 0, true)])
      if (j < 3)
        sheet(g, 0x535e5d, [r, edge(a, 0, false), edge(b, 0, false), R])
      else sheet(g, 0x535e5d, [r, edge(a, 0, false), R])
      for (const [p, q] of [
        [l, L],
        [r, R],
      ]) {
        plank(g, copper, p, q, 0.126, 0.127)
        plank(
          g,
          0x47504b,
          [p[0], p[1] + 0.067, p[2]],
          [q[0], q[1] + 0.067, q[2]],
          0.044,
          0.052,
        )
      }
      for (let k = -9; k <= 9; k++) {
        const x = k * 0.442
        if (x < L[0] || x > R[0]) continue
        plank(
          g,
          0x4d5857,
          [x, l[1] + 0.014, l[2]],
          [x, L[1] + 0.014, L[2]],
          0.026,
          0.025,
        )
      }
    }
    box(g, 0x3d4746, 0, 2.913, s * 2.99, 8.647, 0.104, 0.082)
    box(wood, beamEnd, 0, 2.821, s * 2.912, 8.36, 0.147, 0.159)
    box(wood, beam, 0, 2.686, s * 2.239, 7.684, 0.231, 0.228)
    box(g, 0x414844, s * 4.271, 2.91, 0, 0.118, 0.113, 6.108)
    box(wood, beamEnd, s * 4.132, 2.823, 0, 0.18, 0.15, 5.767)
    box(wood, beam, s * 3.524, 2.682, 0, 0.231, 0.215, 5.22)
    // Exposed ends of the rafters above the open walls.
    for (let j = -12; j <= 12; j++) {
      const x = j * 0.305
      plank(
        wood,
        beam,
        [x, 2.767, s * 2.872],
        [x, 3.172, s * 1.62],
        0.079,
        0.108,
      )
    }
    for (let j = -8; j <= 8; j++) {
      const z = j * 0.301
      plank(
        wood,
        beam,
        [s * 4.114, 2.798, z],
        [s * 3.244, 3.131, z],
        0.075,
        0.106,
      )
    }
    sheet(g, 0x526661, [
      edge(0.5, s, true),
      edge(1, s, true),
      edge(0.5, 0, true),
    ])
    plank(
      wood,
      0xb5a17c,
      [-3.505, 3.399, 1.496 * s],
      [-3.505, 4.395, 0],
      0.169,
      0.118,
    )
    plank(
      g,
      0x55615c,
      [-3.598, 3.468, 1.534 * s],
      [-3.598, 4.465, 0],
      0.098,
      0.114,
    )
  }
  box(wood, beamEnd, 0, 2.954, 0, 7.437, 0.147, 0.189)
  box(wood, 0x927a55, -3.49, 3.83, 0, 0.196, 0.75, 0.136)
  box(g, 0x4e5754, -1.078, ridge + 0.054, 0, 5.119, 0.164, 0.229)
  box(g, 0x5a6864, -1.078, ridge + 0.154, 0, 5.183, 0.073, 0.163)
  for (const x of [-3.632, 1.481]) {
    box(g, 0x4a574f, x, ridge + 0.103, 0, 0.135, 0.31, 0.223)
    ball(g, 0x59655d, x, ridge + 0.285, 0, 0.067, 0.106, 0.095)
  }
}

function haiden(root, wood, stone, metal) {
  const solid = (x, z, w, d, h) => block(X + x, Z + z, w, d, false, 0, h)
  for (let i = 0; i < 31; i++) {
    const x = ((i - 15) * 7) / 31
    box(wood, pick(timber), x, deck - 0.057, 0, 7 / 31 - 0.003, 0.114, 4.418)
  }
  box(wood, beamEnd, 0, 0.089, 0, 7.02, 0.128, 4.398)
  box(stone, 0x98958a, 0.875, 0.042, -2.591, 1.741, 0.166, 0.39)
  box(wood, beam, 0.875, 0.19, -2.332, 1.719, 0.103, 0.292)
  // The raised threshold is offset one half-bay from centre.
  for (const [x, w] of [
    [-1.75, 3.652],
    [2.625, 1.901],
  ])
    solid(x, -2.2, w, 0.155, 2.786)
  solid(0, 2.2, 7.15, 0.157, 2.786)
  for (const s of sides) solid(s * 3.5, 0, 0.151, 4.48, 2.786)
  overhang(X, Z, 8.45, 5.94, 0, terrace + 2.642, terrace + 4.51)
  const post = (x, z) => {
    box(stone, pick(stones), x, 0.02, z, 0.322, 0.224, 0.323)
    box(wood, pick(timber), x, 1.362, z, 0.157, 2.552, 0.158)
    box(wood, beamEnd, x, 2.489, z, 0.32, 0.087, 0.309)
    box(wood, beam, x, 2.556, z, 0.432, 0.124, 0.238)
    box(wood, beamEnd, x, 2.623, z, 0.252, 0.099, 0.467)
    box(wood, 0x605349, x, 0.344, z, 0.175, 0.068, 0.175)
  }
  const panel = (x, z, r, w) => {
    const a = group(wood, x, 0, z, r)
    const count = Math.round(w / 0.174)
    box(a, beamEnd, 0, 0.325, 0, w, 0.163, 0.119)
    for (let i = 0; i < count; i++)
      box(
        a,
        pick(timber),
        ((i - (count - 1) / 2) * w) / count,
        0.743,
        0.006,
        w / count - 0.005,
        0.771,
        0.059,
      )
    box(a, beam, 0, 1.158, 0, w, 0.101, 0.133)
    box(a, 0x826b55, 0, 0.68, -0.038, w, 0.065, 0.065)
    box(a, beamEnd, 0, 2.317, 0, w, 0.145, 0.139)
    box(a, beam, 0, 2.869, 0, w, 0.244, 0.041)
  }
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 1.75
      post(x, s * 2.2)
      if (j < 2 && !(j === 0 && s === -1)) panel(x + 0.875, s * 2.2, 0, 1.75)
      box(wood, beam, x, 2.73, s * 2.53, 0.194, 0.222, 0.731)
      box(wood, beamEnd, x, 2.73, s * 2.902, 0.21, 0.232, 0.097)
    }
    for (let j = 0; j <= 3; j++) {
      const z = 2.2 * ((2 * j) / 3 - 1)
      if (j === 1 || j === 2) post(s * 3.5, z)
      if (j < 3) panel(s * 3.5, z + 2.2 / 3, PI / 2, 4.4 / 3)
    }
  }
  for (let i = -2; i <= 2; i++)
    box(wood, beam, i * 1.75, 2.736, 0, 0.186, 0.212, 5.539)
  for (let i = -8; i <= 8; i++)
    box(wood, pick(timber), i * 0.411, 2.933, 0, 0.408, 0.059, 4.506)
  box(wood, beamEnd, 0.875, 2.396, -2.2, 1.718, 0.236, 0.204)
  for (const s of sides) {
    const x = 0.875 + s * 0.654
    plank(
      wood,
      beam,
      [x + s * 0.198, 2.023, -2.219],
      [x - s * 0.211, 2.361, -2.219],
      0.087,
      0.121,
    )
    for (let j = 0; j < 3; j++)
      ball(
        wood,
        j % 2 ? 0xa28560 : beam,
        x - s * j * 0.128,
        2.252 + j * 0.032,
        -2.243,
        0.178,
        0.087,
        0.106,
      )
  }
  roofs(metal, wood)
}

// Cut and pleat the two lengths of cloth. The opening between them frames
// the timber lattice, porcelain and sakaki instead of covering the altar.
function curtains(root) {
  const map = texture(512, 256, (a) => {
    a.fillStyle = '#282333'
    a.fillRect(0, 0, 512, 256)
    a.fillStyle = '#d6c69d'
    a.font = 'bold 39px "Noto Serif CJK JP",serif'
    a.textAlign = 'center'
    a.fillText('奉', 218, 51)
    a.fillText('納', 294, 51)
    for (const x of [117, 395]) {
      a.save()
      a.translate(x, 127)
      for (const s of sides) {
        a.save()
        a.scale(s, 1)
        for (let j = 0; j < 6; j++) {
          a.save()
          a.rotate(j * 0.337 - 0.115)
          a.beginPath()
          a.ellipse(10, -38, 8.6, 18, 0.342, 0, 2 * PI)
          a.fill()
          a.beginPath()
          a.ellipse(4, -19, 4.1, 9, 0.38, 0, 2 * PI)
          a.fill()
          a.restore()
        }
        a.restore()
      }
      a.restore()
    }
    for (let x = 1; x < 512; x += 3) {
      a.fillStyle = x % 2 ? '#bbad9324' : '#150b182f'
      a.fillRect(x, 0, 1, 256)
    }
  })
  const cloth = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  for (const s of sides) {
    const geo = new T.PlaneGeometry(1, 1, 20, 4)
    const { position: p, uv } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const a = uv.getX(i),
        b = 1 - uv.getY(i)
      const u = 0.963 * a + 0.156 * b * (1 - a)
      const depth = 0.328 + 0.586 * Math.sqrt(a) + 0.133 * sin(a * PI)
      p.setXYZ(i, s * u, -b * depth, 0.034 * sin(38 * a) - b * 0.052)
      uv.setXY(i, 0.5 - 0.5 * s * a, 1 - b * depth)
    }
    geo.computeVertexNormals()
    mesh(root, geo, cloth, 0.875, 2.494, 1.661)
  }
}

function offerings(root, wood, fittings) {
  const a = group(wood, 0.875, deck, 0),
    b = group(fittings, 0.875, deck, 0)
  block(X + 0.875, Z + 1.789, 2.481, 0.771, false, 0, 1.19)
  block(X + 0.875, Z + 1.34, 1.108, 0.601, false, 0, 0.672)
  box(a, beam, 0, 0.504, 1.875, 2.444, 0.073, 0.534)
  box(a, beamEnd, 0, 0.421, 1.857, 2.352, 0.131, 0.406)
  for (const s of sides)
    box(a, beam, s * 1.034, 0.22, 1.827, 0.128, 0.445, 0.354)
  for (let j = 0; j < 6; j++) {
    const x = j < 3 ? -0.89 - j * 0.104 : 0.893 + (j - 3) * 0.092
    line(
      b,
      [0x6c453a, 0x426758, 0xb59151][j % 3],
      [x, 2.244, 1.726],
      [x + 0.037, 1.423, 1.692],
      0.018,
      5,
    )
  }
  // Rear screen behind the paired vases.
  for (let j = -5; j <= 5; j++)
    box(a, beamEnd, j * 0.148, 1.482, 2.181, 0.031, 1.49, 0.035)
  for (let j = 0; j < 9; j++)
    box(a, beam, 0, 0.959 + j * 0.138, 2.169, 1.562, 0.029, 0.041)
  for (const s of sides) {
    const x = s * 0.417
    cyl(b, 0xe2e1d5, x, 0.648, 1.851, 0.072, 0.214, 0.048, 10)
    cyl(b, 0xe6e4d8, x, 0.783, 1.851, 0.043, 0.059, 0.074, 10)
    cyl(b, 0x496286, x, 0.801, 1.851, 0.047, 0.022, 0.041, 10)
    for (let i = 0; i < 5; i++) {
      const tip = x + 0.063 * (i - 2)
      const y = 1.083 + 0.11 * rand()
      line(b, 0x474e30, [x, 0.793, 1.852], [tip, y, 1.801], 0.004, 4)
      ball(b, 0x384d2c, tip, y, 1.805, 0.022, 0.069, 0.026).rotation.z =
        0.48 * (2 - i)
    }
    for (let j = 0; j < 5; j++)
      ball(
        b,
        0x415879,
        x + sin(1.26 * j) * 0.021,
        0.671 + cos(1.26 * j) * 0.024,
        1.79,
        0.013,
        0.016,
        0.009,
      )
    cyl(b, 0xd4d6cf, s * 0.187, 0.589, 1.751, 0.045, 0.091, 0.036, 8)
    cyl(b, 0x2a5582, s * 0.187, 0.616, 1.751, 0.045, 0.013, 0.045, 8)
  }
  cyl(b, 0xe1dfd1, 0, 0.669, 1.865, 0.102, 0.247, 0.079)
  cyl(b, 0xd9d7c9, 0, 0.825, 1.865, 0.062, 0.065, 0.099)
  cyl(b, 0x446585, 0, 0.736, 1.865, 0.098, 0.018, 0.098)
  // The deep slotted offertory box has sloped side boards and iron nails.
  box(b, 0x181515, 0, 0.247, 1.346, 0.953, 0.194, 0.481)
  for (const s of sides) {
    box(a, 0xc0aa84, s * 0.513, 0.221, 1.343, 0.052, 0.439, 0.617).rotation.z =
      -0.151 * s
    box(
      a,
      0xd1b891,
      0,
      0.223,
      1.343 + s * 0.262,
      1.022,
      0.409,
      0.058,
    ).rotation.x = 0.11 * s
    for (const h of [0.095, 0.344])
      ball(
        b,
        0x514832,
        s * (0.448 + 0.087 * h),
        h,
        1.06 - 0.11 * h,
        0.016,
        0.016,
        0.016,
      )
  }
  for (let j = 0; j < 8; j++)
    box(
      a,
      0xb1a086,
      0,
      0.378,
      1.115 + j * 0.064,
      1.02,
      0.053,
      0.033,
    ).rotation.x = 0.362
  const ink = texture(384, 128, (a) => {
    a.fillStyle = '#443c30c4'
    a.font = 'bold 98px "Noto Serif CJK JP",serif'
    a.textAlign = 'center'
    a.fillText('奉　納', 192, 98)
  })
  const label = mesh(
    root,
    new T.PlaneGeometry(0.756, 0.246),
    new T.MeshLambertMaterial({
      map: ink,
      transparent: true,
      depthWrite: false,
    }),
    0.875,
    deck + 0.226,
    1.047,
  )
  label.rotation.set(-0.11, PI, 0)
  label.castShadow = false
  shadow(root, 2.016, 1.41, 0.875, 1.299).position.y = deck + 0.006
  shadow(root, 3.47, 1.424, 0.875, 1.829).position.y = deck + 0.009
  // Bell rope descends to hand height just in front of the box.
  const z = 1.003
  ball(b, bronze, 0, 2.254, z, 0.125, 0.149, 0.125, true)
  cyl(b, 0x9b7648, 0, 2.203, z, 0.132, 0.027)
  for (const s of sides)
    for (let j = 0; j < 34; j++) {
      const p = (k) => [
        s * 0.012 * sin(k * 1.04),
        2.153 - k * 0.041,
        z + s * 0.012 * cos(k * 1.04),
      ]
      line(b, s === 1 ? 0x974033 : 0xe9d8a4, p(j), p(j + 1), 0.0134, 5)
    }
  cyl(b, bronze, 0, 0.755, z, 0.041, 0.093, 0.041, 8)
  cyl(b, 0x873020, 0, 0.637, z, 0.035, 0.173, 0.072, 9)
  curtains(root)
}

function court() {
  const root = tile(X, terrace, Z, 122)
  const wood = group(root),
    stone = group(root),
    metal = group(root)
  haiden(root, wood, stone, metal)
  honden(wood, stone, metal)
  precinct(root, stone)
  offerings(root, wood, metal)
  finish(stone, 'paving')
  finish(wood, 'wood')
  finishSheets(metal)
}

// The honden is only 1.79 m by 1.46 m, behind the haiden. Its long curved
// front eave projects over the doors, with a much shorter fall at the rear.
function honden(wood, stone, metal) {
  const x = 0.875,
    z = 4.11
  const a = group(wood, x, 0, z),
    b = group(metal, x, 0, z)
  box(stone, 0x827c71, x, 0.164, z, 2.498, 0.438, 1.976)
  box(a, beamEnd, 0, 0.51, 0, 2.171, 0.334, 1.688)
  box(a, 0x594938, 0, 1.312, 0, 1.798, 1.422, 1.463)
  box(a, beam, 0, 0.784, -0.611, 2.33, 0.151, 1.267)
  block(X + x, Z + z, 2.51, 2.111, false, 0, 3.591)
  for (const s of sides) {
    box(a, beam, s * 0.411, 1.363, -0.777, 0.746, 1.087, 0.095)
    box(a, beamEnd, s * 0.388, 1.78, -0.848, 0.806, 0.106, 0.091)
    box(a, beamEnd, s * 0.388, 0.946, -0.848, 0.806, 0.106, 0.091)
    ball(b, 0xa7864e, s * 0.114, 1.398, -0.837, 0.048, 0.048, 0.021)
    for (const t of sides) {
      box(a, beam, s * 0.84, 1.356, t * 0.711, 0.13, 1.696, 0.133)
      box(a, beamEnd, s * 0.843, 2.142, t * 0.717, 0.336, 0.236, 0.321)
    }
    for (let j = 0; j < 13; j++)
      box(
        a,
        pick(timber),
        s * 0.909,
        1.385,
        j * 0.108 - 0.648,
        0.062,
        1.266,
        0.101,
      )
    const bar = group(a, s * 1.342, 0, 0)
    for (let k = -4; k <= 4; k++) {
      box(bar, 0xae9c81, 0, 0.508, k * 0.271, 0.093, 0.996, 0.092)
      cyl(bar, 0xb7a486, 0, 1.029, k * 0.271, 0.016, 0.109, 0.067, 4)
    }
    for (const h of [0.385, 0.805])
      box(bar, 0x998469, 0, h, 0, 0.055, 0.071, 2.32)
    block(X + x + s * 1.341, Z + z, 0.114, 2.33, false, 0, 1.068)
  }
  const curve = [
    [-1.601, 2.284],
    [-1.04, 2.325],
    [-0.564, 2.47],
    [-0.11, 2.724],
    [0.285, 3.106],
    [1.141, 2.327],
  ]
  for (let i = 1; i < curve.length; i++) {
    const [p, y] = curve[i - 1],
      [q, Y] = curve[i]
    sheet(b, 0x535b53, [
      [-1.347, y, p],
      [1.347, y, p],
      [1.347, Y, q],
      [-1.347, Y, q],
    ])
    for (const s of sides) {
      plank(
        a,
        beam,
        [s * 1.291, y - 0.054, p],
        [s * 1.291, Y - 0.054, q],
        0.164,
        0.137,
      )
      plank(
        b,
        copper,
        [s * 1.313, y + 0.033, p],
        [s * 1.313, Y + 0.033, q],
        0.079,
        0.064,
      )
    }
  }
  box(b, 0x46524c, 0, 3.138, 0.285, 2.836, 0.162, 0.225)
  for (const s of sides) {
    sheet(b, 0x7d674f, [
      [s * 1.281, 2.272, -0.781],
      [s * 1.281, 2.939, 0.285],
      [s * 1.281, 2.272, 1.069],
    ])
    plank(
      a,
      0xb49869,
      [s * 0.785, 2.169, -1.626],
      [0, 2.517, -1.626],
      0.115,
      0.101,
    )
  }
}

function precinct(root, stone) {
  // The apron starts on the final landing and ends under the rear rock.
  box(stone, 0x928978, 0, -0.167, 0.157, 12.098, 0.341, 10.249)
  for (let j = 0; j < 2; j++)
    for (let k = -1; k <= 1; k++) {
      box(
        stone,
        pick(stones),
        0.874 + k * 0.635,
        0.012,
        -3.162 - j * 0.714,
        0.627,
        0.031,
        0.704,
      )
    }
  for (const s of sides) {
    const x = 0.875 + s * 2.782
    lantern(stone, x, 0.035, -3.769)
    block(X + x, Z - 3.769, 0.816, 0.817, false, 0, 2.246)
    for (let j = 0; j < 11; j++) {
      const r = 0.31 + rand() * 0.174
      const z = -5.13 + j * 1.015
      ball(
        stone,
        pick(oldRock),
        s * (5.96 + rand() * 0.28),
        -0.103,
        z,
        r,
        0.174 + r * 0.32,
        0.674,
      )
    }
  }
  // Spring-water basin at the side of the approach. A shallow dark pool
  // sits below a stone rim, with two bamboo ladles laid diagonally across.
  const a = group(stone, -3.947, 0.024, -3.847),
    b = group(root, -3.947, 0.024, -3.847)
  box(a, 0x717266, 0, 0.259, 0, 1.128, 0.554, 0.673)
  for (const s of sides) {
    box(a, 0x8f9084, 0, 0.565, s * 0.315, 1.149, 0.127, 0.071)
    box(a, 0x8a8b81, s * 0.531, 0.565, 0, 0.081, 0.127, 0.569)
    box(b, 0x877f4c, 0, 0.647, s * 0.144, 1.135, 0.024, 0.031)
    const x = s * 0.142
    line(b, 0xb0975e, [x, 0.662, 0.342], [x + 0.034, 0.672, -0.291], 0.014)
    cyl(b, 0xb4a57c, x + 0.034, 0.699, -0.234, 0.061, 0.089, 0.061)
    cyl(b, 0x6b6142, x + 0.034, 0.744, -0.234, 0.052, 0.006, 0.052)
  }
  box(b, 0x425659, 0, 0.551, 0, 1.034, 0.021, 0.652)
  block(X - 3.947, Z - 3.847, 1.15, 0.697, false, 0, 0.7)
  finish(b)
}

// The rock shelter is a single connected, folded surface. Its underside
// curves above the roof and meets the rising ground behind the honden.
// Separate rock piers support the lip and leave the east/west passage open.
function shelter() {
  const g = tile(X, terrace, Z, 199)
  const cross = [
    // z, height
    [7.336, -1.3],
    [7.457, 1.55],
    [6.879, 3.089],
    [4.514, 4.129],
    [2.62, 5.228],
    [0.46, 5.76],
    [-1.49, 5.996],
    [-3.11, 6.582],
    [-4.085, 7.889],
    [-4.232, 8.877],
    [-3.663, 9.25],
    [-3.883, 9.771],
    [-3.264, 11.574],
    [-2.728, 12.255],
    [-2.685, 13.281],
    [-0.471, 14.866],
    [2.572, 15.621],
    [5.043, 15.302],
    [7.178, 14.265],
    [8.829, 11.935],
    [10.854, 10.957],
    [12.918, 8.034],
    [13.981, 1.312],
    [12.3, -2.317],
  ]
  const nodes = [],
    ring = 16
  const base = [0x56564a, 0x615d52, 0x5a5a4e, 0x726a59, 0x645f51]
  for (let i = 0; i <= ring; i++) {
    const x = (i - ring / 2) * 1.337
    const a = abs(x) / 10.696
    const retreat = max(0, abs(x) - 6)
    nodes[i] = cross.map(([z, h]) => {
      const crown = smooth(h, 6, 14)
      const bluff =
        sin(x * 0.786 + h * 0.377) * 0.347 + cos(x * 1.783 + h * 0.124) * 0.201
      return [
        x + 0.371 * sin(z * 1.5 + h * 0.54) + (rand() - 0.5) * 0.531,
        h +
          bluff * 0.686 +
          0.46 * (rand() - 0.5) +
          crown * (1.364 * sin(x * 0.554) - 4.45 * a ** 4),
        z + bluff + 0.421 * (rand() - 0.5) + retreat * 0.176,
      ]
    })
    if (i === 0) continue
    for (let j = 0; j < cross.length; j++) {
      const k = (j + 1) % cross.length
      const c =
        j < 3
          ? 0x877f70
          : j < 6
            ? 0x534e43
            : j > 14 && j < 19
              ? pick(moss)
              : pick(base)
      sheet(g, c, [nodes[i - 1][j], nodes[i - 1][k], nodes[i][k], nodes[i][j]])
    }
  }
  for (const i of [0, ring]) {
    // Close each end by triangulating the concave profile, rather than
    // stretching an end cap across the opening under the rock.
    const loop = nodes[i].map(([, y, z]) => new T.Vector2(z, y))
    for (const ids of T.ShapeUtils.triangulateShape(loop, []))
      sheet(
        g,
        pick(base),
        (i ? ids.reverse() : ids).map((j) => nodes[i][j]),
      )
  }
  block(X, Z + 10.168, 21.372, 6.151, false, 0, 15)
  overhang(X, Z + 1.14, 20.939, 10.27, 0, terrace + 5.345, terrace + 14.562)
  overhang(X, Z + 5.927, 20.415, 2.194, 0, terrace + 3.23, terrace + 14.562)
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (6.519 + j * 1.694)
      const z = -2.934 - 0.552 * j
      const r = 1.372 + 0.21 * rand()
      block(X + x, Z + z, 2 * r, 3.49, false, 0, 10.7)
      for (let k = 0; k < 5; k++) {
        const h = 2.084 * k + 0.284
        const b = ball(
          g,
          pick(base),
          x,
          h,
          z - 0.28 * sin(k * 1.664),
          r + 0.3,
          2.184,
          2.143,
        )
        b.rotation.y = 0.237 * j + 0.532 * k
        b.rotation.z = -s * 0.14
      }
    }
    for (let k = 0; k < 13; k++) {
      const x = s * (5.54 + rand() * 4.968),
        z = -4.87 - rand() * 0.367
      const r = 0.238 + rand() * 0.731
      ball(g, pick(moss), x, 0.027, z, r, r * 0.947, r * 0.789)
    }
  }
  // Broken ledges along the lower edge of the shelf catch a thin shadow.
  for (let j = 0; j < 17; j++) {
    const x = (j - 8) * 1.044
    const y = 6.162 + rand() * 0.665 - 0.467 * cos(x * 0.719)
    ball(
      g,
      pick(base),
      x,
      y,
      -2.611 + rand(),
      0.724 + rand() * 0.617,
      0.391 + rand() * 0.284,
      0.983,
    ).rotation.set(0.33 * rand(), 0.343 * rand(), 0.136 * rand())
  }
  finish(g, 'crag')
}

// The municipal bulletin (伊万里 2002年6月 p.21) places the old sugi below
// the hall. Root spread and buttresses are visible down to walking height.
function cedar(g, canopy, x, z, height, r, old = false, y = ground(x, z)) {
  const a = group(g, x - g.position.x, y - g.position.y, z - g.position.z)
  const tint = pick([0x716252, 0x594e40, 0x645547, 0x68513f])
  const h = height * 0.747
  cyl(a, tint, 0, h * 0.5, 0, r * 0.27, h, r, old ? 18 : 8)
  cyl(a, tint, 0, r * 0.311, 0, r * 0.953, r * 2.462, r * 1.538, old ? 18 : 9)
  const count = old ? 12 : 4
  for (let i = 0; i < count; i++) {
    const angle = (2 * PI * (i + 0.12 * rand())) / count
    const s = sin(angle),
      c = cos(angle),
      d = r * (1.58 + rand() * 0.58)
    const foot = min(0.515, ground(x + s * d, z + c * d) - y) - r * 0.101
    const base = new T.Vector3(
      r * 0.656 * s,
      r * (1.05 + rand()),
      r * 0.656 * c,
    )
    const tip = new T.Vector3(d * s, foot, d * c)
    const root = cyl(
      a,
      tint,
      ...base.clone().lerp(tip, 0.5),
      r * 0.089,
      base.distanceTo(tip),
      r * 0.362,
      7,
    )
    root.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      tip.sub(base).normalize(),
    )
    if (old) {
      const top = r * (3.134 + rand() * 2.453)
      line(
        a,
        pick([0x4f463b, 0x65513e, 0x776042]),
        [r * s, 0, r * c],
        [r * 0.786 * s, top, r * 0.786 * c],
        0.078,
        6,
      )
    }
  }
  for (let j = 0; j < (old ? 11 : 4); j++) {
    const angle = j * 2.411 + rand(),
      v = h * (0.35 + rand() * 0.492)
    line(
      a,
      tint,
      [0, v, 0],
      [height * 0.106 * sin(angle), v + 0.956, height * 0.106 * cos(angle)],
      r * 0.153,
      5,
    )
  }
  if (old) {
    const wrap = group(a)
    for (let j = 0; j < 24; j++) {
      const p = (k) => [
        sin((k * PI) / 12) * r * 0.985,
        1.489 + 0.102 * sin((k * PI) / 6),
        cos((k * PI) / 12) * r * 0.985,
      ]
      line(wrap, 0xae8d5e, p(j), p(j + 1), 0.042, 7)
      if (j % 3) continue
      const flag = group(wrap, ...p(j), (j * PI) / 12)
      for (let k = 0; k < 4; k++)
        box(
          flag,
          0xe1dccc,
          k % 2 === 0 ? 0.027 : 0,
          -0.067 * k - 0.074,
          0.056,
          0.106,
          0.074,
          0.008,
        ).rotation.z = 0.148
    }
    finish(wrap)
  }
  const crown = group(
    canopy,
    a.position.x,
    a.position.y,
    a.position.z,
    rand() * PI,
  )
  const geo = new T.PlaneGeometry(1, 1, 2, 2)
  const { uv } = geo.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (635 + 613 * uv.getX(i)) / 1254, (8 + 610 * uv.getY(i)) / 1254)
  const width = height * (old ? 0.541 : 0.472)
  for (let k = 0; k < 3; k++) {
    const leaf = mesh(
      crown,
      geo,
      k === 0 ? 0xb7bfa1 : 0xabb99c,
      0,
      height * 0.651,
      0,
      width,
      height * 0.716,
      1,
    )
    leaf.rotation.y = (k * PI) / 3
    leaf.rotation.z = 0.087 * (rand() - 0.5)
  }
  if (Math.abs(y - ground(x, z)) < 0.6)
    block(x, z, r * 2.065, r * 2.065, false, 0, height * 0.784)
}

function grove() {
  const forest = tile(445, 168, 357, 175)
  const leaves = tile(445, 168, 357, 231)
  for (let i = 0; i < flights.length; i++) {
    const f = flights[i]
    for (const s of sides) {
      for (let j = 0; j <= f.length - 4; j += 5.762) {
        if ((i === 0 && j < 3) || i === 4 || (i === 6 && j > 6)) continue
        const [x, z] = f.at(
          1.985 + j + rand() * 0.632,
          s * (2.64 + 1.13 * rand()),
        )
        cedar(
          forest,
          leaves,
          x,
          z,
          10.471 + rand() * 8.644,
          0.163 + rand() * 0.194,
        )
      }
    }
  }
  for (const [x, z, h, r] of [
    [426, 317, 18, 0.422],
    [433.7, 315.6, 16, 0.327],
    [440.6, 359.67, 19, 0.298],
    [446.5, 382, 15, 0.33],
    [463.8, 383.5, 17, 0.378],
    [463.8, 395, 13, 0.226],
    [441.2, 390.5, 20, 0.317],
    [441.4, 402.1, 16, 0.361],
  ])
    cedar(forest, leaves, x, z, h, r)
  cedar(forest, leaves, ...flights[4].at(3.231, -2.66), 24.229, 0.927, true)
  finish(forest, 'bark')
  const o = bake(leaves)
  const m = photo('canopy')
  m.side = T.DoubleSide
  m.vertexColors = true
  m.alphaTest = 0.445
  m.alphaToCoverage = true
  o.material = m
}

function understory() {
  const g = tile(445, 168, 357, 98)
  const p = [],
    color = [],
    faces = []
  const palette = [0x58672d, 0x647035, 0x404f29, 0x53582d, 0x5f6638].map(
    (c) => new T.Color(c),
  )
  function clump(x, z, h) {
    const y = ground(x, z) - 0.041
    const X = x - g.position.x,
      Y = y - g.position.y,
      Z = z - g.position.z
    const tone = pick(palette)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + 0.448 * rand(),
        u = sin(a),
        v = cos(a)
      const d = (0.341 + 0.912 * rand()) * h,
        w = 0.058 * h
      const mid = h * (0.286 + rand() * 0.533)
      const top = 0.705 + rand() * 0.651
      const first = p.length / 3
      // Twist a tapered blade from the root to a drooping tip.
      for (let j = 0; j <= 3; j++) {
        const t = j / 3,
          reach = t * (0.31 + 0.69 * t) * d
        const curl = 0.61 * sin(a * 3.8 + t * 2.7)
        const lift = mid * t * (top + (2.91 - top) * (1 - t))
        const spread = w * (0.51 + 0.37 * sin(t * PI))
        for (let k = 0; k < (j === 3 ? 1 : 2); k++) {
          const side = j === 3 ? 0 : (2 * k - 1) * spread
          p.push(
            X + reach * u + side * v,
            Y + lift + side * curl,
            Z + reach * v - side * u,
          )
          const light = 0.23 + 0.89 * t + 0.067 * k
          color.push(tone.r * light, tone.g * light, tone.b * light)
        }
      }
      for (let j = first; j < first + 4; j += 2)
        faces.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
      faces.push(first + 4, first + 5, first + 6)
    }
  }
  for (const f of flights)
    for (let j = 0; j < f.length; j += 0.581) {
      if (f === flights[0] && j < 3.38) continue
      clump(
        ...f.at(j, pick(sides) * (1.269 + rand() * 1.481)),
        0.18 + rand() * 0.457,
      )
    }
  for (const s of sides)
    for (let j = 0; j < 22; j++)
      clump(
        X + s * (3.419 + rand() * 4.476),
        Z - 5.371 - rand() * 3.327,
        0.236 + rand() * 0.471,
      )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      color.map((v) => Math.round(v * 255)),
      3,
      true,
    ),
  )
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mesh(g, geo, mat, 0, 0, 0).castShadow = false
}

// Deciduous growth fills the clearings beside the planted conifers. Stay
// away from through roads, the crest, and both mouths of the shelter.
function copse() {
  const g = tile(445, 168, 351, 151)
  const rows = []
  const oak = photo('canopy')
  oak.vertexColors = true
  oak.alphaTest = 0.469
  oak.side = T.DoubleSide
  oak.alphaToCoverage = true
  // Keep the over-the-shoulder view free when the camera itself passes
  // through a low shrub. The trunks and their shadows stay in place.
  oak.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
      diffuseColor.a*=smoothstep(.749,2.273,length(vViewPosition));
      #include <alphatest_fragment>`,
    )
  }
  const cards = []
  for (let k = 0; k < 4; k++) {
    const geo = new T.PlaneGeometry(1, 1, 2, 2)
    const { uv, position } = geo.attributes
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j)
      uv.setXY(
        j,
        (11 + 607 * u) / 1254,
        ((k % 2 ? 635 : 8) + 607 * (k < 2 ? v : 0.19 + 0.81 * v)) / 1254,
      )
      position.setZ(j, (u - 0.5) ** 2 * 0.508 * v)
    }
    geo.computeVertexNormals()
    cards.push(geo)
  }
  const clump = (x, z, h, w, sapling) => {
    const a = group(
      g,
      x - g.position.x,
      ground(x, z) - g.position.y,
      z - g.position.z,
      rand() * PI,
    )
    const geo = cards[(sapling ? 0 : 2) + (rand() < 0.47 ? 1 : 0)]
    rows.push([x, z, w, h, undefined, sapling ? 7 : 6])
    if (sapling) underTree(x, ground(x, z), z, h, a.rotation.y, 5)
    const glow = pick([0xb2bc9e, 0xa4b29e, 0x99a687, 0x9fab98])
    for (const s of sides) {
      const bush = mesh(
        a,
        geo,
        glow,
        0,
        h * (sapling ? 0.431 : 0.23),
        0,
        w,
        h,
        w,
      )
      bush.rotation.y = s * (0.681 + 0.169 * rand())
      bush.rotation.z = 0.056 * (rand() - 0.5)
    }
    if (sapling) block(x, z, 0.227, 0.227, false, 0, h * 0.561)
  }
  for (const f of flights) {
    for (const s of sides) {
      for (let k = 0; k < f.length; k += 2.827) {
        const [x, z] = f.at(k, s * (5.54 + rand() * 13.224))
        if (
          roadMargin(x, z) < -3.72 &&
          !collides(x, z, 1.89) &&
          hypot(x - X, z - Z) > 14.845
        ) {
          const h = 6.436 + rand() * 7.354
          clump(x, z, h, h * (0.708 + 0.258 * rand()), true)
        }
      }
      for (let k = 0; k < f.length; k += 0.846) {
        if (f === flights[0] && k < 4.6) continue
        const u = 1.971 + rand() ** 2 * 6.66
        const [x, z] = f.at(k, s * u)
        if (roadMargin(x, z) > -0.832 || hypot(x - X, z - Z) < 7.76) continue
        const h = (0.363 + rand() ** 1.6 * 1.126) * min(1, u * 0.289)
        clump(x, z, h, h * (1.001 + rand() * 0.596), false)
      }
    }
  }
  for (const s of sides)
    for (let j = 0; j < 22; j++) {
      const x = X + s * (3.319 + rand() * 4.689)
      const z = Z - 4.981 - rand() * 3.792
      if (nearest(x, z, path) < 1.36) continue
      const h = 0.483 + rand() * 0.803
      clump(x, z, h, 1.413 * h, false)
    }
  const o = bake(g)
  o.material = oak
  o.userData.grassRows = rows
}
