// A summer-coated Japanese boar. Cross sections step from the rump over the
// raised shoulders to the muzzle. The neck, ears, tail and feet are animated
// independently of the hide so the feet can follow the OSM hillside.
import {
  T,
  group,
  mesh,
  ball,
  line,
  bake,
  ground,
  texture,
  shadow,
} from '../engine.js'
import { clearing, huntSite } from './site.js'
import { clamp, ease } from './rules.js'
const { cos, sin, PI, atan2, hypot } = Math

function coat(rnd) {
  const map = texture(512, 256, (c, w, h) => {
    c.fillStyle = '#948679'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 27000; i++) {
      const x = rnd() * (w + 40),
        y = rnd() * (h + 20) - 20,
        len = 4 + rnd() * 26
      c.strokeStyle = [
        '#4a3e38',
        '#f7efd9',
        '#ac9483',
        '#fff4d7',
        '#aeaa9b',
        '#685346',
        '#d6c7b5',
      ][i % 7]
      c.globalAlpha = 0.33 + rnd() * 0.52
      c.lineWidth = 0.5 + rnd() * 1.3
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - len, y + len * (0.17 + 0.45 * rnd() + 0.08 * sin(x * 0.045)))
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
  })
}
function skin(p, mat, rings, shade, rnd, spines = false) {
  const n = 24,
    points = [],
    colors = [],
    uv = [],
    ix = []
  const vertex = (x, y, z, tint, k) => {
    points.push(x, y, z)
    const color = new T.Color(tint).multiplyScalar(k)
    colors.push(color.r, color.g, color.b)
    uv.push(x * 1.79 + 0.14, y * 3.1 + 0.25)
  }
  for (let i = 0; i < rings.length; i++) {
    const [x, top, bottom, width] = rings[i]
    for (let j = 0; j < n; j++) {
      const theta = (j * 2 * PI) / n,
        high = cos(theta) * 0.5 + 0.5
      const y = bottom + (top - bottom) * high,
        z = sin(theta) * width
      vertex(
        x,
        y,
        z,
        shade(x, y, high),
        (0.66 + 0.45 * high) * (0.83 + rnd() * 0.25),
      )
      if (i) {
        const a = (i - 1) * n + j,
          b = (i - 1) * n + ((j + 1) % n)
        ix.push(a, b, a + n, b, b + n, a + n)
      }
    }
  }
  if (spines)
    for (let i = 0; i < 1750; i++) {
      const k = Math.floor(rnd() * (rings.length - 2)) + 1,
        u = rnd()
      const [x, top, bottom, width] = rings[k].map(
        (v, j) => v + u * (rings[k + 1][j] - v),
      )
      const theta = (rnd() - 0.5) * 5.8,
        high = cos(theta) * 0.5 + 0.5
      const y = bottom + (top - bottom) * high,
        z = sin(theta) * width
      const side = sin(theta),
        len = 0.022 + rnd() * 0.039,
        range = rnd() * 0.0035 + 0.002
      const r = points.length / 3,
        tint = shade(x, y, high),
        bristle = 0.55 + rnd() * 0.88
      const outward =
        0.014 +
        rnd() * 0.017 +
        0.038 * ease((x + 0.46) / 0.55) * ease((high - 0.85) / 0.15)
      vertex(x, y - 0.007 * cos(theta), z - 0.007 * side, tint, bristle)
      vertex(
        x - len,
        y + cos(theta) * outward - 0.01,
        z + side * outward,
        tint,
        bristle * 1.24,
      )
      vertex(
        x - 0.006,
        y - 0.007 * cos(theta) - side * range,
        z - 0.007 * side + range * cos(theta),
        tint,
        bristle,
      )
      ix.push(r, r + 1, r + 2)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return mesh(p, geo, mat, 0, 0, 0)
}

function headModel(torso, mat, rnd) {
  const head = group(torso, 0.255, 0.012)
  const skull = skin(
    head,
    mat,
    [
      [-0.087, 0.17, -0.113, 0.077],
      [-0.031, 0.216, -0.145, 0.181],
      [0.074, 0.234, -0.179, 0.195],
      [0.175, 0.189, -0.193, 0.171],
      [0.236, 0.145, -0.198, 0.15],
      [0.29, 0.069, -0.207, 0.126],
      [0.351, 0.012, -0.214, 0.107],
      [0.408, -0.029, -0.225, 0.096],
      [0.486, -0.081, -0.23, 0.077],
      [0.538, -0.095, -0.214, 0.071],
      [0.557, -0.125, -0.197, 0.065],
    ],
    (x, y) => (x > 0.39 ? 0x886458 : y < -0.048 ? 0xa38971 : 0x826a59),
    rnd,
  )
  const pad = group(head, 0.547, -0.154)
  pad.rotation.z = -0.29
  ball(pad, 0x473332, 0, 0, 0, 0.041, 0.072, 0.081, true)
  const ears = []
  for (const s of [-1, 1]) {
    ball(pad, 0x1d1518, 0.038, 0.01, s * 0.034, 0.006, 0.019, 0.013, true)
    ball(pad, 0x86635d, 0.032, 0.032, s * 0.033, 0.004, 0.005, 0.015, true)
    const face = group(head, 0, 0, 0)
    face.scale.z = s
    ball(face, 0x3e3028, 0.221, 0.064, 0.143, 0.048, 0.031, 0.016, true)
    ball(face, 0x150e0e, 0.222, 0.063, 0.154, 0.024, 0.018, 0.012, true)
    ball(face, 0xc9d4c4, 0.23, 0.071, 0.165, 0.0048, 0.004, 0.002, true)
    line(face, 0x886a4e, [0.259, 0.082, 0.134], [0.184, 0.102, 0.162], 0.011)
    line(face, 0x38211f, [0.501, -0.2, 0.064], [0.373, -0.176, 0.098], 0.006)
    line(face, 0x38211f, [0.373, -0.176, 0.098], [0.308, -0.164, 0.119], 0.004)
    line(face, 0xe8d5ad, [0.405, -0.198, 0.085], [0.434, -0.156, 0.104], 0.014)
    line(face, 0xf2e2c3, [0.434, -0.156, 0.104], [0.443, -0.119, 0.102], 0.008)
    const ear = group(head, 0.099, 0.168, s * 0.127)
    ear.scale.z = s
    const pts = [
      [-0.046, 0, 0],
      [-0.037, 0.092, 0.032],
      [0.002, 0.178, 0.088],
      [0.074, 0.126, 0.07],
      [0.102, 0.019, 0.033],
      [0.014, 0.066, 0.015],
    ]
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3))
    geo.setAttribute(
      'color',
      new T.Float32BufferAttribute(
        [0x34251e, 0x503e33, 0x372921, 0x503a2e, 0x453328, 0xa46752].flatMap(
          (v) => new T.Color(v).toArray(),
        ),
        3,
      ),
    )
    geo.setIndex([0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5])
    geo.computeVertexNormals()
    mesh(
      ear,
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      0,
      0,
      0,
    )
    const fringe = group(ear)
    for (let i = 0; i < 4; i++) line(fringe, 0x39291f, pts[i], pts[i + 1], 0.01)
    bake(fringe)
    ears.push(ear)
  }
  bake(head)
  return { head, skull, ears }
}

function makeLeg(body, fore, s, mat, rnd) {
  const x = fore ? 0.259 : -0.404,
    z = s * 0.124
  const leg = group(body)
  const upper = skin(
    leg,
    mat,
    [
      [-0.082, 0.018, -0.034, 0.049],
      [0.012, 0.114, -0.128, 0.112],
      [0.128, 0.097, -0.112, 0.098],
      [0.203, 0.048, -0.07, 0.063],
      [0.278, 0.036, -0.047, 0.04],
    ],
    () => 0x8a6e58,
    rnd,
  )
  const lower = skin(
    leg,
    mat,
    [
      [-0.04, 0.034, -0.027, 0.037],
      [0.006, 0.056, -0.045, 0.041],
      [0.058, 0.043, -0.038, 0.037],
      [0.166, 0.026, -0.029, 0.025],
      [0.201, 0.035, -0.037, 0.034],
      [0.229, 0.03, -0.034, 0.036],
    ],
    () => 0x4d3f38,
    rnd,
  )
  const hoof = group(leg)
  for (const t of [-1, 1])
    ball(
      hoof,
      0x261f1d,
      0.011,
      -0.01,
      t * 0.021,
      0.051,
      0.034,
      0.019,
      true,
    ).rotation.z = -0.197
  ball(hoof, 0x473830, -0.028, 0.034, 0, 0.024, 0.036, 0.034)
  bake(hoof)
  function segment(part, a, b, c, d, len) {
    part.position.set(a, b, z)
    part.rotation.z = atan2(d - b, c - a)
    part.scale.x = hypot(c - a, d - b) / len
  }
  return (height, tilt, phase, pace, underfoot, fall) => {
    const q = phase + (fore === (s === 1) ? 0 : PI) + (fore ? 0 : 0.38)
    const heel = x + 0.164 * cos(q) * pace - 0.077 * fall
    const floor =
      underfoot(heel, z) + 0.046 + pace * 0.094 * Math.max(0, -sin(q))
    const hipY = height - 0.047 + tilt * x
    const kneeX = (heel + x) * 0.5 + (fore ? -0.068 : 0.108) * (1 + 0.38 * pace)
    const kneeY = (hipY + floor) * 0.5
    segment(upper, x, hipY, kneeX, kneeY, 0.269)
    segment(lower, kneeX, kneeY, heel, floor, 0.223)
    hoof.position.set(heel, floor, z)
    hoof.rotation.z = -0.33 * pace * Math.max(0, -sin(q)) + 0.49 * fall
  }
}

export function createBoar(parent) {
  let seed = 3471
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const mat = coat(rnd),
    base = group(parent),
    body = group(base),
    torso = group(body)
  const hide = skin(
    torso,
    mat,
    [
      [-0.651, 0.035, -0.009, 0.024],
      [-0.618, 0.117, -0.089, 0.092],
      [-0.57, 0.166, -0.158, 0.139],
      [-0.495, 0.193, -0.185, 0.177],
      [-0.362, 0.219, -0.193, 0.203],
      [-0.226, 0.239, -0.217, 0.218],
      [-0.086, 0.258, -0.222, 0.234],
      [0.011, 0.277, -0.219, 0.232],
      [0.104, 0.285, -0.202, 0.217],
      [0.195, 0.278, -0.189, 0.211],
      [0.29, 0.232, -0.149, 0.192],
      [0.363, 0.19, -0.126, 0.14],
      [0.41, 0.117, -0.088, 0.089],
    ],
    (x, y, h) =>
      h > 0.92
        ? 0x675246
        : y < -0.1
          ? 0x745344
          : x > 0.04
            ? 0x856d5f
            : 0x9c856e,
    rnd,
    true,
  )
  const { head, skull, ears } = headModel(torso, mat, rnd)
  const tail = group(torso, -0.574, 0.107)
  line(tail, 0x574433, [0, 0, 0], [-0.091, -0.074, 0], 0.014)
  line(tail, 0x544133, [-0.091, -0.074, 0], [-0.116, -0.213, 0], 0.011)
  ball(tail, 0x39291e, -0.116, -0.238, 0, 0.024, 0.067, 0.019)
  bake(tail)
  const legs = [true, false].flatMap((fore) =>
    [-1, 1].map((s) => makeLeg(body, fore, s, mat, rnd)),
  )
  const contact = shadow(base, 1.91, 0.83, -0.071, 0.02)
  const floor = (x, z) =>
    ground(
      base.position.x + cos(base.rotation.y) * x + sin(base.rotation.y) * z,
      base.position.z - sin(base.rotation.y) * x + cos(base.rotation.y) * z,
    ) - base.position.y
  return {
    base,
    targets: [hide, skull],
    animate(
      { side, depth, speed, walk, stop, sniff },
      direction,
      time,
      alert,
      fall = 0,
      placement = null,
    ) {
      const point = placement || clearing(side, depth)
      base.position.set(point.x, ground(point.x, point.z), point.z)
      base.rotation.y =
        placement?.yaw ??
        huntSite.yaw + (direction < 0 ? PI : 0) + 0.22 * cos(side * 0.51)
      const rise = floor(0.5, 0) - floor(-0.5, 0),
        slope = floor(0, 0.5) - floor(0, -0.5)
      contact.rotation.set(-PI / 2 - slope, 0, rise, 'ZXY')
      contact.position.y = 0.026 - rise * 0.071
      const phase = (walk * 2 * PI) / 0.86,
        pace = clamp(speed / 1.13)
      const height =
        0.532 + 0.017 * pace * cos(phase * 2) + 0.005 * sin(time * 3.9)
      const tilt = rise + 0.025 * pace * cos(phase)
      torso.position.y = height
      torso.rotation.z = tilt
      torso.rotation.x = 0.035 * sin(phase) * pace
      const earsUp = clamp(sniff + alert + 0.14 * pace)
      const dip = 0.305 * stop * (1 - earsUp)
      const sniffing = 0.04 * sin(time * 12) * sniff
      head.rotation.z =
        -0.032 -
        dip +
        0.037 * pace * sin(phase) +
        0.37 * earsUp +
        sniffing -
        0.39 * fall
      head.rotation.y = 0.055 * sin(time * 3.86) + 0.27 * direction * sniff
      ears.forEach((ear, i) => {
        ear.rotation.z = 0.21 - 0.46 * earsUp + 0.077 * sin(time * 11 + i)
      })
      tail.rotation.x = 0.42 * cos(time * 4.1)
      tail.rotation.z = -0.072 - 0.26 * pace
      for (const leg of legs) leg(height, tilt, phase, pace, floor, fall)
      const roll = fall * 1.31 * direction
      body.rotation.x = roll
      body.position.set(
        0,
        -height * (1 - fall * 0.49) +
          height * (1 - cos(roll)) +
          height * (1 - fall),
        -height * sin(roll),
      )
    },
  }
}
