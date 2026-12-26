// The wrappers are shared with the tabletop game, so the prize in the
// sight is the same one that was on the shelf when approaching the stand.
import { T, box, mesh, texture, pi } from '../engine.js'
import { wrapper } from './shootingPrizes.js'
import {
  box as rect,
  oval,
  line,
  ring,
  crest,
  text,
  fade,
  random,
} from './shootingPaint.js'

const names = [
  'pear',
  'jelly',
  'nuts',
  'tea',
  'biscuit',
  'soda',
  'vase',
  'jar',
  'daruma',
  'mandarin',
  'peony',
  'fox',
]
function slot(i) {
  return [(i % 6) * 166, Math.floor(i / 6) * 192, 166, 192]
}
const plates = {
  fish: [0, 384, 512, 128, '一回　三百円', '#f8ebc8', '#0b4564'],
  rings: [0, 512, 512, 128, '五投　三百円', '#fff1ce', '#4f294c'],
  shoot: [0, 640, 512, 128, '五発　四百円', '#ffebbf', '#8a1e0c'],
  bell: [0, 768, 626, 120, '風鈴あわせ', '#fcf2da', '#0d3254'],

  p10: [512, 512, 128, 128, '10点', '#fff4dc', '#173767'],
  p20: [640, 512, 128, 128, '20点', '#fff4dc', '#173767'],
  p30: [768, 512, 128, 128, '30点', '#fff1c3', '#8d1e14'],
  p50: [896, 512, 128, 128, '50点', '#8d1e14', '#fff4da'],
  cork: [512, 640, 512, 128, 'ど真ん中　＋５０点', '#a42113', '#ffedc6'],
  high: [0, 896, 168, 92, '300点', '#f6e8bd', '#98241c'],
  mid: [168, 896, 168, 92, '200点', '#f6e8bd', '#14364a'],
  low: [336, 896, 168, 92, '100点', '#f6e8bd', '#333421'],
}
const plain = [915, 929, 86, 72]
// Separate glaze colours distinguish the eight items on the central stand.
function motif(g, i) {
  const navy = '#163c70',
    cream = '#fff9dd',
    ruby = '#ae2519',
    brass = '#f2b557'
  rect(g, 0, 0, 200, 260, [cream, navy, '#b3d2c7', '#a3391c'][i])
  const tint = [ruby, cream, '#156354', brass][i]
  for (const y of [13, 22, 61, 74, 211, 217, 236])
    rect(g, 0, y, 200, y === 61 ? 9 : 4, tint)
  for (let j = 0; j < 12; j++) {
    const x = j * 17 + 4
    oval(g, x, 40, 4.5, 14, tint, 0.13)
    oval(g, x, 194, 3, 11, tint, -0.47)
  }
  if (i === 3) {
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 5; k++)
        for (let r = 8; r <= 24; r += 8)
          ring(g, 52 * j + 23 * (k % 2), 99 + 16 * k, r, 4, brass)
  } else {
    line(g, tint, 6, 24, 173, 70, 149, 114, 144, 151, 89)
    for (const [x, y] of [
      [64, 134],
      [105, 154],
      [137, 113],
    ]) {
      if (i === 0) {
        for (let k = 0; k < 13; k++) {
          const a = (k * pi * 2) / 13
          oval(g, x + 15 * Math.cos(a), y + 15 * Math.sin(a), 13, 5.5, tint, a)
        }
        crest(g, x, y, 9, brass, navy)
      } else if (i === 1) {
        for (let j = 0; j < 19; j++) {
          const a = 0.7 + j * 0.102
          line(g, cream, 2.8, x, y, x + 28 * Math.cos(a), y - 37 * Math.sin(a))
        }
      } else {
        for (let j = 0; j < 3; j++)
          oval(g, x - 8 + 8 * j, y - 10, 5, 23, tint, (j - 1) * 0.89)
      }
    }
  }
  for (const y of [0, 244, 251]) rect(g, 0, y, 200, 3, brass)
}
const textureMap = texture(1024, 1024, (g) => {
  rect(g, 0, 0, 1024, 1024, '#ffffff')
  names.forEach((name, i) => {
    const [x, y, w, h] = slot(i)
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    g.scale(w / 200, h / 260)
    if (name === 'fox') g.clearRect(0, 0, 200, 260)
    if (name === 'peony') motif(g, 0)
    else wrapper(g, name)
    g.restore()
  })
  for (let i = 0; i < 3; i++) {
    g.save()
    g.translate(512 + i * 170, 384)
    g.beginPath()
    g.rect(0, 0, 170, 128)
    g.clip()
    g.scale(170 / 200, 128 / 260)
    motif(g, i + 1)
    g.restore()
  }
  for (const [name, [x, y, w, h, word, bg, ink]] of Object.entries(plates)) {
    g.save()
    g.translate(x, y)
    rect(g, 0, 0, w, h, bg)
    g.strokeStyle = ink
    g.lineWidth = 3
    g.strokeRect(8, 8, w - 16, h - 16)
    const size = Math.min(h * 0.74, (w - 38) / word.length)
    text(g, word, w * 0.5, h * 0.465, size, ink, w - 35)
    if (name === 'bell') {
      for (const u of [44, w - 44]) crest(g, u, h * 0.5, 23, ink, '#dd6138')
    }
    rect(
      g,
      0,
      0,
      w,
      h,
      fade(g, 0, 0, w, 0, '#552e0d35', '#eb993009', '#ffffff0a', '#46140222'),
    )
    g.restore()
  }
  // Wound cane, damp blue enamel, and the grain of the stock.
  for (let i = 0; i < 3; i++) {
    const x = [636, 512, 706][i],
      y = i === 0 ? 768 : 895,
      w = i === 0 ? 388 : 189
    const rand = random(994 + i)
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, 121)
    g.clip()
    rect(g, 0, 0, w, 121, ['#f6cd80', '#6cced7', '#cd8049'][i])
    if (!i) {
      for (let j = -25; j < 110; j++) {
        line(g, '#5429139e', 2, j * 3.59, 0, j * 3.59 + 60, 120)
        line(g, '#fff6ce88', 1, j * 3.59 + 1, 0, j * 3.59 + 61, 120)
      }
      for (let j = 0; j < 4; j++) rect(g, j * 97 + 19, 0, 13, 121, '#9e3015')
    }
    if (i === 1) {
      for (let j = 0; j < 160; j++)
        oval(
          g,
          rand() * w,
          rand() * 120,
          3 + rand() * 21,
          0.5 + rand() * 2,
          '#d5fffd43',
          rand() - 0.5,
        )
      rect(
        g,
        0,
        0,
        w,
        121,
        fade(g, 0, 0, 0, 117, '#0554703f', '#81faf33a', '#0246655d'),
      )
    }
    if (i === 2) {
      for (let j = 0; j < 210; j++)
        line(
          g,
          j % 2 ? '#59290949' : '#f6c9914c',
          rand() * 2,
          0,
          j * 0.6,
          w * 0.6,
          j * 0.6 + 4 * rand(),
          w,
          j * 0.6 + 7 * rand(),
        )
    }
    g.restore()
  }
})

export const gamePrint = new T.MeshPhongMaterial({
  map: textureMap,
  vertexColors: true,
  alphaTest: 0.45,
  shininess: 32,
  specular: 0x504537,
  emissive: 0x211408,
  emissiveMap: textureMap,
})

const surfaces = {
  pine: [512, 384, 170, 128],
  leaf: [682, 384, 170, 128],
  gold: [852, 384, 170, 128],
  rope: [636, 768, 388, 121],
  enamel: [512, 895, 189, 121],
  wood: [706, 895, 189, 121],
}
export function ink(o, key) {
  const id = names.indexOf(key)
  o.userData.ink = id < 0 ? plates[key] || surfaces[key] : slot(id)
  return o
}

export function board(g, x, y, z, w, h, key) {
  const frame = new T.Group()
  g.add(frame)
  frame.position.set(x, y, z)
  box(frame, 0x5c3520, 0, 0, -0.012, w + 0.025, h + 0.025, 0.025)
  ink(mesh(frame, panel, 0xfffaeb, 0, 0, 0.001, w, h), key)
  return frame
}
const panel = new T.PlaneGeometry()
export { plain }

// Retain the existing blue morning-glory curtain on the chime stand.
export function windSign(g) {
  const frame = board(g, 0, 2.411, 1.485, 1.92, 0.353, 'bell')
  for (const s of [-1, 1]) {
    box(g, 0x643e21, s * 0.753, 2.638, 1.442, 0.04, 0.237, 0.047)
    box(g, 0xb89360, s * 0.753, 2.747, 1.417, 0.059, 0.089, 0.112).rotation.x =
      0.06 * pi
  }
  const face = frame.children[1],
    uv = (face.geometry = panel.clone()).attributes.uv
  const [x, y, w, h] = plates.bell
  for (let k = 0; k < uv.count; k++)
    uv.setXY(
      k,
      (x + 5 + uv.getX(k) * (w - 10)) / 1024,
      1 - (y + 5 + (1 - uv.getY(k)) * (h - 10)) / 1024,
    )
  face.material = new T.MeshLambertMaterial({
    map: textureMap,
    emissive: 0x493a25,
    emissiveMap: textureMap,
  })
}
