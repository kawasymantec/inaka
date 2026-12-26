import { bellInk } from './bellPorcelain.js'
import {
  sheet,
  random,
  grain,
  linear,
  oval,
  path,
  line,
  serif,
} from '../fair/bellsInk.js'

const { PI, sin, cos } = Math
const ink = '#153844',
  slate = '#325758',
  paper = '#f8e9c4',
  gold = '#d9a64e',
  red = '#a23925'

function ginkgoFan(c, x, y, r, a, color) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r, r)
  line(c, 'M0 0Q-.08 .57 -.35 1', color, 0.055)
  path(
    c,
    'M0 .03 Q-.4 -.5 -1 -.6Q-.95 -1 -.72 -1.05Q-.72 -1.19 -.45 -1.14Q-.29 -1.32 -.04 -1.23L0 -.86L.14 -1.24Q.42 -1.26 .47 -1.16Q.79 -1.19 .78 -1.01Q1 -.89 1 -.69Q.38 -.55 0 .03',
    color,
    ink + '78',
    0.019,
  )
  for (let i = -3; i <= 3; i++)
    line(
      c,
      'M0 -.05 Q' +
        i * 0.076 +
        ' -.65 ' +
        i * 0.25 +
        ' ' +
        (-1.126 + 0.03 * i * i),
      '#ffe69b85',
      0.018,
    )
  c.restore()
}

function trees(c, rnd) {
  path(
    c,
    'M0 564L0 0H36 Q78 104 116 162L159 216Q174 185 164 123L173 65L189 97Q182 160 203 161L277 84L314 101Q243 170 168 259L128 317Q115 390 154 454L124 512Z',
    ink,
  )
  for (let i = 0; i < 43; i++) {
    const x = 75 + rnd() * 61
    line(
      c,
      'M' +
        x +
        ' 453 Q' +
        (x - 35) +
        ' 359 ' +
        (x + 7) +
        ' 291 L' +
        (x + 20) +
        ' 236',
      '#ddd5a230',
      rnd() * 4,
    )
  }
  for (const [x, y, r] of [
    [7, 25, 144],
    [155, 33, 109],
    [217, 36, 83],
    [54, 156, 114],
    [268, 123, 77],
    [359, 77, 58],
    [319, 182, 62],
    [172, 231, 39],
    [51, 228, 61],
  ]) {
    for (let i = 0; i < 125; i++) {
      const a = rnd() * PI * 2,
        d = rnd() ** 0.53 * r
      const X = x + d * cos(a),
        Y = y + d * sin(a) * 0.86
      const shade = (Y < y ? 0.22 : 0.71) + rnd() * 0.5
      const color =
        shade < 0.39
          ? '#a09753'
          : shade < 0.66
            ? '#6c824b'
            : shade < 0.9
              ? '#496d4c'
              : shade < 1.13
                ? '#245247'
                : '#173e40'
      if (i % 2) ginkgoFan(c, X, Y, 9 + 17 * rnd(), (rnd() - 0.5) * 2.1, color)
      else oval(c, X, Y, r * 0.24, r * 0.17, color)
    }
  }
  for (const [x, y, size, a] of [
    [258, 239, 33, 0.48],
    [293, 248, 20, 1.2],
    [198, 284, 27, 1.31],
    [380, 146, 25, 1.68],
  ])
    ginkgoFan(c, x, y, size, a, '#bb9a4f')
}

function ridges(c, rnd) {
  const profiles = [
    [
      'M0 291L122 149L232 208L352 162L412 179L473 159L553 194L590 193L703 119L849 158L950 133L1080 166V590H0Z',
      '#a5aa88',
    ],
    [
      'M0 306L199 243L364 216L414 251L492 211L539 248L609 193L669 206L737 129L777 161L851 84L909 136L970 98L1080 133V590H0Z',
      '#738a78',
    ],
    [
      'M0 430L276 290L369 245L457 263L514 295L607 258L656 210L697 229L756 177L795 167L824 108L858 70L878 88L900 123L925 199L950 166L987 132L1002 130L1032 93L1080 131V590H0Z',
      '#395f57',
    ],
  ]
  for (const [d, color] of profiles) {
    path(c, d, color, ink + '7a', 2)
    c.save()
    c.clip(new Path2D(d))
    for (let i = 0; i < 790; i++) {
      const x = rnd() * 1080,
        y = 50 + rnd() * 314
      oval(
        c,
        x,
        y,
        5 + rnd() * 20,
        3 + rnd() * 9,
        i % 4 === 0 ? '#e4de9c34' : '#1a463426',
      )
    }
    c.restore()
  }
  for (const [x, y, s] of [
    [854, 103, 1],
    [975, 157, 0.72],
    [1034, 113, 0.7],
    [754, 207, 0.58],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    path(
      c,
      'M-33 170Q-25 115 -12 0L4 -14L19 22L32 127L21 112L7 138L4 90L-5 173L-11 143Z',
      '#a29774',
    )
    path(c, 'M-1 -6L12 3L29 101L14 55L13 97L3 36L-1 67Z', '#e4c680')
    for (let i = 0; i < 56; i++) {
      const a = rnd() * 35 - 16,
        h = rnd() * 116
      line(
        c,
        'M' + a + ' ' + h + 'l' + (a > 0 ? 3 : -3) + ' ' + (9 + 36 * rnd()),
        i % 3 ? '#1a313d6a' : '#e9e2c875',
        1 + rnd() * 2,
      )
    }
    c.restore()
  }
  for (let i = 0; i < 106; i++) {
    const x = 253 + rnd() * 903,
      y = 263 + 35 * cos(x * 0.014) - 67 * (x > 804) + rnd() * 37,
      h = 24 + rnd() * 64
    const color = i % 3 ? '#224d45' : '#244747'
    path(
      c,
      'M' + x + ' ' + y + 'l' + h * 0.34 + ' ' + h + 'h' + -h * 0.68 + 'Z',
      color,
    )
  }
  const river =
    'M600 299Q720 313 617 345Q518 371 692 404Q829 468 654 492Q551 531 783 600H271Q484 532 456 490Q811 429 545 388Q450 367 586 338Q661 326 600 299'
  path(
    c,
    river,
    linear(
      c,
      522,
      310,
      648,
      600,
      [0, '#dfd9aa'],
      [0.62, '#8fa69a'],
      [1, '#537c78'],
    ),
    paper + 'b0',
    4,
  )
  c.save()
  c.clip(new Path2D(river))
  for (let i = 0; i < 231; i++) {
    const x = 300 + rnd() * 540,
      y = 309 + rnd() * 290
    line(
      c,
      'M' + x + ' ' + y + 'q15 -2 ' + (8 + rnd() * 44) + ' 0',
      i % 4 ? '#f0e5bba3' : '#12374382',
      1 + 2 * rnd(),
    )
  }
  c.restore()
  for (let i = 0; i < 20; i++) {
    const x = rnd() * 1020,
      y = rnd() * 317
    oval(c, x, y, rnd() * 174, 4 + rnd() * 7, '#e9debc3b')
  }
}

function tileRoof(c, x, y, size, flipped = false) {
  c.save()
  c.translate(x, y)
  c.scale(size * (flipped ? -1 : 1), size)
  path(c, 'M-110 53L-110 -14L-7 -58L94 -14L94 53Z', paper, ink, 4)
  for (let i = -4; i <= 2; i++) {
    c.fillStyle = ink
    c.fillRect(21 * i + 2, -8, 15, 61)
    c.fillStyle = slate
    c.fillRect(21 * i + 4, -6, 12, 27)
    line(c, 'M' + (21 * i + 9) + ' -5V28', '#c7c7ab', 1.4)
  }
  path(
    c,
    'M-132 -7Q-55 -29 -17 -62L51 -62Q96 -31 133 -23L107 -9L-7 -14L-106 7Z',
    ink,
    ink,
    5,
  )
  for (let i = -5; i <= 5; i++) {
    const x = i * 19
    line(
      c,
      'M' + (x * 0.36 + 12) + ' -57 Q' + x * 0.72 + ' -29 ' + (x - 6) + ' -15',
      '#8a9c83',
      2.4,
    )
  }
  line(c, 'M-137 -9Q-67 -16 -19 -58L47 -61L107 -17', '#d6cda7', 4)
  line(c, 'M-111 54H99M-104 -2V54M80 -4V54M-104 32H84', ink, 6)
  c.restore()
}

function bridge(c) {
  path(
    c,
    'M367 451Q512 337 727 450L722 493Q538 379 387 489Z',
    '#b9a57e',
    ink,
    5,
  )
  line(c, 'M369 453Q523 340 734 453', red, 10)
  line(c, 'M373 422Q524 305 730 422', red, 8)
  for (let i = 0; i < 13; i++) {
    const u = i / 12,
      x = 370 * (1 - u) ** 2 + 1046 * u * (1 - u) + 730 * u * u,
      y = 424 - 231 * u * (1 - u)
    line(c, 'M' + x + ' ' + (y - 9) + 'v39', red, 6)
    oval(c, x, y - 9, 4.5, 4.5, gold)
  }
  for (let i = 0; i < 19; i++) {
    const x = 389 + i * 17,
      y = 447 - 46 * sin(i * 0.164)
    line(c, 'M' + x + ' ' + y + 'l2 20', '#574535a7', 2.6)
  }
}

function approach(c, rnd) {
  path(
    c,
    'M229 296L170 313L244 404L110 600H436L333 459L306 405L284 312Z',
    '#9a926b',
    ink,
    3,
  )
  for (let i = 0; i < 15; i++) {
    const y = 334 + i * 16.76,
      w = 52 + i ** 1.5 * 1.74
    line(c, 'M' + (260 - w) + ' ' + y + 'l' + 2 * w + ' 0', ink, 7)
    line(c, 'M' + (260 - w) + ' ' + (y - 4) + 'l' + 2 * w + ' 0', paper, 2.7)
  }
  for (let i = 0; i < 101; i++) {
    const side = i % 2 ? 1 : -1,
      y = 328 + rnd() * 267,
      x = 260 + side * (55 + ((y - 328) / 267) ** 1.42 * 109 + rnd() * 102)
    oval(c, x, y, 9 + 31 * rnd(), 5 + 17 * rnd(), i % 3 ? '#4e6b46' : '#233e38')
  }
  for (const x of [154, 363]) {
    line(c, 'M' + x + ' 498L' + (x < 250 ? x + 14 : x - 14) + ' 303', ink, 26)
    line(
      c,
      'M' + (x + 3) + ' 489L' + (x < 250 ? x + 17 : x - 11) + ' 307',
      red,
      14,
    )
    line(c, 'M' + x + ' 508V479', slate, 36)
  }
  line(c, 'M127 358H391', ink, 24)
  line(c, 'M127 353H391', red, 14)
  path(c, 'M97 285Q253 320 425 283L405 316Q262 344 110 316Z', red, ink, 6)
  path(c, 'M93 270Q259 312 429 267L421 289Q261 328 101 292Z', ink)
  path(c, 'M238 313H275V368H238Z', ink, gold, 4)
  line(c, 'M252 323V355M261 323V355', gold, 3)
}

function village(c, rnd) {
  for (let j = 0; j < 2; j++) {
    const x = j ? 826 : 996,
      y = j ? 382 : 294,
      w = j ? 54 : 44
    path(
      c,
      'M' + (x - w * 0.5) + ' ' + y + 'l8 -194h' + (w - 16) + 'l8 194Z',
      '#9f5536',
      ink,
      4,
    )
    for (let k = 0; k < 13; k++)
      line(
        c,
        'M' + (x - w * 0.42) + ' ' + (y - k * 15) + 'h' + w * 0.84,
        '#e2b06c',
        2,
      )
    line(c, 'M' + (x - w * 0.5) + ' ' + (y - 196) + 'h' + w, ink, 8)
  }
  tileRoof(c, 683, 342, 0.52, true)
  tileRoof(c, 808, 399, 0.84)
  tileRoof(c, 999, 373, 1.06, true)
  tileRoof(c, 878, 515, 1.51)
  tileRoof(c, 1069, 510, 1.24, true)
  for (let i = 0; i < 140; i++) {
    const x = 698 + rnd() * 449,
      y = 531 + (x < 782 ? -26 : 1) + rnd() * 94
    oval(
      c,
      x,
      y,
      7 + rnd() * 26,
      3 + rnd() * 22,
      [ink, '#1f493d', '#5c753e', '#8d8b4c'][i % 4],
    )
  }
}

// A single hand-drawn view. The rubbing, the physical plaques and their
// close-ups all sample identical regions of this illustration.
let original
export function print() {
  if (original) return original
  const c = sheet(1080, 600, 1),
    rnd = random(39484)
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    600,
    [0, '#adc0ac'],
    [0.35, '#efe2b7'],
    [0.65, '#d9c297'],
    [1, '#b6935d'],
  )
  c.fillRect(0, 0, 1080, 600)
  oval(c, 592, 104, 69, 69, '#f9e6bb')
  for (let i = 0; i < 44; i++) {
    const x = rnd() * 1080,
      y = rnd() * 156
    oval(
      c,
      x,
      y,
      20 + rnd() * 153,
      1 + 4 * rnd(),
      i % 3 ? '#eee0b676' : '#6b877e41',
    )
  }
  ridges(c, rnd)
  for (const [x, y, s] of [
    [438, 91, 1.32],
    [523, 134, 0.77],
    [683, 73, 0.61],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    path(
      c,
      'M0 0Q-22 -35 -53 -31Q-30 -26 -2 8L-7 27L4 12L15 26L8 8Q27 -12 58 -8Q35 -19 5 2L4 -4Z',
      ink,
    )
    c.restore()
  }
  trees(c, rnd)
  village(c, rnd)
  bridge(c)
  approach(c, rnd)
  grain(c, 26)
  original = c.canvas
  return original
}

export function cedar(c, w, h, seed, light) {
  const rnd = random(seed)
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    h,
    [0, light ? '#e3bc84' : '#75452d'],
    [0.22, light ? '#edcd9c' : '#895132'],
    [0.68, light ? '#e1b77e' : '#573220'],
    [1, light ? '#c18c53' : '#3e211b'],
  )
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < h * 1.67; i++) {
    const y = rnd() * h
    c.beginPath()
    c.moveTo(-9, y)
    const x = rnd() * w
    c.bezierCurveTo(
      w * 0.23,
      y + 6 * cos(y * 0.083),
      x,
      y - 7 * sin(0.19 * y),
      w + 9,
      y + 2,
    )
    c.strokeStyle = i % 5 ? '#2a160e12' : '#fff4d22d'
    c.lineWidth = 0.36 + rnd() * 1.08
    c.stroke()
  }
  for (let i = 0; i < 4; i++) {
    const x = rnd() * w,
      y = rnd() * h
    for (let j = 0; j < 6; j++) {
      c.lineWidth = 1.2
      c.strokeStyle = '#4c241325'
      c.beginPath()
      c.ellipse(x, y, 3 + j * 6, 2 + j * 0.88, 0.09, 0, PI * 2)
      c.stroke()
    }
  }
  grain(c, 16)
}

let faces
export function plaques() {
  if (faces) return faces
  faces = Array.from({ length: 6 }, (_, i) => {
    const c = sheet(396, 413, 1)
    const silhouette = 'M0 80L198 0L396 80V413H0Z'
    c.save()
    c.clip(new Path2D(silhouette))
    cedar(c, 396, 413, 735 + i * 137, true)
    path(c, 'M0 90L198 13L396 90V413H0Z', null, '#855127', 5)
    path(c, 'M20 94H376V392H20Z', '#c68d43', '#f8e9c7', 6)
    c.globalAlpha = 0.92
    c.drawImage(
      print(),
      (i % 3) * 360,
      Math.floor(i / 3) * 300,
      360,
      300,
      18,
      93,
      360,
      300,
    )
    c.globalAlpha = 1
    path(c, 'M18 93H378V393H18Z', null, '#7a4825', 3)
    line(c, 'M19 94H377', '#fff2c7aa', 2.6)
    oval(c, 198, 47, 14, 15, '#fff2c9')
    oval(c, 198, 45, 14, 15, '#6c4021')
    oval(c, 198, 48, 11, 11, '#331d13')
    for (const x of [87, 309]) {
      oval(c, x, 71, 5.1, 5.1, '#6a4127')
      oval(c, x - 1, 70, 3.8, 3.8, '#b3945b')
    }
    c.restore()
    return c.canvas
  })
  return faces
}

let rubbing
export function proof() {
  if (rubbing) return rubbing
  const c = sheet(1080, 600, 1)
  c.drawImage(print(), 0, 0)
  const bitmap = c.getImageData(0, 0, 1080, 600)
  const a = bitmap.data,
    rnd = random(1892)
  for (let i = 0; i < a.length; i += 4) {
    const d = (a[i] * 0.28 + a[i + 1] * 0.57 + a[i + 2] * 0.15) / 224
    const k = (d + (0.65 - rnd()) * 0.18) * 0.91
    a[i] = 49 + k * 191
    a[i + 1] = 58 + k * 171
    a[i + 2] = 58 + k * 137
  }
  c.putImageData(bitmap, 0, 0)
  rubbing = c.canvas
  return rubbing
}

export function shard() {
  const c = sheet(340, 298, 1)
  const d =
    'M38 25 Q185 -11 313 68 L287 112L290 139L228 182L198 243L125 281L106 222L66 199L74 160L43 106Z'
  c.save()
  c.translate(0, 7)
  path(c, d, '#aa9482', '#866743', 3)
  c.restore()
  c.save()
  path(
    c,
    d,
    linear(
      c,
      130,
      11,
      233,
      280,
      [0, '#c2d0cf'],
      [0.31, '#fffdf1'],
      [0.78, '#f5f2dd'],
      [1, '#bac8c6'],
    ),
    '#e8e2cc',
    3,
  )
  c.clip(new Path2D(d))
  const glaze = sheet(1200, 400, 1)
  bellInk(glaze, '楓', false)
  c.drawImage(glaze.canvas, 195, 0, 440, 400, -26, -34, 414, 379)
  c.fillStyle = linear(
    c,
    0,
    0,
    320,
    0,
    [0, '#4f5c707a'],
    [0.35, '#cfd6e300'],
    [0.62, '#e3ebf000'],
    [1, '#4d5f7f6a'],
  )
  c.fillRect(0, 0, 340, 298)
  c.fillStyle = '#fff9'
  c.beginPath()
  c.ellipse(132, 57, 104, 8, -0.09, 0, 2 * PI)
  c.fill()
  c.restore()
  grain(c, 9)
  return c.canvas
}

export function stamp(c, title, x, y) {
  const w = title.length * 35 + 16
  c.save()
  c.translate(x, y)
  c.rotate(-0.067)
  c.fillStyle = '#ad392b'
  c.fillRect(-w / 2, -23, w, 46)
  c.strokeStyle = '#ffe4b4'
  c.lineWidth = 1.8
  c.strokeRect(-w / 2 + 3, -20, w - 6, 40)
  c.fillStyle = '#ffefc7'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 32px ' + serif
  c.fillText(title, 0, 0)
  c.restore()
}
