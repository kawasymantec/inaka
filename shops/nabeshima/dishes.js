import * as T from 'three'

// Make the raised, hollow foot and thin curved wall a single continuous
// surface. The foot and inner lip have independent UV seams for the paint.
export function dishForm(piece) {
  const { diameter, height, id, short } = piece
  const radius = diameter * 0.5
  const wide = id === 2957
  const profile = [
    [0, 0.154],
    [0.32, 0.14],
    [0.393, 0.121],
    [0.407, 0.018],
    [0.428, 0.013],
    [0.442, 0.04],
    [0.449, wide ? 0.176 : 0.261],
    [0.603, wide ? 0.289 : 0.399],
    [0.808, 0.663],
    [0.925, 0.897],
    [0.986, 0.952],
    [1, 0.988],
    [0.989, 1],
    [0.948, 0.98],
    [0.904, 0.935],
    [0.779, 0.725],
    [0.61, 0.492],
    [0.43, 0.353],
    [0.26, 0.295],
    [0, 0.271],
  ].map(([x, y]) => [x * radius, y * height])
  return { diameter, radius, height, id, short, profile, lip: 12, dish: true }
}
// Interpolate an outline with separate short and long axes, centring the
// curved walls about the foot. Only the upper wall of a moulded piece
// carries the scallops.
export function platePoint(f, u, rad) {
  const th = 2 * Math.PI * u
  let x = Math.sin(th),
    z = Math.cos(th),
    h = 0
  switch (f.id) {
    case 2965: {
      // Rounded triangular dish, gently pinched at three mould seams.
      const side = 1 - 0.124 * Math.cos(3 * th) + 0.014 * Math.cos(6 * th)
      const join = Math.pow(0.5 - 0.5 * Math.cos(3 * th), 17)
      const scale = (side + 0.012 * join) * 0.94
      x *= scale
      z = z * scale * 0.771 + 0.066
      h = 0.016 * join
      break
    }
    case 2959:
      x *= 0.966 + 0.022 * Math.cos(14 * th) + 0.019 * Math.cos(4 * th)
      z *= 0.74 + 0.085 * Math.cos(4 * th) - 0.014 * Math.cos(14 * th)
      h = 0.024 * Math.cos(14 * th)
      break
    case 2958: {
      const r =
        0.961 +
        0.028 * Math.cos(10 * th + 0.32) +
        0.013 * Math.cos(20 * th + 0.64)
      x *= r
      z *= r
      h = 0.025 * Math.cos(10 * th + 0.32)
      break
    }
    case 2960: {
      const rib = Math.pow(0.5 + 0.5 * Math.cos(th * 6), 12)
      const r = 0.978 - 0.016 * Math.cos(th * 6) + 0.038 * rib
      x *= r
      z *= r
      h = 0.035 * rib
      break
    }
  }
  const influence = Math.min(1, Math.max(0, (rad - 0.38) * 1.7))
  const w = f.id === 2965 || f.id === 2959 ? 0.84 + 0.16 * influence : influence
  return [
    (Math.sin(th) * (1 - w) + x * w) * rad,
    (Math.cos(th) * (1 - w) + z * w) * rad,
    h * influence,
  ]
}
export function plateGeometry(f, low = false) {
  const count = low ? 1 : 5,
    segments = low ? 48 : 180
  const points = new T.CatmullRomCurve3(
    f.profile.map(([x, y]) => new T.Vector3(x, y, 0)),
  )
    .getPoints((f.profile.length - 1) * count)
    .map((p) => new T.Vector2(Math.max(0, p.x), p.y))
  const foot = 3 * count,
    lip = f.lip * count + 1
  points.splice(foot + 1, 0, points[foot].clone())
  points.splice(lip + 1, 0, points[lip].clone())
  const geo = new T.LatheGeometry(points, segments)
  const { position: p, uv } = geo.attributes,
    colors = []
  const circumference = points.length
  for (let i = 0; i < p.count; i++) {
    const j = i % circumference,
      v = points[j],
      u = uv.getX(i),
      rad = v.x / f.radius
    const [x, z, rise] = platePoint(f, u, rad)
    p.setXYZ(i, x * f.radius, v.y + rise * f.height, z * f.radius)
    if (j <= foot) {
      uv.setXY(i, (1152 + 867 * x) / 2048, (384 + 867 * z) / 1536)
    } else if (j <= lip) {
      const height = T.MathUtils.clamp(v.y / f.height, 0, 1)
      uv.setXY(i, u, 0.5 + (5 + 757 * height) / 1536)
    } else {
      // Polar brush coordinates follow the moulded contour. The web and
      // round windows continue to the very ends of the non-circular rims.
      const a = 2 * Math.PI * u
      uv.setXY(
        i,
        (384 + 376 * Math.sin(a) * rad) / 2048,
        (384 - 376 * Math.cos(a) * rad) / 1536,
      )
    }
    const shade =
      j > lip
        ? 0.81 + 0.19 * rad
        : 0.51 + 0.49 * Math.sqrt(Math.max(0.014, v.y / f.height))
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  // Share lighting across the lathe seam and both texture boundaries.
  const n = geo.attributes.normal
  const smooth = (a, b) => {
    const v = new T.Vector3()
      .fromBufferAttribute(n, a)
      .add(new T.Vector3().fromBufferAttribute(n, b))
      .normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(b, v.x, v.y, v.z)
  }
  for (let i = 0; i <= segments; i++)
    for (let rim of [foot, lip]) {
      const j = i * circumference + rim
      smooth(j, j + 1)
    }
  for (let i = 0; i < circumference; i++)
    smooth(i, segments * circumference + i)
  geo.translate(0, -f.height * 0.5, 0)
  return geo
}
