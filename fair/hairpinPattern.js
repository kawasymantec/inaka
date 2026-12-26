// One equatorial repeat on each face of the ceramic bead. The painting is
// made in a private canvas only when its pin is equipped for the first time.
const { PI, sin, cos } = Math
const tau = 2 * PI
const ivory = '#fffae5'
const blue = '#173d7b'
const silver = '#ededf5'
const gold = '#dfb863'

export function enamel(id) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d', { willReadFrequently: true })
  let seed = 20001 + id
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function paint(d, fill, stroke, width = 1) {
    const path = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      g.fillStyle = fill
      g.fill(path)
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke(path)
    }
  }
  const line = (d, color, width) => paint(d, null, color, width)
  function dot(x, y, rx, fill, ry = rx, angle = 0) {
    const path = new Path2D()
    path.ellipse(x, y, rx, ry, angle, 0, tau)
    paint(path, fill)
  }
  function at(x, y, s, angle, draw) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.scale(s, s)
    draw()
    g.restore()
  }
  function shade(r, ...colors) {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r)
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c))
    return grad
  }
  function leaf(x, y, s, angle, c1, c2, vein) {
    at(x, y, s, angle, () => {
      paint(
        'M0 0 C-28 -14 -22 -49 8 -83 C10 -60 41 -31 0 0',
        shade(80, c1, c2),
        vein,
        1.6,
      )
      paint('M1 0 Q-6 -32 8 -83 Q-2 -34 4 -2', vein)
      for (let i = 0; i < 4; i++) {
        const y = -12 - i * 11
        line(
          'M1 ' + y + ' q6 -1 13 -15 M1 ' + y + ' q-5 -2 -13 -11',
          vein,
          0.95,
        )
      }
    })
  }
  // Sometsuke. The dark wash bleeds out towards the rim, leaving five
  // unpainted veins and a translucent white throat.
  function morning(x, y, s, angle) {
    at(x, y, s, angle, () => {
      const bell = new Path2D()
      for (let i = 0; i <= 100; i++) {
        const a = (tau * i) / 100
        const r =
          101 +
          6 * cos(5 * a) -
          2 * cos(10 * a) +
          1.7 * sin(7 * a) +
          0.7 * sin(23 * a)
        bell.lineTo(r * cos(a), r * sin(a))
      }
      bell.closePath()
      paint(
        bell,
        shade(108, ivory, '#adccd9', '#416fae', '#17409a', '#0b3276'),
        blue,
        2,
      )
      g.clip(bell)
      for (let i = 0; i < 5; i++)
        at(0, 0, 1, (i * tau) / 5, () => {
          paint(
            'M0 -12 C27 -3 81 -11 107 1 C68 -2 66 9 0 16',
            shade(108, '#fffef4', '#e5edf3', '#97b4d5'),
          )
          for (let n = 0; n < 11; n++) {
            const shift = n * 4 - 20
            line(
              'M20 0 Q67 ' + shift + ' 113 ' + shift * 3.15,
              n % 3 === 1 ? '#dae9fa63' : '#16377855',
              0.8 + rand(),
            )
          }
          line('M32 16 Q75 24 86 70', '#cde1fe5c', 2.4)
          paint('M0 0 Q52 -2 104 1 Q71 2 0 4', ivory)
        })
      dot(0, 0, 26, shade(26, '#516a71', '#fcfff4', '#f6fffd00'))
      for (let i = 0; i < 7; i++)
        at(0, 0, 1, (i * tau) / 7, () => dot(5, 0, 4, '#ecdf9c', 2))
    })
  }
  function asagao() {
    for (const flip of [-1, 1]) {
      at(0, 0, 1, flip < 0 ? PI : 0, () => {
        line(
          'M-275 113 C-119 152 -100 -147 96 -152 C199 -158 191 -63 127 -81 C82 -95 127 -143 141 -116',
          blue,
          3,
        )
        line(
          'M-250 131 Q-169 169 -138 88 C-117 33 -220 46 -194 99 C-189 113 -166 93 -182 80',
          blue,
          2,
        )
        for (let i = 0; i < 5; i++)
          leaf(
            87 + i * 11,
            -151 + i * 3,
            0.79 + rand() * 0.38,
            -1.47 + i * 0.66,
            blue,
            '#6088b2',
            '#d2e4eb',
          )
      })
    }
    morning(133, 69, 0.57, 0.25)
    morning(-33, -18, 1.02, -0.36)
    for (let i = 0; i < 21; i++)
      dot(-150 + rand() * 270, 133 + rand() * 36, 1 + rand() * 3, blue)
  }
  // The wave crest and its white fingers sit over a bed of seigaiha arcs.
  function wave() {
    for (let j = 0; j < 6; j++)
      for (let i = -4; i <= 4; i++) {
        const x = 64 * i + (j % 2) * 32,
          y = 72 + j * 24
        const path = new Path2D()
        path.arc(x, y, 45, PI, tau)
        paint(path, j % 2 ? '#3b9796' : '#33898e')
        for (let k = 0; k < 5; k++) {
          const p = new Path2D()
          p.arc(x, y, 44 - k * 7, PI, tau)
          line(p, k === 0 ? ivory : '#9bdbca', k === 0 ? 3 : 1.4)
        }
      }
    paint(
      'M-260 52 C-120 104 -177 -79 -67 -123 Q27 -163 88 -40 C68 -71 5 -73 -22 -30 C-70 60 94 121 166 10 L241 38 C175 140 -60 166 -163 77 Q-224 60 -260 52',
      '#0f657e',
      ivory,
      3,
    )
    for (let i = 0; i < 13; i++) {
      line(
        'M' +
          (-163 + i * 5) +
          ' 23 C' +
          (-117 + i * 4) +
          ' -5 ' +
          (-127 + i * 4) +
          ' ' +
          (-128 + i * 3) +
          ' ' +
          (11 + 2 * i) +
          ' ' +
          (-113 + 2 * i),
        i % 4 === 0 ? ivory : '#4fa8ab',
        i % 4 === 0 ? 2.7 : 1.7,
      )
      line(
        'M' +
          (29 - i * 3) +
          ' ' +
          (-59 - i * 3) +
          ' C' +
          (-69 - i * 7) +
          ' ' +
          (-32 - 4 * i) +
          ' ' +
          (-47 - i * 7) +
          ' ' +
          (61 + i * 4) +
          ' ' +
          (47 - i) +
          ' ' +
          (69 + i * 4) +
          ' Q127 ' +
          (75 + i * 4) +
          ' ' +
          (172 + i * 4) +
          ' ' +
          (18 + i * 2),
        i % 5 === 1 ? ivory : '#74cbd2',
        i % 5 === 1 ? 3 : 1.55,
      )
    }
    paint(
      'M-174 -6 Q-167 -75 -102 -97 Q-113 -107 -131 -99 Q-111 -130 -66 -119 Q-88 -129 -98 -126 C-50 -168 35 -146 42 -105 Q87 -114 103 -59 Q78 -83 56 -77 Q103 -55 88 -8 Q74 -55 37 -48 Q51 -39 46 -23 Q29 -58 -4 -33 C19 -77 44 -110 -31 -104 Q-45 -73 -65 -80 Q-50 -88 -59 -103 Q-106 -90 -116 -41 Q-117 -61 -129 -57 Q-151 -52 -174 -6',
      ivory,
    )
    for (let i = 0; i < 68; i++) {
      const a = rand() * 4.81 - 3.49,
        r = 87 + rand() * 60
      dot(
        0 + r * cos(a),
        -50 + r * sin(a),
        0.8 + rand() ** 2 * 4.9,
        i % 5 ? ivory : gold,
      )
    }
    for (let i = 0; i < 7; i++)
      at(51, -62, 0.5 + rand() * 0.71, i * 0.62 - 1.15, () => {
        paint('M0 0 Q35 3 41 31 Q32 13 0 12', ivory)
        dot(41, 31, 3.5, ivory)
        dot(45, 41, 2.9, ivory)
      })
  }
  function fish(x, y, s, angle) {
    at(x, y, s, angle, () => {
      const red = '#b82317'
      for (let i = -1; i <= 1; i++)
        at(39, -7, 1, i * 0.53 - 0.2, () => {
          paint(
            'M0 0 C21 -17 76 -12 97 -46 Q84 -12 72 -4 Q94 -11 103 -21 Q74 37 0 7',
            shade(100, red, '#f05526', '#ffba6e', '#fff1ce'),
            red,
            1.8,
          )
          for (let k = 1; k <= 6; k++) {
            line(
              'M0 1 Q72 ' +
                (k * 5 - 16) +
                ' ' +
                (100 - k * 4) +
                ' ' +
                (-41 + k * 8),
              k % 3 ? red : ivory,
              1,
            )
          }
        })
      paint(
        'M-44 -21 Q-22 -82 12 -76 Q-9 -44 9 -19 M-40 14 Q-28 77 27 79 Q8 37 19 22',
        '#ef6035',
        red,
        2,
      )
      for (let j = -1; j <= 1; j += 2)
        for (let i = 0; i < 6; i++)
          line(
            'M-31 0 Q-15 ' +
              j * (24 + i * 4) +
              ' ' +
              (12 - 5 * i) +
              ' ' +
              j * (73 - i * 3),
            ivory,
            1.3,
          )
      paint(
        'M-88 5 Q-93 -36 -44 -44 C-4 -50 31 -15 51 -17 L57 1 C15 8 -6 48 -45 41 Q-85 38 -88 5',
        shade(85, '#ff6d26', '#ed341b', '#ab1a0f'),
        red,
        2.5,
      )
      for (let j = -3; j < 4; j++)
        for (let i = 0; i < (3 - Math.abs(j)) * 1.7; i++) {
          const x = -32 + i * 12 + (j % 2) * 5,
            y = j * 11
          line(
            'M' + x + ' ' + (y - 7) + ' q13 6 0 13',
            i % 3 === 1 ? '#ffd880' : '#ffb02e',
            1.5,
          )
        }
      line('M-60 -33 Q-19 3 -58 34', ivory, 2.3)
      for (let i = -1; i <= 1; i += 2) {
        dot(-73, 24 * i, 9, red)
        dot(-73, 24 * i, 7, '#ffeba1')
        dot(-74, 24 * i, 5.2, '#191521')
        dot(-76, 24 * i - 2, 1.8, ivory)
      }
      line('M-90 -7 Q-82 -1 -90 7', ivory, 2.4)
    })
  }
  function goldfish() {
    for (let i = 0; i < 3; i++) {
      const x = [-120, 70, 180][i],
        y = [-79, 104, -53][i]
      for (let j = 0; j < 3; j++) {
        const ripple = new Path2D()
        ripple.ellipse(x, y, 31 + 14 * j, 12 + 7 * j, -0.41, 0, tau)
        line(ripple, '#86b6b8', 1.4)
      }
      for (let j = 0; j < 6; j++)
        dot(
          x + rand() * 92,
          y - 64 + rand() * 55,
          rand() * 3 + 1,
          i === 0 ? gold : '#317983',
        )
    }
    for (let i = 0; i < 2; i++)
      at(0, 0, 1, i * PI, () => {
        line('M-246 195 Q-70 124 -145 -47 Q-167 -114 -66 -165', '#21645f', 3)
        for (let j = 0; j < 7; j++) {
          const x = -161 + 34 * sin(j * 0.8 + 0.3)
          at(x, 134 - j * 28, 0.68 + rand() * 0.77, -1.25 + j * 0.23, () => {
            paint(
              'M0 0 Q-8 -56 21 -83 Q5 -67 0 0',
              j % 2 ? '#408d85' : '#1c5b57',
              gold,
              0.8,
            )
            paint('M0 0 Q25 -70 70 -66 Q24 -58 0 0', '#416b54', gold, 1.2)
          })
        }
      })
    fish(42, 127, 0.55, PI + 0.24)
    fish(-11, -32, 1.11, -0.57)
  }
  function flower(x, y, s, angle, peony = false) {
    at(x, y, s, angle, () => {
      const rows = peony ? 4 : 1
      for (let j = 0; j < rows; j++) {
        const n = peony ? 10 - j : 5
        for (let i = 0; i < n; i++)
          at(
            0,
            0,
            (1 - j * 0.205) * (0.91 + 0.16 * rand()),
            (i * tau) / n + j * 2.11,
            () => {
              const rim = peony ? gold : silver
              const colors = peony
                ? ['#952619', '#d58965', '#fff4ce', '#fff8eb']
                : ['#552c7b', '#8969c6', '#c1b0eb', '#c5b4f5']
              const d = peony
                ? 'M-9 0 Q-63 -34 -47 -72 C-49 -99 -25 -110 -18 -98 Q-1 -131 11 -102 Q39 -110 40 -77 Q63 -26 3 0'
                : 'M-7 0 C-54 -20 -71 -61 -31 -92 Q-3 -110 0 -128 Q4 -108 32 -93 C72 -66 57 -14 7 0'
              paint(d, shade(113, ...colors), rim, peony ? 3 : 3.8)
              for (let k = -3; k <= 3; k++) {
                line(
                  'M0 -4 Q' +
                    k * 11 +
                    ' -52 ' +
                    k * 8 +
                    ' ' +
                    (-90 + Math.abs(k) * 9),
                  peony ? '#d7724583' : '#684990b5',
                  1.6,
                )
              }
              if (!peony) paint('M0 -22 Q-7 -55 0 -111 Q7 -54 0 -22', silver)
            },
          )
      }
      dot(0, 0, peony ? 16 : 20, peony ? '#be5a35' : '#452a6b')
      for (let j = 0; j < 21; j++) {
        const a = (tau * j) / 21,
          r = peony ? 10 + rand() * 8 : 19 + rand() * 20
        line('M0 0 L' + r * cos(a) + ' ' + r * sin(a), gold, 1.2)
        dot(r * cos(a), r * sin(a), 1.6 + rand() * 1.9, ivory)
      }
      dot(0, 0, 5.8, gold)
    })
  }
  function blossoms(peony) {
    const rim = peony ? gold : silver
    for (let i = 0; i < 2; i++)
      at(0, 0, 1, i * PI, () => {
        line(
          'M-249 66 Q-54 143 149 -61 C232 -152 110 -185 91 -114 C80 -85 135 -90 129 -122',
          rim,
          3,
        )
        line(
          'M-110 -94 Q83 -148 167 -22 C217 70 103 104 88 33 C80 9 127 8 126 28',
          rim,
          1.9,
        )
        for (let j = 0; j < 6; j++) {
          leaf(
            -81 + j * 24,
            115 + sin(j) * 24,
            0.82 + rand() * 0.4,
            PI - 1.62 + j * 0.655,
            peony ? '#244439' : '#29626d',
            peony ? '#67997b' : '#7baca7',
            rim,
          )
          dot(114 + rand() * 45, 104 - j * 8, 1.5 + rand() * 3, rim)
        }
        for (let j = 0; j < 3; j++)
          leaf(
            128,
            -55 + j * 40,
            0.85 + rand() * 0.3,
            0.6 + j * 0.55,
            peony ? '#244439' : '#424064',
            peony ? '#58784f' : '#8c81a4',
            rim,
          )
      })
    flower(125, 68, 0.6, -0.3, peony)
    flower(-39, -27, 1.04, 0.26, peony)
  }
  function shell(x, y, r, n, colors) {
    at(x, y, r, 0, () => {
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < n - j * 6; i++)
          at(0, 0, 1 - j * 0.28, ((i + j * 0.41) * tau) / (n - j * 6), () => {
            const c = colors[((i % 2) + j) % colors.length],
              end = 97 + rand() * 19
            const start = 24 + rand() * 30
            paint(
              'M0 ' +
                start +
                ' Q2 ' +
                (end - 9) +
                ' 6 ' +
                end +
                ' Q-2 ' +
                (end - 15) +
                ' 0 ' +
                start,
              c,
            )
            dot(6, end, 2.7 + rand() * 1.9, c)
            dot(5, end - 8, 1.38, c)
            dot(9, end + 9, 1.52, ivory)
          })
      }
      dot(0, 0, 6, '#ffe097')
    })
  }
  function fireworks() {
    for (let j = 0; j < 120; j++)
      dot(
        -255 + rand() * 510,
        -200 + rand() * 400,
        0.52 + rand() ** 3 * 2.3,
        j % 2 ? gold : ivory,
      )
    for (let i = 0; i < 6; i++) {
      const x = rand() * 413 - 201,
        y = rand() * 289 - 149
      at(x, y, 0.58 + rand() * 0.6, 0.1, () =>
        paint('M0 -12 Q0 0 8 0 Q0 0 0 12 Q0 0 -8 0 Q0 0 0 -12', ivory),
      )
    }
    shell(109, 73, 0.71, 28, ['#ff5041', '#ffa349', '#ffd460'])
    shell(129, -109, 0.46, 23, ['#76bdd3', '#c9e6f5', '#fdd267'])
    shell(-55, -29, 1.13, 39, ['#ffcd53', '#fff4ce', '#ff4a30'])
    for (let i = 0; i < 3; i++)
      line('M' + (-116 + i * 10) + ' 240 Q-72 119 -47 83', gold, 1.35)
  }
  const base = [
    '#edf4f7',
    '#72c4b5',
    '#fff2d9',
    '#3c235f',
    '#0b2254',
    '#a71724',
  ][id]
  g.fillStyle = base
  g.fillRect(0, 0, 1024, 512)
  g.lineJoin = g.lineCap = 'round'
  const draw = [
    asagao,
    wave,
    goldfish,
    () => blossoms(false),
    fireworks,
    () => blossoms(true),
  ][id]
  // Use identical back motifs either side of the UV seam.
  for (const x of [0, 512, 1024]) {
    seed = 20001 + id + (x % 1024)
    at(x, 256, 1, 0, draw)
  }
  // Slightly uneven cobalt / underglaze pigment.
  const img = g.getImageData(0, 0, 1024, 512)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (rand() + rand() - 1) * 10
    for (let c = 0; c < 3; c++) img.data[i + c] += v
  }
  g.putImageData(img, 0, 0)
  return canvas
}
