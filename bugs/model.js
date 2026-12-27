import { T, group, mesh, ball, line, bake, texture } from '../engine.js'

const { sin, cos, PI } = Math
// One articulated pair of wings per insect. The folds of the cicada's
// wings lie against the back. The dragonfly has two pairs of narrow blades.
function wingMap(kind) {
  return texture(256, 256, (c) => {
    const butterfly = kind === 0
    if (butterfly) {
      c.fillStyle = '#211f17'
      c.beginPath()
      c.moveTo(1, 117)
      c.bezierCurveTo(52, 42, 168, 8, 249, 4)
      c.quadraticCurveTo(251, 77, 178, 123)
      c.lineTo(191, 172)
      c.lineTo(154, 201)
      c.lineTo(169, 248)
      c.lineTo(128, 216)
      c.quadraticCurveTo(59, 246, 16, 138)
      c.fill()
      for (let i = 0; i < 8; i++) {
        const a = i * 0.205 - 0.51,
          r = 218 - i * 11
        const x = cos(a),
          y = sin(a)
        c.fillStyle = '#f2e29c'
        c.beginPath()
        c.moveTo(10, 120)
        c.lineTo(r * 0.82 * x, 120 + r * 0.82 * y)
        c.lineTo(
          r * 0.78 * x - r * 0.105 * y,
          120 + r * 0.78 * y + 0.105 * r * x,
        )
        c.fill()
        c.beginPath()
        c.ellipse(0.98 * r * x, 120 + 0.98 * r * y, 7, 10, a, 0, 2 * PI)
        c.fillStyle = i > 4 ? (i === 7 ? '#dc5c22' : '#649fbc') : '#eedc90'
        c.fill()
        for (let j = 0; j < 3; j++) {
          c.beginPath()
          c.ellipse(
            (0.24 + j * 0.18) * r * x,
            120 + (0.24 + j * 0.18) * r * y,
            6,
            13,
            a + 0.4,
            0,
            2 * PI,
          )
          c.fillStyle = '#2b231b'
          c.fill()
        }
      }
    } else {
      c.beginPath()
      c.moveTo(0, 111)
      c.bezierCurveTo(114, -55, 248, 26, 251, 99)
      c.bezierCurveTo(248, 213, 129, 230, 0, 137)
      c.closePath()
      c.fillStyle = kind === 1 ? '#d5ede8ab' : '#975330'
      c.fill()
      c.strokeStyle = '#342a1f'
      c.lineWidth = 6
      c.stroke()
      c.clip()
      c.lineWidth = 3
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.moveTo(0, 127)
        c.quadraticCurveTo(153, 2 + 31 * i, 256, 23 * i)
        c.stroke()
      }
      for (let i = 0; i < 5; i++) {
        c.beginPath()
        c.arc(0, 128, 64 + i * 43, 0, 2 * PI)
        c.stroke()
      }
      c.fillStyle = '#35231a'
      c.fillRect(173, 14, 42, 42)
    }
  })
}
function insect(kind) {
  const root = new T.Group()
  const body = group(root)
  const black = 0x1a1512
  const shell = [0x24221c, 0x45829d, 0x694328, 0x492516][kind]
  const beetle = kind === 3,
    dragon = kind === 1
  const w = [0.064, 0.059, 0.138, 0.167][kind]
  ball(body, shell, 0, 0, 0.11, w, 0.94 * w, dragon ? 0.332 : 0.212, true)
  ball(
    body,
    beetle ? 0x301c15 : black,
    0,
    0.006,
    -0.115,
    w * 1.06,
    0.93 * w,
    0.103,
    true,
  )
  ball(body, black, 0, 0.009, -0.197, w * 0.74, 0.59 * w, 0.064, true)
  if (beetle) {
    line(body, black, [0, 0.076, 0.309], [0, 0.155, 0.12], 0.008)
    line(body, black, [0, 0.155, 0.12], [0, 0.07, -0.022], 0.008)
    line(body, black, [0, 0.02, -0.199], [0, 0.043, -0.33], 0.028)
    line(body, black, [0, 0.043, -0.33], [0, 0.119, -0.418], 0.02)
    for (const a of [-1, 1]) {
      line(body, black, [0, 0.119, -0.418], [a * 0.065, 0.143, -0.455], 0.016)
      line(body, black, [0, 0.053, -0.33], [a * 0.052, 0.104, -0.378], 0.013)
      ball(body, 0x774730, a * 0.074, 0.121, 0.106, 0.01, 0.017, 0.112, true)
    }
  } else if (dragon) {
    for (let i = 0; i < 7; i++)
      ball(
        body,
        i > 4 ? black : 0x83c3df,
        0,
        0.003,
        0.086 + 0.055 * i,
        0.05 - i * 0.004,
        0.053 - i * 0.004,
        0.034,
      )
  }
  for (const s of [-1, 1]) {
    ball(
      body,
      dragon ? 0x22766d : 0x21150e,
      s * w * 0.64,
      0.025,
      -0.2,
      0.039,
      0.045,
      0.048,
      true,
    )
    if (!dragon)
      line(body, black, [0, 0.01, -0.22], [s * 0.112, 0.041, -0.36], 0.008)
    for (let j = 0; j < 3; j++) {
      const k = (j - 1) * 0.127
      const knee = [s * w * 1.48, 0.03, -0.06 + k]
      line(body, black, [0, -0.03, -0.06 + k * 0.4], knee, 0.013)
      line(
        body,
        black,
        knee,
        [s * (w * 1.66 + 0.026), -0.112, -0.066 + 1.48 * k],
        0.01,
      )
    }
  }
  const parts = bake(body, false)
  parts.material = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: beetle ? 0x92866a : 0x564d3a,
    shininess: beetle ? 32 : 19,
  })
  if (!beetle) {
    const mat = new T.MeshLambertMaterial({
      map: wingMap(kind),
      side: T.DoubleSide,
      alphaTest: 0.28,
      transparent: dragon,
    })
    for (const sign of [-1, 1]) {
      const hinge = group(root, 0, 0.022, -0.065)
      hinge.name = sign === 1 ? 'right' : 'left'
      const n = dragon ? 2 : 1
      for (let i = 0; i < n; i++) {
        const length = kind === 2 ? 0.58 : 0.513
        const shape = new T.PlaneGeometry(length, [0.543, 0.108, 0.27][kind])
        shape.rotateX(-PI / 2)
        shape.translate(length * 0.5, 0, 0)
        const wing = mesh(hinge, shape, mat, 0, 0.02, i * 0.071, sign, 1, 1)
        wing.rotation.y =
          sign * (dragon ? 0.075 - i * 0.32 : kind === 2 ? -1.31 : -0.14)
        wing.castShadow = false
      }
    }
  }
  root.traverse((o) => {
    o.layers.set(1)
    o.castShadow = false
  })
  return root
}

export function insectPool() {
  const cache = []
  return function model(kind) {
    const o = (cache[kind] ??= insect(kind)).clone()
    const left = o.getObjectByName('left'),
      right = o.getObjectByName('right')
    return {
      o,
      flap(t, show = false) {
        if (!left) return
        const f = show
          ? 0.08 + 0.12 * sin(6 * t)
          : kind === 0
            ? 0.63 + 0.63 * sin(31 * t)
            : kind === 1
              ? 0.19 * sin(94 * t)
              : -0.19
        left.rotation.z = -f
        right.rotation.z = f
      },
    }
  }
}

export function makeNet(parent) {
  const net = group(parent)
  const steel = 0x87847e
  const black = 0x232423
  const ring = mesh(
    net,
    new T.TorusGeometry(0.226, 0.0052, 7, 60),
    steel,
    0,
    0,
    0,
  )
  ring.castShadow = false
  const start = [0.02, -0.219, 0.001],
    palm = [0.151, -0.725, 0.884]
  const point = (t) => start.map((v, i) => v + (palm[i] - v) * t)
  line(net, 0xb97533, start, palm, 0.015, 12)
  for (const [x, y, color, size] of [
    [0, 0.105, steel, 0.023],
    [0.026, 0.05, black, 0.024],
    [0.117, 0.139, black, 0.018],
    [0.413, 0.493, steel, 0.018],
    [0.75, 1.1, black, 0.02],
  ])
    line(net, color, point(x), point(y), size, 14)
  for (let i = 0; i < 18; i++) {
    const a = i * 0.3491
    ball(net, 0xe0d6b7, 0.226 * sin(a), 0.226 * cos(a), 0, 0.0079)
  }
  bake(net, false)
  const pos = [],
    n = 44
  function knot(i, j) {
    const f = j / 23,
      a = (2 * PI * (i + (j % 2) * 0.5)) / n
    const r = 0.223 * Math.pow(1 - f * f, 0.69) * (1 + 0.055 * sin(a * 7) * f)
    return [cos(a) * r, -0.15 * f + sin(a) * r, -0.413 * f + 0.034 * sin(a) * f]
  }
  for (let j = 0; j < 23; j++)
    for (let i = 0; i < n; i++) {
      const p = knot(i, j)
      pos.push(
        ...p,
        ...knot(i, j + 1),
        ...p,
        ...knot(i + (j % 2 ? 1 : -1), j + 1),
      )
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const fibers = new T.LineBasicMaterial({
    color: 0xfff6d9,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  net.add(new T.LineSegments(geo, fibers))
  net.traverse((o) => {
    o.castShadow = false
    o.layers.set(1)
  })
  return function frame(time, wave, walk, aspect) {
    // The rim swings diagonally from the right hand, travelling through
    // the exact centre of the sight halfway through the downstroke.
    const reach = Math.min(0.45, 0.27 * aspect + 0.083)
    net.position.set(
      reach * (1 - wave),
      -0.136 + 0.136 * wave + 0.011 * sin(time * 1.7) + 0.018 * walk,
      -0.88 - wave * 0.48,
    )
    net.rotation.set(
      -0.11 + 0.1 * wave,
      -0.65 * (1 - wave),
      -0.18 + 0.48 * wave,
    )
  }
}
