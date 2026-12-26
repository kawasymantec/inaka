import {
  blue,
  dark,
  azure,
  pale,
  red,
  emerald,
  cream,
  ivory,
  gold,
  cinnabar,
  tau,
  ink,
  dot,
  chrys,
  radial,
  place,
  sprig,
  petal,
  arabesque,
} from './brush.js'

function shippo(c, r, col = blue) {
  dot(c, 0, 0, r, azure, col, 2)
  dot(c, 0, 0, r * 0.86, null, pale, 1.25)
  for (let j = 0; j < 4; j++) {
    c.rotate(Math.PI / 2)
    place(c, 0, 0, 0, r / 30)
    ink(c, 'M-22 -21 Q0 6 22 -21 Q0 18 -22 -21Z', pale, 1.1, col)
    c.restore()
  }
  dot(c, 0, 0, r * 0.16, pale, col, 1.25)
}
// A square lattice joined at the corners with blue shippo roundels.
export function sarasa(c) {
  const stride = 146
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      place(c, i * stride, j * stride)
      for (let n = 0; n < 4; n++) {
        c.rotate(tau / 4)
        ink(c, 'M-73 -73H73', blue, 11)
        ink(c, 'M-73 -73H73', '#6286a9', 5.6)
        ink(c, 'M-73 -73H73', '#b7cad0', 1.4)
        for (let s of [-1, 1]) {
          place(c, 0, -73, 0, s, 1)
          ink(
            c,
            'M0 0 Q1 14 10 15 Q21 15 17 7 Q11 2 13 11 L3 0',
            dark,
            1.85,
            azure,
          )
          c.restore()
        }
      }
      for (let k = 0; k < 4; k++) {
        c.rotate(Math.PI / 2)
        place(c, 0, 0, tau / 8)
        for (let m = -2; m < 3; m++) {
          place(c, m * 4, -18, m * 0.34, 0.78)
          ink(
            c,
            'M0 0 Q-18 -10 -14 -22 L-10 -20 Q-19 -31 -9 -39 L-6 -34 Q-6 -49 1 -51 Q8 -50 8 -39 L12 -43 Q19 -34 11 -26 Q18 -23 12 -14Z',
            blue,
            1.1,
            m % 2 ? '#0e9376' : '#2eaa8c',
          )
          ink(c, 'M0 0L0 -42M0 -19L10 -30M0 -17L-10 -28', '#2e766a', 1.45)
          c.restore()
        }
        dot(c, 0, -55, 5.6, gold, blue, 1)
        c.restore()
      }
      chrys(c, 0, 0, 30, '#e8962d', red, '#822019', gold, 18)
      c.restore()
    }
  }
  for (let i = -3; i <= 2; i++)
    for (let j = -3; j <= 2; j++) {
      place(c, (i + 0.5) * stride, (j + 0.5) * stride)
      shippo(c, 30)
      c.restore()
    }
}
function maple(c, x, y, size, a) {
  place(c, x, y, a, size / 48)
  const g = radial(c, 46, '#1f7661', '#d1d479', '#f8cf4f', '#b32f20', '#8b211b')
  const leaves = new Path2D()
  for (let i = -3; i <= 3; i++) {
    const th = i * 0.78,
      l = 50 - 5.3 * Math.abs(i)
    for (let j = 0; j < 11; j++) {
      const ang = th + (j - 5) * 0.078,
        dist =
          j === 5
            ? l
            : j % 2
              ? l * (0.72 - 0.026 * Math.abs(j - 5))
              : l * (0.67 - 0.061 * Math.abs(j - 5))
      leaves.lineTo(Math.sin(ang) * dist, -Math.cos(ang) * dist)
    }
  }
  leaves.closePath()
  ink(c, leaves, '#902218', 1.5, g)
  for (let i = -3; i <= 3; i++) {
    place(c, 0, 0, i * 0.78)
    let l = 50 - 5.3 * Math.abs(i)
    ink(c, 'M0 2 L0 -' + l, '#98211a', 1.45)
    for (let j = 0; j < 4; j++)
      for (let dir of [-1, 1]) {
        const z = l * (j * 0.105 + 0.18)
        ink(c, 'M0 ' + -z + 'l' + dir * (6 - j * 0.76) + ' -6', '#ab3723', 0.8)
      }
    c.restore()
  }
  ink(c, 'M0 1 Q-2 26 8 42', red, 1.65)
  dot(c, 0, 0, 5, azure, '#164942', 0.85)
  c.restore()
}
// Radial and spiral threads drawn as reserved porcelain beneath cobalt.
export function web(c) {
  c.fillStyle = radial(c, 354, '#203f72', '#15376b', '#102e5a', '#1b3b6b')
  c.fillRect(-380, -380, 760, 760)
  place(c, -31, 169)
  const rays = Array.from(
    { length: 21 },
    (_, i) => (i * tau) / 21 + 0.045 * Math.sin(i * 9.2) + 0.05,
  )
  for (let n = 0; n < rays.length; n++) {
    const a = rays[n],
      b = rays[(n + 1) % rays.length]
    const x = Math.cos(a),
      y = Math.sin(a),
      u = Math.cos(b),
      v = Math.sin(b)
    ink(c, 'M0 0L' + 650 * x + ' ' + 650 * y, '#e1ede9d0', 1.47)
    for (let j = 1; j < 98; j++) {
      let r = 6.06 * j + 0.48 * Math.sin(1.37 * j)
      let p = new Path2D()
      p.moveTo(x * r, y * r)
      p.quadraticCurveTo((x + u) * r * 0.494, (y + v) * r * 0.494, u * r, v * r)
      ink(
        c,
        p,
        j % 6 === 0 ? '#a3c8e59c' : '#d7e3f36c',
        j % 5 === 2 ? 0.93 : 0.65,
      )
    }
  }
  c.restore()
  dot(c, 0, 0, 344, null, '#dfede7bb', 2)
  dot(c, 0, 0, 336, null, pale, 1.1)
  for (let [x, y, s, a] of [
    [-74, -328, 43, 1.3],
    [-136, -282, 45, 0.46],
    [-180, -226, 39, 0.2],
    [-221, -148, 43, 1.42],
    [-286, -92, 36, -0.39],
    [-36, 144, 63, 0.59],
    [-164, 247, 52, -0.85],
    [-72, 305, 50, 0.21],
    [13, 296, 52, 0.45],
    [100, 271, 59, -1.37],
    [191, 243, 56, -0.7],
    [255, 181, 49, 1.35],
    [290, 127, 41, -0.9],
  ])
    maple(c, x, y, s, a)
}
export function bamboo(c) {
  // Five knotted pairs at the points. Dense outer fans, open white well.
  for (let i = 0; i < 5; i++) {
    place(c, 0, 0, (tau * i) / 5)
    for (let side of [-1, 1]) {
      place(c, 0, 0, 0, side, 1)
      ink(c, 'M-55 -55 Q-74 -196 16 -241 Q80 -277 147 -203', dark, 10)
      ink(c, 'M-55 -55 Q-74 -196 16 -241 Q80 -277 147 -203', '#789bbb', 7)
      ink(c, 'M-56 -66 Q-75 -194 17 -240', '#bfd2d6', 1.5)
      for (const [x, y, a] of [
        [-53, -76, 0.18],
        [-49, -154, 0.33],
        [2, -232, 0.95],
        [60, -251, 1.72],
      ]) {
        place(c, x, y, a)
        ink(c, 'M-8 -4Q0 -6 7 -5L10 2Q-4 6 -7 4Z', blue, 1.5, pale)
        c.restore()
      }
      ink(
        c,
        'M-9 -240Q-128 -254 -187 -173M-53 -145 Q-91 -189 -154 -186 M-52 -123Q-133 -140 -170 -63',
        blue,
        3.75,
      )
      for (const [x, y, a, len, f] of [
        [-3, -240, -0.12, 89, 17],
        [-8, -243, -0.51, 124, 19],
        [-15, -249, -1.06, 147, 16],
        [-20, -246, -1.63, 181, 15],
        [-33, -243, -1.95, 132, 15],
        [-68, -255, -0.92, 120, 13],
        [-129, -220, -1.98, 134, 16],
        [-51, -155, -0.47, 98, 16],
        [-74, -164, -1.01, 117, 16],
        [-104, -171, -1.41, 96, 16],
        [-78, -130, -1.81, 100, 12],
        [-55, -136, -2.26, 110, 15],
        [-51, -135, 0.12, 77, 13],
      ]) {
        place(c, x, y, a, len / 110, f / 16)
        let fill = c.createLinearGradient(-12, -23, 10, -12)
        fill.addColorStop(0, blue)
        fill.addColorStop(0.56, '#254e8a')
        fill.addColorStop(1, '#183b70')
        ink(c, 'M0 0 Q-27 -51 2 -110 Q15 -46 0 0Z', blue, 1.04, fill)
        ink(c, 'M0 -1 Q-8 -51 1 -99', '#7ba3c9', 0.75)
        for (let k = 0; k < 6; k++)
          ink(
            c,
            'M-3 ' + (-13 - 8 * k) + 'l6 -21 M-3 ' + (-13 - 8 * k) + 'l-6 -18',
            '#5d82ab',
            0.46,
          )
        c.restore()
      }
      ink(
        c,
        'M-3 -232Q-13 -250 -18 -239Q-20 -231 6 -232 M-53 -121Q-49 -143 -66 -146Q-77 -140 -53 -121',
        cream,
        1.6,
      )
      c.restore()
    }
    c.restore()
  }
}
function plum(c, x, y, r, colour, heart) {
  place(c, x, y, 0.23, r / 40)
  for (let j = 0; j < 5; j++) {
    c.rotate(tau / 5)
    dot(c, 0, -23, 17.9, colour, blue, 1.8)
  }
  for (let j = 0; j < 5; j++) {
    c.rotate(tau / 5)
    dot(c, 0, -15, 12, heart)
  }
  for (let i = 0; i < 32; i++) {
    c.rotate(tau / 32)
    const l = 16 + Math.sin(i * 12.72) * 6
    ink(c, 'M0 0 L0 ' + -l, colour, 1.21)
    dot(c, 0, -l, 1.25, colour)
  }
  dot(c, 0, 0, 3, heart, red)
  c.restore()
}
export function stream(c) {
  for (let [a, d, s] of [
    [0, 0, 1],
    [2.77, 0, 0.91],
    [1.85, 16, 0.4],
    [-2.0, 7, 0.38],
  ]) {
    place(c, 0, d, a, s, 1)
    for (let j = 9; j >= 0; j--) {
      place(c, 0, -5 * j, 0)
      ink(
        c,
        'M-347 -184 Q-221 -390 -87 -287 C-43 -257 -105 -267 -119 -247 C-169 -206 54 -259 97 -190 Q74 -215 -29 -209 C-55 -210 -91 -228 -17 -233 C88 -238 27 -270 54 -276 Q71 -287 127 -237 Q250 -123 340 -286 L281 -411 L-301 -406Z',
        j % 2 ? blue : dark,
        1,
        [
          '#52698a',
          '#bfcbc9',
          '#253a61',
          '#29405c',
          '#718c98',
          '#1f354b',
          '#118878',
          '#141e33',
          '#5a6976',
          '#192136',
        ][j],
      )
      c.restore()
    }
    ink(
      c,
      'M-314 -252 Q-191 -344 -103 -310Q-24 -280 -71 -268C-139 -228 -17 -270 30 -247Q64 -224 109 -209',
      cream,
      1.9,
    )
    c.restore()
  }
  plum(c, 58, -198, 45, '#9e241d', '#f9e8b5')
  plum(c, 269, 176, 52, red, '#ffedc8')
  plum(c, 128, 256, 38, '#efda93', '#a13826')
  plum(c, -21, 295, 26, cinnabar, cream)
  plum(c, -145, 285, 21, ivory, red)
}
export function rimFlowers(c) {
  c.fillStyle = radial(c, 348, '#9babc3', '#7c94b3', '#7087a8', '#8798ac')
  c.fillRect(-370, -370, 740, 740)
  for (let th of [0.05, 0.83, 1.63, 3.12, 3.89]) {
    place(c, 0, 0, th)
    place(c, 0, -313, Math.PI, 1.27, 1.44)
    arabesque(c, 0, 0, 1.17, true)
    for (let m of [-1, 1]) {
      chrys(c, 68 * m, -4, 29, emerald, '#1b6d53', blue, emerald, 16)
      sprig(c, 0, 4, m * 1.17, 79, 15, ivory, blue, blue)
      sprig(c, 0, 7, m * 1.6, 66, 8, ivory, blue, blue)
      dot(c, m * 99, -25, 8, gold, blue, 1.55)
    }
    dot(c, 0, 5, 11, cream, blue, 2)
    dot(c, 1, 5, 6, azure, blue, 2)
    c.restore()
    c.restore()
  }
}
