import {
  grain,
  sheet,
  line,
  path,
  linear,
  oval,
  random,
  serif,
  tau,
} from '../fair/bellsInk.js'
import { signs, names } from './pairRules.js'
const blue = '#122e59',
  ink = '#0c2853',
  water = '#5b83a5',
  gold = '#caa054',
  red = '#aa3527'
const { sin, cos, PI } = Math
function turn(c, x, y, r, k, draw) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(k, k)
  draw()
  c.restore()
}
function circle(c, r, color, stroke, width = 1) {
  if (color) oval(c, 0, 0, r, r, color)
  if (stroke) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function wash(c, r, stops) {
  const v = c.createRadialGradient(-r * 0.11, -r * 0.21, 0, 0, 0, r)
  for (const [n, color] of stops) v.addColorStop(n, color)
  return v
}
function base() {
  const c = sheet(540, 540, 1.75)
  c.translate(270, 270)
  return c
}
function flower(c, x, y, r, s, blood, rand) {
  const border = blood ? '#852b29' : blue
  const shade = blood ? '#ac352b' : '#3e7094'
  turn(c, x, y, r, s, () => {
    for (let i = 0; i < 5; i++)
      turn(c, 0, 0, (tau * i) / 5, 0.89 + rand() * 0.19, () => {
        const fill = linear(
          c,
          0,
          -25,
          0,
          0,
          [0, blood ? '#ca5540' : '#f4f3e5'],
          [0.52, blood ? '#b1382b' : '#e5ebdf'],
          [1, blood ? '#902127' : '#90b2c9'],
        )
        path(
          c,
          'M0 2 C-4 1 -23 -18 -8 -24 Q1 -29 9 -23 C21 -13 7 1 0 2Z',
          fill,
          border,
          1.1,
        )
        line(
          c,
          'M-7 -19 Q-9 -10 -1 -3 M8 -20 Q10 -15 4 -9',
          blood ? '#ec9078' : '#93b3c4',
          1.2,
        )
        line(c, 'M-10 -18 Q-9 -25 0 -24', blood ? '#ffd697' : '#fffdf5', 1.4)
        for (let i = 0; i < 9; i++)
          oval(
            c,
            rand() * 13 - 6.5,
            -18 + rand() * 11,
            0.16 + rand() * 0.68,
            rand() + 0.29,
            blood ? '#70141f6b' : '#15377a33',
          )
      })
    oval(c, 0, 0, 9.55, 8.91, shade)
    for (let i = 0; i < 13; i++) {
      const t = (tau * i) / 13,
        l = 7 + rand() * 8
      line(
        c,
        'M0 0L' + sin(t) * l + ' ' + cos(t) * l,
        blood ? '#f6df9a' : '#284578',
        0.97,
      )
      oval(c, l * sin(t), l * cos(t), 1.36, 1.61, '#dfae4e')
    }
    oval(c, 0, 0, 3.2, 3.9, blood ? '#efd096' : ink)
  })
}
function bud(c, x, y, a, s, blood) {
  turn(c, x, y, a, s, () => {
    path(
      c,
      'M0 3 Q-16 -1 -10 -15 Q-5 -24 6 -19 Q18 -13 6 1Z',
      blood ? red : '#f8f5e6',
      blood ? '#85221a' : ink,
      1.1,
    )
    line(c, 'M-7 -15 Q-1 -19 6 -13', blood ? '#fd9c79' : '#7ba6c3', 2)
    path(c, 'M-13 -7 L-5 -4 L0 -11 L3 -3 L11 -5 Q7 3 0 4 Q-8 2 -13 -7Z', blue)
  })
}
function stamp(c, x, y, side) {
  turn(c, x, y, side ? 0.07 : -0.044, 1, () => {
    c.font = '900 31px ' + serif
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    c.fillText(names[side][0], 0, -21)
    c.fillText(names[side][1], 0, 5)
    c.fillStyle = red
    c.fillRect(-9, 22, 18, 20)
    c.fillStyle = '#fff5e4'
    c.font = 'bold 12px ' + serif
    c.fillText(side ? '文' : '春', 0, 32)
    c.strokeStyle = red
    c.lineWidth = 1.36
    c.strokeRect(-11, 20, 22, 24)
  })
}
function branches(c, side, rand) {
  if (!side) {
    path(
      c,
      'M69 432 Q133 397 157 351 L172 354 Q219 310 256 274 L262 262 L295 252 Q333 233 371 242 L391 238 C437 257 463 258 496 260 L495 278 C440 280 416 268 390 266 Q353 252 324 271 L309 270 L296 282 Q220 326 210 352 L196 355 C164 410 150 424 123 469Z',
      ink,
    )
    path(
      c,
      'M199 345 Q227 275 212 230 L203 224 L191 171 L196 154 Q153 112 162 76 Q166 118 212 152 L207 164 L222 215 L228 220 Q241 270 225 323Z',
      blue,
    )
    path(
      c,
      'M315 262 L337 215 Q351 193 385 174 L395 147 L396 167 L436 141 Q382 188 351 212 Q335 244 337 262Z',
      blue,
    )
    path(
      c,
      'M214 225 Q253 189 278 143 L302 134 L338 86 L312 139 L284 151 Q266 195 226 241Z',
      ink,
    )
    line(
      c,
      'M174 377 Q208 325 240 303 M264 284 Q339 221 407 259 M336 262 Q357 253 427 264 M445 269 L485 270 M106 431 Q150 395 165 373',
      water,
      4,
    )
    line(
      c,
      'M111 409 L159 368 L178 362 M255 157 Q266 170 241 192 M193 145 L206 178 M205 186 L215 218 M220 235 Q230 266 211 313',
      '#eae7d1',
      1.59,
    )
    line(
      c,
      'M192 163 Q134 152 110 166 M347 217 Q319 178 327 155 M204 345 Q274 338 315 376 M308 371 L339 362',
      ink,
      3.68,
    )
    for (const [x, y, r, k, v] of [
      [134, 170, -0.3, 0.83, 0],
      [184, 156, 0.18, 1.55, 1],
      [203, 205, 0.3, 1, 0],
      [276, 163, 0.7, 0.95, 1],
      [352, 208, -0.2, 1.1, 1],
      [317, 330, 0.7, 1.2, 0],
      [314, 372, -0.3, 0.86, 1],
      [387, 172, 0.48, 0.69, 0],
    ])
      flower(c, x, y, r, k, v, rand)
    for (const a of [
      [151, 112, -0.6, 0.97, 1],
      [257, 191, 0.62, 0.86, 0],
      [342, 93, 0.19, 1.12, 1],
      [332, 163, 0.08, 1.09, 1],
      [285, 367, 2.9, 0.99, 1],
      [337, 363, 1.41, 1.09, 0],
      [110, 166, -1.43, 0.96, 1],
    ])
      bud(c, ...a)
    stamp(c, 385, 356, side)
  } else {
    path(
      c,
      'M563 261 C617 262 651 263 687 247 L693 238 Q725 229 751 225 C787 199 816 184 858 179 L875 160 L888 161 Q935 110 999 101 L955 117 L905 153 L892 173 L869 178 L855 193 C813 202 787 222 751 239 L706 251 L693 259 Q640 277 565 279Z',
      ink,
    )
    path(
      c,
      'M713 243 Q776 249 795 290 L810 293 Q842 327 898 319 L883 327 L921 338 Q851 331 839 329 L795 302 L782 297 Q767 263 711 253Z',
      blue,
    )
    path(
      c,
      'M749 236 L744 198 Q697 175 702 90 Q705 138 720 153 L718 134 Q737 177 756 187 L761 232Z',
      blue,
    )
    line(
      c,
      'M574 270 Q648 274 698 246 L745 235 M764 215 Q817 188 855 187 L877 168 M800 293 L841 323',
      water,
      3.1,
    )
    line(
      c,
      'M700 244 L739 233 M720 163 Q746 194 749 190 M902 152 Q929 126 963 111',
      gold,
      1.84,
    )
    line(
      c,
      'M685 251 Q660 210 648 173 M737 190 Q701 183 674 140 M743 178 Q781 148 779 130 M826 309 Q854 290 851 270 M870 322 Q905 293 942 289 L980 235 M936 293 L974 317 M813 183 Q835 120 869 89 M835 145 L831 95 M877 173 Q896 205 954 194',
      blue,
      4.16,
    )
    for (const [x, y, r, k, v] of [
      [674, 194, 0.11, 1.05, 1],
      [723, 169, 0.44, 1.46, 0],
      [772, 139, 0.7, 0.87, 1],
      [837, 129, -0.09, 1.21, 1],
      [876, 178, 0.11, 0.83, 0],
      [928, 133, 0.18, 1.32, 1],
      [896, 312, 0.61, 1.45, 0],
      [846, 282, -0.27, 1, 1],
      [940, 281, 0.69, 1.32, 1],
      [786, 301, -0.51, 0.72, 0],
    ])
      flower(c, x, y, r, k, v, rand)
    for (const a of [
      [704, 106, -0.24, 0.84, 1],
      [685, 155, -0.54, 1.1, 1],
      [795, 148, 0.97, 1, 1],
      [867, 95, 0.62, 0.79, 0],
      [934, 194, 1.61, 1.2, 1],
      [964, 249, 0.05, 0.91, 0],
      [964, 315, 2.52, 0.98, 1],
      [914, 337, 2.13, 0.8, 1],
    ])
      bud(c, ...a)
    stamp(c, 748, 362, side)
  }
  for (let i = 0; i < 243; i++) {
    const x = side ? 666 + rand() * 121 : 124 + rand() * 152
    const y = side ? 270 + rand() * 93 : 223 + rand() * 118
    oval(
      c,
      x,
      y,
      rand() ** 4 * 1.22 + 0.18,
      rand() * 0.87 + 0.17,
      rand() < 0.5 ? '#13367647' : '#bd6d235e',
    )
  }
}
export function picture(side) {
  const c = base()
  c.save()
  const clip = new Path2D()
  clip.arc(0, 0, 204, 0, tau)
  c.clip(clip)
  const glaze = wash(c, 205, [
    [0, '#fffef4'],
    [0.68, '#f3f5e9'],
    [0.87, '#e1e9e2'],
    [0.96, '#d8e2df'],
    [1, '#b4c8c9'],
  ])
  circle(c, 208, glaze)
  c.translate(-270 - 540 * side, -270)
  branches(c, side, random(17822 + side))
  // Strokes of gold on the central path echo the two artists' brushes.
  line(
    c,
    side
      ? 'M606 270 Q640 269 685 254 L728 236 L758 230 Q792 204 856 186 L886 164 L928 133'
      : 'M139 384 C234 292 240 292 296 263 C368 228 412 269 474 270',
    gold,
    2.57,
  )
  c.restore()
  circle(c, 201, null, ink, 2.95)
  circle(c, 196, null, gold, 1.77)
  c.save()
  c.beginPath()
  c.arc(0, 0, 201, 0, tau)
  c.clip()
  grain(c, 6.6)
  c.restore()
  return c.canvas
}
export function edge(side) {
  const c = base()
  const steps = signs[side].length
  circle(
    c,
    260,
    wash(c, 260, [
      [0, '#16305b'],
      [0.8, '#153567'],
      [0.927, '#16427b'],
      [0.97, '#17365c'],
      [1, '#0b182a'],
    ]),
  )
  circle(c, 257, null, '#d0ae71', 3.1)
  circle(c, 253, null, '#fbf6d6', 1.53)
  circle(c, 210, null, '#a2814c', 3.88)
  circle(c, 214, null, '#faf9e3', 1.35)
  for (let i = 0; i < steps; i++) {
    const a = (side ? PI : 0) + (tau * i) / steps
    turn(c, 233 * cos(a), 233 * sin(a), a - (side ? PI : 0), 1, () => {
      circle(c, 19.4, '#f0ebcf', '#d5ae71', 2)
      c.fillStyle = ink
      c.font = '900 34px ' + serif
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(signs[side][i], 0, 0.41)
      for (let j = 1; j <= 4; j++) {
        const t = j * (tau / steps) * 0.153 + 0.12
        turn(
          c,
          (cos(t) - 1) * 233 * (side ? -1 : 1),
          sin(t) * 233 * (side ? -1 : 1),
          t,
          1,
          () => {
            path(c, 'M0 -15L6 -1L0 12L-6 -1Z', '#a2c2d5', '#f9edc5', 0.84)
            path(c, 'M0 12L-6 -1L0 -3Z', '#d55236')
          },
        )
      }
    })
  }
  c.save()
  c.beginPath()
  c.arc(0, 0, 259, 0, tau)
  c.clip()
  grain(c, 8)
  c.restore()
  return c.canvas
}
