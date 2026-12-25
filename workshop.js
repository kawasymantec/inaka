import { T, renderer, pi, texture } from './engine.js'
import './workshop.css'

const storeKey = 'inaka-porcelain-v1'
const forms = [
  {
    name: '輪花鉢',
    diameter: 15.6,
    height: 6.8,
    radius: 7.8,
    lip: 12,
    profile: [
      [0, 0.31],
      [2.57, 0.31],
      [2.73, 0.26],
      [2.81, 0.05],
      [3.12, 0.04],
      [3.24, 0.13],
      [3.29, 0.72],
      [4.72, 1.35],
      [5.91, 2.43],
      [6.92, 4.42],
      [7.21, 5.72],
      [7.53, 6.59],
      [7.52, 6.76],
      [7.29, 6.69],
      [7.04, 6.08],
      [6.69, 4.79],
      [5.87, 3.15],
      [4.98, 2.16],
      [3.68, 1.49],
      [2.78, 1.22],
      [1.46, 1.14],
      [0, 1.12],
    ],
  },
  {
    name: '湯呑',
    diameter: 8.2,
    height: 9.2,
    radius: 4.21,
    lip: 13,
    profile: [
      [0, 0.34],
      [2.29, 0.34],
      [2.4, 0.29],
      [2.44, 0.04],
      [2.79, 0.03],
      [2.89, 0.12],
      [2.91, 0.58],
      [3.58, 1.03],
      [3.84, 1.91],
      [4.04, 4.54],
      [4.08, 7.63],
      [4.14, 8.56],
      [4.09, 9.14],
      [3.99, 9.21],
      [3.85, 9.12],
      [3.86, 8.43],
      [3.8, 5.39],
      [3.62, 2.3],
      [3.14, 1.43],
      [2.13, 1.04],
      [0, 1.02],
    ],
  },
  {
    name: '花瓶',
    diameter: 5.4,
    height: 17.8,
    radius: 6.4,
    lip: 16,
    profile: [
      [0, 0.32],
      [3.64, 0.32],
      [3.73, 0.21],
      [3.81, 0.03],
      [4.17, 0.03],
      [4.21, 0.12],
      [4.26, 0.52],
      [5.18, 1.64],
      [6.14, 4.01],
      [6.36, 6.26],
      [5.95, 8.82],
      [4.97, 10.97],
      [3.12, 13.15],
      [2.29, 14.93],
      [2.36, 16.68],
      [2.7, 17.58],
      [2.64, 17.81],
      [2.38, 17.73],
      [2.05, 16.82],
      [1.98, 14.99],
      [2.76, 13.03],
      [4.6, 10.86],
      [5.58, 8.64],
      [5.93, 6.22],
      [5.77, 4.14],
      [4.86, 2.06],
      [4, 1.13],
      [0, 0.98],
    ],
  },
]
const glazes = [
  {
    name: '白磁',
    body: '#f6f5ee',
    light: '#fdfefc',
    line: '#193e72',
    wash: '#5b83ab',
    petal: '#c9492e',
    heart: '#872014',
    trim: '#af7939',
  },
  {
    name: '青磁',
    body: '#94c6b5',
    light: '#d6e7ca',
    line: '#16434c',
    wash: '#327168',
    petal: '#fff0cd',
    heart: '#dd742e',
    trim: '#8a5a28',
  },
  {
    name: '瑠璃釉',
    body: '#16396e',
    light: '#496e9e',
    line: '#f6f3e0',
    wash: '#91b2d4',
    petal: '#df9e34',
    heart: '#ae3916',
    trim: '#f5c365',
  },
]
const motifs = [{ name: '牡丹唐草' }, { name: '青海波' }, { name: '菊花文' }]
const options = [forms, glazes, motifs]
const clamp = T.MathUtils.clamp
let active = false
export function openWorkshop(floor, close) {
  if (active) return
  active = true
  try {
    start(floor, close)
  } catch (error) {
    active = false
    close()
    throw error
  }
}

function read() {
  try {
    const selected = JSON.parse(localStorage.getItem(storeKey))
    if (
      Array.isArray(selected) &&
      selected.length === 3 &&
      selected.every((n, i) => Number.isInteger(n) && options[i][n])
    )
      return selected
  } catch {}
}
function circle(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, pi * 2)
  c.fillStyle = color
  c.fill()
}
function stem(c, ink, weight, ...points) {
  c.strokeStyle = ink
  c.lineWidth = weight
  c.beginPath()
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i += 3)
    c.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2])
  c.stroke()
}
function leaf(c, p, x, y, a, s) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(4, -19, 26, -17, 38, -12)
  c.bezierCurveTo(29, -8, 17, 7, 0, 0)
  c.fillStyle = p.wash
  c.fill()
  c.strokeStyle = p.line
  c.lineWidth = 1.27
  c.stroke()
  stem(c, p.line, 0.91, [0, 0], [14, -8], [20, -9], [31, -11])
  for (let j = 0; j < 3; j++)
    stem(
      c,
      p.line,
      0.56,
      [7 + j * 5, -3 - j * 1.65],
      [9 + j * 5, -5 - j * 1.65],
      [10 + j * 5, -6 - j * 1.65],
      [11 + j * 5, -9 - j * 1.65],
    )
  c.restore()
}
function blossom(c, p, kind, x, y, r, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r / 50, r / 50)
  if (kind === 2) {
    for (let k = 0; k < 16; k++) {
      c.rotate(pi / 8)
      c.beginPath()
      c.moveTo(0, -9)
      c.bezierCurveTo(-16, -65, 14, -62, 0, -9)
      c.fillStyle = k % 4 ? p.wash : p.petal
      c.fill()
      c.lineWidth = 1.36
      c.strokeStyle = p.line
      c.stroke()
      stem(
        c,
        k % 4 ? p.line : p.heart,
        0.86,
        [0, -10],
        [2, -15],
        [-2, -29],
        [0, -38],
      )
    }
  } else {
    // Two ranks of scalloped peony petals. Draw inner veins with a dry brush.
    for (let rank = 0; rank < 3; rank++) {
      const petals = [8, 6, 5][rank],
        size = [1, 0.661, 0.427][rank]
      c.rotate(0.313)
      for (let i = 0; i < petals; i++) {
        c.rotate((2 * pi) / petals)
        c.save()
        c.scale(size, size * (1 + 0.082 * Math.sin(i * 4)))
        c.beginPath()
        c.moveTo(-3, -8)
        c.bezierCurveTo(-38, -31, -24, -50, -15, -46)
        c.bezierCurveTo(-9, -58, -3, -48, 1, -51)
        c.bezierCurveTo(9, -57, 14, -46, 17, -44)
        c.bezierCurveTo(30, -45, 21, -23, -3, -8)
        const wash = c.createLinearGradient(0, -8, 0, -54)
        wash.addColorStop(0, p.heart)
        wash.addColorStop(0.76, p.petal)
        wash.addColorStop(1, p.petal)
        c.fillStyle = wash
        c.fill()
        c.lineWidth = 1.5 / size
        c.strokeStyle = p.body
        c.stroke()
        for (let j = -2; j <= 2; j++) {
          c.globalAlpha = 0.66
          stem(
            c,
            j % 2 ? p.heart : p.body,
            0.79,
            [0, -13],
            [3 * j, -24],
            [8 * j, -31],
            [7 * j, -37 - 3 * Math.sin(i + j)],
          )
        }
        c.restore()
      }
    }
  }
  circle(c, 0, 0, 10, p.trim)
  for (let j = 0; j < 11; j++)
    circle(
      c,
      6.4 * Math.cos(j * 0.571),
      6.4 * Math.sin(j * 0.571),
      1.34,
      p.heart,
    )
  circle(c, 0, 0, 2.32, p.light)
  c.restore()
}
function wave(c, p, x, y, s) {
  circle(c, x, y, s, p.body)
  for (let j = 0; j < 5; j++) {
    c.beginPath()
    c.arc(x, y, s * (0.957 - 0.184 * j), pi, 2 * pi)
    c.strokeStyle = j === 2 ? p.wash : p.line
    c.lineWidth = s * (j === 0 ? 0.042 : 0.094)
    c.stroke()
  }
  circle(c, x, y, s * 0.112, p.trim)
}
function vine(c, p, kind) {
  stem(
    c,
    p.line,
    3.34,
    [-100, 27],
    [-47, 13],
    [-42, -58],
    [3, -37],
    [46, -14],
    [38, 44],
    [100, 27],
  )
  stem(
    c,
    p.line,
    1.54,
    [-72, 14],
    [-56, 31],
    [-33, 38],
    [-20, 26],
    [-10, 14],
    [-23, 6],
    [-29, 17],
  )
  stem(
    c,
    p.line,
    1.42,
    [68, 27],
    [73, -8],
    [94, -8],
    [93, 6],
    [92, 18],
    [80, 11],
    [86, 7],
  )
  for (let [x, y, a, s] of [
    [-73, 14, -2.1, 1.12],
    [-76, 8, 0.44, 1.04],
    [-46, -21, -2.64, 0.97],
    [-40, -27, -1.23, 0.87],
    [26, 7, 0.93, 1.14],
    [38, 13, -0.24, 1.14],
    [56, 22, -0.79, 0.84],
    [65, 10, -1.08, 1.32],
    [-59, 24, 2.99, 0.84],
  ])
    leaf(c, p, x, y, a, s)
  blossom(c, p, kind, 0, -3, kind === 2 ? 41 : 42, 0.079)
  for (let j = 0; j < 3; j++)
    circle(c, 36 + j * 11, -37 + 3 * Math.sin(j * 2), 2.31, p.trim)
}
const width = 2048,
  row = 768
function paint(c, state) {
  const [shape, tone, kind] = state,
    p = glazes[tone]
  c.fillStyle = p.body
  c.fillRect(0, 0, width, row * 2)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const top = shape === 2 ? 0.307 : 0.102,
    base = shape === 2 ? 0.864 : 0.829
  const y0 = row * top,
    y1 = row * base
  const fade = c.createLinearGradient(0, 0, 0, row)
  fade.addColorStop(0, p.light)
  fade.addColorStop(0.051, p.body)
  fade.addColorStop(0.82, p.body)
  fade.addColorStop(1, p.wash)
  c.globalAlpha = 0.27
  c.fillStyle = fade
  c.fillRect(0, 0, width, row)
  c.globalAlpha = 1
  c.save()
  c.beginPath()
  c.rect(0, y0, width, y1 - y0)
  c.clip()
  if (kind === 1) {
    const r = width / (shape === 0 ? 32 : 22)
    for (let i = 0; i < 10; i++)
      for (let j = -1; j <= width / (2 * r) + 1; j++)
        wave(c, p, r * (2 * j + (i % 2)), y0 + (i * (y1 - y0)) / 8, r * 1.049)
  } else {
    const n = shape === 0 ? 8 : 5
    for (let i = -1; i <= n; i++) {
      c.save()
      c.translate(((i + 0.5) * width) / n, (y0 + y1) * 0.5)
      c.scale(width / n / 200, (y1 - y0) / 126)
      vine(c, p, kind)
      c.restore()
    }
  }
  c.restore()
  for (let [y, h, color] of [
    [0.014, 7, p.trim],
    [0.047, 4, p.line],
    [top - 0.031, 6, p.line],
    [top - 0.014, 2, p.wash],
    [base + 0.017, 3, p.line],
    [base + 0.034, 8, p.line],
    [0.926, 8, p.trim],
    [0.979, 3, p.line],
  ]) {
    c.fillStyle = color
    c.fillRect(0, row * y, width, h)
  }
  if (shape === 2) {
    for (let i = 0; i < 24; i++) {
      const x = ((i + 0.5) * width) / 24
      c.save()
      c.translate(x, row * 0.194)
      c.scale(1.57, 1.77)
      leaf(c, p, 0, 28, -1.25, 1.4)
      circle(c, -11, -19, 2.32, p.trim)
      c.restore()
    }
  }
  c.fillStyle = '#c7b49b'
  c.fillRect(0, row - 5, width, 5)
  // Radial UVs on the inside keep the round medallion and lip lines intact
  // as the sides taper into the well.
  c.save()
  c.translate(row * 0.5, row * 1.5)
  const radius = row * 0.5 - 6
  c.beginPath()
  c.arc(0, 0, radius, 0, pi * 2)
  c.clip()
  if (shape !== 0) {
    for (let [s, color] of [
      [0.971, p.trim],
      [0.947, p.line],
      [0.932, p.wash],
    ]) {
      c.lineWidth = 3
      c.strokeStyle = color
      c.beginPath()
      c.arc(0, 0, s * radius, 0, 2 * pi)
      c.stroke()
    }
    blossom(c, p, kind === 1 ? 2 : kind, 0, 0, shape === 1 ? 48 : 24)
  } else {
    if (kind === 1) {
      for (let i = 0; i < 13; i++)
        for (let k = 0; k < 7; k++)
          wave(c, p, -392 + (k * 2 + (i % 2)) * 67, -376 + i * 68, 67)
      circle(c, 0, 0, radius * 0.426, p.body)
    } else {
      for (let i = 0; i < 9; i++) {
        c.rotate((2 * pi) / 9)
        c.save()
        c.translate(0, -274)
        c.scale(0.9, 1.15)
        vine(c, p, kind)
        c.restore()
      }
    }
    for (let [s, l, t] of [
      [0.985, 4, p.trim],
      [0.954, 7, p.line],
      [0.921, 2, p.line],
      [0.487, 4, p.line],
      [0.462, 2, p.trim],
    ]) {
      c.beginPath()
      c.arc(0, 0, radius * s, 0, 2 * pi)
      c.strokeStyle = t
      c.lineWidth = l
      c.stroke()
    }
    if (kind === 1) circle(c, 0, 0, radius * 0.48, p.body)
    blossom(c, p, kind === 1 ? 2 : kind, -5, 0, kind === 0 ? 112 : 136, 0.29)
  }
  c.restore()
  // A small summer seal on the base, visible when turned over.
  c.save()
  c.translate(1.5 * row, 1.5 * row)
  c.rotate(0.066)
  c.lineWidth = 10
  c.strokeStyle = p.line
  c.strokeRect(-95, -95, 190, 190)
  c.fillStyle = p.line
  c.font = 'bold 158px "Noto Serif CJK JP",serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillText('夏', 0, -1)
  c.restore()
}

// Dimensions are centimetres. Turn one continuous wall, including a hollow
// foot, the unglazed contact band, a rounded lip and the inside of the pot.
function vessel(shape) {
  const f = forms[shape]
  const count = 6
  const points = new T.CatmullRomCurve3(
    f.profile.map(([x, y]) => new T.Vector3(x, y, 0)),
  )
    .getPoints((f.profile.length - 1) * count)
    .map((v) => new T.Vector2(Math.max(0, v.x), v.y))
  // Duplicate the lip and foot vertices at the UV boundaries. Mapping by
  // meridian length avoids projecting an entire cup wall onto a thin circle.
  const foot = 3 * count
  points.splice(foot + 1, 0, points[foot].clone())
  const lip = f.lip * count + 1
  points.splice(lip + 1, 0, points[lip].clone())
  const along = new Float32Array(points.length)
  for (let j = points.length - 2; j >= lip; j--)
    along[j] = along[j + 1] + points[j].distanceTo(points[j + 1])
  const geo = new T.LatheGeometry(points, 152)
  const { position, uv } = geo.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const j = i % points.length,
      x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const h = y / f.height,
      u = uv.getX(i),
      v = clamp(h, 0, 1)
    if (shape === 0) {
      const lobe = Math.cos(20 * pi * u) * Math.pow(v, 3.32)
      position.setXYZ(
        i,
        x * (1 + 0.032 * lobe),
        y + 0.152 * lobe,
        z * (1 + 0.032 * lobe),
      )
    }
    if (j <= foot) {
      const scale = (row * 0.5 - 11) / points[foot].x
      uv.setXY(
        i,
        (1.5 * row + x * scale) / width,
        (0.5 * row + z * scale) / (2 * row),
      )
    } else if (j <= lip) {
      const band = v < 0.017 ? 3 : 8 + (row - 12) * v
      uv.setXY(i, u, 0.5 + band / (2 * row))
    } else {
      const r = ((row / 2 - 6) * along[j]) / along[lip]
      uv.setXY(
        i,
        (0.5 * row + Math.sin(2 * pi * u) * r) / width,
        (0.5 * row + Math.cos(2 * pi * u) * r) / (2 * row),
      )
    }
    const shade =
      j > lip
        ? 0.52 + 0.48 * Math.pow(v, 0.74)
        : 0.397 + 0.603 * Math.pow(v, 0.41)
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  geo.translate(0, -f.height * 0.5, 0)
  return geo
}
function porcelain(pattern) {
  const material = new T.MeshPhongMaterial({
    map: pattern,
    vertexColors: true,
    shininess: 121,
    specular: 0x6b6966,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    // Soft rectangular reflections of the lattice window, and warm bounce
    // from the tabletop. The normal and eye vector are both view-space.
    vec3 ray=reflect(-normalize(vViewPosition),normal);
    float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
    vec2 pane=ray.xy+vec2(.557,-.231);
    float win=(1.-smoothstep(.206,.282,abs(pane.x)))*(1.-smoothstep(.45,.563,abs(pane.y)));
    vec2 bars=abs(fract(pane*vec2(7.3,5.4))-.5);
    win*=.28+.72*smoothstep(.025,.16,min(bars.x,bars.y));
    float door=(1.-smoothstep(.04,.15,abs(ray.x-.715)))*(1.-smoothstep(.337,.442,abs(ray.y-.212)));
    float direct=smoothstep(-.1,.44,ray.z);
    outgoingLight+=vec3(.84,.93,1.)*((.27+.27*edge)*win+.167*door)*direct;
    outgoingLight+=vec3(.185,.208,.24)*edge+vec3(.041,.021,.008)*max(-ray.y,0.);
    #include <opaque_fragment>`,
    )
  }
  return material
}
function studio(redraw) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.1, 420)
  const own = new Set()
  const keep = (item) => (own.add(item), item)
  const tex = (w, h, paint) => keep(texture(w, h, paint))
  const mat = (color, gloss = 13) =>
    keep(
      new T.MeshPhongMaterial({ color, shininess: gloss, specular: 0x21190e }),
    )
  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(keep(geo), m)
    scene.add(o)
    o.position.set(x, y, z)
    return o
  }
  const panel = keep(new T.PlaneGeometry())
  const lay = (m, x, y, z, w, d) => {
    const o = add(panel, m, x, y, z)
    o.rotation.x = -pi / 2
    o.scale.set(w, d, 1)
    return o
  }
  const hemi = new T.HemisphereLight(0xe9f6ff, 0xc49a80, 1.92)
  scene.add(hemi)
  for (let [tone, k, x, y, z] of [
    [0xfff1d4, 1.86, -14, 24, 13],
    [0xffda9e, 1.83, 9, 11, -15],
    [0xc5dff8, 0.77, 16, 4, 9],
  ]) {
    const l = new T.DirectionalLight(tone, k)
    l.position.set(x, y, z)
    scene.add(l)
  }
  const room = tex(1152, 768, (a, w, h) => {
    a.fillStyle = '#3f2d20'
    a.fillRect(0, 0, w, h)
  })
  scene.background = room
  // Reuse the local shelf and cedar imagery. The soft background keeps the
  // brushwork in focus, as it would be through a short portrait lens.
  const roomImage = new Image()
  roomImage.onload = () => {
    const c = room.image.getContext('2d')
    c.filter = 'blur(7px)'
    c.drawImage(roomImage, 817, 53, 410, 196, -55, -51, 1260, 644)
    c.fillStyle = '#1b1b186d'
    c.fillRect(-25, -25, 1210, 826)
    c.filter = 'none'
    const light = c.createLinearGradient(0, 0, 690, 380)
    light.addColorStop(0, '#f6dd98a1')
    light.addColorStop(1, '#e6db9500')
    c.fillStyle = light
    c.fillRect(0, 0, 1050, 730)
    room.needsUpdate = true
    redraw()
  }
  roomImage.src = './shop1.webp'
  const grain = tex(1024, 1024, (a, w, h) => {
    a.fillStyle = '#7b4124'
    a.fillRect(0, 0, w, h)
  })
  const timber = new Image()
  timber.onload = () => {
    const c = grain.image.getContext('2d')
    c.save()
    c.translate(0, 1024)
    c.rotate(-pi / 2)
    c.drawImage(timber, 0, 0, 1024, 1024)
    c.restore()
    c.fillStyle = '#b36934a8'
    c.globalCompositeOperation = 'screen'
    c.fillRect(0, 0, 1024, 1024)
    grain.needsUpdate = true
    redraw()
  }
  timber.src = './m2.webp'
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(2.3, 2.84)
  const wood = mat(0xd7bc9f)
  wood.map = wood.bumpMap = grain
  wood.bumpScale = 0.035
  lay(wood, 0, 0, 27, 240, 121)
  const pad = mat(0x714323, 19),
    dark = mat(0x3b2619),
    rim = mat(0xc48748, 22)
  add(
    new T.LatheGeometry(
      [
        [0, 0],
        [9.04, 0],
        [9.2, 0.21],
        [9.27, 0.61],
        [9.48, 0.67],
        [9.51, 0.81],
        [9.33, 0.937],
        [0, 0.937],
      ].map((p) => new T.Vector2(...p)),
      128,
    ),
    pad,
  )
  const blot = tex(256, 256, (a, w, h) => {
    const g = a.createRadialGradient(
      w * 0.5,
      h * 0.5,
      1,
      w * 0.5,
      h * 0.5,
      w * 0.499,
    )
    g.addColorStop(0, '#271909dc')
    g.addColorStop(0.51, '#230e09bd')
    g.addColorStop(1, '#160f0900')
    a.fillStyle = g
    a.fillRect(0, 0, w, h)
  })
  const darkness = (opacity) =>
    keep(
      new T.MeshBasicMaterial({
        map: blot,
        opacity,
        transparent: true,
        depthWrite: false,
      }),
    )
  lay(darkness(0.89), 1.4, 0.019, 1, 27, 24)
  const contact = lay(darkness(0.85), 0, 0.959, 0, 13, 13)
  for (let r of [8.688, 8.817, 9.067, 9.232])
    add(
      new T.TorusGeometry(r, 0.025, 6, 128),
      r === 9.232 ? rim : dark,
      0,
      0.94,
    ).rotation.x = pi / 2
  const timberTop = mat(0xd4a371, 14)
  timberTop.map = grain
  add(new T.CircleGeometry(9.305, 128), timberTop, 0, 0.949).rotation.x =
    -pi / 2
  // White porcelain pigment saucers, bamboo handles and tapered dark hair.
  const bone = mat(0xf0e9dc, 69),
    ferruleBlue = mat(0x264680, 51)
  for (let i = 0; i < 3; i++) {
    const x = -12.67 - i * 0.73,
      z = 5.91 - i * 6.3
    const dish = [
      [0, 0],
      [1.91, 0],
      [2.73, 0.59],
      [2.94, 1.32],
      [2.777, 1.386],
      [2.1, 0.583],
      [0, 0.43],
    ]
    add(
      new T.LatheGeometry(
        dish.map((p) => new T.Vector2(...p)),
        56,
      ),
      bone,
      x,
      0,
      z,
    )
    const ink = mat([0xbe4a2b, 0x263d67, 0x367970][i], 86)
    // A curved meniscus catches the window on the far edge of the pool.
    ink.map = tex(192, 192, (a, w, h) => {
      const g = a.createRadialGradient(94, 96, 8, 96, 96, 96)
      for (let [u, c] of [
        [0, '#ebebeb'],
        [0.78, '#fff'],
        [0.94, '#b4b4b4'],
        [1, '#504c45'],
      ])
        g.addColorStop(u, c)
      a.fillStyle = g
      a.fillRect(0, 0, w, h)
      for (let j = 0; j < 280; j++) {
        const u = j * 0.036,
          v = 32 + Math.sin(j * 0.117) * 40
        circle(
          a,
          96 + Math.sin(u) * v,
          96 + Math.cos(u) * v,
          0.6 + (j % 7) * 0.21,
          '#1816111c',
        )
      }
    })
    const fill = add(new T.CircleGeometry(2.36, 56), ink, x, 0.864, z)
    fill.rotation.x = -pi / 2
    const ring = mat([0x8b2a16, 0x121d38, 0x1d4138][i], 122)
    ring.specular.setHex(0xefead9)
    add(
      new T.TorusGeometry(2.348, 0.068, 8, 64),
      ring,
      x,
      0.849,
      z,
    ).rotation.x = -pi / 2
    add(
      new T.TorusGeometry(2.866, 0.019, 6, 64),
      ferruleBlue,
      x,
      1.384,
      z,
    ).rotation.x = -pi / 2
    lay(darkness(0.8), x + 0.39, 0.027, z, 7.9, 7.4)
  }
  const ivory = mat(0xd29c46)
  const ferrule = mat(0x25221d, 35)
  for (let i = 0; i < 2; i++) {
    const g = new T.Group()
    scene.add(g)
    g.position.set(13.44 + i * 1.14, 0.62, 0.26)
    g.rotation.y = 0.136 + i * 0.088
    g.scale.setScalar(1 - 0.115 * i)
    const part = (a, b, z, len, m) => {
      const o = new T.Mesh(keep(new T.CylinderGeometry(a, b, len, 14)), m)
      g.add(o)
      o.position.z = z
      o.rotation.x = pi * 0.5
    }
    part(0.33, 0.31, 2.58, 14.6, ivory)
    part(0.343, 0.36, -5.44, 1.53, ferrule)
    part(0.36, 0.025, -7.59, 2.85, dark)
    part(0.349, 0.33, 9.62, 0.77, ferrule)
    for (let j = 0; j < 3; j++) part(0.359, 0.36, -4.911 - j * 0.41, 0.086, rim)
    const shade = lay(
      darkness(0.74),
      g.position.x + 0.19,
      0.021,
      0.75,
      1.53,
      23,
    )
    shade.rotation.set(-pi * 0.5, g.rotation.y, 0, 'YXZ')
  }
  const map = tex(width, row * 2, () => {})
  map.anisotropy = 8
  const ceramic = keep(porcelain(map))
  const shapes = []
  const item = new T.Mesh(keep(new T.BufferGeometry()), ceramic)
  item.rotation.order = 'XYZ'
  scene.add(item)
  let shape
  return {
    set(state) {
      shape = state[0]
      item.geometry = shapes[shape] ??= keep(vessel(shape))
      paint(map.image.getContext('2d'), state)
      map.needsUpdate = true
    },
    draw(bounds, yaw, pitch, lift, zoom) {
      const f = forms[shape],
        h = f.height,
        r = f.radius
      const wh = innerHeight,
        ww = innerWidth
      const frameHeight = Math.min(bounds.height * 0.64, bounds.height - 115)
      const px = Math.min(
        frameHeight / (h + r * 0.59),
        (bounds.width * 0.59) / (2 * r),
        (bounds.width * (shape === 1 ? 0.827 : 0.68)) / 19,
      )
      const d =
        wh / (Math.max(px, 1) * zoom * 2 * Math.tan((camera.fov * pi) / 360))
      const angle = shape === 0 ? 0.481 : shape === 1 ? 0.382 : 0.287
      const rise = lift * (1.751 + r * Math.abs(Math.sin(pitch)) * 0.74)
      const target = h * 0.5 + rise * 0.81 + 1.13
      camera.aspect = ww / wh
      camera.updateProjectionMatrix()
      const m = camera.projectionMatrix.elements
      m[8] = 1 - (2 * (bounds.left + bounds.width * 0.5)) / ww
      m[9] = (2 * (bounds.top + bounds.height * 0.488)) / wh - 1
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.position.set(0, target + d * Math.sin(angle), d * Math.cos(angle))
      camera.lookAt(0, target, 0)
      item.position.y = h * 0.5 + 0.949 + rise
      item.rotation.set(pitch, yaw, 0)
      const spread = 11 + f.radius * 0.37 + rise * 0.68
      contact.scale.set(spread, spread, 1)
      contact.material.opacity = 0.956 - 0.66 * lift
      renderer.render(scene, camera)
    },
    dispose() {
      roomImage.onload = timber.onload = null
      for (const object of own) object.dispose()
      scene.background = null
      scene.clear()
    },
  }
}

const icon = {
  undo: '<path d="M3 4v6h6M4 10a9 9 0 1 1 1 8"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  hand: '<path d="M5 7c0 12 14 12 14 0H5zm4 10v2h6v-2M2 13v6m-2-4 2-2 2 2m18-2v6m-2-4 2-2 2 2"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1zm0 0v14"/>',
  mark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  check: '<path d="M3 12l6 6L21 5"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="M15.3 15.3l6 6M10 7v6m-3-3h6"/>',
  spin: '<path d="M7 7c-3 1-5 3-5 5 0 3 4 5 10 5s10-2 10-5c0-2-2-4-5-5m-3 6-4 4 4 4"/>',
}
const symbol = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24">' + icon[key] + '</svg>'
function controls() {
  const root = document.createElement('div')
  root.id = 'workshop'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'workshop-name')
  const rows = options
    .map(
      (choices, i) =>
        '<div class="wk-line"><div class="wk-label"><span>' +
        ['器の形', '釉薬', '上絵'][i] +
        '</span><kbd>' +
        (i + 1) +
        '</kbd></div><div class="wk-options">' +
        choices
          .map(
            ({ name }, j) =>
              '<button type="button" data-part="' +
              i +
              '" data-choice="' +
              j +
              '"><canvas aria-hidden="true" width="128" height="128"></canvas>' +
              name +
              '</button>',
          )
          .join('') +
        '</div></div>',
    )
    .join('')
  root.innerHTML =
    '<div class="wk-stage">' +
    '<div class="wk-mark"><small>大川内山　窯元通り</small><div id="workshop-name">絵付け体験 <i>秘<br>窯</i></div></div>' +
    '<button id="workshop-close" aria-label="店内へ戻る" title="店内へ戻る（Esc）">' +
    symbol('close') +
    '<span>店内へ戻る</span><kbd>Esc</kbd></button>' +
    '<div class="wk-tools">' +
    '<div class="wk-caption"><span id="workshop-art"></span><small id="workshop-scale"></small></div>' +
    '<div class="wk-actions"><button id="workshop-hold" title="手に取る（H）"></button>' +
    '<button id="workshop-zoom" aria-label="拡大" title="拡大（＋）">' +
    symbol('zoom') +
    '</button></div></div>' +
    '<div class="wk-tip">' +
    symbol('spin') +
    '<span>ドラッグ<span class="wk-desktop">・矢印キー</span>で回す</span></div>' +
    '</div><div class="wk-sheet">' +
    rows +
    '<div class="wk-footer"><div class="wk-note" role="status" aria-live="polite"></div>' +
    '<div class="wk-record"><button id="workshop-recall">' +
    symbol('book') +
    '記録を見る</button>' +
    '<button id="workshop-save"></button></div></div></div>'
  return root
}
function sample(canvas, part, index, tone) {
  const ctx = canvas.getContext('2d'),
    p = glazes[part === 1 ? index : tone]
  ctx.clearRect(0, 0, 128, 128)
  ctx.save()
  if (part === 0) {
    const f = forms[index],
      k = Math.min(94 / (2 * f.radius), 94 / f.height)
    ctx.translate(64, 64 + f.height * k * 0.5)
    ctx.scale(k, -k)
    for (let sign of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let i = 0; i <= f.lip; i++)
        ctx.lineTo(sign * f.profile[i][0], f.profile[i][1])
      ctx.lineTo(0, f.height)
      ctx.fillStyle = '#244666'
      ctx.fill()
    }
    ctx.fillStyle = '#e9e7dc'
    ctx.beginPath()
    ctx.ellipse(0, f.height - 0.14, f.diameter * 0.435, 2.63 / k, 0, 0, 2 * pi)
    ctx.fill()
  } else {
    const g = ctx.createRadialGradient(44, 38, 8, 70, 69, 57)
    g.addColorStop(0, p.light)
    g.addColorStop(0.57, p.body)
    g.addColorStop(1, p.wash)
    circle(ctx, 64, 64, 54, g)
    ctx.clip()
    if (part === 2) {
      if (index === 1)
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 4; i++)
            wave(ctx, p, (i * 2 + (j % 2)) * 24, 28 + j * 22, 24)
      else blossom(ctx, p, index, 64, 64, 49)
    }
    ctx.fillStyle = '#ffffff8f'
    ctx.beginPath()
    ctx.ellipse(40, 29, 17.7, 5, -0.51, 0, pi * 2)
    ctx.fill()
  }
  ctx.restore()
}
function start(floor, close) {
  const root = controls(),
    find = (s) => root.querySelector(s)
  const stage = find('.wk-stage'),
    save = find('#workshop-save'),
    recall = find('#workshop-recall'),
    hold = find('#workshop-hold'),
    zoomButton = find('#workshop-zoom')
  const note = find('.wk-note'),
    all = [...root.querySelectorAll('[data-part]')]
  const controller = new AbortController()
  const on = (node, type, handler, opts = {}) =>
    node.addEventListener(type, handler, { ...opts, signal: controller.signal })
  const previous = document.activeElement
  let record = read(),
    state = record?.slice() ?? [0, 0, 0]
  let frame = 0,
    last = 0,
    pointer = null,
    held = false,
    finished = false
  const initial = -0.31 + 0.02 * Math.round(Math.abs(floor?.x || 0) % 6)
  let angle = initial,
    tilt = 0,
    zoom = 1,
    lift = 0
  let wish = angle,
    target = 0,
    magnify = 1
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const table = studio(redraw)
  let bounds
  function measure() {
    bounds = stage.getBoundingClientRect()
    redraw()
  }
  function redraw() {
    if (!frame && !finished) frame = requestAnimationFrame(draw)
  }
  // A resting piece costs no frames. Use an eased lift so touch and mouse
  // movement leave the pot clear of the wood, including at a steep angle.
  function draw(now) {
    frame = 0
    if (finished || !bounds) return
    const speed = pointer ? 31 : 12
    const k = reduced
      ? 1
      : 1 - Math.exp(-speed * clamp((now - last) * 0.001, 1 / 155, 0.056))
    last = now
    const ease = (a, b) => (Math.abs(a - b) < 0.0009 ? b : a + (b - a) * k)
    angle = ease(angle, wish)
    tilt = ease(tilt, target)
    lift = ease(lift, Number(held))
    zoom = ease(zoom, magnify)
    table.draw(bounds, angle, tilt, lift, zoom)
    if (
      angle !== wish ||
      tilt !== target ||
      lift !== Number(held) ||
      zoom !== magnify
    )
      redraw()
  }
  function syncButtons() {
    hold.innerHTML =
      symbol(held ? 'undo' : 'hand') + (held ? '台に戻す' : '手に取る')
    hold.title = (held ? '台に戻す' : '手に取る') + '（H）'
    hold.setAttribute('aria-pressed', held)
    const enlarged = magnify > 1.04
    zoomButton.setAttribute('aria-pressed', enlarged)
    zoomButton.setAttribute('aria-label', enlarged ? '縮小' : '拡大')
    zoomButton.title = enlarged ? '縮小（−）' : '拡大（＋）'
  }
  function inspect(raise) {
    held = raise
    if (held) {
      target = 0.426
      wish -= 0.431
    } else {
      target = 0
      magnify = 1
      wish = initial + 2 * pi * Math.round((wish - initial) / (2 * pi))
    }
    syncButtons()
    redraw()
  }
  function setZoom(value) {
    magnify = clamp(value, 1, 1.54)
    syncButtons()
    redraw()
  }
  function refresh(message = '') {
    for (const choice of all) {
      const i = Number(choice.dataset.part),
        j = Number(choice.dataset.choice)
      choice.setAttribute('aria-pressed', state[i] === j)
      sample(choice.firstElementChild, i, j, state[1])
    }
    const f = forms[state[0]]
    find('#workshop-art').textContent = motifs[state[2]].name + '　' + f.name
    find('#workshop-scale').textContent =
      '口径 ' +
      f.diameter.toFixed(1) +
      ' cm　高さ ' +
      f.height.toFixed(1) +
      ' cm'
    const same = record?.every((n, i) => n === state[i])
    recall.disabled = !record || same
    save.disabled = Boolean(same)
    save.innerHTML =
      symbol(same ? 'check' : 'mark') +
      (same ? '記録済み' : record ? '記録を更新' : '作品を記録')
    note.textContent =
      message ||
      (same
        ? 'この端末に記録した作品です'
        : record
          ? '更新すると、前の作品が入れ替わります'
          : 'この端末に作品を１点残せます')
    table.set(state)
    syncButtons()
    redraw()
  }
  function choose(i, j) {
    if (state[i] === j) return
    state[i] = j
    if (i === 0) inspect(false)
    refresh()
  }
  function write() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(state))
      record = state.slice()
      refresh('作品を記録しました。ほかの窯元でも見られます')
    } catch {
      note.textContent =
        '記録できませんでした。ブラウザの保存設定をご確認ください'
    }
  }
  function finish() {
    if (finished) return
    finished = true
    if (frame) cancelAnimationFrame(frame)
    controller.abort()
    root.remove()
    document.body.classList.remove('wk-active')
    table.dispose()
    if (previous?.isConnected) previous.focus({ preventScroll: true })
    active = false
    close()
  }
  on(find('#workshop-close'), 'click', finish)
  for (let el of all)
    on(el, 'click', () => choose(+el.dataset.part, +el.dataset.choice))
  on(save, 'click', write)
  on(recall, 'click', () => {
    state = record.slice()
    inspect(true)
    refresh('記録した作品を手に取りました')
  })
  on(hold, 'click', () => inspect(!held))
  on(zoomButton, 'click', () => setZoom(magnify > 1.04 ? 1 : 1.39))
  on(stage, 'pointerdown', (e) => {
    if (e.target.closest('button') || pointer || e.button !== 0) return
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
    stage.setPointerCapture(e.pointerId)
    root.focus({ preventScroll: true })
  })
  on(stage, 'pointermove', (e) => {
    if (pointer?.id !== e.pointerId) return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (!dx && !dy) return
    if (!held) {
      held = true
      syncButtons()
    }
    const s = 5.7 / Math.min(590, bounds.width, bounds.height)
    wish += dx * s
    target = clamp(target + dy * s, -1.36, 1.44)
    pointer.x = e.clientX
    pointer.y = e.clientY
    redraw()
  })
  on(stage, 'lostpointercapture', () => (pointer = null))
  on(
    stage,
    'wheel',
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      setZoom(magnify - 0.00124 * e.deltaY)
    },
    { passive: false },
  )
  on(
    window,
    'keydown',
    (e) => {
      e.stopImmediatePropagation()
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Escape') {
        e.preventDefault()
        finish()
        return
      }
      if (e.code === 'Tab') {
        const buttons = [...root.querySelectorAll('button:not([disabled])')]
        const idx = buttons.indexOf(document.activeElement)
        e.preventDefault()
        buttons[
          idx < 0
            ? e.shiftKey
              ? buttons.length - 1
              : 0
            : (idx + buttons.length + (e.shiftKey ? -1 : 1)) % buttons.length
        ].focus()
        return
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        if (document.activeElement !== root) return
        e.preventDefault()
        if (!e.repeat) (e.code === 'Enter' ? save : hold).click()
        return
      }
      e.preventDefault()
      if (e.code.startsWith('Arrow')) {
        held = true
        wish +=
          e.code === 'ArrowLeft' ? -0.209 : e.code === 'ArrowRight' ? 0.209 : 0
        target = clamp(
          target +
            (e.code === 'ArrowUp'
              ? -0.143
              : e.code === 'ArrowDown'
                ? 0.143
                : 0),
          -1.36,
          1.44,
        )
        syncButtons()
        redraw()
      } else if (e.code === 'Equal' || e.code === 'NumpadAdd')
        setZoom(magnify + 0.14)
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract')
        setZoom(magnify - 0.14)
      else if (!e.repeat) {
        if (e.code === 'KeyH') inspect(!held)
        if (e.code === 'KeyR') inspect(false)
        if (/^Digit[123]$/.test(e.code)) {
          const i = Number(e.code.slice(-1)) - 1
          choose(i, (state[i] + 1) % options[i].length)
        }
      }
    },
    { capture: true },
  )
  on(window, 'keyup', (e) => e.stopImmediatePropagation(), { capture: true })
  on(window, 'resize', measure)
  document.body.append(root)
  document.body.classList.add('wk-active')
  root.focus({ preventScroll: true })
  measure()
  refresh()
}
