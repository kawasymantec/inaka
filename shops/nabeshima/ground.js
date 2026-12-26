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
  tau,
  ink,
  dot,
  radial,
  place,
  chrys,
  arabesque,
} from './brush.js'

function unit(c, inc, x, y, r, turn = 0) {
  place(c, x, y, turn, r)
  inc(c)
  c.restore()
}
function oxalis(c) {
  // Three paired heart-shaped leaves surround a tiny white centre.
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 3)
    ink(
      c,
      'M0 0 C-11 -3 -20 -18 -14 -28 Q-5 -33 0 -20 Q6 -34 14 -28 Q22 -15 0 0',
      blue,
      1.76,
      '#295d91',
    )
    ink(c, 'M0 0Q4 -14 0 -20 M0 -7L-11 -21', '#88a4ba', 0.82)
  }
  dot(c, 0, 0, 2.5, pale, blue)
}
export function eggplant(c) {
  c.fillStyle = radial(c, 364, '#9e6240', '#442119', '#65321d', '#ad7124')
  c.fillRect(-380, -380, 760, 760)
  place(c, 0, 0)
  const p = ink(
    c,
    'M-9 -295 Q-192 -281 -281 -186 Q-473 41 -258 248 Q-58 445 207 279 Q374 193 369 -36 Q315 -250 66 -270Z',
    blue,
    2,
    cream,
  )
  c.clip(p)
  for (let i = -8; i <= 8; i++)
    for (let j = -7; j <= 7; j++) {
      const x = j * 71 + 34 * (i % 2),
        y = i * 56
      unit(c, oxalis, x, y, 1.12, Math.PI / 8 + 0.05 * Math.sin(i + j))
      for (let a = 0; a < 3; a++) {
        place(c, x, y, (a * tau) / 3 + Math.PI / 8)
        ink(c, 'M0 1Q19 3 26 23Q13 19 9 29Q4 17 0 1Z', azure, 1.2, '#4f75a3')
        c.restore()
      }
    }
  c.restore()
  const g = radial(c, 246, pale, blue, '#326293', '#49729f')
  ink(
    c,
    'M-362 -75 Q-306 -224 -198 -251 Q-91 -290 -29 -294 Q-4 -340 115 -346 Q31 -324 41 -291 Q177 -295 273 -194 Q211 -233 177 -220 Q254 -180 297 -43 Q227 -150 157 -140 L196 -65 Q108 -148 67 -185 Q96 -143 71 -51 Q51 -161 -30 -192 C-57 -158 -77 -78 -61 -31 Q-82 -56 -104 -155 L-124 -101 L-126 -178 Q-193 -143 -232 -74 L-205 -172 Q-297 -178 -362 -75Z',
    blue,
    1.6,
    g,
  )
  for (let i = 0; i < 56; i++) {
    let t = i / 55 - 0.5
    let p = new Path2D()
    p.moveTo(89 + Math.sin(i) * 20, -344 + i / 5)
    p.bezierCurveTo(
      -16,
      -339,
      t * 540,
      -276,
      t * 567 - 14,
      -214 + 146 * Math.sin(i * 0.124) ** 2,
    )
    ink(c, p, i % 2 ? '#acbfd4a2' : '#19376799', (i % 3) + 1.5)
  }
  for (let [u, v] of [
    [-107, -214],
    [69, -196],
    [194, -162],
    [-232, -194],
    [-44, -255],
    [114, -232],
  ]) {
    place(c, u, v, -0.33)
    ink(c, 'M-4 -2Q-14 -11 -1 -17Q9 -7 8 1', dark, 1.4, azure)
    c.restore()
  }
}
function asanoha(c) {
  for (let k = 0; k < 6; k++) {
    c.rotate(tau / 6)
    ink(c, 'M0 0 L-15 -26H15Z M0 0V-17L-15 -26 M0 -17L15 -26', blue, 1.97)
    ink(c, 'M-1 -6L-11 -23L-2 -17Z M1 -6L11 -23L2 -17Z', pale, 0.65)
  }
}
function flowerWindow(c) {
  // Restrict red and yellow to these overglaze-only windows.
  ink(
    c,
    'M-153 6 C-147 -57 -29 -38 0 -62 C37 -39 153 -52 153 6 C96 130 -96 130 -153 6Z',
    '#823f21',
    2.2,
    cream,
  )
  place(c, 0, 0, 0, 0.947, 0.907)
  ink(
    c,
    'M-153 6 C-147 -57 -29 -38 0 -62 C37 -39 153 -52 153 6 C96 130 -96 130 -153 6Z',
    red,
    1.5,
  )
  c.restore()
  arabesque(c, 0, 20, 1.245, true)
  for (let i of [-1, 1]) {
    place(c, i * 60, 1, i * 0.64, 0.6)
    chrys(c, 0, -5, 28, ivory, '#f6d98c', red, '#ac4625', 9)
    c.restore()
  }
}
export function hex(c) {
  c.fillStyle = pale
  c.fillRect(-360, -360, 720, 720)
  for (let i = -7; i <= 7; i++)
    for (let j = -8; j <= 8; j++)
      unit(c, asanoha, i * 61, j * 52.83 + (i % 2) * 26.41, 1.17)
  for (let n = 0; n < 6; n++) {
    place(c, 0, 0, (tau * n) / 6)
    unit(c, flowerWindow, 0, -291, 0.982)
    c.restore()
  }
}
function circles(c) {
  dot(c, 0, 0, 25, null, azure, 3)
  dot(c, 0, 0, 23.2, null, pale, 1)
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    dot(c, 0, 12.5, 2.2, blue)
    ink(c, 'M0 0Q-18 -18 -25 0 M0 0Q-18 17 -25 0', '#426995', 1)
  }
}
export function windows(c) {
  c.fillStyle = '#9ab6d2'
  c.fillRect(-370, -370, 740, 740)
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) unit(c, circles, i * 50, j * 50, 1)
  for (let a of [0, Math.PI]) {
    place(c, 0, 0, a)
    place(c, 0, -188, 0)
    dot(c, 0, 0, 166, '#f4edd3', '#8c3c20', 3.75)
    dot(c, 0, 0, 160, null, '#c39563', 1.3)
    arabesque(c, 0, 0, 1.32, true)
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 4)
      arabesque(c, 0, -110, 0.88, true)
      ink(
        c,
        'M0 -81Q13 -17 39 -41 C52 -57 28 -73 26 -53 M0 -86Q-20 -33 -29 -58Q-34 -74 -49 -61',
        '#9e5130',
        2,
      )
    }
    chrys(c, 0, 0, 40, '#fff3d0', '#b83e1c', '#8a3721', gold, 12)
    c.restore()
    c.restore()
  }
}
function mokko(c) {
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    ink(
      c,
      'M-72 -47 Q-80 -110 0 -93 Q85 -110 73 -48 Q37 -31 0 0 Q-62 -19 -72 -47Z',
      blue,
      2.3,
      azure,
    )
  }
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    ink(
      c,
      'M-79 -41 Q-62 -90 0 -85 Q69 -90 77 -46Q-9 -66 -79 -41Z',
      pale,
      2.3,
      blue,
    )
    for (let side of [-1, 1]) {
      place(c, side * 40, -54, 0, side, 1)
      ink(
        c,
        'M-5 17Q-29 -13 -5 -25C18 -30 24 7 1 6Q-11 3 0 -10Q11 -9 4 -2 M-13 10Q-24 12 -31 -12',
        pale,
        2.4,
      )
      c.restore()
    }
  }
  c.fillStyle = blue
  c.fillRect(-39, -39, 78, 78)
  ink(c, 'M-37 -37H37V37H-37Z M-32 -32H32V32H-32Z', pale, 2.5)
  for (let k = 0; k < 4; k++) {
    c.rotate(Math.PI / 2)
    ink(c, 'M0 0Q-48 -24 0 -23Q29 -23 5 -13 Q-7 -11 -2 -2', pale, 2.1)
  }
}
export function quince(c) {
  for (let [x, y, a] of [
    [-47, -298, 0.09],
    [113, -239, -0.49],
    [280, 50, -0.54],
    [128, 137, 0.31],
    [-110, 256, 0.2],
    [-311, 74, -0.53],
  ]) {
    unit(c, mokko, x, y, 0.975, a)
  }
}
