// Block-printed panels. Three canopies and three aprons share one cloth map.
import { T, mesh, texture } from '../engine.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  box,
  path,
  line,
  oval,
  ring,
  random,
  pi,
  tau,
  fade,
  serif,
} from './shootingPaint.js'
const { sin, cos } = Math
const linen = '#fff4d2',
  red = '#c92a18',
  indigo = '#182c54',
  saffron = '#ffd76f'
const rand = random(73467)

function fish(g, x, y, rot, scale, ink) {
  g.save()
  g.translate(x, y)
  g.scale(scale, Math.abs(scale))
  g.rotate(rot)
  // Floating split tail and transparent fin edges, cut in two screen inks.
  g.fillStyle = ink
  g.beginPath()
  g.moveTo(18, 0)
  g.bezierCurveTo(36, 4, 55, -28, 82, -20)
  g.bezierCurveTo(69, -17, 52, 3, 48, 5)
  g.quadraticCurveTo(70, 9, 81, 36)
  g.bezierCurveTo(68, 23, 23, 22, 18, 0)
  g.fill()
  oval(g, -6, 0, 34, 18, ink, 0.08)
  for (let j = 0; j < 7; j++) {
    line(
      g,
      '#ffe5b45a',
      1.1,
      20,
      0,
      41 + j * 4,
      -9 - j,
      64 + j * 1.8,
      -16 + j * 0.48,
    )
    line(g, '#6e271233', 1.2, 22, 2, 46 + j * 4, 11 + j, 67 + j, 29 - j * 0.45)
  }
  // Broad head, raised gill plates and fine scales on the back.
  oval(g, -16, -0.5, 19, 17, ink === linen ? '#ffc783' : '#fc692b77')
  oval(g, -11, 0, 16, 17, ink)
  oval(g, -9, -12, 12, 1.9, '#fff7d380', 0.23)
  for (let j = 0; j < 6; j++)
    for (let i = -2; i <= 2; i++) {
      g.strokeStyle = '#ad562b4a'
      g.lineWidth = 1
      g.beginPath()
      g.arc(j * 4.5 - 7, 4.4 * i + (j % 2) * 2.2, 3, -0.95, 0.95)
      g.stroke()
    }
  oval(g, -5, 14, 18, 5, ink, 0.86)
  oval(g, 7, -12, 18, 4, ink, -0.72)
  for (const side of [-1, 1]) {
    line(g, '#ffecab99', 1.3, 33, 5, 61, 4 + 12 * side)
    oval(g, -27, side * 8, 3.55, 3.3, linen)
    oval(g, -28, side * 8, 2.35, 2.35, indigo)
  }
  g.restore()
}
function ripples(g, x, y, r, ink) {
  g.save()
  g.translate(x, y)
  g.scale(1, 0.37)
  for (let i = 0; i < 3; i++) ring(g, 0, 0, r + i * 14, 2 + i, ink)
  g.restore()
}
function target(g, x, y, s) {
  g.save()
  g.translate(x, y)
  g.scale(s, 1)
  for (let i = 0; i < 4; i++) ring(g, 0, 0, 11 + 12 * i, i ? 4 : 10, linen)
  line(g, saffron, 5, -92, 46, 32, -15)
  path(g, saffron, 45, -23, 16, -21, 26, -4)
  for (let j = 0; j < 3; j++)
    line(g, saffron, 4, -84 + 10 * j, 43 - 5 * j, -89 + 10 * j, 34 - 5 * j)
  g.restore()
}
function floral(g, x, y, r, ink) {
  g.save()
  g.translate(x, y)
  for (let i = 0; i < 16; i++) {
    g.rotate(pi / 8)
    oval(g, 0, r * 0.6, r * 0.103, r * 0.395, ink, 0.14)
  }
  oval(g, 0, 0, r * 0.16, r * 0.16, saffron)
  g.restore()
}
function loops(g, x, y, r) {
  for (const [dx, dy, ink] of [
    [-22, 0, '#ffda84'],
    [15, -5, linen],
    [1, 13, '#ef7042'],
  ]) {
    ring(g, x + dx, y + dy, r, 7, ink)
    ring(g, x + dx, y + dy, r + 7, 1, ink)
    for (let i = 0; i < 26; i++) {
      const a = (i * tau) / 26
      line(
        g,
        '#6d2020a1',
        1.9,
        x + dx + (r - 4) * cos(a),
        y + dy + (r - 4) * sin(a),
        x + dx + (r + 4) * cos(a + 0.09),
        y + dy + (r + 4) * sin(a + 0.09),
      )
    }
  }
}

function name(g, word, span, size, ink, trim) {
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '900 ' + size + 'px ' + serif
  g.lineJoin = 'round'
  const dx = span / word.length
  Array.from(word).forEach((c, i) => {
    g.save()
    g.translate(
      512 + dx * (i - (word.length - 1) * 0.5),
      61 + 2 * sin(i * 3.72),
    )
    g.scale(dx / size, 1)
    g.rotate(sin(i * 1.2 + word.length) * 0.037)
    if (trim) {
      g.lineWidth = 7
      g.strokeStyle = trim
      g.strokeText(c, 0, 0)
    }
    g.lineWidth = 2.3
    g.strokeStyle = ink
    g.strokeText(c, 0, 0)
    g.fillStyle = ink
    g.fillText(c, 0, 0)
    g.restore()
  })
}
function silk(g, kind, top) {
  const h = top ? 128 : 210
  const colors = top
    ? ['#fff4d6', '#462555', '#b62617']
    : ['#0d617c', '#462555', '#b62617']
  box(g, 0, 0, 1024, h, colors[kind])
  g.save()
  // The front eave hides the upper fifth at street level.
  if (top) {
    g.translate(0, 23)
    g.scale(1, 0.807)
  }
  if (kind === 0) {
    if (top) {
      box(
        g,
        0,
        0,
        1024,
        h,
        fade(g, 0, 36, 0, 130, '#fff9e0', '#f3efcf', '#71bdd9'),
      )
      for (const x of [60, 104, 911, 966]) ripples(g, x, 77, 41, '#3c7da0')
      fish(g, 96, 65, -0.34, 1.28, red)
      fish(g, 930, 54, 0.234, -1.19, red)
      name(g, '金魚すくい', 555, 102, '#ac1409', '#fff5c4')
    } else {
      for (let i = 0; i < 6; i++) {
        const x = i * 174 + 75,
          y = i % 2 ? 122 : 78
        ripples(g, x + 31, y + 20, 60, '#5699ab')
        fish(
          g,
          x,
          y,
          i % 2 ? 0.4 : -0.5,
          i % 2 ? -1.31 : 1.59,
          i % 3 === 1 ? linen : '#f64222',
        )
      }
      for (let i = 0; i < 45; i++)
        ring(g, 1024 * rand(), h * rand(), 3 + rand() * 8, 1.3, '#cfecf688')
      for (let i = 0; i < 3; i++) box(g, 0, 181 + i * 7, 1024, 3, linen)
    }
  } else if (kind === 1) {
    if (top) {
      for (const x of [128, 896]) {
        loops(g, x, 58, 37)
        floral(g, x - 85, 42, 19, linen)
        floral(g, x + 89, 88, 24, saffron)
      }
      name(g, '輪投げ', 411, 102, linen)
    } else {
      for (let y = -4; y < 248; y += 64)
        for (let x = 0; x < 1088; x += 64) ring(g, x, y, 45.3, 3, '#c2ac9398')
      for (let i = 0; i < 6; i++) {
        const x = i * 182 + 55
        floral(g, x, i % 2 ? 60 : 124, 43, i % 2 ? '#f6c984' : '#f5ebd7')
        floral(g, x + 43, i % 2 ? 117 : 80, 21, '#da6347')
      }
    }
  } else if (top) {
    target(g, 148, 64, 1)
    target(g, 876, 64, -1)
    name(g, '射的', 307, 102, linen, '#68110e')
    for (const x of [247, 758])
      for (const y of [24, 98])
        path(g, saffron, x, y - 10, x + 9, y, x, y + 10, x - 9, y)
  } else {
    for (let i = 0; i < 6; i++) box(g, i * 175 + 34, 0, 82, h, '#fff0d3')
    box(g, 0, 164, 1024, 11, '#a51812')
    box(g, 0, 176, 1024, 24, '#8c130e')
  }
  g.restore()
  // Dye variation, hems and single-thread highlights in the linen.
  for (let u = 0; u < 1024; u++) {
    const light =
      sin(u * 0.11 + kind) + 0.65 * cos(u * 0.145) + 0.52 * cos(u * 0.278)
    g.globalAlpha = rand() * 0.058 + Math.abs(light) * 0.057
    box(g, u, 0, 1, h, light > 0 ? '#fff5d6' : '#120911')
  }
  g.globalAlpha = 1
  for (let j = 0; j < h; j += 2)
    box(g, 0, j, 1024, 0.72, j % 4 ? '#0e080e21' : '#ffeab51c')
  for (let j = 0; j < 3450; j++) {
    box(
      g,
      1024 * rand(),
      h * rand(),
      0.8 + 3.1 * rand(),
      0.9,
      j % 3 ? '#48180d18' : '#fff5b32a',
    )
  }
  box(g, 0, 0, 1024, 26, fade(g, 0, 0, 0, 26, '#1d0b0e99', '#1d0b0e00'))
  for (const y of [6, h - 7]) {
    box(g, 0, y - 2, 1024, 1.8, '#2413094d')
    for (let i = 0; i < 1024; i += 7) box(g, i, y, 4, 0.8, '#fff2c1b5')
  }
}

const woven = texture(1024, 1024, (g) => {
  for (let j = 0; j < 3; j++)
    for (const top of [false, true]) {
      g.save()
      const y = top ? j * 128 : 384 + j * 210
      g.translate(0, y)
      g.beginPath()
      g.rect(0, 0, 1024, top ? 128 : 210)
      g.clip()
      silk(g, j, top)
      g.restore()
    }
})
const cloth = new T.MeshLambertMaterial({
  map: woven,
  side: T.DoubleSide,
  emissive: 0x50351e,
  emissiveMap: woven,
})
// The turnbacks and the front are one draw per stall. Side aprons only
// show the outer part of the pattern; the name is legible on either eave.
export function gameFabric(g, kind, valance, hem) {
  const panels = []
  function panel(top, side = 0) {
    const front = !side
    const w = front ? (top ? 4.15 : 3.98) : top ? 2.61 : 0.829
    const h = front ? (top ? 0.579 : 0.809) : top ? 0.404 : 0.809
    const geom = front
      ? (top ? valance : hem).clone()
      : new T.PlaneGeometry(1, 1, top ? 37 : 11, 3)
    const uv = geom.attributes.uv,
      p = geom.attributes.position
    const height = top ? 128 : 210,
      y = (kind - 3) * height + (top ? 0 : 384)
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, 1 - (y + 2 + (1 - uv.getY(i)) * (height - 4)) / 1024)
      if (!front) {
        if (!top)
          uv.setX(
            i,
            side === 1 ? 0.795 + uv.getX(i) * 0.205 : uv.getX(i) * 0.205,
          )
        p.setZ(
          i,
          0.007 * cos(93 * p.getX(i) + kind) +
            0.007 * sin(64 * p.getX(i) + p.getY(i)),
        )
      }
    }
    geom.scale(w, h, 1)
    if (front) geom.translate(0, top ? 2.427 : 0.433, top ? 1.38 : 1.268)
    else {
      geom.rotateY(side * pi * 0.5)
      geom.translate(
        side * (top ? 2.064 : 2.013),
        top ? 2.532 : 0.433,
        top ? 0.048 : 0.873,
      )
    }
    geom.computeVertexNormals()
    panels.push(geom)
  }
  for (const side of [-1, 0, 1]) {
    panel(true, side)
    panel(false, side)
  }
  mesh(g, mergeGeometries(panels), cloth, 0, 0, 0)
}
