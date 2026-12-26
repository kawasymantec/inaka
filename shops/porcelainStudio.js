// One turntable for the painting workshop and the kiln collection.
// The two tools share the same vessel profiles in cm, atlas UVs, studio
// illumination and gestures. Only the design painter and the UI differ.
import { T, renderer, pi, texture } from '../engine.js'
const clamp = T.MathUtils.clamp
const elevation = (shape) =>
  shape?.dish ? 0.859 : shape === 0 ? 0.481 : shape === 1 ? 0.382 : 0.287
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
// Dimensions are centimetres. Turn one continuous wall, including a hollow
// foot, the unglazed contact band, a rounded lip and the inside of the pot.
export function vessel(shape) {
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
function studio(redraw, painter, gallery) {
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
  if (!gallery) {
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
      for (let j = 0; j < 3; j++)
        part(0.359, 0.36, -4.911 - j * 0.41, 0.086, rim)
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
    set(form, design) {
      shape = form
      ceramic.specular.setHex(shape?.dish ? 0x393933 : 0x6b6966)
      item.geometry = shape?.dish
        ? (shapes[shape.id] ??= keep(shape.make(shape)))
        : (shapes[shape] ??= keep(vessel(shape)))
      painter(map.image.getContext('2d'), design)
      map.needsUpdate = true
    },
    draw(bounds, yaw, pitch, lift, zoom) {
      const f = shape?.dish ? shape : forms[shape],
        h = f.height,
        r = f.radius
      const wh = innerHeight,
        ww = innerWidth
      const frameHeight = Math.min(bounds.height * 0.64, bounds.height - 115)
      const px = gallery
        ? Math.min(
            (bounds.height * 0.824) / Math.max(2 * r, h + r * 0.37),
            (bounds.width * 0.746) / (2 * r),
          )
        : Math.min(
            frameHeight / (h + r * 0.59),
            (bounds.width * 0.59) / (2 * r),
            (bounds.width * (shape === 1 ? 0.827 : 0.68)) / 19,
          )
      const d =
        wh / (Math.max(px, 1) * zoom * 2 * Math.tan((camera.fov * pi) / 360))
      const angle = elevation(shape)
      // Raise a wide lip clear of the table even while the user is
      // turning the piece all the way over to read its maker's seal.
      const sin = Math.abs(Math.sin(pitch)),
        cos = Math.cos(pitch)
      let rise = lift * 1.751
      for (const [x, y] of f.profile)
        rise = Math.max(
          rise,
          x * 1.04 * sin + (h * 0.5 - y) * cos - h * 0.5 + 1.14 * lift,
        )
      const target = h * 0.5 + rise * (gallery ? 1 : 0.81) + 1.13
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

export { forms, circle, leaf, blossom, wave, vine, width, row }
export function turntable({
  root,
  stage,
  initial,
  gallery = false,
  painter,
  change,
  shortcut,
  close,
}) {
  const controller = new AbortController()
  const on = (node, type, handler, opts = {}) =>
    node.addEventListener(type, handler, { ...opts, signal: controller.signal })
  const previous = document.activeElement
  let frame = 0,
    last = 0,
    held = false,
    finished = false
  let angle = initial,
    tilt = 0,
    zoom = 1,
    lift = 0
  let wish = angle,
    target = 0,
    magnify = 1
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pointers = new Map()
  const table = studio(redraw, painter, gallery)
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
    const speed = pointers.size ? 31 : 12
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
    change(held, magnify)
  }
  function inspect(raise) {
    held = raise
    if (held) {
      target = 0.426
      wish -= 0.431
    } else {
      target = gallery ? 2 * pi * Math.round(target / (2 * pi)) : 0
      magnify = 1
      wish = initial + 2 * pi * Math.round((wish - initial) / (2 * pi))
    }
    syncButtons()
    redraw()
  }
  function setZoom(value) {
    magnify = gallery ? clamp(value, 0.78, 1.81) : clamp(value, 1, 1.54)
    syncButtons()
    redraw()
  }

  const pitch = (value) => (gallery ? value : clamp(value, -1.36, 1.44))
  function face(form, direction) {
    held = true
    const angle =
      (direction < 0 && form?.dish ? -1.04 : direction * pi * 0.5) -
      elevation(form)
    target = angle + 2 * pi * Math.round((target - angle) / (2 * pi))
    wish = 2 * pi * Math.round(wish / (2 * pi))
    magnify = 1
    syncButtons()
    redraw()
  }
  function dispose() {
    if (finished) return
    finished = true
    if (frame) cancelAnimationFrame(frame)
    controller.abort()
    root.remove()
    document.body.classList.remove('wk-active')
    table.dispose()
    if (previous?.isConnected) previous.focus({ preventScroll: true })
  }
  function finish() {
    if (finished) return
    dispose()
    close()
  }

  const distance = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  on(stage, 'pointerdown', (e) => {
    if (e.target.closest('button') || pointers.size >= 2 || e.button !== 0)
      return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    stage.setPointerCapture(e.pointerId)
    root.focus({ preventScroll: true })
  })
  on(stage, 'pointermove', (e) => {
    const finger = pointers.get(e.pointerId)
    if (!finger) return
    const dx = e.clientX - finger.x,
      dy = e.clientY - finger.y
    if (!dx && !dy) return
    const previous = pointers.size === 2 ? distance() : 0
    finger.x = e.clientX
    finger.y = e.clientY
    if (pointers.size === 2) {
      if (previous > 8) setZoom((magnify * distance()) / previous)
      return
    }
    if (!held) {
      held = true
      syncButtons()
    }
    const s = 5.7 / Math.min(590, bounds.width, bounds.height)
    wish += dx * s
    target = pitch(target + dy * s)
    redraw()
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(stage, event, (e) => pointers.delete(e.pointerId))
  on(
    stage,
    'wheel',
    (e) => {
      if (e.target.closest?.('.pc-facts')) return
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
        const dismiss = root.querySelector(
          '.pc-facts:not([hidden]) [data-dismiss]',
        )
        if (dismiss) dismiss.click()
        else finish()
        return
      }
      if (e.code === 'Tab') {
        const buttons = [
          ...(
            root.querySelector('.pc-facts:not([hidden])') || root
          ).querySelectorAll('button:not([disabled]), a[href]'),
        ].filter((b) => b.offsetWidth > 0)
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
        if (!e.repeat) shortcut(e.code)
        return
      }
      e.preventDefault()
      if (e.code.startsWith('Arrow')) {
        held = true
        wish +=
          e.code === 'ArrowLeft' ? -0.209 : e.code === 'ArrowRight' ? 0.209 : 0
        target = pitch(
          target +
            (e.code === 'ArrowUp'
              ? -0.143
              : e.code === 'ArrowDown'
                ? 0.143
                : 0),
        )
        syncButtons()
        redraw()
      } else if (e.code === 'Equal' || e.code === 'NumpadAdd')
        setZoom(magnify + 0.14)
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract')
        setZoom(magnify - 0.14)
      else if (!e.repeat) {
        if (e.code === 'KeyR') inspect(false)
        else shortcut(e.code)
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

  return {
    on,
    finish,
    face,
    inspect,
    setZoom,
    set: (form, design) => {
      try {
        table.set(form, design)
      } catch (error) {
        dispose()
        throw error
      }
      syncButtons()
      redraw()
    },
  }
}
