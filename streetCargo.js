// Ceramic shipping crates and lidded glaze pails. Four reusable, single-mesh
// props share a square atlas. Each remains removable by its own scene group.
import { T, pi, mesh, group, texture, bake } from './engine.js'

const tau = 2 * pi,
  size = 1024
const { sin, cos, abs, exp } = Math
const planks = Array.from({ length: 5 }, (_, i) => [0, i * 104, 512, 104])
const rails = [
  [0, 520, 512, 72],
  [0, 592, 512, 72],
]
const warning = [0, 664, 256, 128],
  waybill = [256, 664, 256, 176]
const arrows = [0, 792, 128, 128],
  band = [128, 792, 128, 232]
const heads = [0, 920, 128, 104],
  blank = [256, 840, 256, 184]
const wraps = [
  [512, 0, 512, 248],
  [512, 248, 512, 248],
]
const lids = [
  [512, 496, 256, 256],
  [768, 496, 256, 256],
]
const metal = [512, 752, 512, 68],
  strap = [512, 820, 512, 44]
const branded = [512, 864, 512, 104],
  rubber = [512, 968, 512, 56]

function paint(a) {
  let seed = 7812
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const fill = (x, y, w, h, c) => {
    a.fillStyle = c
    a.fillRect(x, y, w, h)
  }
  function tile([x, y, w, h], draw) {
    a.save()
    a.translate(x, y)
    a.beginPath()
    a.rect(0, 0, w, h)
    a.clip()
    draw(w, h)
    a.restore()
  }
  function oval(x, y, w, h, t, c) {
    a.fillStyle = c
    a.beginPath()
    a.ellipse(x, y, w, h, t, 0, tau)
    a.fill()
  }
  function type(label, x, y, n, c, w) {
    a.font = '800 ' + n + 'px "Yu Gothic","Noto Sans CJK JP",sans-serif'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = c
    a.fillText(label, x, y, w)
  }
  function wear(w, h, n) {
    for (const color of ['#391e0d28', '#fce9c340']) {
      a.fillStyle = color
      for (let j = 0; j < n / 2; j++) {
        const x = w * rnd(),
          y = h * rnd(),
          r = 0.58 + rnd() ** 3 * 8
        a.fillRect(x, y, r, 0.48 + rnd())
      }
    }
  }
  function nail(x, y) {
    const g = a.createRadialGradient(x, y, 1, x, y + 1, 9)
    g.addColorStop(0, '#3a1604d8')
    g.addColorStop(1, '#4a160300')
    oval(x, y, 9, 11, 0, g)
    oval(x, y, 3.9, 4.2, 0, '#3c291d')
    oval(x - 0.1, y - 0.63, 2.59, 2.71, 0, rnd() < 0.59 ? '#8c7154' : '#64513d')
    oval(x - 0.33, y - 1.74, 1.6, 0.77, -0.24, '#dccaa5')
  }
  function wood(w, h, k) {
    const x0 = 48 + rnd() * (w - 96),
      y0 = h * (0.3 + 0.4 * rnd()),
      knot = k % 3 !== 2
    fill(
      0,
      0,
      w,
      h,
      ['#af8c68', '#b69573', '#b3997a', '#af8c64', '#aa8867'][k % 5],
    )
    // Sweep the grain around the knot and follow it with long dry checks.
    for (let j = -7; j < h + 7; j++) {
      a.beginPath()
      for (let x = 0; x <= w; x += 5) {
        const dy = (j - y0) * 0.08,
          dx = (x - x0) * 0.02
        const warp = knot ? 16 * dy * exp(-dx * dx - 0.5 * dy * dy) : 0
        const y =
          j +
          warp +
          1.37 * sin(j * 0.113 + x * 0.019) +
          0.91 * sin(x * 0.035 - j * 0.028)
        a.lineTo(x, y)
      }
      a.lineWidth = 0.38 + 1.9 * rnd()
      a.strokeStyle =
        j % 12 === 0 ? '#5b392664' : rnd() < 0.47 ? '#fff0cb38' : '#46271332'
      a.stroke()
    }
    if (knot) {
      for (let j = 9; j > 0; j--)
        oval(
          x0,
          y0,
          j * 2.14 + 4,
          j * 1.1,
          0.041,
          j % 2 ? '#56331968' : '#d3a77e79',
        )
      oval(x0, y0, 6.46, 2.81, 0.095, '#603f29')
    }
    for (let j = 0; j < 640; j++) {
      const x = w * rnd(),
        y = h * rnd()
      oval(
        x,
        y,
        0.8 + 45 * rnd() ** 2,
        0.18 + 0.55 * rnd(),
        (rnd() - 0.5) * 0.077,
        j % 3 ? '#472a181d' : '#fff6dc4b',
      )
    }
    const edges = a.createLinearGradient(0, 0, 0, h)
    edges.addColorStop(0, '#381e0db1')
    edges.addColorStop(0.06, '#f5ce8936')
    edges.addColorStop(0.22, '#734e2500')
    edges.addColorStop(0.84, '#775e4400')
    edges.addColorStop(1, '#331d10a9')
    fill(0, 0, w, h, edges)
    for (let side of [-1, 1]) {
      const x = side < 0 ? 9 : w - 9
      for (let i = 0; i < 4; i++)
        oval(
          x,
          h * rnd(),
          34 + rnd() * 98,
          0.31 + rnd() * 0.61,
          rnd() * 0.045,
          '#402b1c77',
        )
      for (let y of [0.3, 0.68]) nail(x - side * (13 + rnd() * 7), h * y)
      if (k > 4) nail(w * 0.5 + side * 137, h * (0.41 + 0.17 * rnd()))
    }
    wear(w, h, 265)
  }
  for (let [i, cell] of [...planks, ...rails, branded].entries())
    tile(cell, (w, h) => {
      wood(w, h, i)
      if (cell === branded) {
        type('陶 磁 器', w * 0.5, h * 0.47, 54, '#3d2b1fd1', 252)
        wear(w, h, 1461)
      }
    })
  tile(heads, (w, h) => {
    fill(0, 0, w, h, '#8c6b49')
    for (let i = 0; i < 30; i++) {
      a.beginPath()
      a.ellipse(-102, 152, 116 + i * 5, 66 + i * 4, -0.138, 0, tau)
      a.strokeStyle = i % 2 ? '#51321e82' : '#e2b67991'
      a.lineWidth = 1 + rnd() * 2
      a.stroke()
    }
    wear(w, h, 380)
  })
  tile(blank, (w, h) => fill(0, 0, w, h, '#fff'))
  tile(warning, (w, h) => {
    fill(0, 0, w, h, '#f1e9ce')
    fill(7, 6, w - 14, 69, '#a03323')
    type('取 扱 注 意', 128, 39, 43, '#fff6df', 217)
    type('わ れ も の', 128, 96, 29, '#9c3826', 186)
    wear(w, h, 610)
  })
  tile(waybill, (w, h) => {
    fill(0, 0, w, h, '#f1e9ce')
    const ink = '#284256'
    fill(8, 7, w - 16, 36, ink)
    type('荷　　札', 128, 23, 25, '#f3e9d8', 201)
    for (let y of [76, 123, 162]) fill(10, y, w - 20, 1.9, ink)
    type('伊 万 里', 92, 61, 22, ink, 137)
    type('陶磁器　食器', 94, 99, 25, ink, 151)
    type('上積み厳禁', 76, 143, 18, '#a0412c', 116)
    a.translate(209, 89)
    a.rotate(0.114)
    a.beginPath()
    a.arc(0, 0, 28, 0, tau)
    a.lineWidth = 3
    a.strokeStyle = '#ad4935'
    a.stroke()
    type('検', 0, -1, 31, '#ad4935', 42)
    a.rotate(-0.114)
    a.translate(-209, -89)
    wear(w, h, 543)
  })
  tile(arrows, (w, h) => {
    fill(0, 0, w, h, '#e9dfbf')
    for (let x of [44, 84]) {
      fill(x - 6, 27, 12, 56, '#712d20')
      a.beginPath()
      a.moveTo(x - 18, 38)
      a.lineTo(x, 14)
      a.lineTo(x + 18, 38)
      a.fill()
    }
    type('天地無用', 64, 100, 20, '#712d20', 99)
    wear(w, h, 236)
  })
  tile(band, (w, h) => {
    fill(0, 0, w, h, '#46453d')
    for (let j = 0; j < w; j++)
      fill(j, 0, 1, h, j % 3 ? '#18181368' : '#f1dfc42b')
    for (const x of [11, w - 12]) fill(x, 0, 5, h, '#d4b38883')
    wear(w, h, 393)
  })
  const inks = ['#324959', '#526658']
  const glazes = ['透明釉', '青磁釉']
  function rust(x, y, r) {
    oval(x, y, r, r * 0.59, 0, '#7330065c')
    for (let i = 0; i < 21; i++) {
      fill(
        x + (rnd() - 0.5) * r * 2,
        y + (rnd() - 0.5) * r,
        0.4 + rnd() * 1.92,
        0.24 + rnd(),
        i % 2 ? '#642e13b5' : '#bc6b3491',
      )
    }
  }
  function zinc(w, h) {
    const grad = a.createLinearGradient(0, 0, w, 0)
    for (let [u, c] of [
      [0, '#9e9f98'],
      [0.11, '#c3c3b9'],
      [0.28, '#8d938e'],
      [0.48, '#b9b9ae'],
      [0.61, '#afb1ab'],
      [0.74, '#d6d3c6'],
      [0.93, '#979a96'],
      [1, '#9e9f98'],
    ])
      grad.addColorStop(u, c)
    fill(0, 0, w, h, grad)
    for (let i = 0; i < w; i++)
      fill(i, 0, 1, h, i % 2 ? '#59554f21' : '#dad8c927')
    wear(w, h, 1245)
  }
  for (let k = 0; k < 2; k++) {
    const ink = inks[k],
      name = glazes[k]
    tile(wraps[k], (w, h) => {
      zinc(w, h)
      for (let y of [20, 33, 211, 221]) {
        fill(0, y, w, 3, '#3c392d55')
        fill(0, y - 2, w, 2, '#fff4dc71')
      }
      fill(6, 0, 3, h, '#73634b')
      fill(9, 0, 2, h, '#e1dcca')
      for (const x of [128, 384]) {
        fill(x - 81, 55, 162, 139, '#54371569')
        fill(x - 80, 53, 160, 138, '#e7e1cb')
        fill(x - 75, 58, 150, 32, ink)
        type('陶 芸 用 釉 薬', x, 73, 17, '#fcf1dd', 125)
        type(name, x, 117, 42, ink, 133)
        fill(x - 72, 144, 144, 2, ink)
        type('室内保管', x - 29, 165, 16, ink, 84)
        fill(x + 22, 152, 43, 27, '#9c4934')
        type('密 閉', x + 44, 165, 13, '#fff3e4', 37)
      }
      for (let i = 0; i < 54; i++)
        rust(w * rnd(), i % 3 ? 232 + rnd() * 15 : 18 * rnd(), 1 + rnd() * 5)
      for (let i = 0; i < 26; i++) {
        const x = w * rnd(),
          y = rnd() * h
        oval(
          x,
          y,
          0.39 + rnd(),
          3 + 13 * rnd(),
          rnd() - 0.5,
          i % 3 ? '#392d1b52' : '#faf4e582',
        )
      }
      wear(w, h, 990)
    })
    tile(lids[k], (w, h) => {
      zinc(w, h)
      for (let r = 62; r <= 128; r++) {
        a.lineWidth = r % 9 ? 0.79 : 2.13
        a.strokeStyle = r % 7 ? '#2c241523' : '#e8ebeb88'
        a.beginPath()
        a.arc(128, 128, r, 0, tau)
        a.stroke()
      }
      for (let j = 0; j < 42; j++) {
        const t = rnd() * tau,
          r = 101 + rnd() * 19
        rust(128 + cos(t) * r, 128 + sin(t) * r, 0.45 + 4.4 * rnd())
      }
      a.translate(128, 112)
      a.rotate(k ? 0.093 : -0.061)
      fill(-68, -29, 136, 58, '#e1d8bf')
      type(name, 0, -2, 35, ink, 121)
    })
  }
  for (const cell of [metal, strap])
    tile(cell, (w, h) => {
      zinc(w, h)
      for (let j = 0; j < 19; j++) rust(w * rnd(), rnd() * h, 2 + rnd() * 4)
    })
  tile(rubber, (w, h) => {
    fill(0, 0, w, h, '#41382b')
    for (let x = 0; x < w; x += 12) fill(x, 0, 4, h, '#6e5e49')
  })
}

// Re-map each primitive before it is packed. Leave a small inset for the
// texture filter at the edges of adjacent pieces of printed artwork.
function ink(geo, cell) {
  const { uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    const [x, y, w, h] = typeof cell === 'function' ? cell(i) : cell
    uv.setXY(
      i,
      (x + 3 + uv.getX(i) * (w - 6)) / size,
      1 - (y + 3 + (1 - uv.getY(i)) * (h - 6)) / size,
    )
  }
  return geo
}
const white = 0xffffff
function block(g, cell, x, y, z, w, h, d, tone = white) {
  const geo = new T.BoxGeometry(w, h, d)
  return mesh(g, ink(geo, cell), tone, x, y, z)
}
function slat(g, cell, x, y, z, w, h, d, tone) {
  const geo = new T.BoxGeometry(w, h, d)
  const n = geo.attributes.normal,
    uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    if (n.getY(i)) uv.setY(i, 0.333 + uv.getY(i) * Math.min(0.64, d / h))
  }
  return mesh(
    g,
    ink(geo, (i) => (n.getX(i) ? heads : cell)),
    tone,
    x,
    y,
    z,
  )
}
function label(g, cell, x, y, z, w, h) {
  return mesh(g, ink(new T.PlaneGeometry(w, h), cell), white, x, y, z)
}
function crate(g, banded) {
  const tint = banded ? 0xd0cec7 : 0xf7ede1
  const wood = banded ? 0xe1dbcb : 0xfff7e7
  block(g, blank, 0, 0.262, 0, 0.467, 0.52, 0.467, 0x30251c)
  for (let side = 0; side < 4; side++) {
    const wall = group(g, 0, 0, 0, side * pi * 0.5)
    for (let j = 0; j < 5; j++) {
      const mark = j === 2 && !(side % 2)
      const cell = mark ? branded : planks[(side + j + (banded ? 3 : 0)) % 5]
      const board = slat(
        wall,
        cell,
        0,
        0.055 + j * 0.105,
        0.242,
        side % 2 ? 0.463 : 0.504,
        0.102,
        0.02,
        tint,
      )
      if (!mark && (j + side) % 2 === 1) board.rotation.z = pi
    }
    for (let s of [-1, 1]) {
      const rail = rails[s === 1 ? 0 : 1]
      slat(
        wall,
        rail,
        0,
        0.2675 + s * 0.2295,
        0.2625,
        side % 2 ? 0.504 : 0.546,
        0.068,
        0.0205,
        wood,
      )
      slat(
        wall,
        rail,
        s * 0.225,
        0.2675,
        0.2625,
        0.39,
        0.055,
        0.0205,
        wood,
      ).rotation.z = pi / 2
      // Thin contact lines catch the depth of the battens even in shade.
      block(
        wall,
        blank,
        0,
        0.2675 + s * 0.192,
        0.2523,
        0.4,
        0.007,
        0.0005,
        0x705039,
      )
      if (banded && !(side % 2))
        block(wall, band, s * 0.175, 0.29, 0.2735, 0.016, 0.576, 0.0017)
    }
    if (side % 2 === 0) {
      const slip = banded === (side === 0)
      label(
        wall,
        slip ? waybill : warning,
        slip ? -0.047 : 0.022,
        0.371,
        0.253,
        slip ? 0.172 : 0.215,
        slip ? 0.117 : 0.105,
      ).rotation.z = slip ? -0.036 : 0.023
    } else {
      if (side === (banded ? 3 : 1))
        label(wall, arrows, 0.073, 0.296, 0.253, 0.117, 0.117).rotation.z =
          -0.034
      if (!banded) {
        for (const s of [-1, 1])
          block(
            wall,
            metal,
            s * 0.069,
            0.438,
            0.257,
            0.035,
            0.036,
            0.01,
            0x77685d,
          )
        const wire = new T.CatmullRomCurve3(
          [
            [-0.069, 0.443, 0.26],
            [-0.068, 0.411, 0.264],
            [-0.049, 0.397, 0.266],
            [0.049, 0.397, 0.266],
            [0.068, 0.411, 0.264],
            [0.069, 0.443, 0.26],
          ].map((p) => new T.Vector3(...p)),
        )
        mesh(
          wall,
          ink(new T.TubeGeometry(wire, 12, 0.0055, 5, false), metal),
          0x87765f,
          0,
          0,
          0,
        )
      }
    }
  }
  for (let j = 0; j < 5; j++) {
    const top = slat(
      g,
      planks[(4 - j + (banded ? 1 : 0)) % 5],
      0,
      0.541,
      (j - 2) * 0.101,
      0.506,
      0.099,
      0.02,
      tint,
    )
    top.rotation.x = -pi * 0.5
  }
  for (let s of [-1, 1]) {
    const x = s * 0.175
    slat(
      g,
      rails[s > 0 ? 0 : 1],
      x,
      0.564,
      0,
      0.506,
      0.061,
      0.026,
      wood,
    ).rotation.set(-pi * 0.5, pi * 0.5, 0, 'YXZ')
    if (banded)
      block(g, strap, x, 0.578, 0, 0.547, 0.0018, 0.016, 0x555852).rotation.y =
        pi * 0.5
  }
  label(
    g,
    banded ? warning : waybill,
    0,
    0.552,
    0.047,
    0.201,
    banded ? 0.101 : 0.138,
  ).rotation.set(-pi * 0.5, 0, banded ? -0.058 : 0.074)
}

function pail(g, k) {
  // The rolling seam, pressed ribs and recessed lid are part of one turned
  // surface. The lid has its own planar projection to keep the stamp legible.
  const profile = [
    [0, 0.002],
    [0.108, 0.002],
    [0.115, 0.0002],
    [0.118, 0.003],
    [0.118, 0.009],
    [0.112, 0.013],
    [0.112, 0.04],
    [0.114, 0.044],
    [0.114, 0.048],
    [0.112, 0.051],
    [0.112, 0.289],
    [0.114, 0.292],
    [0.114, 0.297],
    [0.112, 0.301],
    [0.112, 0.331],
    [0.116, 0.332],
    [0.118, 0.336],
    [0.118, 0.344],
    [0.1197, 0.348],
    [0.1197, 0.353],
    [0.117, 0.357],
    [0.11, 0.357],
    [0.105, 0.353],
    [0.105, 0.347],
    [0.099, 0.344],
    [0.089, 0.344],
    [0.085, 0.347],
    [0.081, 0.347],
    [0.078, 0.344],
    [0, 0.344],
  ]
  // Duplicate the rim edge at UV cuts so no triangle spans two atlas cells.
  for (const [first, last, cell] of [
    [0, 5, metal],
    [5, 14, wraps[k]],
    [14, 21, metal],
    [21, 29, lids[k]],
  ]) {
    const points = profile
      .slice(first, last + 1)
      .map(([r, y]) => new T.Vector2(r, y))
    const section = new T.LatheGeometry(points, 24, -pi * 0.5)
    const { position: p, uv } = section.attributes
    for (let i = 0; i < uv.count; i++) {
      if (cell === lids[k])
        uv.setXY(i, 0.5 + p.getX(i) / 0.225, 0.5 - p.getZ(i) / 0.225)
      if (cell === wraps[k])
        uv.setY(i, (points[i % points.length].y - 0.013) / 0.318)
    }
    mesh(g, ink(section, cell), white, 0, 0, 0)
  }
  for (const s of [-1, 1]) {
    block(g, metal, s * 0.1137, 0.272, 0, 0.005, 0.026, 0.021, 0xb8b0a5)
    mesh(
      g,
      ink(new T.CylinderGeometry(0.006, 0.006, 0.0035, 9), metal),
      0x918e82,
      s * 0.117,
      0.273,
      0,
    ).rotation.z = pi / 2
  }
  // A folded steel bail resting against the far wall of the pail.
  const arc = new T.CatmullRomCurve3(
    Array.from({ length: 11 }, (_, i) => {
      const t = (i * pi) / 10
      return new T.Vector3(
        0.1142 * cos(t),
        0.273 - 0.141 * sin(t),
        -0.1142 * sin(t),
      )
    }),
  )
  mesh(
    g,
    ink(new T.TubeGeometry(arc, 18, 0.0022, 5, false), metal),
    0x87827b,
    0,
    0,
    0,
  )
  const grip = new T.CatmullRomCurve3(
    [0.38, 0.45, 0.5, 0.55, 0.62].map((t) => arc.getPoint(t)),
  )
  mesh(
    g,
    ink(new T.TubeGeometry(grip, 8, 0.005, 7, false), rubber),
    white,
    0,
    0,
    0,
  )
}

const shapes = [],
  finishes = []
export function cargoProp(g, i) {
  const tin = i > 1
  if (!finishes.length) {
    const map = texture(size, size, paint)
    finishes.push(
      new T.MeshLambertMaterial({ map, vertexColors: true }),
      new T.MeshPhongMaterial({
        map,
        vertexColors: true,
        shininess: 44,
        specular: 0x666965,
      }),
    )
  }
  if (!shapes[i]) {
    const work = new T.Group()
    if (tin) pail(work, i - 2)
    else crate(work, i === 1)
    const geometry = bake(work).geometry
    const { position, color } = geometry.attributes
    for (let j = 0; j < position.count; j++) {
      const shade = 1 - 0.49 * exp(-position.getY(j) * 28)
      color.setXYZ(
        j,
        shade * color.getX(j),
        shade * color.getY(j),
        shade * color.getZ(j),
      )
    }
    shapes[i] = geometry
  }
  const o = mesh(g, shapes[i], finishes[Number(tin)], 0, 0, 0)
  // The group already has its map-aligned yaw and collision shape.
  const phase = sin(g.position.x * 13.72 + g.position.z * 3.82)
  o.rotation.y = tin ? 0.54 * phase : phase < 0 ? pi : 0
  return o
}
