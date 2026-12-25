// A short sorting job at the edge of the orchards. Geometry is in decimetres.
// All maps are made locally. The paused game lends us only its renderer.
import { T, renderer, texture } from './engine.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import './pears.css'

const { PI, sin, cos, pow, abs, min, max, round } = Math
const tau = PI * 2
const vec = (x, y, z) => new T.Vector3(x, y, z)
function generator(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function oval(a, x, y, w, h, t, fill) {
  a.beginPath()
  a.ellipse(x, y, w, h, t, 0, tau)
  a.fillStyle = fill
  a.fill()
}

// The russet skin of a round Asian pear has thousands of tiny pale lenticels.
// At the stem end the cells and the grain of the skin curve into the dimple.
function skin(a, w, h) {
  const rnd = generator(387)
  const pixels = a.createImageData(w, h)
  for (let j = 0; j < h; j++) {
    const angle = (j * PI) / h
    const pole = 1 - sin(angle)
    for (let i = 0; i < w; i++) {
      const x = (i * tau) / w
      const u =
        sin(x * 6 + j * 0.031) +
        sin(x * 9 - j * 0.028) * 0.82 +
        cos(x * 2 + 0.043 * j)
      const freckle = sin(x * 28 + j * 0.125 + u) + cos(x * 51 - j * 0.23)
      const grain = (rnd() - 0.5) * 21 + u * 4.7 + freckle * 2.57
      const cavity = 84 * pow(pole, 21) + 16 * pow(pole, 3)
      const k = (j * w + i) * 4
      pixels.data[k] = 214 + grain - cavity - 13 * pole
      pixels.data[k + 1] = 153 + grain * 1.14 - cavity - 4 * pole
      pixels.data[k + 2] = 61 + grain * 0.8 - cavity * 0.43
      pixels.data[k + 3] = 255
    }
  }
  a.putImageData(pixels, 0, 0)
  for (let i = 0; i < 7300; i++) {
    const y = rnd() * h,
      x = rnd() * w
    const r = 0.24 + pow(rnd(), 2.6) * 1.42
    const wide = r / max(0.21, sin((y * PI) / h))
    oval(a, x, y, wide * 1.4, r * 1.47, 0.01, '#79482062')
    oval(
      a,
      x,
      y - 0.28,
      wide,
      r * 0.94,
      0.01,
      i % 7 ? '#fff2aecc' : '#73401bc9',
    )
  }
}
// A scrape with a torn edge and smaller radiating cracks. Keep it away
// from the stem and in the hemisphere facing the picker in every slot.
function scar(a, w, h, variant) {
  const rnd = generator(624 + variant * 83)
  a.translate(w * 0.25, h * (0.242 + variant * 0.013))
  a.rotate([0.25, -0.15, -0.68][variant])
  a.scale([1.12, 0.97, 1.08][variant], 1)
  const bruise = a.createRadialGradient(0, 0, 4, 0, 0, 69)
  bruise.addColorStop(0, '#54220ad4')
  bruise.addColorStop(0.53, '#8d381298')
  bruise.addColorStop(1, '#a4440c00')
  a.fillStyle = bruise
  const squash = variant === 2 ? 0.89 : 0.71
  a.scale(1.35, squash)
  a.fillRect(-75, -74, 150, 148)
  a.scale(1 / 1.35, 1 / squash)
  function crack(x, y, span, thickness, ang, col) {
    a.save()
    a.translate(x, y)
    a.rotate(ang)
    a.beginPath()
    for (let n = 0; n < 2; n++) {
      for (let j = 0; j <= 36; j++) {
        const v = (n ? 36 - j : j) / 36
        const z = sin(PI * v)
        const offset = (n ? 1 : -1) * z * (0.59 + 0.71 * rnd()) * thickness
        a.lineTo(v * span, offset - 5.1 * z + sin(v * 15) * 1.47)
      }
    }
    a.fillStyle = col
    a.fill()
    a.restore()
  }
  crack(-59, 5, 119, variant === 2 ? 19 : 13, 0.018, '#763112')
  crack(-57, 8, 112, 8, 0.012, '#d18041')
  crack(-64, 1, 123, variant === 2 ? 8 : 5, 0.025, '#411708')
  crack(-34, -1, 41, 2, -0.69, '#67270e')
  crack(16, 0, 43, 3.2, 0.55, '#541e0b')
  if (variant === 1) crack(-57, 15, 111, 3.1, -0.055, '#8b4018')
  if (variant === 2) crack(-38, 10, 67, 5.4, -0.49, '#65270f')
  for (let i = 0; i < 185; i++) {
    const x = (rnd() - 0.5) * 112
    const y = (rnd() - 0.5) * 40 * (1 - (x / 69) ** 2) + 2
    oval(
      a,
      x,
      y,
      0.41 + 1.41 * rnd(),
      0.3 + 1.15 * rnd(),
      0.25,
      i % 5 ? '#64280d80' : '#ffd48fbb',
    )
  }
}

// Follow the local grain so the boards and the table have different cuts.
function cedar(a, w, h) {
  const rnd = generator(8057),
    img = a.createImageData(w, h)
  const line = Float32Array.from({ length: h }, () => rnd() - 0.51)
  for (let i = 0; i < w; i++) {
    const x = (i * tau) / w
    const bow = sin(2 * x) + 1.4 * cos(x + 0.32)
    for (let j = 0; j < h; j++) {
      const y =
        j +
        bow * (1.32 + sin(j * 0.063)) +
        1.35 * sin(x + j * 0.09 + 0.37 * sin(j * 0.16))
      const ring = pow(abs(sin(y * 0.233 + sin(y * 0.12 + x) * 0.53)), 10)
      const shade =
        19 * line[(h + round(y)) % h] +
        12 * sin(y * 0.049 + 0.52 * sin(x)) -
        ring * 28 +
        5 * sin(y * 1.38) +
        (rnd() - 0.5) * 14
      const k = (j * w + i) * 4
      img.data[k] = 208 + shade
      img.data[k + 1] = 160 + shade
      img.data[k + 2] = 108 + shade * 0.8
      img.data[k + 3] = 255
    }
  }
  a.putImageData(img, 0, 0)
  for (let j = 0; j < 1500; j++) {
    const x = rnd() * w,
      y = rnd() * h
    oval(
      a,
      x,
      y,
      2 + rnd() * 49,
      0.26 + 0.66 * rnd(),
      rnd() * 0.07 - 0.035,
      j % 2 ? '#502b141a' : '#ffeec133',
    )
  }
  for (let j = 0; j < 4; j++) {
    const x = 90 + rnd() * (w - 180),
      y = 34 + rnd() * (h - 68)
    for (let n = 6; n > 0; n--)
      oval(
        a,
        x,
        y,
        n * n * 1.47 + 6,
        0.91 * n + 1.1,
        0.032,
        n % 2 ? '#5928104b' : '#ffeab91c',
      )
  }
}
function straw(a, w, h) {
  const rnd = generator(943)
  a.fillStyle = '#765328'
  a.fillRect(0, 0, w, h)
  const straw = [
    '#bd9557',
    '#d4aa61',
    '#a8763d',
    '#efd293',
    '#ba8851',
    '#80522e',
    '#eac183',
  ]
  for (let i = 0; i < 2100; i++) {
    const t = rnd() * tau,
      x = w * rnd(),
      y = h * rnd(),
      r = 25 + rnd() * 119
    a.beginPath()
    a.moveTo(x, y)
    a.quadraticCurveTo(
      x + cos(t + 0.54) * r * 0.61,
      y + sin(t + 0.53) * r * 0.63,
      x + cos(t) * r,
      y + sin(t) * r,
    )
    a.strokeStyle = '#321b0d78'
    a.lineWidth = 6.3
    a.stroke()
    a.strokeStyle = straw[~~(rnd() * straw.length)]
    a.lineWidth = 1 + rnd() * 3.81
    a.stroke()
  }
  // Three rows of shallow nests continue to read after a pear is removed.
  for (let i = 0; i < 9; i++) {
    const x = w * ((i % 3) * 0.323 + 0.177),
      y = h * (Math.floor(i / 3) * 0.323 + 0.177)
    const shade = a.createRadialGradient(x, y, 15, x, y, 0.179 * w)
    shade.addColorStop(0, '#44240aaf')
    shade.addColorStop(0.69, '#5a30157b')
    shade.addColorStop(1, '#5a301500')
    a.fillStyle = shade
    a.fillRect(x - 0.18 * w, y - 0.18 * h, 0.36 * w, 0.36 * h)
  }
}
// A few curled wisps stand proud of the lining at each empty nest.
// Keep them in a single mesh so that the relief catches moving shadows.
function bedding() {
  const rnd = generator(634)
  const vertices = [],
    colors = [],
    indices = []
  const hues = [0x99612e, 0xc89551, 0xd4a769, 0xe7c68e].map(
    (c) => new T.Color(c),
  )
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 16; j++) {
      const x = ((i % 3) - 1) * 1.185,
        z = (Math.floor(i / 3) - 1) * 1.17
      const height = 0.034 + rnd() * 0.086,
        width = 0.007 + rnd() * 0.005
      const radius = 0.46 + rnd() * 0.115,
        ang = rnd() * tau,
        arc = 0.49 + rnd() * 0.68
      for (let k = 0; k <= 6; k++) {
        const u = k / 6,
          rise = sin(u * PI)
        const theta = ang + u * arc
        const m = vertices.length / 3
        for (const s of [-1, 1]) {
          const r = radius + s * width + 0.025 * sin(u * 6)
          vertices.push(
            x + cos(theta) * r,
            0.145 + rise * (height + s * 0.004),
            z + sin(theta) * r,
          )
          hues[j % 4].toArray(colors, colors.length)
        }
        if (k) indices.push(m - 2, m, m - 1, m, m + 1, m - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function bamboo(a, w, h) {
  const rnd = generator(1246)
  a.fillStyle = '#422914'
  a.fillRect(0, 0, w, h)
  const step = w / 32
  for (let j = -1; j <= 32; j++)
    for (let i = -1; i <= 32; i++) {
      a.save()
      a.translate((i + 0.5) * step, (j + 0.5) * step)
      a.rotate((i + j) % 2 ? PI / 2 : 0)
      const g = a.createLinearGradient(-step, 0, step, 0)
      g.addColorStop(0, '#522e14')
      g.addColorStop(0.27, '#bb8140')
      g.addColorStop(0.51, rnd() > 0.42 ? '#e7b668' : '#d8a65c')
      g.addColorStop(0.74, '#c48b48')
      g.addColorStop(1, '#4b2d1b')
      a.fillStyle = g
      a.fillRect(-step * 0.91, -step * 0.451, 1.82 * step, 0.899 * step)
      a.fillStyle = '#fbe1a883'
      a.fillRect(-step * 0.79, -step * 0.34, 1.48 * step, 0.066 * step)
      for (let k = 0; k < 5; k++) {
        a.fillStyle = '#5725093c'
        a.fillRect(-step * 0.8, step * (rnd() - 0.5) * 0.84, step * 1.6, 0.51)
      }
      a.restore()
    }
}
function fabric(a, w, h) {
  a.fillStyle = '#1f3855'
  a.fillRect(0, 0, w, h)
  a.strokeStyle = '#d5d3b58f'
  a.lineWidth = 1.8
  for (let j = -1; j < 10; j++)
    for (let i = -1; i <= 4; i++) {
      const x = (i * w) / 4 + ((j % 2) * w) / 8,
        y = (j * h) / 8
      a.fillStyle = '#1f3855'
      a.beginPath()
      a.arc(x, y, w / 8, PI, tau)
      a.fill()
      for (let r = 1; r <= 5; r++) {
        a.beginPath()
        a.arc(x, y, ((w / 8 - 1) * r) / 5, PI, tau)
        a.stroke()
      }
    }
  for (let i = 0; i < w; i += 3) {
    a.fillStyle = '#060b181e'
    a.fillRect(i, 0, 1, h)
    a.fillRect(0, i, w, 1)
  }
}

// A Japanese pear is broad at the shoulders, with a hollow under the twig.
// Retain a slightly different silhouette and resting angle for each one.
function pearShape(seed) {
  const shell = new T.SphereGeometry(1, 48, 32)
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const radius = Math.hypot(x, z)
    const a = Math.atan2(x, z) + seed
    const ring =
      1 + 0.014 * cos(5 * a) + 0.017 * sin(a * 3) + 0.017 * sin(a * 2.0)
    const shoulder = ring * 0.551 * (1 - 0.015 * y + 0.071 * y * y)
    const ends = y > 0 ? 0.169 : 0.058
    const high = 0.515 * y - y * ends * Math.exp(-radius * radius * 13)
    p.setXYZ(
      i,
      x * shoulder + 0.017 * y,
      high - 0.011 * cos(5 * a) * Math.abs(y) * radius,
      z * shoulder,
    )
  }
  shell.computeVertexNormals()
  return shell
}
function fruitLeaf() {
  const v = [],
    uv = [],
    f = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    for (const j of [-1, 0, 1]) {
      const w = sin(PI * t) * 0.115
      const k = v.length / 3
      v.push(
        t * 0.464,
        0.077 * sin(PI * t) - 0.122 * t * t - 0.06 * abs(j) * sin(PI * t),
        w * j,
      )
      uv.push(t, (j + 1) / 2)
      if (i && j !== -1) f.push(k - 4, k - 3, k - 1, k - 3, k, k - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(f)
  g.computeVertexNormals()
  return g
}
function makeScene(own, damaged) {
  const keep = (o) => (own.add(o), o)
  const map = (w, h, draw) => keep(texture(w, h, draw))
  const matte = (color, tex) =>
    keep(new T.MeshLambertMaterial({ color, ...(tex && { map: tex }) }))
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.01, 38)
  const sun = new T.DirectionalLight(0xffefcf, 2.17)
  sun.position.set(-5, 9, -1.9)
  sun.castShadow = true
  const resolution = min(innerWidth, innerHeight) < 610 ? 768 : 1024
  sun.shadow.mapSize.set(resolution, resolution)
  sun.shadow.normalBias = 0.0065
  sun.shadow.bias = -0.00038
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    bottom: -5,
    top: 5,
    near: 1,
    far: 20,
  })
  keep(sun.shadow)
  const fill = new T.DirectionalLight(0xfff4de, 0.56)
  fill.position.set(3, 2, 7)
  scene.add(new T.HemisphereLight(0xf0f6ff, 0xf3c498, 1.52), sun, fill)
  camera.position.set(0, 10.4, 6.06)
  camera.lookAt(0, 0.5, 0)
  camera.updateMatrixWorld()
  function add(parent, geo, mat, x = 0, y = 0, z = 0, cast = true) {
    const o = new T.Mesh(keep(geo), mat)
    o.position.set(x, y, z)
    o.castShadow = cast
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  function repeat(parent, geo, mat, positions) {
    const batch = keep(new T.InstancedMesh(keep(geo), mat, positions.length))
    positions.forEach((matrix, i) => batch.setMatrixAt(i, matrix))
    batch.receiveShadow = true
    parent.add(batch)
  }
  function lay(parent, mat, x, y, z, w, h) {
    const o = add(parent, new T.PlaneGeometry(w, h), mat, x, y, z, false)
    o.rotation.x = -PI / 2
    return o
  }
  function plank(parent, mat, x, y, z, w, h, d, angle = 0) {
    const o = add(
      parent,
      new RoundedBoxGeometry(w, h, d, 1, 0.026),
      mat,
      x,
      y,
      z,
    )
    o.rotation.y = angle
    return o
  }
  const shadeMap = map(128, 128, (a) => {
    const s = a.createRadialGradient(64, 64, 6, 64, 64, 64)
    for (const [k, c] of [
      [0, '#1e0d06eb'],
      [0.45, '#210e0ab2'],
      [0.81, '#1c0d061f'],
      [1, '#18090000'],
    ])
      s.addColorStop(k, c)
    a.fillStyle = s
    a.fillRect(0, 0, 128, 128)
  })
  const shade = () =>
    keep(
      new T.MeshBasicMaterial({
        map: shadeMap,
        transparent: true,
        depthWrite: false,
      }),
    )
  const wood = map(768, 384, cedar)
  const boards = map(768, 384, (a, w, h) => {
    a.drawImage(wood.image, 0, 0)
    for (let i = 0; i < 3; i++) {
      const y = (i * h) / 3
      a.fillStyle = ['#35140019', '#d480331c', '#2503000a'][i]
      a.fillRect(0, y, w, h / 3)
      a.fillStyle = '#3b1d0d'
      a.fillRect(0, y, w, 1.16)
      a.fillStyle = '#ffdf9f77'
      a.fillRect(0, y + 1.2, w, 0.72)
    }
  })
  boards.wrapS = boards.wrapT = T.RepeatWrapping
  boards.repeat.set(2.82, 6.15)
  boards.needsUpdate = true
  const dark = matte(0xa27664, boards)
  lay(scene, dark, 0, -0.021, 0, 32, 32)
  const crate = new T.Group(),
    basket = new T.Group()
  scene.add(crate, basket)
  const fabricMap = map(384, 384, fabric)
  fabricMap.wrapS = fabricMap.wrapT = T.RepeatWrapping
  fabricMap.repeat.set(3, 2.66)
  lay(
    basket,
    matte(0xe6d8bd, fabricMap),
    0,
    -0.016,
    0,
    3.46,
    3.17,
  ).rotation.set(-PI / 2, 0.19, 0, 'YXZ')
  lay(basket, shade(), 0.077, -0.009, 0.1, 4.52, 4.04)
  lay(crate, shade(), 0.1, -0.014, 0.12, 6.14, 5.81)
  const crateWood = matte(0xf0dfc7, wood),
    edge = matte(0xa38967, wood)
  // Two runs of pale slats with a thin gap, four square corner blocks.
  for (const s of [-1, 1]) {
    for (const high of [0.179, 0.525]) {
      plank(
        crate,
        high > 0.4 ? crateWood : edge,
        0,
        high,
        s * 1.867,
        3.92,
        0.336,
        0.112,
      )
      plank(crate, crateWood, s * 1.897, high, 0, 3.62, 0.336, 0.112, PI / 2)
    }
    for (const t of [-1, 1])
      plank(crate, crateWood, s * 1.764, 0.345, t * 1.743, 0.161, 0.695, 0.142)
  }
  const steel = keep(
    new T.MeshPhongMaterial({ color: 0x604b39, shininess: 36 }),
  )
  const nails = []
  for (const x of [-1.794, 1.794]) {
    for (const y of [0.145, 0.464, 0.582])
      nails.push(new T.Matrix4().makeRotationX(PI / 2).setPosition(x, y, 1.924))
  }
  repeat(crate, new T.CylinderGeometry(0.023, 0.023, 0.012, 9), steel, nails)
  const mark = map(640, 112, (a, w, h) => {
    a.fillStyle = '#462113ee'
    a.font = '900 93px "Noto Serif CJK JP",serif'
    a.textBaseline = 'middle'
    a.textAlign = 'center'
    a.fillText('伊 万 里 梨', w / 2, h * 0.48)
    const rnd = generator(89)
    for (let i = 0; i < 1300; i++)
      a.clearRect(w * rnd(), h * rnd(), 1 + 3 * rnd(), 0.48 + rnd())
  })
  const brand = keep(
    new T.MeshLambertMaterial({
      map: mark,
      transparent: true,
      depthWrite: false,
    }),
  )
  add(crate, new T.PlaneGeometry(1.67, 0.325), brand, 0, 0.526, 1.925, false)
  lay(crate, matte(0xebd9bf, map(576, 576, straw)), 0, 0.135, 0, 3.699, 3.638)
  add(
    crate,
    bedding(),
    keep(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
    0,
    0,
    0,
    false,
  )
  const woven = map(512, 512, bamboo)
  const baseMat = matte(0xd7c4a5, woven)
  add(
    basket,
    new T.CircleGeometry(1.295, 64),
    baseMat,
    0,
    0.104,
    0,
    false,
  ).rotation.x = -PI / 2
  const sides = keep(woven.clone())
  sides.wrapS = T.RepeatWrapping
  sides.repeat.set(4, 0.518)
  sides.needsUpdate = true
  const wallMat = matte(0xf4e7cb, sides)
  const profile = [
    [1.236, 0.007],
    [1.335, 0.09],
    [1.424, 0.24],
    [1.501, 0.401],
    [1.546, 0.565],
    [1.479, 0.562],
    [1.438, 0.421],
    [1.364, 0.267],
    [1.273, 0.104],
    [1.17, 0.082],
  ]
  add(
    basket,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      80,
    ),
    wallMat,
  )
  const cane = matte(0xe2bc76, wood)
  for (const [r, y, t] of [
    [1.51, 0.573, 0.062],
    [1.49, 0.508, 0.032],
    [1.282, 0.068, 0.037],
  ]) {
    add(basket, new T.TorusGeometry(r, t, 8, 112), cane, 0, y, 0).rotation.x =
      PI / 2
  }
  const bindings = []
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14
    bindings.push(
      new T.Matrix4()
        .makeRotationY(a + PI / 2)
        .setPosition(sin(a) * 1.504, 0.551, cos(a) * 1.504),
    )
  }
  repeat(
    basket,
    new T.TorusGeometry(0.092, 0.018, 5, 10),
    matte(0x80502c),
    bindings,
  )

  const peel = map(768, 384, skin)
  const textures = [
    peel,
    ...[0, 1, 2].map((k) =>
      map(768, 384, (a, w, h) => {
        a.drawImage(peel.image, 0, 0)
        scar(a, w, h, k)
      }),
    ),
  ]
  const twig = matte(0x55331c),
    cut = matte(0xa47b40)
  const leaf = fruitLeaf(),
    green = matte(
      0xfdfdf6,
      map(192, 96, (a, w, h) => {
        const fill = a.createLinearGradient(0, 0, 0, h)
        for (const [v, c] of [
          [0, '#82943c'],
          [0.48, '#344d1d'],
          [0.5, '#b4b447'],
          [0.53, '#677529'],
          [1, '#223518'],
        ])
          fill.addColorStop(v, c)
        a.fillStyle = fill
        a.fillRect(0, 0, w, h)
        a.strokeStyle = '#99a05677'
        for (let x = 0; x < w; x += 16)
          for (const s of [-1, 1]) {
            a.beginPath()
            a.moveTo(x, h * 0.5)
            a.quadraticCurveTo(
              x + 26,
              h * 0.5 + s * 10,
              x + 39,
              h * 0.5 + s * 48,
            )
            a.stroke()
          }
      }),
    )
  green.side = T.DoubleSide
  const rnd = generator(682)
  const pears = Array.from({ length: 9 }, (_, i) => {
    const group = new T.Group()
    scene.add(group)
    const variant = damaged.indexOf(i)
    const base = variant < 0 ? 0 : variant + 1
    const material = keep(
      new T.MeshPhongMaterial({
        color: [0xfff8dd, 0xf5ffd0, 0xf9e9cb, 0xffffef][i % 4],
        map: textures[base],
        specular: 0x65543b,
        shininess: 28,
        bumpMap: textures[base],
        bumpScale: 0.009,
      }),
    )
    add(group, pearShape(i), material)
    const length = 0.157 + rnd() * 0.127,
      dx = (rnd() - 0.5) * 0.28
    const end = vec(dx, 0.33 + length, -0.054)
    const twigPath = new T.QuadraticBezierCurve3(
      vec(0, 0.315, 0),
      vec(dx * 0.18, 0.468, 0.031),
      end,
    )
    add(group, new T.TubeGeometry(twigPath, 6, 0.023, 7, false), twig)
    const cap = add(group, new T.CircleGeometry(0.022, 9), cut, ...end)
    cap.quaternion.setFromUnitVectors(vec(0, 0, 1), twigPath.getTangent(1))
    if (i === 1 || i === 6 || i === 8) {
      const l = add(group, leaf, green, dx * 0.25, 0.473, 0)
      l.rotation.y = [0, 2.791, 0, 0, 0, 0, 0.498, 0, 2.46][i]
    }
    const scale = 0.951 + 0.075 * rnd()
    group.scale.set(scale, scale * (0.975 + 0.069 * rnd()), scale)
    const heading = variant < 0 ? rnd() * tau : [-0.52, 0.58, -0.31][variant]
    group.rotation.set((rnd() - 0.5) * 0.235, heading, (rnd() - 0.5) * 0.21)
    const spot = vec(
      ((i % 3) - 1) * 1.197 + 0.038 * (rnd() - 0.5),
      0.135 + 0.476 * group.scale.y,
      (Math.floor(i / 3) - 1) * 1.184 + 0.038 * (rnd() - 0.5),
    )
    const contact = lay(scene, shade(), 0, 0.141, 0, 1.576, 1.438)
    return {
      group,
      spot,
      contact,
      variant,
      tilt: group.rotation.clone(),
      id: i,
    }
  })
  function layout(bounds) {
    const vertical = bounds.width < bounds.height
    crate.rotation.y = vertical ? -0.034 : 0.051
    basket.rotation.y = -0.136
    crate.position.set(vertical ? 0 : -1.827, 0, vertical ? -1.867 : 0)
    basket.position.set(vertical ? 0 : 2.15, 0, vertical ? 2.438 : 0.181)
    const scale = min(
      bounds.width / (vertical ? 4.318 : 8.22),
      bounds.height / (vertical ? 7.49 : 4.133),
    )
    const centerX = bounds.left + bounds.width * 0.5,
      centerY = bounds.top + bounds.height * 0.5
    camera.left = -centerX / scale
    camera.right = (innerWidth - centerX) / scale
    camera.top = centerY / scale
    camera.bottom = (centerY - innerHeight) / scale
    camera.updateProjectionMatrix()
    for (const p of pears) {
      p.home = crate.localToWorld(p.spot.clone())
      if (p.order !== undefined) p.dest = target(p)
    }
    return scale
  }
  function target(p) {
    const x = [-0.567, 0.567, 0][p.order],
      z = [-0.351, -0.329, 0.672][p.order]
    return basket.localToWorld(vec(x, 0.104 + 0.476 * p.group.scale.y, z))
  }
  const project = (v) => {
    const { x, y } = v.clone().project(camera)
    return [(innerWidth * (x + 1)) / 2, (innerHeight * (1 - y)) / 2]
  }
  const basketPoint = () => project(basket.localToWorld(vec(0, 0.4, 0)))
  return {
    pears,
    layout,
    project,
    target,
    basketPoint,
    draw: () => renderer.render(scene, camera),
    clear: () => scene.clear(),
  }
}

const dialog = `
<div class="pr-heading">
  <div><small>伊万里　夏の手伝い</small><strong id="pear-title">梨のおすそ分け<i>選<br>果</i></strong></div>
  <button id="pear-close" type="button" aria-label="中断して里に戻る">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg>中断する <kbd>Esc</kbd>
  </button>
</div>
<div class="pr-tray" role="group" aria-label="伊万里梨の木箱"></div>
<div class="pr-paper">
  <div class="pr-tally"><strong>コンポート用</strong><span><b id="pear-count">0</b> / 3</span></div>
  <div class="pr-story">
    <div id="pear-note" role="status"></div>
    <div class="pr-guide"><span>梨を押すか、かごまで運ぶ</span><span>矢印で移動　Enter で選ぶ</span></div>
  </div>
  <button id="pear-submit" type="button" hidden disabled>かごを渡す <kbd>Enter</kbd></button>
</div>`

let active = false
export function openPears(close, done) {
  if (active) return
  active = true
  const root = document.createElement('div')
  root.id = 'pears'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'pear-title')
  root.setAttribute('aria-describedby', 'pear-note')
  root.innerHTML = dialog
  const controller = new AbortController(),
    own = new Set()
  const previous = document.activeElement
  let raf = 0,
    ended = false,
    scene
  const on = (el, type, fn, capture = false) =>
    el.addEventListener(type, fn, { capture, signal: controller.signal })
  const finish = (success) => {
    if (ended) return
    ended = true
    controller.abort()
    cancelAnimationFrame(raf)
    root.remove()
    document.body.classList.remove('pr-active')
    for (const item of own) item.dispose()
    scene?.clear()
    if (previous?.isConnected) previous.focus({ preventScroll: true })
    active = false
    if (success) done()
    else close()
  }
  try {
    const slots = Array.from({ length: 9 }, (_, i) => i)
    const damaged = [0, 1, 2].map(
      () => slots.splice(Math.floor(Math.random() * slots.length), 1)[0],
    )
    scene = makeScene(own, damaged)
    const { pears, layout, target, project, basketPoint, draw } = scene
    const get = (selector) => root.querySelector(selector)
    const tray = get('.pr-tray'),
      note = get('#pear-note'),
      submit = get('#pear-submit')
    const count = get('#pear-count')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const hint = '茶色い傷の梨を三つ選ぼう。'
    note.textContent = hint
    let total = 0,
      selected = 0,
      scale = 1,
      drag = null
    function redraw() {
      if (!raf && !ended) raf = requestAnimationFrame(tick)
    }
    function tick(now) {
      raf = 0
      if (ended) return
      let moving = false
      for (const p of pears) {
        const item = p.group,
          a = p.travel,
          sorted = p.order !== undefined
        const to = sorted ? p.dest : p.home
        item.rotation.copy(p.tilt)
        let lift = 0
        if (drag?.pear === p && drag.held) {
          lift = 1.06
          item.position.copy(p.home)
          item.position.y += lift
          item.position.x += drag.dx / scale
          item.position.z += drag.dy / scale / 0.853 + lift * 0.61
          item.rotation.z += 0.12
        } else if (a) {
          const raw = reduced ? 1 : max(0, min(1, (now - a.start) / a.duration))
          const u = raw * raw * (3 - 2 * raw)
          lift = (a.raised ? 0.23 : sorted ? 1.32 : 0.147) * sin(raw * PI)
          const rock = sin(tau * raw) * (1 - raw)
          item.position.copy(a.from).lerp(to, u)
          item.position.y += lift
          item.rotation.z += rock * (sorted ? 0.49 : 0.31)
          item.rotation.x += 0.33 * rock
          if (raw < 1) moving = true
          else p.travel = null
        } else item.position.copy(to)
        p.contact.position.set(
          item.position.x,
          sorted ? 0.109 : 0.141,
          item.position.z,
        )
        // While dragging, the actual height includes the previous lift too.
        p.contact.material.opacity = max(
          0.02,
          0.874 - max(0, item.position.y - to.y) * 0.97,
        )
      }
      draw()
      if (moving) redraw()
      else if (total === 3 && submit.disabled) {
        submit.disabled = false
        submit.hidden = false
        root.classList.add('pr-complete')
        note.innerHTML = '三つそろった。<span>甘く煮てもらおう。</span>'
        submit.focus({ preventScroll: true })
        resize()
      }
    }
    function resize() {
      // Re-project the actual fruit centres, including the skew of the box.
      // A landscape/portrait change during a move settles that move first.
      if (drag) drag.pear.skipClick = true
      drag = null
      scale = layout(tray.getBoundingClientRect())
      for (const p of pears) {
        p.travel = null
        const [x, y] = project(p.home)
        const d = scale * 1.045
        Object.assign(p.button.style, {
          left: x + 'px',
          top: y + 'px',
          width: d + 'px',
          height: d + 'px',
        })
      }
      redraw()
    }
    function choose(p, miss = false, raised = false) {
      if (!p || total === 3 || p.travel || p.order !== undefined) return
      const keep = p.variant !== -1 && !miss
      p.travel = {
        from: raised ? p.group.position.clone() : p.home,
        start: performance.now(),
        duration: keep ? 555 : 408,
        raised,
      }
      if (keep) {
        const hadFocus = p.button === document.activeElement
        p.order = total++
        p.dest = target(p)
        p.button.disabled = true
        count.textContent = total
        note.textContent = [
          'ひとつ。あと二つ探そう。',
          'あと一つ。よく見よう。',
          '最後の一つをかごへ。',
        ][total - 1]
        if (!reduced)
          count.animate(
            [{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }],
            { duration: 240 },
          )
        if (hadFocus && total < 3) moveFocus(p.id, 1)
      } else note.textContent = miss ? hint : '小さな点は皮の模様だよ。'
      redraw()
    }
    function moveFocus(from, step) {
      for (let i = 1; i <= 9; i++) {
        const id = (from + step * i + 90) % 9
        if (pears[id].button.disabled) continue
        selected = id
        pears[id].button.focus({ preventScroll: true })
        return
      }
    }
    function release(e, cancel) {
      if (e.pointerId !== drag?.id) return
      const d = drag
      drag = null
      if (!d.held) return
      const p = d.pear
      // Ignore the synthetic click that follows this pointerup.
      p.skipClick = true
      const [x, y] = basketPoint()
      const near =
        Math.hypot(x - e.clientX, (y - e.clientY) / 0.86) < 1.73 * scale
      choose(p, cancel || !near, true)
    }
    for (const p of pears) {
      const b = document.createElement('button')
      b.type = 'button'
      p.button = b
      b.dataset.slot = p.id
      b.setAttribute(
        'aria-label',
        p.id +
          1 +
          '番の梨、' +
          (p.variant === -1 ? '斑点のある滑らかな皮' : '皮に茶色い傷'),
      )
      b.setAttribute('aria-keyshortcuts', p.id + 1)
      tray.append(b)
      on(b, 'focus', () => {
        selected = p.id
      })
      on(b, 'pointerdown', (e) => {
        if (e.button || drag || p.travel || total === 3) return
        p.skipClick = false
        drag = {
          id: e.pointerId,
          pear: p,
          x: e.clientX,
          y: e.clientY,
          held: false,
        }
        b.setPointerCapture(e.pointerId)
      })
      on(b, 'pointermove', (e) => {
        if (!drag || drag.id !== e.pointerId) return
        drag.dx = e.clientX - drag.x
        drag.dy = e.clientY - drag.y
        if (!drag.held && Math.hypot(drag.dx, drag.dy) > 7) drag.held = true
        if (drag.held) redraw()
      })
      on(b, 'pointerup', (e) => release(e, false))
      on(b, 'pointercancel', (e) => release(e, true))
      on(b, 'lostpointercapture', (e) => release(e, true))
      on(b, 'click', (e) => {
        if (!drag && (!e.detail || !p.skipClick)) choose(p)
        p.skipClick = false
      })
    }
    on(get('#pear-close'), 'click', () => finish(false))
    on(submit, 'click', () => {
      if (!submit.disabled) finish(true)
    })
    on(
      window,
      'keydown',
      (e) => {
        e.stopImmediatePropagation()
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.code === 'Escape') {
          e.preventDefault()
          finish(false)
          return
        }
        if (e.code === 'Tab') {
          const buttons = [...root.querySelectorAll('button:enabled')]
          const i = buttons.indexOf(document.activeElement)
          e.preventDefault()
          buttons[
            (i < 0
              ? e.shiftKey
                ? buttons.length - 1
                : 0
              : i + buttons.length + (e.shiftKey ? -1 : 1)) % buttons.length
          ].focus()
          return
        }
        if (
          e.code === 'Enter' ||
          e.code === 'NumpadEnter' ||
          e.code === 'Space'
        ) {
          e.preventDefault()
          if (e.repeat || drag) return
          if (document.activeElement === get('#pear-close')) finish(false)
          else if (!submit.disabled) finish(true)
          else choose(pears[selected])
          return
        }
        e.preventDefault()
        if (drag || total === 3) return
        const step = {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -3,
          ArrowDown: 3,
        }[e.code]
        if (step) {
          if (!document.activeElement?.hasAttribute('data-slot'))
            moveFocus(-1, 1)
          else moveFocus(selected, step)
        }
        if (!e.repeat && /^(Digit|Numpad)[1-9]$/.test(e.code)) {
          const p = pears[+e.code.at(-1) - 1]
          p.button.focus()
          choose(p)
        }
      },
      true,
    )
    on(window, 'keyup', (e) => e.stopImmediatePropagation(), true)
    on(window, 'blur', () => {
      if (drag) release({ pointerId: drag.id }, true)
    })
    on(window, 'resize', resize)
    document.body.append(root)
    document.body.classList.add('pr-active')
    root.focus({ preventScroll: true })
    resize()
  } catch (error) {
    finish(false)
    throw error
  }
}
