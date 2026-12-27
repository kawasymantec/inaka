import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvas, plaque } from './instruments.js'
import { rig, group, porcelain } from './modelParts.js'
import { actor } from './crewCast.js'

export const blue = -0x5fddff,
  hot = -0xffc872,
  red = -0xff4523,
  rubber = 0x141923,
  steel = 0x43525c,
  brass = 0xa88352,
  silver = 0xafbdc9
export const sides = [-1, 1],
  front = [Math.PI / 2, 0, 0]
const { sin, cos, PI } = Math
export function setTools(industrial = true, ceramics = false) {
  const tools = rig(
    ceramics ? porcelain() : null,
    industrial ? '白磁一号・操縦席' : '居間',
  )
  const { root, emit, box, cylinder, rod, ball } = tools
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.112)
  const block = (p, c, x, y, z, w, h, d, rot) =>
    emit(p, round, c, x, y, z, w, h, d, rot)
  function light(color, x, y, z, intensity, r) {
    const lamp = new T.PointLight(color, intensity, r)
    root.add(lamp)
    lamp.position.set(x, y, z)
    return lamp
  }
  function character(role, x = 0, y = 0, z = 0, turn = 0) {
    const a = actor(role)
    root.add(a.root)
    a.root.position.set(x, y, z)
    a.root.rotation.y = turn
    return a
  }
  function plane(g, map, x, y, z, w, h, lit = true) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      lit ? new T.MeshBasicMaterial({ map }) : new T.MeshPhongMaterial({ map }),
    )
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  function label(g, x, y, z, w, tag) {
    return plane(
      g,
      plaque(tag, '#e6dfba', '#17212a', 53),
      x,
      y,
      z,
      w,
      w * 0.19,
      false,
    )
  }
  function wire(g, c, points, radius = 0.008) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    emit(
      g,
      new T.TubeGeometry(path, Math.max(17, points.length * 2), radius, 7),
      c,
      0,
      0,
      0,
    )
  }
  function cap(g, x, y, z) {
    for (const k of sides)
      for (const s of sides) {
        cylinder(g, silver, k * x, s * y, z, 0.013, 0.006, 0.013, front, 6)
        box(
          g,
          rubber,
          k * x,
          s * y,
          z + 0.0037,
          0.011,
          0.002,
          0.003,
          [0, 0, 0.67],
        )
      }
  }
  function console(g, x, y, z, w = 1, h = 0.54) {
    const mount = group(g, x, y, z)
    block(mount, rubber, 0, 0, 0, w + 0.06, h + 0.06, 0.095)
    block(mount, steel, 0, 0.002, 0.045, w, h, 0.032)
    cap(mount, w * 0.5 - 0.029, h * 0.5 - 0.03, 0.062)
    for (let i = 0; i < 12; i++) {
      const a = (w * (i - 5.5)) / 17
      box(mount, rubber, a, h * 0.35, 0.067, 0.036, 0.036, 0.025)
      box(
        mount,
        i % 3 === 0 ? hot : i % 5 === 0 ? blue : 0x974d22,
        a,
        h * 0.35,
        0.083,
        0.028,
        0.026,
        0.007,
      )
      for (const k of sides) {
        const offset = k * h * 0.125
        cylinder(mount, rubber, a, offset, 0.086, 0.027, 0.041, 0.027, front)
        cylinder(mount, silver, a, offset, 0.109, 0.019, 0.014, 0.019, front)
        box(mount, rubber, a, offset, 0.118, 0.025, 0.005, 0.003, [
          0,
          0,
          i * 1.7 + k,
        ])
      }
      box(mount, rubber, a, -h * 0.336, 0.068, 0.046, 0.055, 0.013)
      box(
        mount,
        i % 5 === 0 ? 0x872d1b : 0xd8c9a6,
        a,
        -h * 0.334,
        0.089,
        0.037,
        0.046,
        0.031,
        [i % 3 === 1 ? 0.48 : -0.48, 0, 0],
      )
    }
    return mount
  }
  function background() {
    box(root, rubber, 0, 1, -2.73, 14, 7, 0.22)
    box(root, 0x222831, 0, -0.13, 0, 12, 0.24, 9)
    for (const k of sides) {
      box(root, 0x232d37, k * 3.88, 1, -0.21, 0.18, 6, 6)
      for (let i = 0; i < 8; i++) {
        const x = k * (0.247 + i * 0.49)
        box(root, 0x202d3a, x, 1.76, -2.55, 0.46, 3.52, 0.12)
        for (let j = 0; j < 6; j++) {
          box(root, steel, x, j * 0.62 + 0.1, -2.43, 0.465, 0.117, 0.21)
          for (const s of sides)
            cylinder(
              root,
              brass,
              x + s * 0.19,
              j * 0.62 + 0.1,
              -2.312,
              0.017,
              0.028,
              0.017,
              front,
              6,
            )
        }
        rod(
          root,
          i % 3 === 1 ? brass : steel,
          [x, -0.3, -2.27],
          [x, 3.65, -2.27],
          i % 2 ? 0.075 : 0.105,
        )
      }
      for (let j = 0; j < 9; j++) {
        const y = 0.21 + j * 0.363
        rod(
          root,
          j % 2 ? steel : 0x222c32,
          [k * 3.37, y, -2.41],
          [k * 3.37, y, 3.82],
          0.093,
        )
        for (let i = 0; i < 6; i++)
          cylinder(
            root,
            k === 1 ? steel : brass,
            k * 3.37,
            y,
            i - 2.21,
            0.118,
            0.062,
            0.118,
            front,
          )
      }
      for (let j = 0; j < 4; j++) {
        const x = k * (1.21 + j * 0.55)
        block(root, rubber, x, 3.45, -0.72, 0.31, 0.114, 3.91)
        box(root, j % 2 ? hot : blue, x, 3.38, -0.72, 0.213, 0.022, 3.79)
      }
    }
    for (let j = 0; j < 7; j++) {
      const x = -2.61 + j * 0.89
      box(root, rubber, x, 1.7, -2.12, 0.087, 3.41, 0.11)
      box(root, steel, x, 1.7, -2.055, 0.145, 3.41, 0.024)
      for (let i = 0; i < 7; i++)
        cylinder(
          root,
          silver,
          x,
          0.206 + i * 0.51,
          -2.031,
          0.017,
          0.018,
          0.017,
          front,
          6,
        )
    }
    for (let i = 0; i < 18; i++)
      box(root, steel, 0, 0.003, -2 + i * 0.28, 5.71, 0.005, 0.015)
  }
  return {
    ...tools,
    block,
    character,
    plane,
    label,
    light,
    wire,
    cap,
    console,
    background,
  }
}

// Every control-room CRT scans a moving trace or the live regional alarm map.
export function radarSet(kit) {
  const { root, plane, block, box, cylinder } = kit
  const display = canvas(640, 400)
  display.generateMipmaps = false
  display.minFilter = T.LinearFilter
  const a = display.image.getContext('2d')
  const grids = canvas(640, 400, (g, w, h) => {
    g.fillStyle = '#031321'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#12394f'
    for (let i = 0; i < 30; i++) {
      g.fillRect(0, i * 24, w, 1)
      g.fillRect(i * 24, 0, 1, h)
    }
    g.fillStyle = '#0a5367'
    g.fillRect(0, 0, w, 39)
    g.fillStyle = '#01070e55'
    for (let i = 0; i < h; i += 4) g.fillRect(0, i, w, 1)
  })
  // Canvas Y points down, so the beam advances clockwise. Bake the
  // phosphor decay on the NEGATIVE side, ending at the bright leading edge.
  const sweep = canvas(336, 336, (g) => {
    g.translate(168, 168)
    const spread = 1.26
    const tail = g.createConicGradient(-spread, 0, 0)
    for (const [frac, alpha] of [
      [0, 0],
      [0.27, 0.04],
      [0.56, 0.13],
      [0.8, 0.28],
      [0.95, 0.48],
      [1, 0.79],
    ])
      tail.addColorStop(
        (frac * spread) / (2 * PI),
        'rgba(28,255,223,' + alpha + ')',
      )
    g.fillStyle = tail
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 155, -spread, 0)
    g.fill()
    g.shadowColor = '#1bffdc'
    g.shadowBlur = 7
    g.fillStyle = '#2bfbea'
    g.fillRect(0, -2.4, 155, 4.8)
    g.fillStyle = '#e4fffb'
    g.fillRect(0, -1, 155, 2)
  })
  // Track coastal points through Kyushu, Shikoku, Honshu and Hokkaido.
  const islands = [
    [
      [97, 280],
      [75, 293],
      [94, 318],
      [85, 353],
      [108, 362],
      [139, 325],
      [140, 296],
    ],
    [
      [144, 302],
      [179, 281],
      [202, 304],
      [180, 327],
      [167, 316],
      [151, 329],
    ],
    [
      [100, 274],
      [143, 252],
      [195, 239],
      [221, 247],
      [238, 222],
      [272, 210],
      [285, 208],
      [313, 170],
      [319, 124],
      [330, 88],
      [364, 113],
      [367, 140],
      [351, 184],
      [353, 229],
      [334, 251],
      [317, 243],
      [285, 269],
      [255, 269],
      [251, 254],
      [228, 288],
      [203, 272],
      [183, 267],
      [142, 284],
    ],
    [
      [330, 71],
      [336, 55],
      [382, 49],
      [424, 78],
      [394, 99],
      [368, 87],
      [360, 99],
    ],
  ]
  const sites = [
    [95, 311],
    [127, 268],
    [182, 257],
    [220, 263],
    [271, 237],
    [332, 232],
    [340, 158],
    [381, 78],
  ]
  function panel(g, x, y, z, w, h, ry = 0) {
    const p = group(g, x, y, z)
    p.rotation.y = ry
    block(p, rubber, 0, 0, 0, w + 0.117, h + 0.117, 0.17)
    block(p, steel, 0, 0, 0.036, w + 0.071, h + 0.075, 0.123)
    box(p, 0x080c13, 0, 0, 0.097, w + 0.026, h + 0.026, 0.016)
    const glass = plane(p, display, 0, 0, 0.108, w, h)
    for (let j = 0; j < 7; j++)
      box(
        p,
        j === 1 ? hot : blue,
        w * 0.32 - j * 0.021,
        -h * 0.5 - 0.031,
        0.105,
        0.011,
        0.008,
        0.009,
      )
    cylinder(
      p,
      brass,
      -w * 0.46,
      -h * 0.5 - 0.031,
      0.111,
      0.011,
      0.013,
      0.011,
      front,
    )
    return glass
  }
  let last = -1
  function draw(t, map = false) {
    const key = (map ? 100000 : 0) + Math.floor(t * 20)
    if (last === key) return
    last = key
    a.drawImage(grids.image, 0, 0)
    a.save()
    a.fillStyle = '#a3f1ff'
    a.font = 'bold 21px sans-serif'
    a.fillText(
      map ? '広域警戒　／　転送門検出' : '白磁計画　／　地上管制',
      16,
      28,
    )
    a.fillStyle = '#e3fffc'
    a.font = 'bold 17px monospace'
    a.fillText('TOKUBETSU   A-01', 444, 26)
    if (map) {
      a.strokeStyle = '#61efff'
      a.fillStyle = '#217287'
      a.lineWidth = 2
      for (const island of islands) {
        a.beginPath()
        island.forEach(([x, y]) => a.lineTo(x, y))
        a.closePath()
        a.fill()
        a.stroke()
      }
      sites.forEach(([x, y], j) => {
        if (t < 0.19 + j * 0.246) return
        a.strokeStyle = '#ff3b15'
        a.fillStyle = '#ff3b15'
        a.beginPath()
        a.arc(x, y, 6, 0, 2 * PI)
        a.fill()
        a.beginPath()
        a.arc(x, y, 8 + 18 * ((t - j * 0.246) % 1), 0, 2 * PI)
        a.stroke()
      })
    } else {
      a.translate(224, 216)
      a.strokeStyle = '#53bacf'
      a.lineWidth = 1.6
      for (let i = 1; i < 6; i++) {
        a.beginPath()
        a.arc(0, 0, 31 * i, 0, 2 * PI)
        a.stroke()
      }
      a.fillStyle = '#53bacf'
      a.fillRect(-170, 0, 340, 1)
      a.fillRect(0, -164, 1, 328)
      const angle = t * 1.73
      a.save()
      a.rotate(angle)
      a.drawImage(sweep.image, -168, -168)
      a.restore()
      for (let i = 0; i < 17; i++) {
        const az = i * 13.24,
          r = 138 * (0.51 + 0.38 * cos(i + t * 0.74))
        // Returns flare when the beam passes, then settle back to idle.
        const behind = (angle + az - PI / 2 + 2 * PI) % (2 * PI)
        const echo = Math.exp(-2.8 * behind)
        a.globalAlpha = 0.55 + 0.45 * echo
        a.fillStyle = echo > 0.25 ? '#d6fff6' : '#66cdd7'
        const size = 5 + 5 * echo
        a.fillRect(r * sin(az) - size / 2, r * cos(az) - size / 2, size, size)
      }
      a.globalAlpha = 1
      a.translate(-224, -216)
    }
    a.font = 'bold 17px monospace'
    for (let i = 0; i < 11; i++) {
      const y = 69 + 28 * i
      a.fillStyle = '#c4f8ff'
      a.fillText('CH ' + String(i + 1).padStart(2, '0'), 437, y)
      const lost = map && t > 0.129 + i * 0.174
      a.fillStyle = lost ? '#ff4925' : '#69e4ec'
      a.fillRect(509, y - 11, lost ? 96 : 88 + 17 * sin(i + t * 5), 9)
    }
    a.restore()
    display.needsUpdate = true
  }
  return { panel, draw }
}
