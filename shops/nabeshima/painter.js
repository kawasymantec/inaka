import {
  blue,
  dark,
  azure,
  pale,
  red,
  gold,
  cream,
  ivory,
  tau,
  ink,
  dot,
  radial,
  place,
  patina,
  chrys,
  sprig,
  arabesque,
} from './brush.js'
import { sarasa, web, bamboo, stream, rimFlowers } from './flowers.js'
import { eggplant, hex, windows, quince } from './ground.js'
import { rock, clouds, autumn } from './landscape.js'

const faces = {
  2962: sarasa,
  2967: bamboo,
  2965: web,
  2958: stream,
  2960: hex,
  2961: eggplant,
  2959: windows,
  2963: quince,
  2946: rock,
  2956: clouds,
  2945: autumn,
  2957: rimFlowers,
}

export function well(c, id, x, y, r, full = true) {
  place(c, x, y, 0, r / 360)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.fillStyle = ivory
  c.fillRect(-368, -368, 736, 736)
  dot(c, 0, 0, 360, radial(c, 360, '#f7f7ee', '#f5f5ea', '#ebece0', '#e2e6dc'))
  c.save()
  const path = new Path2D()
  path.arc(0, 0, 356, 0, tau)
  c.clip(path)
  faces[id](c)
  if (full) patina(c, id)
  c.restore()
  dot(c, 0, 0, 354, null, '#8a918968', 2.2)
  dot(c, 0, 0, 358, null, cream, 3)
  c.restore()
}
function peony(c, twig) {
  for (let dir of [-1, 1]) {
    place(c, 0, 0, 0, dir, 1)
    ink(
      c,
      'M0 10Q46 34 106 -13 Q144 -37 169 -13 M74 6 Q83 -16 68 -34 M99 -9 Q116 13 145 6',
      blue,
      2.5,
    )
    for (let [x, y, a, k] of [
      [39, 17, 0.61, 34],
      [55, 17, 2.24, 29],
      [73, 7, 0.34, 28],
      [76, -14, -0.26, 33],
      [93, -5, 1.31, 32],
      [121, 8, 2.6, 29],
      [145, 6, 0.95, 24],
      [134, -26, 0.44, 22],
      [157, -22, 1.6, 26],
    ]) {
      sprig(c, x, y, a, k, 13, twig ? azure : blue, blue, '#91a9c8')
    }
    c.restore()
  }
  if (twig) {
    for (let i = 0; i < 9; i++) {
      place(c, 0, 0, (tau * i) / 9)
      sprig(c, 0, 0, 0, 42, 17, i % 2 ? pale : azure, blue, cream)
      c.restore()
    }
  } else chrys(c, 0, 0, 45, pale, '#84a1c1', blue, blue, 13)
}
function knot(c) {
  for (let dir of [-1, 1]) {
    place(c, 0, 0, 0, dir, 1)
    ink(
      c,
      'M6 -4Q39 -33 62 -14 C136 28 114 -50 167 -26 Q124 -28 134 22 80 3 C137 11 158 6 175 -7 Q144 28 73 22 Q117 29 148 35 Q73 58 30 0',
      blue,
      2.7,
      azure,
    )
    ink(c, 'M30 0 Q64 -16 77 9Q111 21 154 10', pale, 1.7)
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI * 0.5)
    dot(c, 0, 21, 19, azure, blue, 2.5)
    dot(c, 0, 21, 14, pale, blue, 1.7)
    ink(c, 'M-14 10Q0 19 14 10 M-15 28Q0 20 15 28', blue, 2)
  }
}
function foot(c, style, w, h) {
  const step =
    w /
    (style === '雷文'
      ? 32
      : style === '圏線'
        ? 1
        : style === '櫛目文'
          ? 118
          : 68)
  c.fillStyle = '#e6e5d6'
  c.fillRect(0, 0, w, h)
  for (let z of [0.05, 0.92]) {
    c.fillStyle = blue
    c.fillRect(0, h * z, w, 4.2)
  }
  if (style === '圏線') return
  for (let x = 0; x < w + step * 0.5; x += step) {
    place(c, x, 0, 0, step / 50, h / 50)
    if (style === '雷文') {
      ink(c, 'M0 4H43V35H13V24H33 M50 45H6V13H34V24H19', blue, 5.9)
    } else if (style === '櫛目文' || style === '剣先文') {
      ink(
        c,
        style === '剣先文'
          ? 'M3 43Q4 12 25 3Q46 12 47 43Z'
          : 'M12 6 V45H36 L34 7Z',
        blue,
        2,
        blue,
      )
      ink(c, 'M26 11L26 41', pale, 2)
    } else if (style === '鋸歯文') {
      ink(c, 'M0 45 L25 8 L50 45Z', blue, 3.5, azure)
      dot(c, 25, 31, 4, cream)
    } else if (style === '七宝繋文') {
      c.fillStyle = blue
      c.fillRect(0, 3, 51, 44)
      for (let m of [-1, 1]) {
        place(c, 25, 25, 0, m, 1)
        ink(c, 'M0 0Q15 0 25 21 Q10 18 0 0 Q9 -18 25 -21 Q15 -1 0 0', pale, 1.8)
        c.restore()
      }
    } else {
      ink(c, 'M0 25L25 5L50 25L25 45Z', blue, 2, blue)
      dot(c, 25, 25, 8, ivory)
    }
    c.restore()
  }
}
function reverse(c, id, w, h) {
  const count = { 2962: 2, 2965: 2, 2961: 5, 2960: 6, 2959: 4 }[id] || 3
  const step = w / count
  const coloured = id === 2960
  place(c, 0, h * 0.53, 0, 1, h / 160)
  for (let i = 0; i <= count; i++) {
    place(c, i * step, 0, Math.PI, step / 440, 1.06)
    if ([2962, 2965, 2963, 2961].includes(id)) {
      for (let d of [-1, 1]) {
        place(c, 0, 0, 0, d, 1)
        ink(
          c,
          'M0 0 C108 -86 102 79 182 29 Q209 9 221 1 M89 6 C95 -74 174 -80 156 -27Q141 -3 125 -23 Q119 -40 134 -39',
          blue,
          id === 2961 ? 6 : 2.5,
        )
        for (let n = 0; n < 6; n++) {
          let x = 86 + 21 * n,
            y = 30 * Math.cos(n * 2.14)
          sprig(c, x, y, 1.51 + n * 0.4, 23, 9, azure, blue, pale)
          if (id === 2963) arabesque(c, x, y, 0.43)
        }
        c.restore()
      }
    }
    if (id === 2967 || id === 2946 || id === 2956) peony(c, id === 2956)
    else if (id === 2945) knot(c)
    else
      arabesque(
        c,
        0,
        0,
        id === 2958 ? 1.25 : 1.55,
        coloured,
        id !== 2959 || i % 2 === 0,
      )
    c.restore()
  }
  c.restore()
}
// One texture atlas. Top half is the outside from lip down to the
// standing ring, bottom half is well + clean, recessed base. Historical
// pieces get no modern maker's mark, brand name or invented price.
export function paintPlate(c, piece) {
  const w = c.canvas.width,
    row = c.canvas.height * 0.5
  const scale = w / 2048
  c.save()
  c.scale(scale, scale)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.fillStyle = ivory
  c.fillRect(0, 0, 2048, 1536)
  const h = row / scale
  const stop = piece.id === 2957 ? 0.826 : 0.746
  const wash = c.createLinearGradient(0, 0, 0, h)
  ;[cream, '#f5f4e9', '#d7e0df', '#e7e7d6'].forEach((col, i) =>
    wash.addColorStop(i / 3, col),
  )
  c.fillStyle = wash
  c.fillRect(0, 0, 2048, h)
  reverse(c, piece.id, 2048, h * stop)
  place(c, 0, h * stop)
  foot(c, piece.foot, 2048, h * (0.955 - stop))
  c.restore()
  c.fillStyle = '#e1d1ab'
  c.fillRect(0, h * 0.955, 2048, h * 0.045)
  well(c, piece.id, 384, h + 384, 378, w >= 1024)
  dot(
    c,
    1152,
    h + 384,
    382,
    radial(c, 380, '#f8f7ef', '#f1f3ed', '#e9efee', '#dee5e2'),
  )
  c.restore()
}
