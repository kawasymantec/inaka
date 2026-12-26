// Overglaze painted on the family wind chime. The design repeats three
// times around the body. U = 0 and 1 meet in the middle of the front panel.
import {
  grain,
  line,
  linear,
  oval,
  path,
  random,
  tau,
} from '../fair/bellsInk.js'
const blue = '#163d78',
  cobalt = '#356ca6',
  water = '#7198bc'
const red = '#b43929',
  white = '#f7f6ee'
const ochre = '#dfa940'

function draw(c, x, y, angle, scale, f) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  f()
  c.restore()
}
function ripples(c, x, y, s) {
  draw(c, x, y, 0, s, () => {
    line(
      c,
      'M-58 -2 Q-27 -10 14 -5 Q46 -1 8 5 Q-19 8 -31 7 M-16 -2 Q-2 -4 14 -1 M38 -2 Q64 0 34 5',
      water,
      1.2,
    )
    line(c, 'M-46 1 Q-43 -2 -36 -2 M27 -7 L35 -6', blue, 0.9)
  })
}
function maple(c, accent) {
  ripples(c, -40, 43, 1.08)
  ripples(c, 32, 7, 0.91)
  for (const [x, y, a, s, ink, fill] of [
    [35, 14, 0.67, 0.86, red, '#e57f3d'],
    [-46, -11, -0.47, 0.71, blue, water],
    [4, 41, -1.33, 0.44, blue, cobalt],
  ])
    draw(c, x, y, a, s, () => {
      line(c, 'M0 0 Q-5 31 -28 46', ink, 1.9)
      const wash = linear(c, 0, -72, 0, 0, [0, ink], [0.42, fill], [1, ink])
      for (let i = -3; i <= 3; i++)
        draw(c, 0, 0, i * 0.695, 1.05 - 0.05 * i * i, () => {
          path(
            c,
            'M0 6 L-14 -11 L-9 -10 L-18 -23 L-11 -21 L-18 -33 L-11 -28 L-15 -45 L-10 -41 L-11 -53 L-6 -49 L0 -72 L6 -49 L10 -52 L10 -41 L16 -46 L13 -29 L17 -34 L12 -21 L17 -24 L10 -10 L14 -11Z',
            wash,
            ink,
            1.3,
          )
          line(c, 'M0 3 L-1 -57 M0 -16 L-10 -31 M0 -32 L9 -44', accent, 1.17)
        })
    })
}

function plovers(c, accent) {
  for (const [x, y, a, s] of [
    [-28, -17, -0.12, 1],
    [50, 13, 0.23, 0.71],
  ])
    draw(c, x, y, a, s, () => {
      path(c, 'M-41 -3 L-55 0 L-38 4Z', red, red, 0.85)
      path(c, 'M-8 -4 Q-22 -17 -14 -38 Q-4 -35 18 -3', water, blue, 1.67)
      path(
        c,
        'M-42 0 Q-36 -18 -13 -11 Q-3 -5 5 -12 Q28 -39 42 -31 Q35 -8 21 0 Q31 8 50 6 Q44 18 36 19 L9 14 Q-30 27 -42 0Z',
        blue,
        blue,
        1.19,
      )
      path(c, 'M-38 2 Q-18 1 -4 15 Q-26 19 -38 2', white)
      line(c, 'M12 0 Q28 -16 32 -21 M15 4 L27 -7', accent, 1.54)
      oval(c, -31, -6, 2.65, 2.65, white)
    })
  ripples(c, -38, 32, 1)
  ripples(c, 50, 49, 0.8)
  line(c, 'M31 -39 Q54 -56 83 -44 M44 -41 Q51 -45 70 -44', cobalt, 1.2)
}
function lotus(c, accent) {
  ripples(c, -31, 45, 0.87)
  // Echo the blue lotus on the plate fragment found in the rice paddies.
  line(
    c,
    'M0 56 Q-4 31 0 5 M0 56 Q45 43 58 19 M0 56 Q-40 48 -55 18',
    blue,
    2.11,
  )
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    path(c, 'M36 31 Q59 -11 84 9 C115 36 65 49 53 29Z', water, blue, 1.7)
    for (let i = 0; i < 6; i++)
      line(c, `M63 23 Q${74 + i} ${5 + i * 6} 84 ${12 + i * 4}`, blue, 1.02)
    c.restore()
  }
  for (const j of [-3, 3, -2, 2, -1, 1, 0])
    draw(c, 0, 15, 0.406 * j, 1, () => {
      path(
        c,
        'M0 0 Q-31 -25 -9 -57 Q-3 -67 0 -74 Q31 -33 13 -12Z',
        linear(
          c,
          0,
          -71,
          0,
          -3,
          [0, blue],
          [0.17, cobalt],
          [0.61, '#d8e6e7'],
          [1, water],
        ),
        blue,
        1.8,
      )
      for (let k = -2; k <= 2; k++)
        line(
          c,
          `M0 -5 Q${10 * k} -31 0 -63`,
          k === 0 ? accent : '#133f8384',
          0.88,
        )
    })
  oval(c, 0, 12, 12, 5.4, accent)
  for (let k = -3; k <= 3; k++)
    oval(c, k * 3.088, 12 + Math.cos(k) * 2, 1, 1.27, blue)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    path(c, 'M2 21 Q36 -4 55 0 Q31 32 2 21', water, blue, 2)
    line(c, 'M9 19 Q29 19 50 3', white, 0.9)
    c.restore()
  }
}
function cherry(c, accent) {
  path(
    c,
    'M-102 42 Q-61 14 -30 8 C2 2 45 -36 78 -41 Q43 -40 5 -17 Q-14 -3 -39 3 Q-68 13 -102 34Z',
    blue,
  )
  line(
    c,
    'M-67 23 Q-74 -14 -50 -38 M-34 8 Q-19 -25 -28 -38 M3 -10 Q6 17 41 25 Q55 27 68 47',
    blue,
    1.9,
  )
  for (const [x, y, a] of [
    [-71, 7, -2.21],
    [-40, 2, 2.1],
    [6, 2, 1.04],
    [49, -33, -0.54],
    [48, 30, 0.42],
  ])
    draw(c, x, y, a, 0.095 * Math.sin(x) + 0.91, () => {
      path(c, 'M0 0 Q18 -29 48 -9 Q22 7 0 0', water, blue, 1.45)
      line(c, 'M1 0 Q15 -10 42 -9', blue, 1.47)
    })
  for (const [x, y, s] of [
    [-25, -9, 1],
    [-65, 26, 0.52],
    [42, -24, 0.67],
    [37, 28, 0.42],
  ])
    draw(c, x, y, 0.51, s, () => {
      for (let j = 0; j < 5; j++) {
        c.rotate(tau / 5)
        path(
          c,
          'M0 6 Q-35 -23 -5 -43 L0 -35 L6 -44 Q31 -29 0 6',
          linear(
            c,
            0,
            -40,
            0,
            -4,
            [0, '#efb8b2'],
            [0.48, '#fff5e4'],
            [1, '#c84536'],
          ),
          red,
          1.4,
        )
        for (let k = -1; k <= 1; k++) {
          line(c, `M0 0 Q${6 * k} -9 ${k * 7} -16`, red, 1)
          oval(c, k * 7, -17, 1.9, 2.36, accent)
        }
      }
      oval(c, 0, 0, 4.1, 4.6, red)
    })
}

export function bellInk(c, motif, gold) {
  c.save()
  c.scale(c.canvas.width / 600, c.canvas.height / 200)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    200,
    [0, '#e2ebe3'],
    [0.34, white],
    [0.89, '#f4f2e8'],
    [1, '#c4d9db'],
  )
  c.fillRect(0, 0, 600, 200)
  for (const [y, w, col] of [
    [31, 5, blue],
    [40, 1.7, cobalt],
    [164, 1.4, blue],
    [169, 4.1, blue],
    [181, 2.3, red],
  ]) {
    c.fillStyle = col
    c.fillRect(0, y, 600, w)
  }
  const pattern =
    { 楓: maple, 千鳥: plovers, 蓮: lotus, 山桜: cherry }[motif] || maple
  for (let i = 0; i <= 3; i++)
    draw(c, i * 200, 108, 0, 0.948, () => pattern(c, gold ? ochre : white))
  for (let j = 0; j < 60; j++) {
    oval(c, j * 10 + 5, 22, 2.36, 3.23, cobalt)
    if (gold) {
      oval(c, j * 10 + 5, 176.8, 1.58, 1.59, ochre)
      path(c, `M${j * 10} 45 l5 7 5 -7Z`, ochre)
    }
  }
  if (gold) {
    c.fillStyle = ochre
    c.fillRect(0, 27, 600, 3.12)
    c.fillRect(0, 186, 600, 7)
  }
  c.restore()
  grain(c, 14)
}

// Each kana occupies a square of 36 units. Two uneven vertical lines in
// soft pencil keep the words legible without relying on a calligraphic font.
const note = {
  じ: 'M10 5 C13 16 3 43 30 24 M21 6 L24 10 M26 4 L29 7',
  い: 'M7 8 Q5 18 11 28 L16 21 M24 9 Q28 13 30 21',
  ち: 'M4 11 Q18 12 27 7 M16 3 Q13 15 10 21 C29 10 36 28 13 31',
  ゃ: 'M3 20 C30 3 37 24 19 21 M10 10 Q17 24 19 31 M16 5 L20 7',
  ん: 'M18 4 Q9 23 6 29 C11 22 17 11 18 23 Q22 38 32 20',
  と: 'M11 5 Q13 14 17 16 M27 10 C8 18 -2 32 29 29',
  '、': 'M8 8 Q14 10 18 16',
  も: 'M7 9 L23 11 M7 18 Q15 21 24 19 M18 4 C16 13 5 32 20 31 Q32 29 27 19',
  う: 'M14 4 L23 6 M7 15 Q36 2 18 31',
  ど: 'M9 5 Q10 14 15 17 M24 11 C-2 22 3 32 27 29 M23 4 L26 8 M29 3 L31 6',
}
export function wish(c, w, h) {
  const rnd = random(109)
  c.save()
  c.scale(w / 128, h / 416)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = linear(
    c,
    0,
    0,
    120,
    64,
    [0, '#eeb645'],
    [0.6, '#fee380'],
    [1, '#f9cd55'],
  )
  c.fillRect(0, 0, 128, 416)
  // Fibres and faded creases from Tama carrying the slip across the bridge.
  for (let i = 0; i < 2000; i++)
    oval(
      c,
      rnd() * 128,
      rnd() * 416,
      0.11 + 0.27 * rnd(),
      rnd() * 5,
      rnd() < 0.38 ? '#fff7bf66' : '#693f1618',
      rnd() * tau,
    )
  for (let i = 0; i < 8; i++) {
    const y = 416 * rnd()
    const d = `M-8 ${y} Q${rnd() * 80} ${y + 11} 141 ${y + 52 * rnd() - 27}`
    line(c, d, '#74562222', 1.54)
    c.save()
    c.translate(0, -0.7)
    line(c, d, '#fff4c072', 0.69)
    c.restore()
  }
  oval(c, 64, 16, 9, 9, '#fdf5cb9d')
  oval(c, 64, 16, 3.7, 3.7, '#745027')
  const column = (text, x, y) => {
    for (const letter of text) {
      const comma = letter === '、'
      draw(
        c,
        x + 4 * rnd() + (comma ? 10 : 0),
        y + 3 * rnd() - (comma ? 12 : 0),
        rnd() * 0.18 - 0.09,
        letter === 'ゃ' ? 0.8 : 1,
        () => {
          line(c, note[letter], '#66502088', 3.48)
          line(c, note[letter], '#242329', 2.43 + rnd() * 0.39)
        },
      )
      y += 53.4 + rnd() * 4
    }
  }
  column('じいちゃんと、', 70, 38)
  column('もういちど', 15, 62)
  // Minato signs his name in red by the end of the second column.
  draw(c, 34, 369, -0.09, 1, () => {
    c.strokeStyle = '#a63c28'
    c.lineWidth = 1.64
    c.strokeRect(-16, -16, 32, 32)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 24px "Yu Mincho","Noto Serif CJK JP",serif'
    c.fillStyle = '#9f301e'
    c.fillText('湊', 0, 1)
  })
  c.restore()
  grain(c, 25)
}
