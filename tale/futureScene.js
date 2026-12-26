import { T, scene, group, ground, mesh, texture, cyl, line } from '../engine.js'
import { paddyLevel } from '../irrigation.js'
import { wish } from './bellPorcelain.js'
import { serif, path, linear, random, tau } from '../fair/bellsInk.js'
import {
  origin,
  rings,
  leaves,
  look,
  futureSites,
  width,
  period,
} from './futureRules.js'

const { sin, cos, PI, min, max } = Math
const smooth = T.MathUtils.smoothstep
const plane = new T.PlaneGeometry()
const bright = '#fce095',
  aqua = '#aaf7f5',
  ink = '#163d62',
  lacquer = '#8e381e'

function disc(c, x, y, r, color, w = 3, fill) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (color) {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
}
function layer(parent, map, size, h = size, depth = 0, add = false) {
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    map,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
  })
  const o = mesh(parent, plane, material, 0, 0, depth, size, h, 1)
  o.castShadow = o.receiveShadow = false
  o.renderOrder = 3 + Math.round(depth * 100)
  return o
}
function sign(parent, text, h, depth) {
  const map = texture(704, 208, (c) => {
    c.fillStyle = linear(
      c,
      0,
      0,
      704,
      0,
      [0, '#00112000'],
      [0.12, '#08243dfa'],
      [0.88, '#092841fa'],
      [1, '#03162300'],
    )
    c.fillRect(0, 0, 704, 208)
    c.strokeStyle = bright
    c.lineWidth = 2
    for (const y of [10, 198]) {
      c.beginPath()
      c.moveTo(70, y)
      c.lineTo(634, y)
      c.stroke()
    }
    c.font = '700 106px ' + serif
    c.fillStyle = '#fff1c8'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, 352, 102, 518)
  })
  const o = layer(parent, map, 1.906, 0.563, depth)
  o.position.y = h
  return o
}
function silk(parent) {
  const map = texture(384, 384, (c) => {
    const g = c.createRadialGradient(192, 192, 30, 192, 192, 192)
    g.addColorStop(0, '#0b2749eb')
    g.addColorStop(0.75, '#103457ae')
    g.addColorStop(1, '#163c5b00')
    c.fillStyle = g
    c.fillRect(0, 0, 384, 384)
  })
  return layer(parent, map, 2.51)
}
function glaze(paint) {
  return texture(640, 640, (c) => {
    c.lineJoin = c.lineCap = 'round'
    c.translate(320, 320)
    c.shadowColor = '#f5ca72aa'
    c.shadowBlur = 14
    paint(c)
  })
}
function gold(c) {
  return linear(
    c,
    -188,
    -227,
    145,
    224,
    [0, '#ffcc68'],
    [0.37, '#fff7b6'],
    [0.59, '#ffd875'],
    [1, '#e7aa3c'],
  )
}
function cobalt(c) {
  return linear(
    c,
    0,
    -235,
    0,
    244,
    [0, '#e8ffff'],
    [0.29, '#8cd8fe'],
    [0.7, '#62c9e9'],
    [1, '#9adfff'],
  )
}
function shippo(c, key) {
  // Alternating continuous circles and diagonal lozenges.
  const tone = key ? gold(c) : cobalt(c)
  if (key) {
    for (const [x, y] of [
      [0, -102],
      [-102, 0],
      [102, 0],
      [0, 102],
    ]) {
      disc(c, x, y, 102, tone, 8)
      disc(c, x, y, 89, tone, 3)
    }
    return
  }
  disc(c, 0, 0, 285, tone, 3)
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      if ((i + j) % 2) continue
      disc(c, 102 * i, 102 * j, 102, tone, 7)
      disc(c, 102 * i, 102 * j, 89, tone, 2)
    }
  for (let i = 0; i < 4; i++) {
    c.rotate(PI / 2)
    path(c, 'M-21 -253 Q0 -242 21 -253 L0 -279Z', tone)
  }
}
function hemp(c, key) {
  const tone = key ? gold(c) : cobalt(c)
  if (!key) {
    disc(c, 0, 0, 271, tone, 3)
    disc(c, 0, 0, 286, tone, 2)
  }
  for (let i = 0; i < 6; i++) {
    if ((i === 0 || i === 3) === key) {
      path(
        c,
        'M0 0 L-125 -216.5 H125Z M0 0 L0 -145 L-125 -216.5M0 -145L125 -216.5',
        null,
        tone,
        key ? 9 : 7,
      )
      path(c, 'M-5 -235 L0 -254 L5 -235 L0 -217Z', tone)
    }
    c.rotate(PI / 3)
  }
}
function engraving(c) {
  disc(c, 0, 0, 294, '#16395e', 4, '#f1eeddf5')
  disc(c, 0, 0, 286, ink, 11)
  disc(c, 0, 0, 275, '#ae804a', 3)
  disc(c, 0, 0, 207, ink, 5)
  disc(c, 0, 0, 195, '#a78b4f', 2)
  disc(c, 0, 0, 172, ink, 10, '#123453ee')
  for (let i = 0; i < 96; i++) {
    c.rotate(tau / 96)
    path(c, 'M0 -219 L0 -263', null, ink, i % 4 ? 4 : 10)
  }
  // Continuous karakusa vines inside the comb edging.
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 4)
    path(
      c,
      'M-101 -101 C-49 -162 13 -121 -7 -84 C-21 -61 -63 -84 -42 -103 C-24 -120 -16 -99 -29 -94 M-55 -131Q-29 -137 1 -143',
      null,
      aqua,
      5,
    )
    path(c, 'M-52 -129Q-64 -150 -85 -132Q-72 -115 -52 -129', aqua)
  }
  const a = (width(0) / period(0)) * tau
  c.beginPath()
  c.arc(0, 0, 244, -PI / 2 - a, -PI / 2 + a)
  c.strokeStyle = '#2b91aeca'
  c.lineWidth = 45
  c.stroke()
  path(c, 'M-26 -294 L0 -232 L26 -294Z', lacquer, '#ffedb9', 5)
  disc(c, 0, 0, 60, '#eed3a3', 4, '#143657')
}
function pointer(c) {
  c.shadowColor = '#fbe2a8'
  path(c, 'M0 -284 L19 -233 L5 -68 L-5 -68 L-19 -233Z', gold(c), '#87541e', 3)
  disc(c, 0, -238, 8, null, 0, '#fff5dc')
}
function flashMap() {
  return texture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (const [t, a] of [
      [0, 1],
      [0.18, 0.62],
      [0.69, 0.067],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,226,143,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
}
function sparks(holder, glow, span) {
  const geo = new T.BufferGeometry()
  const count = 96
  const v = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geo.setAttribute('position', v)
  const rnd = random(2036)
  const motes = Array.from({ length: count }, () => [
    rnd() * tau,
    rnd(),
    rnd(),
    rnd(),
  ])
  const pixels = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.114,
      transparent: true,
      depthWrite: false,
      map: glow,
      blending: T.AdditiveBlending,
    }),
  )
  pixels.frustumCulled = false
  holder.add(pixels)
  return (time, amount) => {
    pixels.visible = amount > 0.02
    pixels.material.opacity = amount
    if (!pixels.visible) return
    for (const [i, [a, r, f, z]] of motes.entries()) {
      const y = (time * 0.235 * (1 + f) + r) % 1
      v.setXYZ(
        i,
        span * (0.38 + f * 0.52) * cos(a + 0.35 * time),
        span * 0.92 * (y - 0.43),
        span * (0.24 + z * 0.78) * sin(a + 0.315 * time),
      )
    }
    v.needsUpdate = true
  }
}
function motifs(root, bridge, glow) {
  const point = bridge ? rings : leaves
  const water = bridge ? 0 : paddyLevel(point.x, point.z)
  const y = bridge
    ? ground(74.27, 22.85) + 2.39
    : (water ?? ground(point.x, point.z)) + 2.16
  const site = bridge ? { x: 74.27, z: rings.z } : futureSites[2]
  const holder = group(root, point.x, y, point.z, look(site, point))
  const painter = bridge ? shippo : hemp
  const blue = glaze((c) => painter(c, false)),
    gold = glaze((c) => painter(c, true))
  silk(holder)
  const fixed = layer(holder, blue, 2.037, 2.037, 0.012)
  const moving = layer(holder, gold, 2.037, 2.037, 0.045)
  const text = sign(holder, bridge ? '二 〇 三' : '六 年　夏', 0, 0.065)
  const drift = sparks(holder, glow, 1.3)
  const ray = layer(holder, glow, 1.4, 1.4, 0.08, true)
  const reflected = bridge ? null : layer(holder, blue, 2.51, 3.7, 0.021, true)
  if (reflected) {
    reflected.position.y = 0.088 + (water ?? ground(point.x, point.z)) - y
    reflected.rotation.x = -PI / 2
    reflected.material.opacity = 0.39
  }
  return (game, stage) => {
    holder.visible = stage === (bridge ? 1 : 2)
    if (!holder.visible) return
    const s = game.solved ? smooth(game.elapsed, 0, 0.72) : 0
    const amount = game.solved ? 0 : game.offset * (1 - smooth(game.lock, 0, 1))
    if (bridge) moving.position.x = max(-1.4, min(1.4, -amount * 0.49))
    else moving.rotation.z = max(-1.25, min(1.25, amount * 2.52))
    fixed.scale.setScalar(2.037 + 0.18 * s)
    moving.scale.copy(fixed.scale)
    fixed.material.opacity = moving.material.opacity = 1 - 0.44 * s
    ray.material.opacity = game.lock * 0.43 + 0.17 * s
    drift(game.time, 0.28 + 0.6 * game.lock)
    if (reflected) {
      reflected.material.opacity = 0.42 + 0.15 * sin(game.time * 2.15)
      reflected.scale.y = 3.26 + 0.3 * sin(game.time * 1.74)
    }
    text.visible = game.solved
    text.material.opacity = s
  }
}

function lanterns(root, glow) {
  const row = group(root)
  const skin = texture(384, 384, (c, w, h) => {
    c.fillStyle = linear(
      c,
      0,
      0,
      0,
      h,
      [0, '#863923'],
      [0.18, '#fc9d51'],
      [0.54, '#fff5bd'],
      [0.77, '#ffbc78'],
      [1, '#a94926'],
    )
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 22; i++) {
      const y = (i * h) / 22
      c.fillStyle = '#962e1e5d'
      c.fillRect(0, y, w, 2.7)
      c.fillStyle = '#ffddb488'
      c.fillRect(0, y + 3, w, 2)
    }
    const rnd = random(413)
    for (let i = 0; i < 1874; i++) {
      c.fillStyle = rnd() < 0.4 ? '#ee8d5238' : '#ffeec455'
      c.fillRect(rnd() * w, rnd() * h, rnd() * 6, rnd() * 3)
    }
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate((w * (i + 0.5)) / 3, h * 0.51)
      c.scale(0.46, 1)
      disc(c, 0, 0, 60, '#872e1a', 5)
      disc(c, 0, 0, 69, '#a84422', 2)
      for (let j = 0; j < 4; j++) {
        c.rotate(PI / 2)
        disc(c, 23, 0, 23, '#872e1a', 4)
      }
      c.restore()
    }
  })
  const glaze = new T.MeshBasicMaterial({
    map: skin,
    transparent: true,
    depthWrite: false,
  })
  const wire = new T.MeshBasicMaterial({
    color: 0x6e3d24,
    transparent: true,
    depthWrite: false,
  })
  const paper = new T.MeshBasicMaterial({
    map: texture(128, 416, wish),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  const motes = sparks(row, glow, 5.42)
  const bulbs = []
  const shell = new T.LatheGeometry(
    [
      [0, -0.212],
      [0.119, -0.181],
      [0.156, -0.084],
      [0.159, 0.08],
      [0.117, 0.18],
      [0, 0.213],
    ].map((a) => new T.Vector2(...a)),
    24,
  )
  let prev
  for (let i = -6; i <= 6; i++) {
    const pos = [0.86 * i, 0.58 + 0.028 * i * i, 1.087]
    if (prev) line(row, wire, prev, pos, 0.012)
    prev = pos
    const pivot = group(row, ...pos)
    mesh(pivot, shell, glaze, 0, -0.21, 0).rotation.y = PI / 3
    for (const y of [-0.412, -0.021]) cyl(pivot, wire, 0, y, 0, 0.099, 0.043)
    const paperTag = mesh(pivot, plane, paper, 0, -0.72, 0, 0.141, 0.501, 1)
    const halo = layer(pivot, glow, 1.76, 1.41, 0.202, true)
    halo.position.y = -0.212
    bulbs.push([pivot, paperTag, halo])
  }
  row.traverse((o) => {
    o.castShadow = o.receiveShadow = false
  })
  const year = sign(row, '二〇三六　夏', -0.507, 1.41)
  year.scale.multiplyScalar(1.52)
  return (game, stage) => {
    const s =
      stage === 3 && game.solved
        ? smooth(game.elapsed, 0.74, 2.27) *
          (1 - smooth(game.elapsed, 7.46, 8.68))
        : 0
    row.visible = s > 0
    if (!row.visible) return
    glaze.opacity = wire.opacity = paper.opacity = s * 0.922
    year.material.opacity = s
    motes(game.time, s * 0.84)
    for (const [i, [pivot, paperTag, halo]] of bulbs.entries()) {
      pivot.rotation.z = 0.04 * sin(game.time * 2.42 + i)
      paperTag.rotation.y = 0.39 * sin(game.time * 3.06 + i)
      halo.material.opacity = s * (0.36 + 0.21 * sin(game.time * 2.33 + i))
    }
  }
}
function dial(root, glow) {
  const holder = group(
    root,
    origin.x,
    ground(origin.x, origin.z) + 2.749,
    origin.z + 0.181,
  )
  const future = lanterns(holder, glow)
  const plate = group(holder)
  const body = layer(plate, glaze(engraving), 2.52, 2.52, 0.029)
  const hand = layer(plate, glaze(pointer), 2.52, 2.52, 0.061)
  const core = layer(plate, glow, 2.16, 2.16, 0.086, true)
  const dots = [0, 1].map((i) => {
    const disk = mesh(
      plate,
      new T.CircleGeometry(0.075, 24),
      new T.MeshBasicMaterial({ color: 0xffe190 }),
      i ? 0.1 : -0.1,
      0,
      0.111,
    )
    disk.castShadow = false
    return disk
  })
  const lines = [0, 1].map(() =>
    layer(
      holder,
      glaze((c) => disc(c, 0, 0, 267, '#fff6ae', 5)),
      1.85,
      1.85,
      0.116,
      true,
    ),
  )
  return (game, stage) => {
    holder.visible = stage === 0 || stage === 3
    if (!holder.visible) return
    plate.visible = stage === 3 && game.ready
    const fade = game.solved ? 1 - smooth(game.elapsed, 0, 0.789) : 1
    body.material.opacity = hand.material.opacity = fade
    hand.rotation.z = -game.beat * tau
    core.material.opacity = (game.aligned ? 0.421 : 0.107) * fade
    for (const [i, dot] of dots.entries())
      dot.visible = game.count > i && fade > 0.36
    for (const [i, ring] of lines.entries()) {
      const u = game.elapsed - i * 1.17
      ring.visible = game.solved && u >= 0 && u < 1.8
      if (!ring.visible) continue
      ring.scale.setScalar(0.26 + u * 1.87)
      ring.material.opacity = 0.913 * (1 - smooth(u, 0.31, 1.8))
    }
    future(game, stage)
  }
}

export function createApparatus() {
  const root = group(scene),
    glow = flashMap()
  const bridge = motifs(root, true, glow),
    paddy = motifs(root, false, glow),
    festival = dial(root, glow)
  return {
    hide() {
      root.visible = false
    },
    update(game, stage) {
      root.visible = true
      bridge(game, stage)
      paddy(game, stage)
      festival(game, stage)
    },
  }
}
