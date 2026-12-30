// Keep the earth continuous between cells. A stroke changes both its
// surface relief and albedo, then the same soil darkens under the watering can.
import {
  T,
  ground,
  scene,
  group,
  box,
  cyl,
  mesh,
  photo,
  sign,
  bake,
} from '../engine.js'
import { shadeGround } from '../groundShade.js'
import { gardens } from './plots.js'
import { tools, crops, growthTime } from './rules.js'
import { nursery } from './plants.js'

const { sin, cos, abs, PI, max, min } = Math
const { smoothstep } = T.MathUtils
function soilMaterial() {
  const mat = photo('land0', 1.93, 1.43)
  mat.vertexColors = true
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      float grain=dot(texture2D(map,vMapUv).rgb,vec3(.39,.4,.21));
      float grit=texture2D(map,vMapUv.yx*3.1).r;
      float crumbs=texture2D(map,vMapUv*.46).r;
      diffuseColor.rgb*=clamp(grain*2.9+grit*1.4+crumbs*.8,.139,1.55);
    `,
    )
  }
  return shadeGround(mat)
}

function ridge(root, material, plot) {
  const surface = new T.PlaneGeometry(3.786, 2.872, 84, 64)
  surface.rotateX(-PI / 2)
  const pos = surface.attributes.position
  const col = new T.Float32BufferAttribute(new Float32Array(pos.count * 3), 3)
  surface.setAttribute('color', col)
  const dry = new T.Color(0x886748),
    turned = new T.Color(0x69492e),
    wet = new T.Color(0x423328)
  const soil = mesh(root, surface, material, 0, 0, 0)
  soil.castShadow = false
  const patches = plot.cells.map(() => [])
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getZ(i)
    const index = (v > 0 ? 0 : 3) + (u < -0.522 ? 0 : u > 0.522 ? 2 : 1)
    const cell = plot.cells[index]
    const x = u - cell.u,
      z = v - cell.v
    const { x: X, z: Z } = plot.at(u, v)
    const edge = min(1.893 - abs(u), 1.436 - abs(v))
    const lip = 1 - smoothstep(edge, 0, 0.144)
    const grain = sin(u * 361.99 + z * 491.27) * cos(u * 133.41 + v * 134.52)
    const shape = max(0, 1 - abs(x / 0.52) ** 4 - abs(z / 0.438) ** 4)
    const fold = 0.5 + 0.5 * sin(z * 46.8 + sin(13 * u) * 0.36 + grain * 0.52)
    const base =
      ground(X, Z) -
      root.position.y +
      0.024 +
      grain * 0.006 -
      lip * (0.057 + sin(138 * v + 53 * u) * 0.023)
    patches[index].push({ i, base, shape, fold, grain, r: x * x + z * z })
  }
  const color = new T.Color()
  function refresh(i, stage) {
    const dug = stage >= 2
    for (const p of patches[i]) {
      const h =
        p.base +
        p.shape * (dug ? 0.052 + 0.026 * p.fold + 0.011 * p.grain : 0.019)
      pos.setY(p.i, h)
      color.copy(dry).lerp(turned, dug ? smoothstep(p.shape, 0, 0.73) : 0)
      if (stage >= 4)
        color.lerp(wet, 1 - smoothstep(p.r + 0.01 * p.grain, 0.018, 0.118))
      const b = (dug ? 0.916 + 0.132 * p.fold : 1) + 0.126 * p.grain
      col.setXYZ(p.i, color.r * b, color.g * b, color.b * b)
    }
  }
  function finish() {
    surface.computeVertexNormals()
    pos.needsUpdate = col.needsUpdate = true
  }
  return { refresh, finish }
}

function rim(root, kind) {
  const g = group(root)
  for (const side of [-1, 1]) {
    const timber = side < 0 ? 0x735337 : 0x836340
    for (const [u, z] of [
      [1.82, -1.332],
      [1.82, 1.335],
      [1.83, 0.11],
    ]) {
      cyl(g, 0x735734, side * u, 0.052, z, 0.032, 0.168, 0.034, 7)
    }
    box(g, timber, side * 1.767, 0.022, 0, 0.037, 0.099, 2.589)
    box(g, timber, 0, 0.024, side * 1.317, 3.575, 0.102, 0.039)
    box(g, 0xa3875b, 0, 0.072, side * 1.317, 3.576, 0.007, 0.039)
  }
  const tag = group(g, -1.609, 0, 1.345, 0.076)
  tag.rotation.x = -0.18
  box(tag, 0x8f6841, 0, 0.281, 0, 0.049, 0.578, 0.032)
  box(tag, 0x715535, 0, 0.47, 0.019, 0.537, 0.164, 0.018)
  sign(
    tag,
    crops[kind],
    0,
    0.47,
    0.029,
    0.526,
    0.147,
    '#d2b986',
    '#442f19',
    false,
  )
  bake(g)
}

function bed(plot, state, soil, models) {
  const root = group(scene, plot.x, ground(plot.x, plot.z), plot.z, plot.yaw)
  rim(root, plot.barn)
  const land = ridge(root, soil, plot)
  const stocks = plot.cells.map(({ u, v, i }) => {
    const g = group(root, u, 0, v, i * 2.398)
    const weeds = models.weeds(g, i)
    const leaves = group(g, 0, 0.077, 0, i * 0.76)
    const fruit = models.grow(leaves, plot.barn)
    return { weeds, leaves, fruit, stage: -1 }
  })
  function update(t) {
    let dirty = false
    for (let i = 0; i < stocks.length; i++) {
      const stock = stocks[i],
        { weeds, leaves, fruit } = stock
      const stage = state.cells[i]
      if (stage !== stock.stage) {
        land.refresh(i, stage)
        dirty = true
        stock.stage = stage
        weeds.visible = stage < 2
        weeds.scale.y = stage === 0 ? 1 : 0.174
        weeds.position.y = 0.041
        leaves.visible = stage >= 3
        fruit.visible = stage === 5
      }
      if (leaves.visible) {
        const f =
          stage === 3 ? 0 : stage === 4 ? state.age[i] / growthTime(i) : 1
        const a = 0.246 + 0.754 * smoothstep(f, 0, 1)
        leaves.scale.setScalar(a * (0.952 + 0.086 * sin(357 * i)))
        leaves.rotation.z =
          0.035 * sin(t * 1.68 + 0.39 * i) + 0.013 * sin(t * 4.38 + 2 * i)
        if (fruit.visible) fruit.scale.setScalar(0.94 + 0.031 * sin(i * 2.34))
      }
    }
    if (dirty) land.finish()
  }
  return { root, update }
}

function marker() {
  const ring = group(scene)
  const mat = new T.MeshBasicMaterial({
    color: 0xffe491,
    transparent: true,
    opacity: 0.881,
    depthWrite: false,
  })
  const arc = new T.RingGeometry(0.393, 0.418, 14, 1, 0.19, PI * 0.5 - 0.38)
  arc.rotateX(-PI / 2)
  for (let i = 0; i < 4; i++) {
    const q = mesh(ring, arc, mat, 0, 0, 0)
    q.rotation.y = i * PI * 0.5
    q.castShadow = q.receiveShadow = false
  }
  ring.visible = false
  return { ring, mat }
}

export function createBeds(states) {
  const models = nursery(),
    soil = soilMaterial(),
    plots = []
  const { ring, mat } = marker()
  function update(t, player, plot, aim, id) {
    for (const p of gardens) {
      const i = p.barn
      const d = (player.x - p.x) ** 2 + (player.z - p.z) ** 2
      if (d > 76 ** 2) {
        if (plots[i]) plots[i].root.visible = false
        continue
      }
      const current = (plots[i] ??= bed(p, states[i], soil, models))
      current.root.visible = true
      current.update(t)
    }
    ring.visible = !!aim
    if (!aim) return
    const valid = states[plot.barn].cells[aim.i] === tools[id].stage
    mat.color.setHex(valid ? 0xffe291 : 0xf88e64)
    ring.position.set(aim.x, ground(aim.x, aim.z) + 0.116, aim.z)
    ring.rotation.y = plot.yaw
    ring.scale.setScalar(0.974 + 0.024 * sin(4.86 * t))
  }
  return {
    update,
    hide() {
      ring.visible = false
    },
  }
}
