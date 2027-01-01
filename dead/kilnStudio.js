// All lengths in metres. Fold static triangles into a handful of indexed,
// per-room batches. The villagers and the story scene own none of these buffers.
import * as T from 'three'

export const tau = 2 * Math.PI
export const up = new T.Vector3(0, 1, 0)
export const front = [Math.PI / 2, 0, 0]
export const side = [0, 0, -Math.PI / 2]
export const clamp = (n) => Math.max(0, Math.min(1, n))
export function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

function compress(values) {
  const shorts = new Uint16Array(values.length)
  const encode = T.DataUtils.toHalfFloat
  for (let i = 0; i < shorts.length; i++) shorts[i] = encode(values[i])
  return shorts
}
function bake(parent, material, channels) {
  const { positions, normals, uv, colors, light, indices } = channels
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const packed = new Int8Array(normals.length)
  for (let i = 0; i < packed.length; i++)
    packed[i] = Math.round(normals[i] * 127)
  geo.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
  for (const [key, values, n] of [
    ['uv', uv, 2],
    ['color', colors, 3],
    ['kilnLight', light, 3],
  ]) {
    if (values.length)
      geo.setAttribute(key, new T.Float16BufferAttribute(compress(values), n))
  }
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  const mesh = new T.Mesh(geo, material)
  mesh.receiveShadow = !material.isMeshBasicMaterial
  mesh.castShadow = !!material.userData.cast
  mesh.matrixAutoUpdate = false
  parent.add(mesh)
}

// Pre-integrate the fixed, coloured bounce into solid geometry once.
// Warm spill from the fire mouths and blue shafts aren't runtime lights.
function fixedLight(x, y, z, n, lights, target) {
  let r = 0,
    g = 0,
    b = 0
  for (let i = 0; i < lights.length; i++) {
    const light = lights[i],
      rad = light[3],
      dz = light[2] - z
    if (dz > rad || dz < -rad) continue
    const dx = light[0] - x,
      dy = light[1] - y
    const dd = dx * dx + dy * dy + dz * dz
    if (dd > rad * rad) continue
    const incidence = (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(0.03 + dd)
    const amount =
      ((0.14 + 0.86 * Math.max(0, incidence)) * (1 - dd / (rad * rad)) ** 2) /
      (0.62 + dd)
    r += light[4] * amount
    g += light[5] * amount
    b += light[6] * amount
  }
  target.push(r, g, b)
}

// Much of the floor is covered in thumbnail-size scree. Share its vertices
// rather than copying a faceted 60-vertex rock for every pebble.
function chip() {
  const pts = [0, 0.92, 0.12, 0, -0.75, 0],
    uv = [0.46, 0.43, 0.5, 0.5],
    tris = []
  for (let i = 0; i < 5; i++) {
    const a = i * tau * 0.2
    const x = Math.sin(a),
      z = Math.cos(a)
    pts.push(x, ((i % 2) - 0.5) * 0.19, z)
    uv.push(0.5 + x * 0.5, 0.5 + z * 0.5)
    const k = 2 + ((i + 1) % 5)
    tris.push(0, i + 2, k, 1, k, i + 2)
  }
  return surface(pts, uv, tris)
}
const templates = {
  chip: chip(),
  box: new T.BoxGeometry(),
  rock: new T.IcosahedronGeometry(1, 0),
  ball: new T.SphereGeometry(1, 9, 6),
  pebble: new T.DodecahedronGeometry(1, 0),
  sheet: new T.PlaneGeometry(),
}
const rods = new Map()
function cylinder(n) {
  if (!rods.has(n)) rods.set(n, new T.CylinderGeometry(1, 1, 1, n))
  return rods.get(n)
}

const hues = new Map()
export function batch(parent, materials, lights = [], seed = 1941) {
  const rng = sequence(seed)
  const perMaterial = new Map()
  let pose = null
  // Nested bind transforms let us bake each seated or fallen figure into
  // one shared room mesh without retaining a scene graph per body.
  function local(x, y, z, rot, apply, size = 1) {
    const saved = pose
    const tm = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      rot?.isQuaternion
        ? rot
        : new T.Quaternion().setFromEuler(new T.Euler(...rot)),
      new T.Vector3(size, size, size),
    )
    pose = saved ? tm.premultiply(saved) : tm
    apply()
    pose = saved
  }
  const vec = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Quaternion()
  const euler = new T.Euler(),
    scale = new T.Vector3(),
    pos = new T.Vector3()
  const matrix = new T.Matrix4(),
    normal = new T.Matrix3()
  const rootMatrix = new T.Matrix4()
  parent.updateWorldMatrix(true, false)
  rootMatrix.copy(parent.matrixWorld)
  const rootNormal = new T.Matrix3().getNormalMatrix(rootMatrix)
  const world = new T.Vector3(),
    wn = new T.Vector3()
  function add(
    geo,
    key,
    tint,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    rot,
    uvScale,
    strength = 1,
  ) {
    const mat = materials[key]
    if (!mat) throw new Error('Unknown kiln material ' + key)
    if (!perMaterial.has(mat))
      perMaterial.set(mat, {
        positions: [],
        normals: [],
        colors: [],
        uv: [],
        light: [],
        indices: [],
      })
    const data = perMaterial.get(mat)
    const start = data.positions.length / 3
    if (rot?.isQuaternion) q.copy(rot)
    else if (rot) q.setFromEuler(euler.set(...rot))
    else q.identity()
    pos.set(x, y, z)
    scale.set(w, h, d)
    matrix.compose(pos, q, scale)
    if (pose) matrix.premultiply(pose)
    normal.getNormalMatrix(matrix)
    if (!hues.has(tint)) hues.set(tint, new T.Color(tint))
    const c = hues.get(tint)
    const { position: p, normal: ns, uv, shade } = geo.attributes
    const shared = mat.userData.meters
    const dx = shared ? rng() : 0,
      dy = shared ? rng() : 0
    for (let i = 0; i < p.count; i++) {
      vec.fromBufferAttribute(p, i).applyMatrix4(matrix)
      n.fromBufferAttribute(ns, i).applyNormalMatrix(normal)
      data.positions.push(vec.x, vec.y, vec.z)
      data.normals.push(n.x, n.y, n.z)
      world.copy(vec).applyMatrix4(rootMatrix)
      wn.copy(n).applyNormalMatrix(rootNormal)
      const gain =
        strength *
        (shade ? shade.getX(i) : 1) *
        (mat.isMeshBasicMaterial
          ? 1
          : (0.84 + 0.16 * wn.y) *
            (0.52 + 0.48 * clamp((world.y + 0.03) * 3.4)))
      data.colors.push(c.r * gain, c.g * gain, c.b * gain)
      if (!mat.isMeshBasicMaterial)
        fixedLight(world.x, world.y, world.z, wn, lights, data.light)
      if (mat.map) {
        let u = uv.getX(i),
          v = uv.getY(i)
        if (uvScale) {
          u *= uvScale[0]
          v *= uvScale[1]
        } else if (shared && geo === templates.box) {
          const edge = Math.abs(ns.getX(i)) > 0.5 ? d : w
          const rise = Math.abs(ns.getY(i)) > 0.5 ? d : h
          if (mat === materials.wood && edge > rise)
            [u, v] = [(v * rise) / shared, (u * edge) / shared]
          else [u, v] = [(u * edge) / shared, (v * rise) / shared]
        } else if (
          shared &&
          (geo === templates.pebble ||
            geo === templates.rock ||
            geo === templates.chip)
        ) {
          u *= (Math.max(w, d) * 1.95) / shared
          v *= (h * 1.95) / shared
        }
        data.uv.push(u + dx, v + dy)
      }
    }
    if (geo.index) {
      const ix = geo.index.array
      for (let i = 0; i < ix.length; i++) data.indices.push(start + ix[i])
    } else for (let i = 0; i < p.count; i++) data.indices.push(start + i)
  }
  function box(key, tint, x, y, z, w, h, d, rot, gain) {
    add(templates.box, key, tint, x, y, z, w, h, d, rot, null, gain)
  }
  function ball(key, tint, x, y, z, w, h = w, d = w, rot, gain) {
    add(templates.ball, key, tint, x, y, z, w, h, d, rot, null, gain)
  }
  function stone(key, tint, x, y, z, w, h, d, rot, gain, detail = false) {
    add(
      Math.max(w, h, d) < 0.182
        ? templates.chip
        : detail
          ? templates.pebble
          : templates.rock,
      key,
      tint,
      x,
      y,
      z,
      w,
      h,
      d,
      rot,
      null,
      gain,
    )
  }
  function disk(key, tint, x, y, z, r, h, rot, sides = 12, gain) {
    const span = materials[key].userData.meters
    add(
      cylinder(sides),
      key,
      tint,
      x,
      y,
      z,
      r,
      h,
      r,
      rot,
      span ? [(tau * r) / span, Math.max(h, 2 * r) / span] : null,
      gain,
    )
  }
  function sheet(key, tint, x, y, z, w, h, rot, gain) {
    add(templates.sheet, key, tint, x, y, z, w, h, 1, rot, null, gain)
  }
  const delta = new T.Vector3(),
    mid = new T.Vector3(),
    angle = new T.Quaternion()
  function tie(a, b) {
    delta.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    mid.set(a[0], a[1], a[2]).addScaledVector(delta, 0.5)
    const len = delta.length()
    angle.setFromUnitVectors(up, delta.normalize())
    return len
  }
  function rod(key, tint, a, b, r, sides = 8, gain) {
    const length = tie(a, b)
    disk(key, tint, mid.x, mid.y, mid.z, r, length, angle, sides, gain)
  }
  function beam(key, tint, a, b, w, d = w, gain) {
    const length = tie(a, b)
    box(key, tint, mid.x, mid.y, mid.z, w, length, d, angle, gain)
  }
  const rings = new Map()
  function ring(
    key,
    tint,
    x,
    y,
    z,
    r,
    section,
    rot,
    segments = 24,
    tube = 6,
    gain,
  ) {
    const code = [r, section, tube, segments].join()
    if (!rings.has(code))
      rings.set(code, new T.TorusGeometry(r, section, tube, segments))
    add(rings.get(code), key, tint, x, y, z, 1, 1, 1, rot, null, gain)
  }
  function finish() {
    for (const [mat, data] of perMaterial) bake(parent, mat, data)
    perMaterial.clear()
  }
  return {
    rng,
    local,
    add,
    box,
    ball,
    stone,
    disk,
    sheet,
    beam,
    rod,
    ring,
    finish,
  }
}

export function part(parent, name, x = 0, y = 0, z = 0, yaw = 0) {
  const group = new T.Group()
  group.position.set(x, y, z)
  group.rotation.y = yaw
  group.name = name
  parent.add(group)
  return group
}

export function surface(positions, uv, index, shade = null) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (shade) geo.setAttribute('shade', new T.Float32BufferAttribute(shade, 1))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
