import {
  pi,
  box,
  oval,
  path,
  line,
  ring,
  fade,
  glow,
  halo,
  text,
  paint,
  random,
  grain,
  plank,
  crest,
} from './shootingPaint.js'
import { shelves } from './shootingRules.js'

const { sin, cos, abs, min, max } = Math
const steel = [
  '#130f0d',
  '#655c53',
  '#d7c3a3',
  '#6c5d4c',
  '#302a26',
  '#201f21',
  '#6b5945',
  '#171311',
]
function screw(g, x, y, r, turn = 0) {
  oval(g, x + 1, y + 1, r + 1, r + 1, '#150f0aea')
  oval(
    g,
    x,
    y,
    r,
    r,
    fade(
      g,
      x - r,
      y - r,
      x + r,
      y + r,
      '#ffe1a9',
      '#806f5b',
      '#322b24',
      '#b39869',
    ),
  )
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  line(g, '#dcae76', r * 0.43, -r * 0.8, 0.45, r * 0.8, 0.45)
  line(g, '#261810', r * 0.36, -r * 0.8, -0.2, r * 0.8, -0.2)
  g.restore()
}
// Recessed tenons, edge wear and pools of incandescent light.
function shelf(g, y, i) {
  const lip = y + 15 + i * 5,
    base = lip + 32
  box(
    g,
    42,
    base,
    716,
    88,
    fade(g, 0, base, 0, base + 88, '#040508c9', '#05050852', '#07030400'),
  )
  path(
    g,
    fade(g, 0, y - 14, 0, lip, '#2c1309', '#936138', '#d19354', '#f5c88c'),
    60,
    y - 12,
    740,
    y - 12,
    775,
    lip,
    25,
    lip,
  )
  for (let k = 0; k < 7; k++) {
    const t = (k + 1) / 8
    line(
      g,
      k % 2 ? '#391c0d55' : '#ffcd873d',
      k % 3 ? 1 : 0.4,
      60 - 35 * t,
      y - 12 + t * (lip - y + 12),
      740 + 35 * t,
      y - 12 + t * (lip - y + 12),
    )
  }
  plank(
    g,
    21,
    lip,
    758,
    32,
    103 + i,
    fade(g, 0, lip, 0, lip + 32, '#e4a467', '#9f5529', '#904422', '#3c1c12'),
  )
  box(g, 22, lip, 756, 1.6, '#f5d39c')
  box(g, 22, base - 3, 756, 4, '#31140cd9')
  box(
    g,
    22,
    lip,
    756,
    32,
    fade(
      g,
      40,
      0,
      762,
      0,
      '#1b0c0aa8',
      '#fff79813',
      '#340c0c17',
      '#ffd2831a',
      '#230f0bb3',
    ),
  )
  for (const x of [59, 192, 602, 741]) {
    screw(g, x, lip + 15, 3.4, x * y)
    if (i !== 2) {
      path(
        g,
        '#231410bd',
        x,
        base,
        x + 10,
        base,
        x + 12,
        base + 15,
        x + 7,
        base + 17,
        x,
        base + 12,
      )
      line(g, '#99604470', 1, x + 7, base, x + 7, base + 17)
    }
  }
  // Point values on cut slips under little brass clips.
  g.save()
  g.translate(127, lip + 14)
  g.rotate([-0.025, 0.015, -0.014][i])
  box(g, -54, -17, 113, 42, '#21100797')
  box(
    g,
    -56,
    -20,
    111,
    40,
    fade(g, -46, 0, 55, 0, '#d3b986', '#fff4cf', '#fff4ce', '#c09960'),
  )
  const ink = ['#98241c', '#14364a', '#333421'][i]
  g.strokeStyle = ink
  g.lineWidth = 0.94
  g.strokeRect(-53, -17, 105, 34)
  text(g, String(300 - i * 100), -9, -1, 30, ink, 62)
  text(g, '点', 31, 1, 18, ink, 18)
  for (const x of [-46, 45]) screw(g, x, -11, 2.7, i + x * 0.33)
  g.restore()
  return lip
}
function socket(g, x, y) {
  line(g, '#170e0c', 3.7, x - 5, -3, x, y - 47)
  box(g, x - 13, y - 39, 26, 22, fade(g, x - 13, 0, x + 13, 0, ...steel))
  for (let i = 0; i < 3; i++)
    box(g, x - 13, y - 36 + 5 * i, 27, 1.7, '#120905aa')
  box(g, x - 10, y - 19, 20, 15, '#f9a64c')
  oval(g, x, y + 2, 15.5, 17, '#fff4b8')
  oval(g, x, y + 1, 14, 15, '#fffef0')
  g.globalCompositeOperation = 'lighter'
  halo(g, x, y + 4, 154, 144, '#ff5a101f')
  halo(g, x, y + 3, 74, 74, '#ff860e5f')
  halo(g, x, y + 3, 35, 35, '#ffd87c98')
  g.globalCompositeOperation = 'source-over'
}
function cloth(g, rand) {
  // A faded split curtain hung across the rear of the rack.
  box(
    g,
    0,
    0,
    800,
    800,
    fade(
      g,
      0,
      0,
      774,
      0,
      '#111012',
      '#233345',
      '#1c2939',
      '#293740',
      '#17141b',
    ),
  )
  for (let i = 0; i < 6; i++) {
    const x = 57 + 119 * i
    box(g, x, 0, 3, 698, '#08060b68')
    box(g, x + 4, 0, 1, 698, '#ffc67f44')
    for (let j = 0; j < 114; j += 2)
      box(g, x + j, 0, 0.8, 680, rand() > 0.5 ? '#090d1814' : '#fff9c118')
  }
  for (let y = 0; y < 650; y += 1.5) box(g, 42, y, 711, 0.6, '#0d090d32')
  for (let i = 0; i < 870; i++) {
    const x = rand() * 800
    const t = sin(0.057 * x) + 0.8 * cos(0.13 * x) + 0.48 * sin(0.197 * x + 1)
    box(g, x, 0, 4, 698, t > 0 ? '#ffedab07' : '#04041418')
  }
  // Cork marks in the backstop, picked out along their lower edge.
  for (let i = 0; i < 490; i++) {
    const x = 65 + 667 * rand(),
      y = 64 + 606 * rand()
    const r = 0.21 + 2.15 * rand() ** 2
    oval(g, x, y + r * 0.43, r * 1.02, r * 0.8, '#ffd28536')
    oval(g, x, y, r, r, '#0a060971')
  }
  for (const y of shelves) {
    box(
      g,
      50,
      y - 64,
      700,
      55,
      fade(g, 0, y - 64, 0, y - 9, '#0a040400', '#0a04047d'),
    )
    for (let i = 0; i < 2; i++) {
      const x = i ? 640 : 160
      halo(g, x, y - 143, 273, 226, '#ffc9702f')
    }
  }
}
function curtain(g, rand) {
  // Vermilion noren, creased at the stitches. Leave a glimpse of the rail.
  for (let i = 0; i < 6; i++) {
    const x = 43 + i * 119,
      y = 82 + 3 * sin(i * 3)
    g.save()
    g.translate(x, 0)
    path(g, '#0a0608a9', 0, -2, 118, -2, 118, y + 9, 18, y + 15, 3, y + 9)
    const c = fade(
      g,
      0,
      0,
      116,
      0,
      '#55140e',
      '#a62217',
      '#7f170f',
      '#b52419',
      '#992219',
      '#501008',
    )
    path(g, c, 0, 0, 117, 0, 117, y - 3, 102, y, 26, y + 3, 0, y)
    line(g, '#f6986555', 1, 0, y - 6, 39, y - 4, 117, y - 9)
    for (let j = 0; j < 130; j++) {
      const px = rand() * 116
      line(
        g,
        rand() < 0.5 ? '#fff3b012' : '#23080222',
        rand() * 1.3,
        px - 1,
        0,
        px,
        y - 4,
      )
    }
    // Folk archery target and distant hills in the same two screen inks.
    if (i === 1 || i === 4) {
      const ink = '#ffe1a4'
      for (const r of [8, 15, 23]) ring(g, 58, 39, r, 3, ink)
      oval(g, 58, 39, 2, 2, ink)
      const s = i === 1 ? 1 : -1
      line(g, ink, 2.2, 58 - 35 * s, 62, 58 + 23 * s, 24)
      path(g, ink, 58 + 27 * s, 22, 58 + 15 * s, 24, 58 + 20 * s, 33)
      for (let b = 0; b < 3; b++) {
        const x = 58 - (32 - b * 4) * s
        line(g, ink, 2, x, 60 - b * 2.7, x, 53 - b * 2.7)
      }
    }
    if (i === 2 || i === 3) {
      g.save()
      g.translate(60, 37)
      g.scale(1.13, 1)
      g.rotate(i === 2 ? -0.052 : 0.025)
      text(g, i === 2 ? '射' : '的', 2, 3, 64, '#3f0c09', 82)
      text(g, i === 2 ? '射' : '的', 0, 0, 64, '#ffecbf', 82)
      g.restore()
    }
    g.restore()
  }
  box(g, 40, 0, 720, 14, fade(g, 0, 0, 0, 14, '#260903cc', '#26090300'))
  for (const x of [132, 668]) socket(g, x, 51)
}
function post(g, x, sign) {
  g.save()
  g.translate(x, 0)
  g.scale(sign, 1)
  box(g, -10, 0, 36, 741, '#120b09')
  path(
    g,
    fade(g, 18, 0, 74, 0, '#170c09', '#5d2f1d', '#3f2114', '#150c0bd4'),
    11,
    0,
    75,
    0,
    75,
    700,
    8,
    718,
  )
  g.save()
  g.translate(42, -6)
  g.rotate(pi * 0.5)
  plank(
    g,
    0,
    0,
    720,
    38,
    sign === 1 ? 433 : 182,
    fade(g, 0, 0, 0, 35, '#d79551', '#814728', '#592c16', '#8f522b'),
  )
  g.restore()
  line(g, '#fed39677', 2, 42, 0, 42, 710)
  for (const y of shelves) {
    box(g, 12, y + 17, 29, 37, fade(g, 14, 0, 39, 0, ...steel))
    screw(g, 26, y + 25, 3.7, 0.21 * y)
    screw(g, 26, y + 46, 4, 0.85 * y)
  }
  g.restore()
}
function trim(g) {
  // Cotton apron below the bottom shelf and a polished counter in front.
  box(g, 0, 675, 800, 125, '#631d15')
  for (let i = 0; i < 10; i++) {
    g.save()
    g.translate(i * 83 - 16, 0)
    path(g, i % 2 ? '#dfc7a0' : '#af291d', 2, 678, 86, 678, 82, 777, -7, 777)
    box(
      g,
      0,
      678,
      83,
      90,
      fade(
        g,
        0,
        0,
        83,
        5,
        '#1805074d',
        '#00000000',
        '#f4d8b31f',
        '#1d090a61',
        '#23070924',
      ),
    )
    g.restore()
  }
  box(
    g,
    0,
    680,
    800,
    72,
    fade(g, 0, 680, 0, 748, '#090607f7', '#1606067c', '#2f0c0755'),
  )
  plank(
    g,
    0,
    744,
    800,
    56,
    25,
    fade(g, 0, 744, 0, 800, '#dc9858', '#97613d', '#572a19'),
  )
  box(g, 0, 743, 800, 2, '#ffdb9f')
  halo(g, 492, 792, 208, 32, '#150812cc')
  // A handwritten note tucked against the counter.
  g.save()
  g.translate(141, 743)
  g.rotate(-0.051)
  box(g, -100, -23, 211, 55, '#2b1006aa')
  box(
    g,
    -104,
    -28,
    208,
    56,
    fade(g, 0, -28, 0, 28, '#bf9e68', '#fff3c8', '#e2bd82'),
  )
  const ink = '#681c15'
  text(g, 'ど真ん中', -46, -1, 21, '#3a2014', 95)
  text(g, '＋50', 37, -3, 35, ink, 74)
  text(g, '点', 82, 1, 19, ink, 21)
  line(g, ink, 1.4, -91, 14, 92, 14)
  g.restore()
  halo(g, 678, 794, 142, 27, '#120807cb')
  // A shallow, scratched brass tray for the spare plugs.
  path(g, '#46230d', 576, 756, 766, 756, 806, 806, 551, 806)
  path(
    g,
    fade(g, 0, 757, 0, 801, '#fcdb9a', '#7c4618', '#382018', '#96714a'),
    575,
    755,
    766,
    755,
    805,
    802,
    552,
    802,
  )
  path(g, '#280f0a', 582, 763, 759, 763, 789, 799, 565, 799)
  line(g, '#fce8bc', 1.5, 558, 798, 578, 755, 766, 755, 801, 802)
}
export function booth() {
  return paint(
    800,
    800,
    (g) => {
      const rand = random(23102)
      cloth(g, rand)
      for (const s of [-1, 1]) post(g, s === 1 ? 0 : 800, s)
      trim(g)
      shelves.forEach((y, i) => shelf(g, y, i))
      for (const y of shelves.slice(0, 2)) {
        g.save()
        g.translate(0, y - shelves[0])
        box(g, 72, 237, 656, 11, fade(g, 0, 237, 0, 249, ...steel))
        for (let j = 0; j < 86; j++)
          line(g, '#0e0806a9', 1.3, 76 + j * 7.58, 244, 79 + j * 7.58, 248)
        for (const x of [67, 733]) {
          box(g, x - 8, 222, 16, 28, fade(g, x - 7, 0, x + 8, 0, ...steel))
          screw(g, x, 230, 4, 0.4)
        }
        g.restore()
      }
      curtain(g, rand)
      box(
        g,
        0,
        0,
        800,
        800,
        fade(
          g,
          0,
          0,
          800,
          0,
          '#0d0505a1',
          [0.13, '#12060500'],
          [0.87, '#12060500'],
          '#140807bc',
        ),
      )
      box(
        g,
        0,
        0,
        800,
        800,
        glow(g, 400, 376, 565, '#2c090300', [0.66, '#20080300'], '#0b040557'),
      )
      grain(g, 15)
    },
    1.3,
  )
}
export function truck(g, x, y) {
  g.save()
  g.translate(x, y - 6)
  for (const u of [-31, 31]) {
    oval(g, u, 1, 8, 8, '#100904')
    oval(
      g,
      u,
      0,
      6.6,
      6.6,
      fade(g, 0, -6, 0, 6, '#fae0ac', '#6b6054', '#1b1816'),
    )
    screw(g, u, -0.2, 3, -0.086 * x)
  }
  box(g, -48, -8, 96, 7, fade(g, 0, -8, 0, -1, '#f5cf85', '#87431b', '#311307'))
  box(g, -48, -9, 96, 1, '#eed4a3')
  g.restore()
}

// Viewed along the barrel of a spring-driven festival cork rifle. The fore-end
// widens towards the camera. A dark blade and two brass beads form the sight.
export function barrel() {
  return paint(
    208,
    354,
    (g) => {
      const rand = random(402)
      g.translate(104, 19)
      function cap(x, y, w, h, stops, edge = '#ffdf92') {
        oval(g, x, y + h * 0.5, w, w * 0.24, '#191413')
        box(
          g,
          x - w,
          y - h / 2,
          w * 2,
          h,
          fade(g, x - w, 0, x + w, 0, ...stops),
        )
        oval(
          g,
          x,
          y - h * 0.5,
          w,
          w * 0.25,
          fade(g, x - w, 0, x + w, 0, ...stops),
        )
        g.beginPath()
        g.ellipse(x, y - h * 0.5, w, w * 0.25, 0, 0, pi)
        g.strokeStyle = edge
        g.lineWidth = 0.87
        g.stroke()
      }
      const brass = [
        '#412310',
        '#8b4a1a',
        '#dfa45a',
        '#fff2bb',
        '#a96828',
        '#532409',
        '#ce8c47',
        '#66300e',
      ]
      // Walnut fore-end, including the metal binding and rubbed ridge.
      g.save()
      g.beginPath()
      g.moveTo(-19, 76)
      g.quadraticCurveTo(-31, 88, -35, 124)
      g.lineTo(-84, 340)
      g.lineTo(84, 340)
      g.lineTo(33, 124)
      g.quadraticCurveTo(30, 85, 19, 76)
      g.closePath()
      g.clip()
      box(
        g,
        -80,
        70,
        160,
        280,
        fade(
          g,
          -45,
          100,
          48,
          110,
          '#1f0e0b',
          '#99512b',
          '#6f2810',
          '#360f07',
          '#411407',
          '#97350f',
          '#32130b',
        ),
      )
      for (let j = 0; j < 95; j++) {
        const u = (rand() - 0.5) * 94
        g.beginPath()
        g.moveTo(u * 0.6, 66)
        g.bezierCurveTo(
          u * 1.23,
          163,
          u * 0.86 + 5 * rand(),
          164,
          u * 2.35 + 30 * rand(),
          344,
        )
        g.strokeStyle = j % 3 ? '#1703074d' : '#f594404d'
        g.lineWidth = 0.26 + rand() * 1.4
        g.stroke()
      }
      for (const s of [-1, 1]) {
        line(g, '#fecb92b0', 2.3, s * 32, 115, s * 76, 343)
        line(g, '#2f0b06b0', 0.95, s * 29, 116, s * 71, 337)
      }
      g.restore()
      cap(0, 119, 36, 19, steel)
      cap(0, 115, 36.5, 4, brass)
      for (const x of [-29, 29]) screw(g, x, 119, 3.1, x * 0.4)
      path(g, '#150e0e', -13, 0, 13, 0, 51, 339, -51, 339)
      for (let j = 0; j < 35; j++) {
        const y = j * 10,
          a = 13 + j * 1.07,
          b = a + 1.15
        path(
          g,
          fade(
            g,
            -a,
            0,
            a,
            0,
            '#16151a',
            '#34333b',
            '#c2b69f',
            '#5e5e61',
            '#292c33',
            '#28262a',
            '#13151b',
            '#494449',
            '#8d7254',
            '#231c16',
          ),
          -a,
          y,
          a,
          y,
          b,
          y + 10.4,
          -b,
          y + 10.4,
        )
      }
      for (let i = 0; i < 153; i++) {
        const y = rand() * 323,
          x = (13 + y * 0.107) * (rand() * 1.92 - 0.96)
        line(
          g,
          i % 3 ? '#130f0f7b' : '#e1c99e84',
          0.2 + rand() * 0.63,
          x,
          y,
          x + 0.5,
          y + rand() * 4,
        )
      }
      cap(0, 4, 15, 9, brass)
      cap(0, 13, 15.7, 6, steel)
      cap(0, 35, 18, 12, steel)
      cap(0, 39, 18.5, 3.1, brass)
      cap(0, 148, 31, 12, steel)
      cap(0, 167, 33, 21, brass)
      cap(0, 171, 33.6, 6, steel)
      cap(0, 232, 46, 97, steel)
      for (const y of [199, 204, 256, 261]) cap(0, y, 46.6, 2.5, brass)
      // Blade front sight and a lacquered ivory bead.
      path(g, '#17171a', -5, 31, -2.7, -8, 2.7, -8, 5, 31, 0, 33)
      box(g, -1.8, -6, 1.6, 29, '#595043')
      oval(
        g,
        0,
        -6,
        3.5,
        3.55,
        glow(g, -0.87, -7.1, 5, '#fff5be', '#e7a951', '#48301e'),
      )
      // Rear notch with a pair of adjustment screws.
      path(
        g,
        '#151315',
        -29,
        197,
        -26,
        159,
        -10,
        159,
        0,
        174,
        10,
        159,
        26,
        159,
        30,
        197,
        0,
        203,
      )
      line(g, '#cbc2a9', 1.6, -26, 159, -10, 159, 0, 174, 10, 159, 26, 159)
      for (const x of [-18, 18]) screw(g, x, 171, 4.3, x * 0.63)
      crest(g, 0, 232, 15, '#d4a560', '#695740')
      grain(g, 9, 627)
    },
    1.36,
  )
}

export function corkPlug() {
  return paint(
    28,
    39,
    (g) => {
      g.translate(14, 19.5)
      const rand = random(105)
      path(
        g,
        fade(
          g,
          -12,
          0,
          12,
          0,
          '#70401a',
          '#e6b276',
          '#e2a867',
          '#ac713d',
          '#602d11',
        ),
        -12,
        -13,
        12,
        -13,
        10,
        13,
        -10,
        13,
      )
      oval(g, 0, 13, 10, 4.9, '#76401e')
      oval(g, 0, -13, 12, 5.5, fade(g, 0, -17, 0, -8, '#ffe0a0', '#c7965b'))
      for (let i = 0; i < 248; i++) {
        const x = rand() * 18 - 9,
          y = rand() * 29 - 15
        oval(
          g,
          x,
          y,
          0.2 + rand() * 0.95,
          0.07 + rand() * 0.55,
          i % 4 ? '#52270c87' : '#ffeaa095',
          rand() * 0.43,
        )
      }
      line(g, '#ffeaa799', 0.7, -11.6, -11.47, -10, 12)
      grain(g, 18)
    },
    2,
  )
}
export function spares(g, image, n) {
  for (let j = 0; j < n; j++) {
    g.save()
    const x = 607 + 40 * j,
      y = 776 + sin(j * 1.76) * 4
    halo(g, x, y + 7, 29, 15, '#120604e7')
    g.translate(x, y)
    g.rotate(-0.95 + j * 0.43)
    g.drawImage(image, -12, -17, 24, 34)
    g.restore()
  }
}
