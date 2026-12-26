import {
  sheet,
  random,
  oval,
  path,
  line,
  linear,
  halo,
  grain,
  tau,
} from './bellsInk.js'

const { sin, cos } = Math
function mountain(g, rand, points, c, t) {
  g.fillStyle = c
  g.beginPath()
  g.moveTo(0, 800)
  let y = points[0]
  for (let x = 0; x < 800; x++) {
    const u = (x * (points.length - 1)) / 800,
      k = u | 0
    const target = points[k] + (points[k + 1] - points[k]) * (u - k)
    y += (target - y) * 0.33 + (rand() - 0.5) * t * 0.7
    g.lineTo(x, y - t * rand())
  }
  g.lineTo(800, 800)
  g.closePath()
  g.fill()
}
function kiln(g, x, y, s, rand) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  g.fillStyle = '#1c1c29'
  g.fillRect(-97, 0, 195, 159)
  g.fillStyle = '#2d2b3b'
  g.fillRect(-82, -19, 158, 59)
  for (let i = 0; i < 6; i++) {
    const a = -76 + i * 26
    g.fillStyle = rand() > 0.48 ? '#ffac65' : '#e27034'
    g.fillRect(a, 47, 20, 69)
    g.fillStyle = '#743727'
    g.fillRect(a, 68, 20, 2)
    g.fillRect(a + 9, 47, 2, 69)
  }
  path(
    g,
    'M-122 21 Q-72 12 -57 -26 L43 -26 Q64 7 130 22 L120 28 L-112 29Z',
    '#181926',
  )
  for (let i = 0; i < 9; i++)
    line(
      g,
      'M' + (-110 + 27 * i) + ' 19 L' + (-57 + 13 * i) + ' -24',
      '#373342',
      3.5,
    )
  line(g, 'M-64 -26 H49', '#0b0c16', 5)
  g.restore()
}
function lantern(g, x, y, s, glow) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  if (glow) halo(g, 0, 0, 149, '#ff6c1da3', '#ff571200')
  const skin = linear(
    g,
    -61,
    0,
    61,
    0,
    [0, '#923220'],
    [0.18, '#f45d31'],
    [0.55, '#ffb261'],
    [0.8, '#f66b34'],
    [1, '#991a10'],
  )
  path(g, 'M-35 -77 C-76 -66 -76 66 -35 77 H35 C76 66 76 -66 35 -77Z', skin)
  for (let i = -12; i <= 12; i++) {
    const y = i * 6,
      w = 63 - 0.0041 * y * y
    line(
      g,
      'M' + -w + ' ' + y + ' q' + w + ' ' + i * 0.63 + ' ' + 2 * w + ' 0',
      '#73201874',
      1.8,
    )
  }
  halo(g, 11, -3, 67, '#ffedabcc', '#ff860000')
  for (let y of [-79, 68]) {
    g.fillStyle = '#1b131d'
    g.fillRect(-36, y, 72, 11)
  }
  line(g, 'M0 -80 V-400', '#271a22', 2)
  g.restore()
}
function village(rand) {
  const g = sheet(800, 800, 1)
  g.fillStyle = linear(
    g,
    0,
    0,
    0,
    800,
    [0, '#0f2148'],
    [0.23, '#525780'],
    [0.357, '#bf807a'],
    [0.43, '#ffad63'],
    [0.5, '#923555'],
    [0.88, '#101318'],
    [1, '#04020a'],
  )
  g.fillRect(0, 0, 800, 800)
  halo(g, 330, 354, 310, '#fff0a06b', '#ffdd9200')
  for (let i = 0; i < 320; i++) {
    const x = rand() * 800,
      y = 160 + rand() * 192
    oval(
      g,
      x,
      y,
      17 + rand() ** 2 * 162,
      1 + rand() * 5,
      rand() > 0.45 ? '#ffeb9822' : '#40305321',
      -0.047,
    )
  }
  mountain(
    g,
    rand,
    [265, 291, 268, 312, 311, 331, 350, 323, 329, 290, 298, 209, 277, 251, 285],
    '#875369',
    8,
  )
  mountain(
    g,
    rand,
    [
      223, 218, 276, 302, 309, 351, 342, 367, 372, 385, 376, 375, 341, 297, 225,
      228, 275, 259, 271, 242, 320,
    ],
    '#583e58',
    14,
  )
  mountain(
    g,
    rand,
    [
      290, 281, 338, 331, 342, 365, 398, 386, 410, 425, 430, 400, 394, 397, 374,
      364, 371, 340, 329, 287, 307,
    ],
    '#2a2b41',
    14,
  )
  mountain(
    g,
    rand,
    [
      336, 354, 376, 378, 408, 425, 451, 465, 438, 471, 460, 452, 427, 418, 414,
      391, 350,
    ],
    '#111f31',
    17,
  )
  // Brick chimneys and tiny warm openings of the kilns at evening.
  for (const [x, y, w] of [
    [72, 329, 18],
    [378, 383, 13],
    [562, 368, 19],
    [732, 318, 21],
  ]) {
    path(
      g,
      'M' + x + ' ' + y + ' l' + w + ' 0 l7 157 h-' + (w + 14) + ' Z',
      '#1f1522',
    )
    g.fillStyle = '#382733'
    g.fillRect(x - 1, y, w + 2, 4)
    for (let j = 0; j < 18; j++) {
      g.fillStyle = '#c2774a4d'
      g.fillRect(x, y + 8 + j * 7, w * 0.33, 4)
    }
  }
  for (let j = 0; j < 3; j++)
    for (let i = -1; i < 7; i++) {
      kiln(
        g,
        i * 151 + rand() * 91,
        459 + 91 * j + rand() * 36,
        0.64 + 0.29 * j,
        rand,
      )
    }
  for (let i = 0; i < 11; i++) {
    const x = i * 83 - 13
    lantern(g, x, 423 + 42 * sin(i * 0.75), 0.16 + rand() * 0.14, true)
  }
  // A pair of out-of-focus lanterns frame the nearby porch.
  lantern(g, -12, 246, 1.72, true)
  lantern(g, 829, 236, 1.91, true)
  for (let side of [0, 1]) {
    g.save()
    if (side) {
      g.translate(800, 0)
      g.scale(-1, 1)
    }
    line(g, 'M-33 7 Q63 12 237 139', '#1b151e', 12)
    for (let i = 0; i < 111; i++) {
      const x = rand() * 259,
        y = x * 0.43 + rand() * 61
      oval(
        g,
        x,
        y,
        5 + rand() * 13,
        19 + rand() * 24,
        rand() > 0.36 ? '#0f1923' : '#263238',
        rand() * tau,
      )
    }
    g.restore()
  }
  return g.canvas
}

function beam(g, rand) {
  g.fillStyle = linear(
    g,
    0,
    0,
    0,
    79,
    [0, '#231817'],
    [0.13, '#603d2b'],
    [0.38, '#4f3024'],
    [0.52, '#391e14'],
    [0.87, '#251317'],
    [1, '#0f0711'],
  )
  g.fillRect(0, 0, 800, 69)
  for (let i = 0; i < 1320; i++) {
    const x = rand() * 935 - 186,
      y = rand() * 67,
      L = rand() * 204
    line(
      g,
      'M' +
        x +
        ' ' +
        y +
        ' q' +
        L * 0.63 +
        ' ' +
        (rand() - 0.5) * 3 +
        ' ' +
        L +
        ' ' +
        (rand() - 0.5) * 3,
      rand() < 0.41 ? '#e38d4c23' : '#0804032e',
      rand() * 0.85 + 0.16,
    )
  }
  for (const x of [192, 456, 633]) {
    const y = rand() * 26 + 25
    oval(g, x, y, 9, 2.5, '#1a0b0879')
    for (let j = 0; j < 9; j++) {
      const p = new Path2D()
      p.ellipse(
        x,
        y,
        j * 5 + 10,
        j * 0.89 + 3,
        0.02,
        rand() * 1.5,
        4.6 + rand() * 1.5,
      )
      line(g, p, j % 2 ? '#1a060950' : '#ffae7219', 0.8 + rand())
    }
  }
  for (const x of [98, 298, 498, 698]) {
    g.fillStyle = '#160f0d82'
    g.fillRect(x - 7, 0, 19, 69)
    for (let i = 0; i < 3; i++) {
      const u = x - 5 + i * 5
      const cord = linear(
        g,
        u - 2.7,
        0,
        u + 2.7,
        0,
        [0, '#2f1a17'],
        [0.2, '#cca874'],
        [0.77, '#684028'],
        [1, '#251513'],
      )
      line(g, 'M' + u + ' -2 V58 Q' + u + ' 74 ' + (x + 2) + ' 74', cord, 5.4)
      for (let j = 0; j < 18; j++)
        line(g, 'M' + (u - 2) + ' ' + j * 3.5 + ' l4 2', '#241917bf', 0.88)
    }
    oval(g, x + 2, 72, 9.4, 3.8, '#291a14')
    oval(
      g,
      x + 2,
      71,
      8.7,
      2.7,
      linear(
        g,
        x - 7,
        71,
        x + 11,
        71,
        [0, '#301d0e'],
        [0.3, '#ffcc72'],
        [0.5, '#664129'],
        [0.9, '#302218'],
      ),
    )
  }
}

export function evening() {
  const rand = random(412351)
  const g = sheet(800, 800, 1.5)
  g.filter = 'blur(4.2px)'
  g.drawImage(village(rand), 0, 0, 800, 800)
  g.filter = 'none'
  // Warm defocused lamps, intentionally concentrated below the skyline.
  for (let i = 0; i < 80; i++) {
    const x = rand() * 800,
      y = 388 + rand() ** 0.79 * 262,
      s = rand() ** 2
    halo(g, x, y, 16 + 87 * s, '#ff5e1642', '#ff5b1300')
    oval(
      g,
      x,
      y,
      2 + s * 12,
      2 + s * 12,
      rand() > 0.39 ? '#ffb25299' : '#fffbc1a6',
    )
  }
  g.fillStyle = linear(
    g,
    0,
    54,
    0,
    800,
    [0, '#100a18ae'],
    [0.34, '#21091d03'],
    [0.67, '#0a0a2035'],
    [0.775, '#08071456'],
    [0.892, '#060713cf'],
    [1, '#070911fe'],
  )
  g.fillRect(0, 0, 800, 800)
  beam(g, rand)
  grain(g, 13)
  return g.canvas
}
