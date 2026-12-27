import { T, texture } from '../engine.js'

// A fusiform river fish, built in units of fork length. The section grows
// deep behind the gills, tapering to a narrow stalk at the fork of the tail.
const profiles = [
  [-0.5, 0.008, 0.009, -0.008],
  [-0.46, 0.044, 0.027, -0.002],
  [-0.4, 0.071, 0.046, 0],
  [-0.33, 0.089, 0.055, 0.002],
  [-0.265, 0.103, 0.061, 0.001],
  [-0.154, 0.115, 0.064, 0],
  [-0.06, 0.111, 0.061, 0.003],
  [0.065, 0.093, 0.052, 0.006],
  [0.18, 0.065, 0.034, 0.004],
  [0.28, 0.041, 0.02, 0],
  [0.353, 0.032, 0.015, 0.001],
  [0.394, 0.034, 0.012, 0],
  [0.41, 0.008, 0.005, 0],
]
function scales(id) {
  const pale = id === 'oika',
    dark = id === 'kawa'
  return texture(512, 192, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, dark ? '#263426' : '#193834')
    g.addColorStop(0.24, dark ? '#665f37' : '#476f65')
    g.addColorStop(0.36, pale ? '#76a99a' : '#87855f')
    g.addColorStop(0.49, dark ? '#394234' : '#95ae99')
    g.addColorStop(0.61, pale ? '#90c4c9' : '#bcb584')
    g.addColorStop(0.83, '#e8e3c4')
    g.addColorStop(1, '#e9ebdc')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#142837'
    c.globalAlpha = dark ? 0.84 : 0.43
    c.beginPath()
    c.moveTo(0, 80)
    c.quadraticCurveTo(228, 67, w, 86)
    c.lineTo(w, 99)
    c.quadraticCurveTo(250, dark ? 121 : 99, 0, 92)
    c.fill()
    if (pale) {
      for (let j = 0; j < 12; j++) {
        c.beginPath()
        c.ellipse(127 + 31 * j, 89, 9, 44 - j, -0.18, 0, Math.PI * 2)
        c.fillStyle = j % 2 ? '#428792' : '#af5228'
        c.fill()
      }
    }
    if (!dark) {
      c.fillStyle = '#f5844d'
      c.fillRect(60, 112, w, pale ? 21 : 9)
    }
    c.globalAlpha = 0.8
    for (let y = 4; y < h; y += 8)
      for (let x = 104 + (y % 16 > 8 ? 5 : 0); x < w; x += 10) {
        c.beginPath()
        c.arc(x, y, 5.4, -0.89, 0.89)
        c.strokeStyle = '#212d2d70'
        c.stroke()
        c.fillStyle =
          'rgba(246,253,255,' + (0.16 + 0.13 * Math.cos(x * 3 + y * 9)) + ')'
        c.fillRect(x + 2, y - 3, 3, 2)
      }
    c.beginPath()
    c.ellipse(71, 91, 31, 60, -0.14, -0.94, 1.13)
    c.strokeStyle = '#243636'
    c.lineWidth = 3.5
    c.stroke()
    c.beginPath()
    c.moveTo(0, 93)
    c.lineTo(22, 105)
    c.stroke()
  })
}

export function showCatch(parent, fish) {
  const root = new T.Group()
  parent.add(root)
  const pos = [],
    uv = [],
    index = []
  for (const [i, [x, h, w, y]] of profiles.entries()) {
    for (let j = 0; j <= 24; j++) {
      const a = (j * Math.PI) / 12
      const k = pos.length / 3
      pos.push(x, y + Math.cos(a) * h, Math.sin(a) * w)
      uv.push((x + 0.5) / 0.91, 0.5 + 0.5 * Math.cos(a))
      if (j && i) index.push(k - 26, k, k - 1, k - 26, k - 25, k)
    }
  }
  function add(geo, material) {
    const item = new T.Mesh(geo, material)
    item.layers.set(1)
    root.add(item)
    return item
  }
  const body = new T.BufferGeometry()
  body.setIndex(index)
  body.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.computeVertexNormals()
  add(
    body,
    new T.MeshPhongMaterial({
      map: scales(fish.id),
      shininess: 43,
      specular: 0xb3b49f,
    }),
  )

  const eye = new T.SphereGeometry(1, 16, 10)
  const gold = new T.MeshPhongMaterial({ color: 0xa68c54 })
  const black = new T.MeshPhongMaterial({
    color: 0x090d0c,
    shininess: 45,
    specular: 0xffffff,
  })
  for (const sign of [-1, 1]) {
    for (const [m, r, d] of [
      [black, 0.023, 0.046],
      [gold, 0.019, 0.049],
      [black, 0.012, 0.054],
    ]) {
      const dot = add(eye, m)
      dot.position.set(-0.393, 0.022, d * sign)
      dot.scale.set(r, r, r * 0.48)
    }
  }
  // Alternating rays and membranes model the thin warm fins.
  const fins = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
  })
  const amber = new T.Color(fish.id === 'oika' ? 0xd87f3f : 0xb28046)
  function fin(base, contour) {
    const pts = [],
      cols = [],
      tri = []
    const a = new T.Vector3(...base)
    let i = 0
    for (let j = 1; j < contour.length; j++) {
      for (let k = 0; k <= 8; k++) {
        if (j > 1 && !k) continue
        const p = new T.Vector3(...contour[j - 1]).lerp(
          new T.Vector3(...contour[j]),
          k / 8,
        )
        const light = i % 2 ? 0.72 : 1.12
        const inner = p.clone().lerp(a, 0.87)
        pts.push(...inner.toArray(), ...p.toArray())
        cols.push(
          ...amber.clone().multiplyScalar(light).toArray(),
          0.164 * light,
          0.131 * light,
          0.065 * light,
        )
        const n = 2 * i++
        if (n) tri.push(n - 2, n - 1, n, n - 1, n + 1, n)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    geo.setIndex(tri)
    geo.computeVertexNormals()
    add(geo, fins)
  }
  fin(
    [0.293, 0, 0],
    [
      [0.398, 0.042, 0],
      [0.519, 0.103, 0],
      [0.464, 0, 0],
      [0.519, -0.099, 0],
      [0.37, -0.036, 0],
    ],
  )
  fin(
    [0.008, 0.042, 0],
    [
      [-0.06, 0.101, 0],
      [0.02, 0.197, 0],
      [0.103, 0.117, 0],
      [0.11, 0.072, 0],
    ],
  )
  fin(
    [0.156, -0.01, 0],
    [
      [0.097, -0.077, 0],
      [0.218, -0.139, 0],
      [0.228, -0.065, 0],
      [0.21, -0.032, 0],
    ],
  )
  for (const s of [-1, 1]) {
    fin(
      [-0.313, -0.012, s * 0.038],
      [
        [-0.255, -0.021, s * 0.058],
        [-0.109, -0.069, s * 0.106],
        [-0.165, -0.104, s * 0.092],
        [-0.278, -0.057, s * 0.061],
      ],
    )
    fin(
      [-0.11, -0.01, 0],
      [
        [-0.062, -0.086, s * 0.031],
        [0.054, -0.139, s * 0.048],
        [0.006, -0.152, s * 0.052],
        [-0.075, -0.093, s * 0.039],
      ],
    )
  }
  return root
}
