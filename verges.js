// Mixed understory, roadside vines and bamboo between the surveyed features.
// Keep the farmland itself clear. Placement and planting are illustrative.
import { leafLight } from './leafLight.js'
import { T, pi, scene, ground, texture } from './engine.js'
import { osm, shopAt, mainRoad, streetSections } from './terrain.js'
import { riverMargin, roadMargin, collides, block } from './collision.js'
import { plantRoom } from './planting.js'
import { registerGardenTree } from './nearTrees.js'
import { brush, vines, vineDepth } from './vergeShrubs.js'

// Preserve the original seed at the start of the bamboo texture. Variation
// of the low brush now has a separate stream and never moves canes or trees.
let seed = 2363929369
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function bambooLeaves() {
  const map = texture(576, 424, (a, w, h) => {
    const twig = (x, y, X, Y, tint, weight) => {
      a.strokeStyle = tint
      a.lineWidth = weight
      a.beginPath()
      a.moveTo(x, y)
      a.quadraticCurveTo(0.5 * (x + X), Y - 19, X, Y)
      a.stroke()
    }
    function leaf(x, y, angle, d, shade) {
      const r = d * (0.051 + rand() * 0.08)
      const hue = 72 + 17 * rand()
      a.save()
      a.translate(x, y)
      a.rotate(angle)
      const tint = a.createLinearGradient(-r, 0, r, 0)
      const color = (change) =>
        'hsl(' + hue + ',' + (30 + rand() * 25) + '%,' + (shade + change) + '%)'
      tint.addColorStop(0, color(2))
      tint.addColorStop(0.51, color(7))
      tint.addColorStop(0.53, color(-3))
      tint.addColorStop(1, color(0))
      a.fillStyle = tint
      a.beginPath()
      a.moveTo(0, 0)
      a.bezierCurveTo(-r, 0.01 * d, -r * 1.41, 0.66 * d, -0.23 * r, d)
      a.quadraticCurveTo(1.94 * r, 0.41 * d, 0, 0)
      a.fill()
      a.restore()
    }
    const n = 24
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < n; i++) {
        const side = rand() > 0.5 ? 1 : -1
        const Y = 46 + layer * 72 + rand() * 129
        const X =
          w * 0.5 + side * (29 + rand() * 167) * Math.min(1, 0.39 + Y / 130)
        const root = w * 0.5 + (rand() - 0.5) * 141
        twig(root, h + 32, X, Y, '#586239', rand() * 2.3 + 1.2)
        for (let j = 0; j < 13; j++) {
          const x = X + (rand() - 0.5) * 75,
            y = Y + rand() * 53
          const light =
            16 + (2 - layer) * 4 + rand() * 16 + Math.max(0, 16 - 0.064 * y)
          twig(X, Y, x, y, '#707633', 1.34)
          leaf(x, y, -side * (rand() * 1.82 + 0.22), 48 + rand() * 62, light)
        }
      }
    }
    const bottom = a.createLinearGradient(0, 0, 0, h)
    bottom.addColorStop(0, '#07130000')
    bottom.addColorStop(0.54, '#1e250826')
    bottom.addColorStop(1, '#0c1304d1')
    a.globalCompositeOperation = 'source-atop'
    a.fillStyle = bottom
    a.fillRect(0, 0, w, h)
  })
  const m = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.46,
    side: T.DoubleSide,
  })
  m.onBeforeCompile = (shader) => {
    leafLight(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
     #include <normal_fragment_begin>
     normal=normalize(.42*normal+mat3(viewMatrix)*vec3(.0,1.,.0));
   `,
    )
  }
  return m
}
const fronds = bambooLeaves()
const shoot = new T.MeshLambertMaterial({
  map: texture(128, 512, (a, w, h) => {
    const shade = a.createLinearGradient(0, 0, w, 0)
    shade.addColorStop(0, '#677442')
    shade.addColorStop(0.26, '#94a161')
    shade.addColorStop(0.5, '#5c692f')
    shade.addColorStop(0.84, '#535d30')
    shade.addColorStop(1, '#757b4b')
    a.fillStyle = shade
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < 430; i++) {
      a.fillStyle = rand() > 0.5 ? '#19271920' : '#ced9a521'
      a.fillRect(rand() * w, rand() * h, 0.32 + rand(), rand() * 117)
    }
    for (let j = 0; j < 16; j++) {
      const y = 17 + j * 32 + (rand() - 0.5) * 7
      a.fillStyle = '#37411e'
      a.fillRect(0, y, w, 2)
      a.fillStyle = '#c1b785'
      a.fillRect(0, y + 1.5, w, 1)
    }
  }),
})

// Gently bend the smaller flower and grass clumps around their roots.
const tuft = new T.PlaneGeometry(1, 1, 2, 2)
const tip = tuft.getAttribute('position')
for (let i = 0; i < tip.count; i++) {
  const x = tip.getX(i),
    y = tip.getY(i)
  tip.setX(i, x * (0.91 + 0.1 * y))
  tip.setZ(i, (y + 0.5) * (0.068 - 0.748 * x * x))
}
tuft.computeVertexNormals()
const plane = new T.PlaneGeometry(),
  stem = new T.CylinderGeometry(0.61, 1, 1, 6)
const fieldKey = (x, z) => Math.floor(x / 32) * 1000 + Math.floor(z / 32)
export function verges(treeM, shrubs) {
  const plots = new Map()
  for (const [, path] of osm.fields) {
    const X = path.map((p) => p[0]),
      Z = path.map((p) => p[1])
    for (
      let i = Math.floor(Math.min(...X) / 32);
      i <= Math.floor(Math.max(...X) / 32);
      i++
    )
      for (
        let j = Math.floor(Math.min(...Z) / 32);
        j <= Math.floor(Math.max(...Z) / 32);
        j++
      ) {
        const k = i * 1000 + j
        if (!plots.has(k)) plots.set(k, [])
        plots.get(k).push(path)
      }
  }
  function planted(x, z) {
    const choices = plots.get(fieldKey(x, z))
    if (!choices) return false
    for (const polygon of choices) {
      let inside = false
      for (let i = 1; i < polygon.length; i++) {
        const [a, b] = polygon[i - 1],
          [A, B] = polygon[i]
        if (b > z !== B > z && x < a + ((A - a) * (z - b)) / (B - b))
          inside = !inside
      }
      if (inside) return true
    }
    return false
  }
  function clear(x, z, d = 0.35) {
    if (x > 39 && x < 57 && z > 181 && z < 194) return false
    return (
      x > -785 &&
      x < 585 &&
      z > -1375 &&
      z < 585 &&
      roadMargin(x, z) < -d &&
      riverMargin(x, z) < -0.18 &&
      !planted(x, z) &&
      !shopAt(x, z, 1.65) &&
      !collides(x, z, d, true)
    )
  }
  const groups = new Map()
  function add(mat, x, y, z, w, h, r, tilt = 0, side = 0, tint = 0xffffff) {
    const room = plantRoom(x, z),
      radius = Math.hypot(w, h) * 0.5
    if (room < Math.min(4.9, radius + 0.03)) return false
    if (mat === vines || shrubs.includes(mat)) {
      // Foundations project past the wall line. Keep only a few leaf tips
      // over the road edge and keep the root planted when trimming a crown.
      const fit = Math.min(
        1,
        (room - 0.13) / radius,
        (-roadMargin(x, z) + 0.04) / radius,
      )
      y -= (1 - fit) * h * (mat === vines ? 0.224 : 0.25)
      w *= fit
      h *= fit
    }
    const k = mat.id + '/' + Math.floor(x / 52) + '/' + Math.floor(z / 52)
    if (!groups.has(k)) groups.set(k, { mat, items: [] })
    groups.get(k).items.push({ x, y, z, w, h, r, tilt, side, tint })
    return true
  }
  function shrub(x, z, d, m = vines) {
    const h = d * (0.376 + rand() * 0.214),
      base = ground(x, z)
    const r = rand() * pi,
      tint = rand() < 0.48 ? 0xbbc39c : 0xedeed9
    function slope(angle) {
      const dx = 0.47 * d * Math.cos(angle),
        dz = -0.47 * d * Math.sin(angle)
      return (
        Math.atan((ground(x + dx, z + dz) - ground(x - dx, z - dz)) / d) * 0.87
      )
    }
    if (m === vines) {
      const tilt = -slope(r - pi * 0.5) + (rand() - 0.5) * 0.27
      const side = slope(r) + (rand() - 0.5) * 0.25
      add(m, x, base + 0.224 * h, z, d, h, r, tilt, side, tint)
    } else
      for (let j = 0; j < 2; j++) {
        const angle = r + pi * 0.5 * j
        add(
          m,
          x,
          base + 0.25 * h,
          z,
          d,
          h,
          angle,
          (rand() - 0.5) * 0.34,
          slope(angle),
          tint,
        )
      }
  }
  function bamboo(x, z, spread, n, h) {
    for (let j = 0; j < n; j++) {
      const r = rand() * pi * 2,
        d = Math.sqrt(rand()) * spread
      const u = x + Math.cos(r) * d,
        v = z + Math.sin(r) * d
      if (!clear(u, v, 0.59)) continue
      const a = rand() * pi * 2,
        rise = h * (0.78 + rand() * 0.29),
        lean = (rand() - 0.5) * 0.292
      const floor = ground(u, v) - 0.12
      const point = (t) => [
        u + t * Math.sin(a) * Math.sin(lean),
        floor + t * Math.cos(lean),
        v + t * Math.cos(a) * Math.sin(lean),
      ]
      const tint = rand() < 0.5 ? 0xbed686 : 0xfeefcf
      add(
        shoot,
        ...point(rise * 0.5),
        0.03 + rand() * 0.04,
        rise,
        a,
        lean,
        0,
        tint,
      )
      for (let k = 0; k < 5; k++) {
        const t = rise * (0.66 + k * 0.078)
        add(
          fronds,
          ...point(t),
          2.72 + rand(),
          1.62 + rand() * 0.91,
          a + k * 2.09,
          (rand() - 0.5) * 0.7,
          (rand() - 0.5) * 0.7,
          tint,
        )
      }
      if (rand() < 0.47) shrub(u, v, 1 + rand() * 0.92)
      block(u, v, 0.111, 0.111, false, 0, rise)
    }
  }
  // River walk, the bend below the kilns and several isolated hillside groves.
  for (let place of [
    [63, 45, 3.5, 22, 9.5],
    [56, 27.4, 2.6, 14, 7.4],
    [104, 21, 3.8, 18, 8.1],
    [87, -45, 3.3, 20, 8.4],
    [90, -55, 3.1, 17, 10.3],
    [122, 54, 3.7, 21, 10.4],
    [56, 121, 3.6, 25, 9.3],
    [56, 141, 4.4, 24, 8.6],
    [46, 174, 2.6, 17, 10.2],
    [38, 253, 3.1, 17, 7.7],
    [109, 245, 4.7, 25, 13.6],
    [-151, -333, 4, 21, 10],
    [-180, -445, 5, 34, 11.7],
    [-253, -711, 4.36, 24, 11],
    [-288, -879, 5, 24, 9.1],
  ])
    bamboo(...place)
  for (const [x, z, h] of [
    [69, 35, 7.4],
    [88, 32, 6.4],
    [58, 20.3, 6],
    [24, 57, 9],
    [93, 13, 5.6],
    [69, -3, 5.7],
    [83, -30, 7.7],
    [47, 83, 7.5],
    [58, 92, 6.7],
    [52, 139, 6.2],
    [51, 157, 7.6],
    [51, 169, 5.8],
    [44, 224, 7.4],
    [135, 138, 7.68],
    [137, 144, 6.1],
    [129, 177, 7.3],
  ]) {
    if (!clear(x, z, 0.81)) continue
    // A clear trunk can still have too little room for the canopy.
    const y = ground(x, z) + h * 0.399
    if (add(treeM[0], x, y, z, h * 1.12, h, 0.5)) {
      add(treeM[0], x, y, z, h * 1.12, h, 0.5 + pi / 2)
      registerGardenTree(x, z, h * 0.917, 0.5, 6)
    }
    block(x, z, h * 0.037, h * 0.037, false, 0, h)
  }
  // Mixed hedges and foxtail grass. Use patches, not a row of identical tufts.
  for (const [id, p, kind, w, , , bridge] of streetSections) {
    if (
      bridge ||
      !['secondary', 'residential', 'unclassified', 'tertiary'].includes(kind)
    )
      continue
    if (kind !== 'secondary' && p[0][1] < -325) continue
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        [X, Z] = p[i],
        len = Math.hypot(X - x, Z - z)
      if (len < 1) continue
      const s = (X - x) / len,
        c = (Z - z) / len
      for (let t = 0; t < len; t += 1.2 + rand() * 2.74) {
        const side = rand() < 0.5 ? -1 : 1
        const d = side * (w * 0.5 + 0.66 + rand() * 3.41)
        const u = x + s * t + d * c,
          v = z + c * t - d * s
        if (!clear(u, v, 0.59) || (v < 3 && v > -23 && u > 31 && u < 72))
          continue
        const slope = Math.abs(ground(u + c, v - s) - ground(u - c, v + s))
        const thick =
          slope > 0.25 || (v < -24 && rand() < 0.42) || id === 161838076
        const extent = thick ? 1.79 : 0.71
        for (let j = 0; j < (thick ? 6 : 2); j++) {
          const a = u + (rand() - 0.5) * 2.3,
            b = v + (rand() - 0.5) * 2.3
          const w = 0.43 + rand() * extent
          if (clear(a, b, w * 0.42))
            shrub(a, b, w, rand() < 0.15 ? shrubs[2] : vines)
        }
      }
    }
  }
  // Layer the river-side plantings on the short stretch seen from the bridge.
  for (const [x, z] of [
    [61, 20.7],
    [65.4, 20.2],
    [59, 21],
    [55, 22],
    [53, 22.3],
    [47, 24],
    [68, 34],
    [88, 24.1],
    [93, 21],
    [88, 35],
    [67.8, 46.1], // leave the stacked crates and pails visible from the bridge
    [85, 34],
  ]) {
    for (let j = 0; j < 11; j++) {
      const u = x + (rand() - 0.5) * 4.2,
        v = z + (rand() - 0.5) * 1.65
      if (clear(u, v, 0.57))
        shrub(u, v, 1.38 + rand() * 1.33, rand() < 0.13 ? shrubs[0] : vines)
    }
  }
  // Patches on the uphill cut banks. Sample the slope in two directions so
  // the same group can follow a hairpin or run along a terrace above the road.
  for (let i = 1; i < mainRoad.length; i++) {
    const [x, z] = mainRoad[i - 1],
      [X, Z] = mainRoad[i]
    const len = Math.hypot(X - x, Z - z)
    if (len < 1 || len > 150) continue
    const s = (X - x) / len,
      c = (Z - z) / len
    for (let t = 0; t < len; t += 1.6 + rand() * 2.6) {
      const side = rand() < 0.61 ? 1 : -1
      const d = side * (5.8 + 19 * rand() ** 1.5)
      const u = x + s * t + c * d,
        v = z + c * t - s * d
      if (!clear(u, v, 1.74)) continue
      const steep = Math.hypot(
        ground(u + 1, v) - ground(u - 1, v),
        ground(u, v + 1) - ground(u, v - 1),
      )
      if (steep < 0.43 || steep > 2.56) continue
      const mix = rand()
      const patch = 3 + rand() * 4
      for (let k = 0; k < 9; k++) {
        const a = u + (rand() - 0.5) * patch,
          b = v + (rand() - 0.5) * patch
        const width = 0.47 + rand() ** 1.4 * 2.81
        if (!clear(a, b, Math.max(0.97, width * 0.62))) continue
        const mat = mix + 0.66 * rand()
        shrub(
          a,
          b,
          width,
          mat > 0.92 ? shrubs[2] : mat < 0.25 ? shrubs[0] : vines,
        )
      }
    }
  }
  const transform = new T.Object3D(),
    tone = new T.Color()
  for (const { mat, items } of groups.values()) {
    const stalk = mat === shoot
    const trees = stalk || mat === fronds || mat === treeM[0]
    const batch = new T.InstancedMesh(
      stalk ? stem : trees ? plane : mat === vines ? brush : tuft,
      mat,
      items.length,
    )
    let i = 0
    for (const { x, y, z, w, h, r, tilt, side, tint } of items) {
      transform.position.set(x, y, z)
      transform.rotation.set(tilt, r, side, 'YXZ')
      transform.scale.set(
        w,
        h,
        trees ? (stalk ? w : 1) : mat === vines ? w * 0.848 : w,
      )
      transform.updateMatrix()
      batch.setMatrixAt(i, transform.matrix)
      batch.setColorAt(i++, tone.setHex(tint))
    }
    batch.computeBoundingSphere()
    const sphere = batch.boundingSphere
    if (mat === vines) {
      batch.customDepthMaterial = vineDepth
      sphere.radius += 0.29
    }
    batch.userData.tile = [
      sphere.center.x,
      sphere.center.z,
      sphere.radius + (trees ? 114 : 66),
    ]
    batch.castShadow = trees || mat === vines
    batch.receiveShadow = true
    scene.add(batch)
  }
}
