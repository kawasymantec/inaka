// All dimensions are metres. The torso, face and accessories share a rest
// pose and one atlas. The optional second projection wraps the temples into
// the profile without a visible vertical seam on the cheek.
import * as T from 'three'

export const PELVIS = 0,
  SPINE = 1,
  NECK = 2,
  HEAD = 3,
  JAW = 4,
  BELL = 5
export const leg = (s) => (s < 0 ? 6 : 9),
  arm = (s) => (s < 0 ? 12 : 16),
  CHARM = 20,
  JOINTS = 21
export const CLOTH = 0,
  SKIN = 1,
  HAIR = 2,
  GLAZE = 3,
  EYE = 4,
  SEAL = 5,
  BLUE = 6,
  STEEL = 7
export const { sin, cos, PI, min, max, abs, pow, sqrt } = Math
export const clamp = (v) => max(0, min(1, v))
export const mix = (a, b, t) => a + (b - a) * t
export function smooth(a, b, v) {
  let t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const white = [1517, 1850]
export const colors = {
  black: [0.036, 0.026, 0.024],
  brass: [0.79, 0.486, 0.197],
  blond: [0.83, 0.74, 0.56],
  paper: [0.89, 0.82, 0.63],
  gold: [0.91, 0.57, 0.18],
  iron: [0.145, 0.16, 0.17],
  cobalt: [0.018, 0.05, 0.129],
  indigo: [0.011, 0.024, 0.044],
  light: [0.84, 0.84, 0.77],
  wine: [0.156, 0.019, 0.016],
  iris: [0.491, 0.745, 0.769],
  flame: [0.741, 0.231, 0.063],
}
export function atlas(i, x, y) {
  if (i === 8) return [1504 + x * (544 / 1086), 1024 + y * (726 / 1448)]
  return [(i > 3 ? 752 : 0) + x * (752 / 1448), 1024 + y * (564 / 1086)]
}
export const weighted = (a, b, t) =>
  t <= 0.004 ? a : t >= 0.996 ? b : [a, b, t]

// A tiny loft builder. Polar rings wind top to bottom, with a split seam
// on the back. Each vertex has at most two influences, including the jaw.
export function builder(level) {
  const pos = [],
    indices = [],
    color = [],
    uv = [],
    uv2 = [],
    joints = []
  const count = () => pos.length / 3
  function point(x, y, z, bone, tex = white, tint = 1, kind = CLOTH, other) {
    const style = typeof tint === 'number' ? [tint, tint, tint] : tint
    const [tx, ty] = tex
    pos.push(x, y, z)
    uv.push(
      Math.round(clamp(tx / 2048) * 65535),
      Math.round(clamp(1 - ty / 2048) * 65535),
    )
    uv2.push(
      Math.round(clamp((other?.[0] ?? tx) / 2048) * 65535),
      Math.round(clamp(1 - (other?.[1] ?? ty) / 2048) * 65535),
    )
    for (const value of style)
      color.push(Math.round(clamp(value * 0.66666667) * 255))
    if (typeof bone === 'number') joints.push(bone, bone, 0, kind)
    else joints.push(bone[0], bone[1], Math.round(clamp(bone[2]) * 255), kind)
    joints.push(Math.round(255 * clamp(other?.[2] ?? 0)))
  }
  function strip(cols, rows, vertex, reverse = false) {
    const i = count()
    for (let row = 0; row <= rows; row++)
      for (let j = 0; j <= cols; j++) {
        vertex(j / cols, row / rows, j, row)
        if (!row || !j) continue
        const d = i + row * (cols + 1) + j,
          c = d - 1,
          b = d - cols - 1,
          a = b - 1
        if (reverse) indices.push(a, b, c, b, d, c)
        else indices.push(a, c, b, c, d, b)
      }
  }
  function loft(cols, rows, vertex) {
    strip(cols, rows - 1, (u, v, j, r) => {
      const angle = (2 * u - 1) * PI
      vertex(sin(angle), cos(angle), r, u, v, j, angle)
    })
  }
  function ball(
    bone,
    centre,
    radii,
    tex = white,
    tint = 1,
    kind = CLOTH,
    cols = 8,
    rows = 5,
  ) {
    const [x, y, z] = centre,
      [rx, ry, rz] = radii
    loft(cols, rows + 1, (a, b, r, u, v) => {
      const w = sin(v * PI),
        fx = w * a,
        fy = cos(v * PI),
        fz = w * b
      const p = typeof tex === 'function' ? tex(fx, fy, fz, u, v) : tex
      point(x + rx * fx, y + ry * fy, z + rz * fz, bone, p, tint, kind)
    })
  }
  // Cable, rolled hem, flyaway hairs, fingers, clasps, ceramic splinters.
  function wire(bone, path, tint = 1, kind = CLOTH, cols = 5, tex = white) {
    let up = new T.Vector3(),
      prev = new T.Vector3(),
      perp = new T.Vector3()
    const vec = new T.Vector3()
    const axes = path.map((p, i) => {
      const u = path[max(i - 1, 0)],
        v = path[min(i + 1, path.length - 1)]
      vec.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]).normalize()
      if (!i) prev.set(0, abs(vec.y) > 0.94 ? 0 : 1, abs(vec.y) > 0.94 ? 1 : 0)
      perp.crossVectors(vec, prev).normalize()
      up.crossVectors(perp, vec).normalize()
      prev.copy(up)
      return [up.clone(), perp.clone()]
    })
    loft(cols, path.length, (a, b, r, u, v) => {
      const [x, y, z, w, skin = bone, d = w] = path[r]
      const [U, V] = axes[r]
      const p = typeof tex === 'function' ? tex(a, b, r, u, v) : tex
      point(
        x + a * U.x * w + b * V.x * d,
        y + a * U.y * w + b * V.y * d,
        z + a * U.z * w + b * V.z * d,
        skin,
        p,
        tint,
        kind,
      )
    })
  }
  function geometry() {
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.computeVertexNormals()
    geo.setAttribute(
      'normal',
      new T.Int8BufferAttribute(
        geo.attributes.normal.array.map((n) => Math.round(n * 127)),
        3,
        true,
      ),
    )
    geo.setAttribute('uv', new T.Uint16BufferAttribute(uv, 2, true))
    geo.setAttribute('color', new T.Uint8BufferAttribute(color, 3, true))
    const skin = new T.InterleavedBuffer(new Uint8Array(joints), 5)
    geo.setAttribute('jointPair', new T.InterleavedBufferAttribute(skin, 4, 0))
    geo.setAttribute(
      'projectionMix',
      new T.InterleavedBufferAttribute(skin, 1, 4, true),
    )
    geo.setAttribute('profile', new T.Uint16BufferAttribute(uv2, 2, true))
    return geo
  }
  return {
    level,
    high: level === 0,
    far: level === 2,
    point,
    strip,
    loft,
    ball,
    wire,
    geometry,
  }
}
