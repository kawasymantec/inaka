// Two places where the neighbourhood jobs meet the street. Dimensions in
// metres. The letter plate is the local origin in plan, +Z faces the road.
import {
  T,
  pi,
  box,
  mesh,
  group,
  place,
  cyl,
  line,
  ground,
  bake,
  texture,
  shadow,
} from './engine.js'
import { block } from './collision.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const { sin, cos } = Math
const tau = pi * 2
const grain = [0, 0, 512, 128],
  tin = [0, 128, 512, 128],
  name = [0, 256, 512, 112],
  stamp = [0, 368, 384, 64],
  received = [0, 432, 256, 80],
  plain = [403, 417, 79, 72],
  russet = [512, 0, 256, 192],
  weave = [512, 192, 256, 64],
  straw = [768, 0, 256, 256],
  stone = [512, 256, 256, 256],
  bloom = [768, 256, 128, 128],
  cloth = [768, 384, 256, 128],
  cane = [896, 256, 128, 128],
  leafVeins = [268, 438, 101, 65]
function paint(a, w, h) {
  let seed = 317
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const fill = (x, y, b, d, c) => {
    a.fillStyle = c
    a.fillRect(x, y, b, d)
  }
  const oval = (x, y, r, t, c) => {
    a.beginPath()
    a.ellipse(x, y, r, t, 0, 0, tau)
    a.fillStyle = c
    a.fill()
  }
  fill(0, 0, w, h, '#fff')
  function tile(rect, draw) {
    const [x, y, b, d] = rect
    a.save()
    a.translate(x, y)
    a.beginPath()
    a.rect(0, 0, b, d)
    a.clip()
    draw(b, d)
    a.restore()
  }
  // Greyed cedar, baked enamel chipped back to primer, russet lenticels,
  // straw and the weave of the little bamboo picking tray.
  tile(grain, (w, h) => {
    fill(0, 0, w, h, '#eee7da')
    for (let j = -6; j < h + 6; j++) {
      a.beginPath()
      for (let x = 0; x <= w; x += 4) {
        const y =
          j +
          1.42 * sin(j * 0.25 + x * 0.017) +
          2.3 * sin(x * 0.013 + j * 0.049)
        a.lineTo(
          x,
          y + 5 * sin((j - 67) * 0.114) * Math.exp(-((x - 132) ** 2) / 3500),
        )
      }
      a.strokeStyle =
        j % 11 === 0 ? '#5134219c' : rnd() > 0.45 ? '#684d3347' : '#fff7ea6b'
      a.lineWidth = 0.34 + rnd() * 1.82
      a.stroke()
    }
    for (let i = 0; i < 1550; i++)
      oval(
        w * rnd(),
        h * rnd(),
        0.4 + 21 * rnd(),
        0.21 + 0.5 * rnd(),
        i % 4 ? '#7c5f462d' : '#fff8de6b',
      )
    for (let i = 6; i > 0; i--)
      oval(132, 67, i * i * 0.58, i * 1.38, i % 2 ? '#78563f92' : '#ac8a6796')
  })
  tile(tin, (w, h) => {
    const g = a.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#8a2118')
    g.addColorStop(0.16, '#c94328')
    g.addColorStop(0.84, '#b8291b')
    g.addColorStop(1, '#821d13')
    fill(0, 0, w, h, g)
    for (let i = 0; i < 660; i++) {
      const x = rnd() * w,
        y = i % 3 ? rnd() * h : h * (i % 2 ? 0.98 : 0.02) + rnd() * 8 - 4
      oval(
        x,
        y,
        1.1 + rnd() * 3.4,
        0.24 + rnd() * 0.81,
        i % 3 ? '#632a1422' : '#4a2816b9',
      )
    }
  })
  function label(rect, text, bg, ink, size, border) {
    tile(rect, (w, h) => {
      fill(0, 0, w, h, bg)
      if (border) {
        a.strokeStyle = ink
        a.lineWidth = 4
        a.strokeRect(10, 10, w - 20, h - 20)
      }
      a.font = '900 ' + size + 'px "Yu Mincho","Noto Serif CJK JP",serif'
      a.textAlign = 'center'
      a.textBaseline = 'middle'
      a.fillStyle = ink
      a.fillText(text, w * 0.5, h * 0.476, w - 38)
      for (let i = 0; i < 780; i++)
        fill(
          w * rnd(),
          h * rnd(),
          1 + rnd() * 6,
          0.5 + rnd(),
          i % 2 ? '#4d37161a' : '#fff7cc43',
        )
    })
  }
  label(name, '二組　回覧板', '#eee9d3', '#1d2c38', 79, true)
  label(received, '受 領 済', '#254c45', '#fff8dc', 49, true)
  label(stamp, '伊 万 里 梨', '#d3aa73', '#4c2a1a', 51, false)
  tile(russet, (w, h) => {
    const g = a.createLinearGradient(0, 0, 0, h)
    for (const [stop, color] of [
      [0, '#77501e'],
      [0.16, '#c99638'],
      [0.47, '#e1a448'],
      [0.72, '#d49536'],
      [1, '#643614'],
    ])
      g.addColorStop(stop, color)
    fill(0, 0, w, h, g)
    for (let i = 0; i < 3200; i++) {
      const x = w * rnd(),
        y = h * rnd(),
        r = 0.26 + 0.59 * rnd()
      oval(x, y, r + 0.33, r + 0.22, '#7737106b')
      oval(x, y - 0.22, r, r * 0.91, i % 7 ? '#fff1b5d2' : '#884b27c4')
    }
  })
  tile(straw, (w, h) => {
    fill(0, 0, w, h, '#926433')
    for (let i = 0; i < 1220; i++) {
      const x = w * rnd(),
        y = h * rnd(),
        d = tau * rnd()
      a.beginPath()
      a.moveTo(x, y)
      a.lineTo(x + 42 * cos(d), y + 42 * sin(d))
      a.lineWidth = 1 + rnd()
      a.strokeStyle = ['#704619', '#ebb864', '#c7974a', '#a6793a'][i % 4]
      a.stroke()
    }
    for (let i = 0; i < 9; i++) {
      const x = 44 + 84 * (i % 3),
        y = 44 + 84 * Math.floor(i / 3)
      const g = a.createRadialGradient(x, y, 11, x, y, 46)
      g.addColorStop(0, '#351900ec')
      g.addColorStop(1, '#3f1e0000')
      fill(x - 45, y - 45, 90, 90, g)
    }
  })
  function bamboo([, , w, h], step) {
    fill(0, 0, w, h, '#77502b')
    for (let i = 0; i < w; i += step) {
      fill(i, 0, step - 0.4, h, rnd() > 0.5 ? '#dbad74' : '#d5a15e')
      fill(i, 0, 0.6, h, '#f0c78e')
    }
    for (let j = 0; j < h; j += step)
      for (let i = 0; i < w; i += step) {
        if (((j + i) / step) % 2) continue
        fill(
          i - 0.4,
          j,
          step + 0.8,
          step - 0.4,
          rnd() > 0.5 ? '#b27c42' : '#c89250',
        )
        fill(i - 0.4, j, step + 0.8, 0.65, '#eac48b')
        fill(i - 0.4, j + step - 0.82, step + 0.8, 0.8, '#7041199a')
      }
  }
  tile(weave, () => bamboo(weave, 3))
  tile(cane, () => {
    bamboo(cane, 4)
    const g = a.createRadialGradient(64, 64, 24, 64, 64, 63)
    g.addColorStop(0, '#45240800')
    g.addColorStop(1, '#46240879')
    fill(0, 0, 128, 128, g)
  })
  tile(stone, (w, h) => {
    fill(0, 0, w, h, '#e1dfd2')
    for (let i = 0; i < 5300; i++) {
      const r = 0.28 + 1.6 * rnd()
      oval(w * rnd(), h * rnd(), r * 2, r, i % 3 ? '#63554940' : '#fffde465')
    }
  })
  tile(bloom, () => {
    const g = a.createRadialGradient(64, 64, 4, 64, 64, 61)
    g.addColorStop(0, '#fffbd1')
    g.addColorStop(0.2, '#c8baee')
    g.addColorStop(0.74, '#554093')
    g.addColorStop(1, '#6852b1')
    fill(0, 0, 128, 128, g)
    a.translate(64, 64)
    for (let i = 0; i < 5; i++) {
      a.rotate(tau / 5)
      oval(27, 0, 32, 0.83, '#fff5f6c2')
      for (let j = 0; j < 9; j++) {
        a.rotate(tau / 45)
        oval(35, 0, 29, 0.41, '#dfcaff56')
      }
    }
  })
  tile(leafVeins, (w, h) => {
    const g = a.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#afb491')
    g.addColorStop(0.44, '#eceec8')
    g.addColorStop(0.55, '#d6d5bc')
    g.addColorStop(1, '#faf9de')
    fill(0, 0, w, h, g)
    a.strokeStyle = '#fffdd765'
    a.lineWidth = 1.17
    for (let i = -2; i <= 2; i++) {
      a.beginPath()
      a.moveTo(50, 11)
      a.quadraticCurveTo(50 + i * 22, 12, 50 + i * 27, 61 - 4 * i * i)
      a.stroke()
    }
  })
  tile(cloth, (w, h) => {
    fill(0, 0, w, h, '#efe6cc')
    for (let i = 0; i < w; i += 4) {
      fill(i, 0, 1, h, '#6c553728')
      fill(0, i, w, 1, '#6c553728')
    }
    for (const x of [12, 20, 231, 239]) fill(x, 0, 3, h, '#4f6a7e')
    a.scale(1, 0.45)
    const g = a.createRadialGradient(128, 142, 61, 128, 142, 114)
    g.addColorStop(0, '#2d180bc2')
    g.addColorStop(1, '#42220700')
    fill(0, 0, w, h / 0.45, g)
  })
}
const plane = new T.PlaneGeometry()
function finish(o, cell, turn = false) {
  o.userData.surface = cell
  o.userData.turn = turn
  return o
}
// Apply the atlas coordinates to copies of the shared primitives, then let
// the normal town baker compress all these pieces into a single draw.
function pack(g, material) {
  g.traverse((o) => {
    if (!o.isMesh) return
    const [x, y, w, h] = o.userData.surface || plain
    o.geometry = o.geometry.clone()
    const uv = o.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const a = o.userData.turn ? v : u,
        b = o.userData.turn ? u : v
      uv.setXY(
        i,
        (x + 3 + (w - 6) * a) / 1024,
        1 - (y + 3 + (h - 6) * (1 - b)) / 512,
      )
    }
  })
  const combined = bake(g)
  combined.material = material
  return combined
}
const plank = (g, c, x, y, z, w, h, d) =>
  finish(box(g, c, x, y, z, w, h, d), grain, h > w)
const plate = (g, cell, x, y, z, w, h) =>
  finish(mesh(g, plane, 0xffffff, x, y, z, w, h), cell)
function site(x, z, r) {
  const g = place(x, z, r)
  const pos = (u, v) => [
    x + u * cos(r) + v * sin(r),
    z - u * sin(r) + v * cos(r),
  ]
  const level = (u, v) => ground(...pos(u, v)) - g.position.y
  const stop = (u, v, w, d, h) => block(...pos(u, v), w, d, false, r, h)
  function shade(u, v, w, d) {
    const o = shadow(g, 1, 1, u, v)
    const geo = new T.PlaneGeometry(w, d, 8, 6).rotateX(-pi * 0.5)
    o.geometry = geo
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++)
      p.setY(i, level(u + p.getX(i), v + p.getZ(i)) + 0.009)
    o.position.y = 0
    o.rotation.x = 0
  }
  return { g, level, stop, shade }
}

const bolt = 0x594335,
  zinc = 0x9f998a
function round(g, color, x, y, z, w, h, d, r) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z)
}
function screw(g, x, y, z, r = 0.006) {
  cyl(g, zinc, x, y, z, r, 0.004, r, 9).rotation.x = pi / 2
  box(g, 0x47413a, x, y, z + 0.0022, r * 1.32, 0.0015, 0.001).rotation.z = 0.52
}

// A climbing morning glory. The pale throat, radial folds and dark rim
// face out along the axis of each trumpet.
function pot(root, x, y, z, scale) {
  const g = group(root, x, y, z)
  g.scale.setScalar(scale)
  cyl(g, 0x7e4227, 0, 0.116, 0, 0.153, 0.243, 0.104, 18)
  cyl(g, 0xb46b45, 0, 0.227, 0, 0.162, 0.046, 0.16, 18)
  cyl(g, 0x39271b, 0, 0.251, 0, 0.146, 0.007, 0.146, 18)
  cyl(g, 0xa1623a, 0, 0.016, 0, 0.115, 0.026, 0.116, 16)
  for (const s of [-1, 1])
    line(g, 0x96845a, [s * 0.069, 0.232, 0], [s * 0.127, 0.86, -0.042], 0.0052)
  for (let i = 0; i < 3; i++)
    line(
      g,
      0x96845a,
      [-0.144, 0.436 + i * 0.166, -0.021],
      [0.141, 0.438 + i * 0.166, -0.024],
      0.004,
    )
  for (let i = 0; i < 22; i++) {
    const t = i * 0.047,
      d = 2.38 * i
    const u = sin(16 * t) * 0.107,
      v = 0.237 + t * 0.568
    const X = sin(d) * 0.124,
      Y = v + 0.056,
      Z = 0.051 + cos(d) * 0.105
    line(g, 0x56612f, [u, v, 0], [X, Y, Z], 0.0028)
    if (i)
      line(
        g,
        0x4d5a2a,
        [sin(16 * (t - 0.047)) * 0.107, v - 0.027, 0],
        [u, v, 0],
        0.003,
      )
    const leaf = group(g, X, Y, Z, d)
    leaf.rotation.x = 0.22 + sin(i * 3) * 0.43
    const blade = new T.PlaneGeometry(0.112, 0.113, 2, 4)
    const p = blade.attributes.position
    for (let j = 0; j < p.count; j++) {
      const k = Math.floor(j / 3)
      p.setXYZ(
        j,
        p.getX(j) * [0.36, 0.96, 0.89, 0.67, 0.04][k],
        p.getY(j) - 0.034,
        0.013 * (1 - Math.abs((j % 3) - 1)),
      )
    }
    blade.computeVertexNormals()
    finish(
      mesh(leaf, blade, [0x516b32, 0x627f38, 0x3e5c2b][i % 3], 0, 0, 0),
      leafVeins,
    )
    if (i === 7 || i === 13 || i === 18 || i === 21) {
      const flower = group(g, X, Y + 0.018, Z + 0.014, 0.37 * sin(d))
      flower.rotation.x = 1.14 + cos(i) * 0.27
      cyl(flower, 0xcfc5ea, 0, 0.02, 0, 0.034, 0.042, 0.006, 12)
      finish(
        mesh(flower, new T.CircleGeometry(0.035, 13), 0xffffff, 0, 0.042, 0),
        bloom,
      ).rotation.x = -pi / 2
    }
  }
}

function letterBox(material) {
  const x = 87.64,
    z = 49.23,
    r = -1.223,
    slot = 1.035
  const { g, level, stop, shade } = site(x, z, r)
  const mail = { x, z, y: g.position.y + slot, r }
  const body = group(g)
  // A weathered pair of gate posts, cedar rails and a low granite sill.
  for (const u of [-0.88, -0.309, 0.309, 0.943]) {
    const foot = level(u, -0.452),
      high = Math.abs(u) < 0.4 ? 1.248 : 1.104
    finish(
      box(body, 0x817f74, u, foot + 0.084, -0.452, 0.188, 0.269, 0.182),
      stone,
    )
    plank(
      body,
      0x705844,
      u,
      (foot + high + 0.17) * 0.5,
      -0.452,
      0.102,
      high - foot - 0.17,
      0.115,
    )
    box(body, 0x574b3d, u, high, -0.452, 0.116, 0.033, 0.128)
    box(body, 0x493e34, u, foot + 0.241, -0.452, 0.112, 0.065, 0.125)
    for (const v of [0.398, 0.948]) screw(body, u, v, -0.388, 0.008)
  }
  for (const y of [0.398, 0.948])
    plank(body, 0x665341, 0.03, y, -0.526, 1.9, 0.094, 0.049)
  for (let i = -7; i <= 7; i++) {
    const u = i * 0.117
    if (Math.abs(u) > 0.25 && Math.abs(u) < 0.414) continue
    const bottom = level(u, -0.451) + 0.117 + 0.017 * sin(i * 5)
    const high = Math.abs(u) < 0.36 ? 1.267 : 1.017 + 0.029 * cos(i * 2)
    const o = plank(
      body,
      [0x766046, 0x8a6a51, 0x64503f][(i + 9) % 3],
      u,
      (bottom + high) * 0.5,
      -0.471,
      0.102,
      high - bottom,
      0.035,
    )
    o.rotation.z = 0.012 * sin(i)
    for (const y of [0.398, 0.949]) screw(body, u, y, -0.451, 0.004)
  }
  // Folded metal edging protects the end grain at the overhangs.
  plank(body, 0x785a41, 0, 1.227, -0.434, 0.723, 0.069, 0.134)
  for (const s of [-1, 1]) {
    const roof = group(body, s * 0.202, 1.313, -0.213)
    roof.rotation.z = -s * 0.352
    for (let i = 0; i < 4; i++)
      plank(
        roof,
        i % 2 ? 0x806144 : 0x715039,
        (i - 1.5) * 0.107,
        0,
        0,
        0.106,
        0.026,
        0.754,
      )
    box(roof, 0x514f40, s * 0.21, -0.006, 0, 0.024, 0.049, 0.777)
    plank(roof, 0x594631, 0, -0.023, 0.351, 0.43, 0.058, 0.045)
    plank(roof, 0x594631, 0, -0.023, -0.35, 0.43, 0.058, 0.045)
    plank(body, 0x705235, s * 0.159, 0.72, -0.213, 0.057, 0.061, 0.443)
    line(
      body,
      0x654831,
      [s * 0.159, 0.485, -0.431],
      [s * 0.159, 0.72, -0.04],
      0.025,
      5,
    )
  }
  box(body, 0x5f594a, 0, 1.391, -0.213, 0.058, 0.036, 0.784)
  // Sides, floor, back, two cheeks and a rain hood leave a real 31 x 5.4 cm
  // opening, deep enough to slide a whole neighbourhood clipboard inside.
  const enamel = (...args) => finish(round(body, 0xffffff, ...args), tin)
  enamel(0, 0.76, -0.207, 0.45, 0.028, 0.415, 0.007)
  enamel(0, 0.935, -0.403, 0.442, 0.36, 0.021, 0.005)
  enamel(0, 1.11, -0.199, 0.452, 0.026, 0.438, 0.006)
  for (const s of [-1, 1]) {
    enamel(s * 0.215, 0.935, -0.201, 0.021, 0.344, 0.402, 0.006)
    enamel(s * 0.188, slot, -0.013, 0.066, 0.065, 0.025, 0.003)
  }
  box(body, 0x221a18, 0, slot, -0.391, 0.394, 0.13, 0.005)
  for (const s of [-1, 1]) {
    box(body, 0x2a1915, 0, slot + s * 0.031, -0.199, 0.377, 0.006, 0.391)
    box(body, 0x291611, s * 0.163, slot, -0.207, 0.016, 0.064, 0.365)
  }
  enamel(0, 1.083, -0.014, 0.442, 0.042, 0.04, 0.006)
  enamel(0, 1.087, 0.025, 0.378, 0.017, 0.079, 0.004).rotation.x = 0.176
  enamel(0, 0.888, -0.011, 0.442, 0.239, 0.026, 0.006)
  box(body, 0x6c241c, 0, 0.995, 0.003, 0.425, 0.006, 0.004)
  box(body, 0x582c21, 0, 0.921, 0.006, 0.326, 0.08, 0.011)
  plate(body, name, 0, 0.921, 0.012, 0.318, 0.072)
  for (const s of [-1, 1]) {
    screw(body, s * 0.143, 0.921, 0.014, 0.004)
    cyl(
      body,
      bolt,
      s * 0.136,
      0.769,
      0.002,
      0.009,
      0.064,
      0.009,
      9,
    ).rotation.z = pi / 2
  }
  cyl(body, zinc, 0.18, 0.845, 0.009, 0.017, 0.018, 0.017, 14).rotation.x =
    pi / 2
  box(body, 0x362c29, 0.18, 0.845, 0.019, 0.004, 0.018, 0.003)
  box(body, 0x765037, 0, 0.852, 0.009, 0.117, 0.008, 0.013)
  const tag = group(g, 0, 0.818, 0.021)
  box(tag, 0xd5c697, 0, 0, 0, 0.121, 0.044, 0.008)
  plate(tag, received, 0, 0, 0.0045, 0.116, 0.038)
  for (const s of [-1, 1]) screw(tag, s * 0.046, 0.016, 0.005, 0.002)
  pot(body, -0.632, level(-0.632, -0.114) - 0.009, -0.114, 1)
  pot(body, 0.664, level(0.664, -0.152) - 0.009, -0.152, 0.68)
  pack(body, material)
  pack(tag, material)
  shade(0.02, -0.284, 2.5, 1.014)
  stop(0.03, -0.478, 1.99, 0.207, 1.33)
  stop(0, -0.183, 0.685, 0.467, 1.41)
  for (const s of [-1, 1]) stop(s * 0.644, -0.141, 0.303, 0.309, 0.76)
  return { g, tag, mail }
}

function pearSkin() {
  const geo = new T.SphereGeometry(1, 16, 12)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x)
    const radius =
      0.055 *
      (1 + 0.073 * y * y - 0.015 * y + 0.019 * cos(5 * a) + 0.012 * sin(3 * a))
    const end = (y > 0 ? 0.017 : 0.006) * Math.exp(-13 * (x * x + z * z))
    p.setXYZ(i, x * radius + 0.0016 * y, 0.0515 * y - y * end, z * radius)
  }
  geo.computeVertexNormals()
  return geo
}
function pearStand(material) {
  const { g, level, stop, shade } = site(-209.72, -551.4, -1.71)
  const table = group(g)
  const deck = 0.698
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = s * 0.372,
        z = t * 0.191,
        foot = level(x, z) - 0.049
      plank(
        table,
        0x966d49,
        x,
        (foot + deck) * 0.5,
        z,
        0.058,
        deck - foot,
        0.057,
      )
      finish(
        box(table, 0x736557, x, foot + 0.054, z, 0.088, 0.108, 0.082),
        stone,
      )
      for (let i = 0; i < 2; i++)
        screw(table, x, deck - 0.056 - i * 0.031, z + t * 0.038)
    }
    plank(table, 0x926847, 0, deck - 0.076, s * 0.208, 0.835, 0.09, 0.033)
    plank(table, 0x805736, s * 0.359, deck - 0.071, 0, 0.035, 0.085, 0.4)
    plank(table, 0x765538, s * 0.369, deck - 0.323, 0, 0.042, 0.055, 0.412)
  }
  plank(table, 0x815a37, 0, deck - 0.336, 0, 0.739, 0.059, 0.042)
  for (let i = -2; i <= 2; i++)
    plank(
      table,
      i % 2 ? 0x966945 : 0x9e7252,
      0,
      deck - 0.017,
      0.107 * i,
      0.911,
      0.034,
      0.105,
    )
  const crate = group(table, -0.18, deck + 0.001, 0.003, 0.053)
  // Match the selection scene's two rows of slats and nine straw nests.
  plank(crate, 0x946d45, 0, 0.006, 0, 0.386, 0.012, 0.373)
  for (const s of [-1, 1]) {
    for (const y of [0.0179, 0.0525]) {
      plank(
        crate,
        y > 0.04 ? 0xe4b982 : 0xb78855,
        0,
        y,
        s * 0.1867,
        0.392,
        0.0336,
        0.0112,
      )
      plank(
        crate,
        0xe1b47a,
        s * 0.1897,
        y,
        0,
        0.362,
        0.0336,
        0.0112,
      ).rotation.y = pi * 0.5
    }
    for (const t of [-1, 1])
      plank(
        crate,
        0xdfb17a,
        s * 0.1764,
        0.0346,
        t * 0.1743,
        0.0161,
        0.0695,
        0.0142,
      )
    for (const y of [0.0145, 0.0464, 0.0582])
      cyl(
        crate,
        bolt,
        s * 0.1794,
        y,
        0.1924,
        0.0023,
        0.0016,
        0.0023,
        7,
      ).rotation.x = pi * 0.5
  }
  plate(crate, stamp, 0, 0.0526, 0.1926, 0.167, 0.0325)
  plate(crate, straw, 0, 0.0135, 0, 0.3699, 0.3638).rotation.x = -pi * 0.5
  const pear = pearSkin()
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 1) * 0.1185,
      z = (Math.floor(i / 3) - 1) * 0.117
    const fruit = group(crate, x, 0.0594, z, i * 1.526)
    fruit.rotation.z = 0.147 * cos(i * 7)
    fruit.scale.setScalar(0.979 + 0.038 * sin(i * 4))
    finish(
      mesh(
        fruit,
        pear,
        [0xfaf9e5, 0xffeece, 0xfffafa, 0xeaf4bb][i % 4],
        0,
        0,
        0,
      ),
      russet,
    )
    line(fruit, 0x604021, [0.002, 0.033, 0], [0.009, 0.062, 0.004], 0.0024, 6)
    if (i % 3 === 1) {
      const leaf = mesh(
        fruit,
        new T.SphereGeometry(1, 8, 4),
        0x515a27,
        0.027,
        0.061,
        0.007,
        0.022,
        0.0017,
        0.009,
      )
      leaf.rotation.z = 0.066
    }
  }
  const basket = group(table, 0.218, deck + 0.003, -0.015, -0.137)
  plate(basket, cloth, 0, 0, 0, 0.364, 0.405).rotation.x = -pi * 0.5
  const profile = [
    [0.086, 0.006],
    [0.122, 0.009],
    [0.144, 0.026],
    [0.15, 0.054],
    [0.148, 0.056],
    [0.137, 0.026],
    [0.12, 0.013],
    [0.086, 0.012],
  ]
  const rim = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    36,
  )
  finish(mesh(basket, rim, 0xf8e8c9, 0, 0, 0), weave)
  finish(cyl(basket, 0xf7e3bd, 0, 0.008, 0, 0.095, 0.009, 0.094, 24), cane)
  for (const s of [0, 1]) {
    const o = mesh(
      basket,
      new T.TorusGeometry(s ? 0.149 : 0.122, 0.004, 6, 36),
      0x96603a,
      0,
      s ? 0.054 : 0.009,
      0,
    )
    o.rotation.x = pi * 0.5
  }
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14
    line(
      basket,
      0xd6b680,
      [0.124 * cos(a), 0.009, 0.124 * sin(a)],
      [0.15 * cos(a), 0.055, 0.15 * sin(a)],
      0.0016,
      5,
    )
  }
  pack(table, material)
  stop(0, 0, 0.912, 0.532, 0.852)
  shade(0, 0, 1.368, 0.836)
  return g
}

export function neighbourhood() {
  const material = new T.MeshPhongMaterial({
    map: texture(1024, 512, paint),
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x22201e,
    shininess: 32,
  })
  const { g, tag, mail } = letterBox(material)
  const pears = pearStand(material)
  tag.visible = pears.visible = false
  function update(focus, delivered) {
    const { x, z } = focus
    g.visible = (mail.x - x) ** 2 + (mail.z - z) ** 2 < 75 * 75
    tag.visible = Boolean(delivered)
    pears.visible =
      (pears.position.x - x) ** 2 + (pears.position.z - z) ** 2 < 47 * 47
  }
  return { mail, update }
}
