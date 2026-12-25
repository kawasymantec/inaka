// 清正公さんの大イチョウ. The municipal inventory gives approximately
// 5.3 m girth, 18 m spread and 30 m height. Model the tall divided leaders,
// buttresses and low branch over the stone wall in summer foliage.
import { T, texture, mesh } from './engine.js'
import { solar } from './vista.js'

const { sin, cos, PI, abs, min, max, floor } = Math
const tau = 2 * PI
const v3 = (x, y, z) => new T.Vector3(x, y, z)
function series(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

function bark(a, w, h) {
  const rand = series(894)
  const field = Float32Array.from({ length: 4096 }, () => rand() - 0.5)
  const sample = (x, y) => field[(x & 63) + ((y & 63) << 6)]
  function noise(x, y) {
    const i = floor(x),
      j = floor(y),
      s = x - i,
      t = y - j
    return (
      (1 - t) * (sample(i, j) * (1 - s) + sample(i + 1, j) * s) +
      t * (sample(i, j + 1) * (1 - s) + sample(i + 1, j + 1) * s)
    )
  }
  const image = a.createImageData(w, h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i / w,
        y = j / h,
        fine = noise(x * 128, y * 128),
        coarse = noise(x * 8, y * 8)
      const u =
        x * 32 + noise(x * 16, y * 4) * 1.33 + fine * 0.21 + coarse * 0.57
      const k = floor(u)
      const p = u - k
      const crack = max(0, 1 - min(p, 1 - p) * 6.5)
      const lip = max(0, 1 - abs(0.26 - p) * 5.7)
      const age = noise(x * 8, y * 16) + fine * 0.47 + 0.15 * rand()
      const lichen = min(1, max(0, (age - 0.26) * 4))
      const layer = noise(x * 64 + coarse, y * 8 + sample(k, 15))
      const grain =
        87 +
        47 * layer +
        31 * fine +
        41 * coarse +
        31 * rand() +
        19 * lip -
        45 * crack
      const index = (i + j * w) * 4
      const data = image.data
      data[index] = grain + 5 + lichen * 8
      data[index + 1] = grain - 5 + lichen * 31
      data[index + 2] = grain - 16 + lichen * 21
      data[index + 3] = 255
    }
  a.putImageData(image, 0, 0)
}

function sprays(a, w, h) {
  // Hand-drawn fan leaves on short paired shoots. Alternate the leading
  // face with a paler reverse, retaining a notch and the radiating veins.
  const rand = series(1452)
  a.lineCap = 'round'
  function stroke(x, y, X, Y, weight, color) {
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(X, Y)
    a.lineWidth = weight
    a.strokeStyle = color
    a.stroke()
  }
  for (let j = 0; j < 38; j++) {
    const t = j * 2.39996
    const r = 0.87 * Math.sqrt((j + 1) / 38)
    const x = w * (0.5 + 0.436 * r * cos(t)),
      y = h * (0.502 + 0.434 * r * sin(t))
    stroke(0.49 * w, 0.708 * h, x, y, 1.97, '#4d492a')
    for (let i = 0; i < 10; i++) {
      const X = x + (rand() - 0.5) * 73,
        Y = y + (rand() - 0.5) * 72
      stroke(x, y, X, Y, 1.27, '#646031')
      for (let k = 0; k < 3; k++) {
        const bright = 31 + 18 * rand() + 7 * (1 - Y / h)
        a.save()
        a.translate(X, Y)
        a.rotate(k * 2.093 + rand() - 0.5)
        const s = 0.52 + 0.85 * rand()
        a.scale(s * (0.71 + rand() * 0.39), s)
        stroke(0, 0, 0, 9, 0.9, '#84823f')
        a.beginPath()
        a.moveTo(0, 8)
        a.quadraticCurveTo(-1, 13, -12, 18)
        a.quadraticCurveTo(-8, 24, -1, 24)
        a.lineTo(0, 20)
        a.lineTo(1, 24)
        a.quadraticCurveTo(8, 24, 12, 18)
        a.quadraticCurveTo(2, 13, 0, 8)
        a.fillStyle = 'hsl(' + (73 + rand() * 22) + ',52%,' + bright + '%)'
        a.fill()
        stroke(0, 10, -4, 22, 0.78, '#eae89040')
        stroke(0, 10, 5, 22, 0.78, '#38552b58')
        a.restore()
      }
    }
  }
}

function growth() {
  const pos = [],
    uv = [],
    ids = [],
    distant = [],
    colors = []
  function vertex(v, u, w, color, light) {
    // Limit lateral spread in the crown without narrowing the bole.
    const side =
      1 - 0.173 * T.MathUtils.smoothstep(v.lengthSq() - v.y * v.y, 4, 48)
    pos.push(v.x * side, v.y * 0.97, v.z * side)
    uv.push(u, w)
    colors.push(color.r * light, color.g * light, color.b * light)
    return pos.length / 3 - 1
  }
  function build(parent, m) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute(
      'color',
      new T.Uint8BufferAttribute(
        colors.map((v) => min(255, Math.round(255 * v))),
        3,
        true,
      ),
    )
    g.setIndex(ids)
    g.computeVertexNormals()
    const n = g.attributes.normal
    g.setAttribute(
      'normal',
      new T.Int16BufferAttribute(
        n.array.map((v) => Math.round(v * 32767)),
        3,
        true,
      ),
    )
    m.vertexColors = true
    if (!distant.length) return mesh(parent, g, m, 0, 0, 0)
    // Distant views retain the outline with a cheaper index buffer.
    // Positions, smooth normals, colours, texture and wind are shared.
    const far = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(g.attributes))
      far.setAttribute(name, attribute)
    far.setIndex(distant)
    const lod = new T.LOD()
    parent.add(lod)
    const close = new T.Mesh(g, m)
    close.castShadow = close.receiveShadow = true
    lod.addLevel(close, 0)
    lod.addLevel(new T.Mesh(far, m), 102, 0.064)
    return lod
  }
  return { vertex, ids, distant, build }
}

export function buildGinkgo(parent) {
  const limbs = growth(),
    leaves = growth(),
    rnd = series(281115)
  function limb(points, radii, sides) {
    let length = 0,
      axis = v3(1, 0, 0)
    const girth = max(1, Math.round((radii[0] * tau) / 2.54))
    for (let j = 0; j < points.length; j++) {
      const center = points[j],
        radius = radii[j]
      const d = points[min(j + 1, points.length - 1)]
        .clone()
        .sub(points[max(0, j - 1)])
        .normalize()
      if (abs(axis.dot(d)) > 0.97) axis = v3(0, 0, 1)
      const across = d.clone().cross(axis).normalize()
      axis = across.clone().cross(d).normalize()
      if (j) length += points[j - 1].distanceTo(center)
      const tint = new T.Color(center.y < 0.7 ? 0xb5c696 : 0xe0ded7)
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * tau
        const groove =
          sin(t * 7 + center.y * 0.41) * 0.62 +
          sin(t * 11 - center.y * 0.34) * 0.38
        const scale = radius * (1 + groove * (center.y < 1 ? 0.132 : 0.046))
        const sample = center
          .clone()
          .addScaledVector(axis, scale * cos(t))
          .addScaledVector(across, scale * sin(t))
        const k = limbs.vertex(
          sample,
          (i / sides) * girth + 0.037 * sin(length * 2.9),
          length / 4.17 + 0.043 * cos(t * 3 + length),
          tint,
          0.87 + groove * 0.129,
        )
        if (i && j) {
          const q = k - sides - 2
          limbs.ids.push(q, q + 1, k, q, k, k - 1)
          if (radii[0] > 0.1) limbs.distant.push(q, q + 1, k, q, k, k - 1)
        }
      }
    }
  }
  function fan(base, w, h, turn, pitch, color) {
    const right = v3(cos(turn), 0, sin(turn))
    const out = v3(-sin(turn) * sin(pitch), cos(pitch), cos(turn) * sin(pitch))
    const front = right.clone().cross(out)
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i <= 2; i++) {
        const u = i * 0.5,
          v = j * 0.5
        const p = base
          .clone()
          .addScaledVector(right, w * (u - 0.5))
          .addScaledVector(out, h * (v - 0.292))
          .addScaledVector(front, w * ((u - 0.5) ** 2 * 0.32 + 0.154 * v * v))
        const k = leaves.vertex(
          p,
          u,
          v,
          color,
          (0.476 + 0.421 * v) * (0.88 + rnd() * 0.118),
        )
        if (i && j) leaves.ids.push(k - 4, k - 3, k, k - 4, k, k - 1)
        if (i === 2 && j === 2)
          leaves.distant.push(k - 8, k - 6, k, k - 8, k, k - 2)
      }
  }
  function spray(p, size) {
    const t = rnd() * tau
    const tint = new T.Color().setHSL(
      0.221 + rnd() * 0.093,
      0.294,
      0.772 + rnd() * 0.128,
    )
    for (let i = 0; i < 4; i++) {
      const turn = t + i * 1.571
      const start = p
        .clone()
        .add(v3(sin(turn) * 0.194 * size, 0, -cos(turn) * 0.194 * size))
      fan(
        start,
        size * (1.064 + rnd() * 0.54),
        size * (1.03 + rnd() * 0.421),
        turn,
        0.24 + rnd() * 1.52,
        tint,
      )
    }
  }
  // Flaring root plate, narrow secondary shoots and the bifurcated bole.
  const trunk = [
    [-0.5, 0.018, 0.011, 1.235],
    [0.19, 0, 0, 1.108],
    [0.79, 0.01, 0.024, 0.896],
    [1.3, 0, 0, 0.828],
    [2.55, 0.065, -0.086, 0.789],
    [4.45, 0.136, -0.14, 0.692],
    [6.5, 0.08, 0.046, 0.618],
    [9, -0.27, -0.18, 0.534],
    [12.51, 0.07, 0.13, 0.419],
    [15.73, 0.491, 0.254, 0.317],
    [19, 0.021, 0.762, 0.237],
    [22.1, -0.48, 0.016, 0.147],
    [25.4, -1, 0.11, 0.082],
    [28.38, -1.26, -0.36, 0.024],
  ]
  const points = trunk.map(([y, x, z]) => v3(x, y, z))
  limb(
    points,
    trunk.map((p) => p[3]),
    32,
  )
  for (let i = 0; i < 12; i++) {
    const t = i * 2.4,
      p = (d, y) => v3(cos(t) * d, y, sin(t) * d)
    limb(
      [
        p(0.42, 1.8),
        p(0.79, 0.529),
        p(1.21, 0.147),
        p(1.9 + rnd() * 0.7, -0.127),
      ],
      [0.268, 0.316, 0.19, 0.035],
      8,
    )
  }
  for (let i = 0; i < 22; i++) {
    const high = i / 21
    const start = points[5 + floor(high * 6.98)]
    const angle = i * 2.39996 + PI * 0.81
    const reach = (5.8 + 0.83 * rnd()) * (1 - 0.294 * high ** 2)
    const rise = (i === 0 ? 0.44 : 3.9) + high * 2.37 + rnd() * 1.72
    const p = (t, h, a = 0) =>
      start
        .clone()
        .add(v3(cos(angle + a) * reach * t, h, sin(angle + a) * reach * t))
    const tip = p(1, rise, -0.082)
    const mid = p(0.68, rise * 0.67, 0.052)
    const d = 0.174 + 0.117 * (1 - high)
    limb(
      [start, p(0.293, rise * 0.503, -0.147), mid, tip],
      [d, d * 0.7, d * 0.419, 0.038],
      7,
    )
    for (let j = 0; j < 5; j++) {
      const s = j % 2 === 0 ? 1 : -1
      const off = 0.37 + j * 0.146
      const join = j < 3 ? mid : tip
      const end = p(
        off,
        rise * (0.69 + 0.43 * rnd()) + (i < 3 ? -0.6 : 0.278),
        s * (0.144 + 0.26 * rnd()),
      )
      const joint = join.clone().lerp(end, 0.582)
      joint.y += 0.25
      limb([join, joint, end], [0.091, 0.061, 0.022], 5)
      const size = 1.78 + rnd() * 0.627
      spray(end, size)
      const fork = end
        .clone()
        .add(v3(rnd() * 1.6 - 0.8, -0.758 - rnd() * 0.619, rnd() * 1.76 - 0.88))
      limb([joint, fork], [0.054, 0.013], 4)
      spray(fork, size * 0.82)
    }
    spray(tip, 2.68)
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571
    const tip = v3(-1.1 + 1.81 * cos(a), 28.45 - rnd() * 0.78, 1.8 * sin(a))
    limb(
      [points[11], points[12].clone().lerp(tip, 0.42), tip],
      [0.103, 0.061, 0.019],
      6,
    )
    spray(tip, 2.22)
    spray(points[12].clone().lerp(tip, 0.66), 2.75)
  }
  spray(points.at(-1), 2.093)
  // The two low, sweeping branches carry drooping sprays down over the
  // wall. Offset each fork along the parent curve, away from the stairs.
  for (let i = 0; i < 2; i++) {
    const path = new T.CatmullRomCurve3(
      i
        ? [
            v3(0, 6.68, 0),
            v3(-0.69, 6.54, 1.05),
            v3(-1.24, 6.26, 2.213),
            v3(-1.36, 5.74, 3.32),
            v3(-1.14, 5.286, 4.192),
          ]
        : [
            v3(0, 4.87, 0),
            v3(-1.24, 4.528, 0.711),
            v3(-2.036, 4.87, 1.281),
            v3(-2.85, 4.761, 1.681),
            v3(-4.12, 4.49, 1.95),
          ],
    )
    const stem = path.getPoints(9)
    limb(
      stem,
      stem.map((p, k) => 0.183 - 0.017 * k),
      8,
    )
    for (let j = 0; j < 5; j++) {
      const t = 0.23 + j * 0.171
      const knot = path.getPoint(t)
      const side = j % 2 === 0 ? 1 : -1
      const arch = knot.clone().add(v3(0.71 * side, 0.065, 0.721))
      const tip = arch
        .clone()
        .add(v3(0.431 * side, -0.37 - rnd() * 0.52, 0.408))
      const low = tip.clone().add(v3(-0.134, -0.627 - rnd() * 0.629, 0.368))
      const twig = new T.CatmullRomCurve3([knot, arch, tip, low])
      limb(
        twig.getPoints(6),
        [0.078, 0.064, 0.057, 0.041, 0.03, 0.017, 0.012],
        5,
      )
      spray(arch, 1.27)
      spray(tip, 1.52)
      spray(low, 1.12)
    }
  }
  const map = texture(256, 512, bark)
  map.wrapS = map.wrapT = T.RepeatWrapping
  limbs.build(
    parent,
    new T.MeshLambertMaterial({ map, bumpMap: map, bumpScale: 0.018 }),
  )
  const m = new T.MeshLambertMaterial({
    map: texture(512, 512, sprays),
    alphaTest: 0.354,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.drift = solar.drift
    shader.uniforms.showers = solar.showers
    shader.vertexShader =
      'uniform float drift,showers;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=drift*291.+dot(position.xz,vec2(.585,.311))+position.y*.269;
      transformed.x+=(.056+.057*showers)*sin(phase+.37*sin(phase*1.7))*(.34+uv.y*.85);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.442*normal);
      diffuseColor.rgb*=mix(vec3(.38,.46,.24),vec3(1.),smoothstep(.34,.83,diffuseColor.a));
    `,
    )
  }
  leaves.build(parent, m)
}

// Small stand of bamboo behind the eaves. The gallery photographs show
// fine vertical culms and layers of low, arching greenery on this slope.
function bambooSheet(a, w, h) {
  const rand = series(57284)
  const green = a.createLinearGradient(0, 0, 64, 0)
  green.addColorStop(0, '#41442c')
  green.addColorStop(0.5, '#acac72')
  green.addColorStop(1, '#5b673f')
  a.fillStyle = green
  a.fillRect(0, 0, 64, h)
  for (let i = 0; i < 14; i++) {
    const y = (i * h) / 14
    a.fillStyle = '#404025'
    a.fillRect(0, y, 64, 1.4)
    a.fillStyle = '#c9c395'
    a.fillRect(0, y + 1.5, 64, 1.17)
  }
  for (let i = 0; i < 80; i++) {
    a.fillStyle = i % 2 ? '#27371b31' : '#ddd89a35'
    a.fillRect(64 * rand(), rand() * h, rand() * 1.5, rand() * 74)
  }
  a.save()
  a.translate(70, 23)
  a.strokeStyle = '#62683a'
  for (let j = 0; j < 32; j++) {
    const r = 0.91 * Math.sqrt(rand()),
      t = rand() * tau
    const x = 210 + 175 * r * cos(t),
      y = 228 + 200 * r * sin(t)
    a.beginPath()
    a.moveTo(36, 251)
    a.quadraticCurveTo(x * 0.78, y * 0.51 + 64, x, y)
    a.lineWidth = 1.5
    a.stroke()
    for (let i = 0; i < 20; i++) {
      a.save()
      a.translate(x + 78 * rand() - 48, y + rand() * 40 - 26)
      a.rotate(rand() * 1.75 - 0.41)
      const d = 29 + 47 * rand(),
        b = 5 + rand() * 9
      a.beginPath()
      a.moveTo(0, 0)
      a.quadraticCurveTo(d * 0.49, -b, d, b * 0.81)
      a.quadraticCurveTo(d * 0.36, b * 0.6, 0, 0)
      a.fillStyle =
        'hsl(' + (72 + 33 * rand()) + ',41%,' + (21 + 24 * rand()) + '%)'
      a.fill()
      a.restore()
    }
  }
  a.restore()
}

export function buildBamboo(root, level, register) {
  const batch = growth(),
    rnd = series(89)
  const stem = new T.Color(0xccd3ac),
    light = new T.Color(0xdce7c4)
  function shoot(p, angle, w, h) {
    const c = cos(angle),
      s = sin(angle)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const t = i * 0.5,
          u = j * 0.5,
          side = (t - 0.12) * w
        const point = p
          .clone()
          .add(
            v3(
              c * side - s * u * w * 0.25,
              h * (u - 0.55) + w * (0.14 * sin(PI * t) - 0.118 * t * t),
              s * side + c * u * w * 0.25,
            ),
          )
        const k = batch.vertex(
          point,
          0.146 + t * 0.851,
          u,
          light,
          0.41 + 0.38 * t + 0.146 * u,
        )
        if (i && j) batch.ids.push(k - 4, k - 3, k, k - 4, k, k - 1)
      }
  }
  for (const [x, z] of [
    [-8.16, -4.9],
    [-5.74, -5.5],
    [-3.6, -6.48],
    [0.63, -6.9],
    [3.48, -6.2],
    [5.79, -4.35],
    [7.4, -2.2],
  ]) {
    register(x, z)
    for (let j = 0; j < 5; j++) {
      const a = j * 2.39 + rnd() * 0.25,
        t = 0.27 + rnd() * 0.359
      const u = x + cos(a) * t,
        v = z + sin(a) * t
      const p = v3(u, level(u, v) - 0.173, v)
      const height = 4.95 + rnd() * 6.75,
        w = 0.036 + rnd() * 0.038
      const at = (t) =>
        p
          .clone()
          .add(v3(0.93 * t * t * cos(a), t * height, 0.87 * t * t * sin(a)))
      for (let k = 0; k < 4; k++)
        for (let i = 0; i <= 5; i++) {
          const r = w * (1 - k * 0.212),
            theta = (i * tau) / 5
          const point = at(k / 3).add(v3(cos(theta) * r, 0, sin(theta) * r))
          const n = batch.vertex(
            point,
            0.008 + i * 0.02,
            k / 3,
            stem,
            0.58 + k * 0.105,
          )
          if (i && k) batch.ids.push(n - 7, n, n - 6, n - 7, n - 1, n)
        }
      for (let k = 0; k < 7; k++) {
        const t = (k + rnd() + 6) / 13
        shoot(at(t), k * 2.4 + a, 1.21 + rnd() * 1.76, 1.23 + rnd() * 0.85)
      }
    }
    for (let k = 0; k < 29; k++) {
      const a = rnd() * tau,
        u = x + cos(a) * rnd() * 1.768,
        v = z + sin(a) * rnd() * 1.43
      shoot(
        v3(u, level(u, v) + 0.16 + rnd() * 1.57, v),
        a,
        0.99 + rnd() * 0.92,
        0.87 + rnd() * 0.836,
      )
    }
  }
  for (let j = 0; j < 117; j++) {
    const x = j % 2 === 0 ? -9 - rnd() * 2.3 : 6.45 + rnd() * 2.38
    const z = -4.164 + rnd() * 5.719
    const y = level(x, z)
    shoot(
      v3(x, y + 0.182 + rnd() * 0.294, z),
      rnd() * tau,
      0.71 + rnd() * 1.4,
      0.982 + rnd() * 0.879,
    )
  }
  const mat = new T.MeshLambertMaterial({
    map: texture(512, 512, bambooSheet),
    alphaTest: 0.4,
    side: T.DoubleSide,
    alphaToCoverage: true,
  })
  batch.build(root, mat)
}
