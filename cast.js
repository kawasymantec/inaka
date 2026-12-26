import { photo } from './engine.js'
import { tailor } from './tailoring.js'
import { uniform } from './uniform.js'
import { outerwear } from './outerwear.js'
export const summer = photo('summer')

// Midline, exposed neck, top of the shoulder seam, hem and clear area of
// fabric for the back. The front placket, V neck and pockets should only
// appear on the front. The rider has a separate seated tailoring pass.
const shirts = [
  [256, 147, 140, 414, 78, [194, 244, 194, 381]],
  [719, 150, 136, 350, 76, [647, 699, 281, 339]],
  [1188, 157, 164, 397, 62, [1128, 1249, 198, 397]],
  [1656, 145, 142, 405, 69, [1593, 1722, 186, 398]],
  [244, 213, 225, 438, 62, [189, 299, 246, 436]],
  [701, 156, 139, 423, 75, [715, 769, 193, 304]],
  [1185, 178, 175, 425, 75, [1119, 1185, 230, 423]],
  [1660, 150, 163, 501, 67, [1635, 1684, 179, 200]],
]
// Top, upper thigh, knee, calf and ankle. Each leg begins well inside
// its own trouser panel. These widths stay clear of the shirt and shoes.
// prettier-ignore
const trousers=[
  [[443,42,30],[489,44,32],[583,57,24],[678,63,25],[758,71,23]],
  [[397,41,30],[474,45,34],[583,54,30],[690,60,29],[762,68,24]],
  [[418,41,30],[480,43,32],[585,49,30],[694,57,29],[758,63,23]],
  [[424,38,29],[492,42,32],[598,52,30],[676,58,27],[752,66,25]],
  [[455,35,28],[527,42,30],[587,46,26],[675,55,14],[744,58,9]],
  [[446,42,33],[508,46,32],[616,52,29],[691,57,27],[749,58,22]],
  [[453,42,30],[505,47,29],[598,49,26],[694,52,26],[750,53,24]],
  [[527,43,26],[570,45,24],[633,48,22],[694,49,21],[741,50,20]],
]

export function tunic(trunk, index, sheet, tint, w, clothes) {
  const [x, skin, top, hem, width, back] = shirts[index]
  const cloth = tailor(sheet),
    cop = index === 1
  const collar = [0, 1, 5, 6].includes(index),
    tee = index === 3
  const a = [66, 65, 67, 66, 67, 68, 69, 68][index],
    stop = cop ? 171 : index === 7 ? 204 : 197
  const neck = index === 1 || index === 3 ? 13.35 : index === 4 ? 11.14 : 12.29
  const waist = cop ? 40.34 : Math.max(43.92, w + 2.23)
  // The neck continues inside the jaw and below the collar so a turning
  // head cannot expose the inside of the garment or a second chin.
  const nape = [
    [43, neck * 0.55, 8.91, 0, -4],
    [48, neck * 0.81, 11.86, 0, -3.69],
    [54, neck * 0.91, 12.71, 0, -3.21],
    [a - 6, neck * 0.972, 13.27, 0, -2.72],
  ]
  const rows = [
    [a - 4.5, neck * 1.025, 13.88, 0, -2.47, 0, 0.964],
    [a - 2.33, neck * 1.13, 15.04, 0, -2.29, 0, 0.98],
    [a - 0.23, neck * 1.26, 16.25, 0, -1.59, 0.014, 1],
    [a + 1.76, w * 0.543, 17.56, 0, -1, 0.038, 1],
    [a + 6, w * 0.834, 20.75, 0, -0.82, 0.081, 1],
    [a + 13, w * 0.965, 23.95, 0, -0.63, 0.144, 1],
    [a + 24, w, 26.71, 0, -0.51, 0.234, 1],
    [a + 26, w, 27.05, 0, -0.56, 0.255, 1],
    [a + 27, w, 27.12, 0, -0.57, 0.263, 1],
    [a + 40, w * 0.994, 28.32, 0, -0.89, 0.399, 1],
    [134, w * 0.963, 27.41, 0, -1.1, cop ? 0.63 : 0.536, 1],
    [145, w * 0.941, 26.7, 0, -0.77, cop ? 0.727 : 0.61, 1],
    [
      stop - 17,
      cop ? 43.1 : Math.max(w * 0.995, 41.42),
      27.73,
      0,
      -0.16,
      0.847,
      1,
    ],
    [stop - 10, cop ? 42.9 : waist * 0.973, 27.95, 0, -0.5, 0.916, 0.972],
    [stop - 6, cop ? 43.26 : waist * 0.984, 28.31, 0, -0.04, 0.952, 1],
    [stop - 1.21, cop ? 40.13 : waist, cop ? 26.42 : 29.19, 0, 0, 0.992, 1],
    [stop, cop ? 39.66 : waist, cop ? 26.1 : 29.24, 0, 0, 1, 0.84],
    [stop + 0.39, waist * 0.955, 27.32, 0, 0, 1, 0.57],
    [stop - 0.75, waist * 0.708, 17.04, 0, 0, 0.987, 0.44],
  ]
  cloth.section(
    nape.concat(rows),
    (p, [d, r, h, , , fraction, light], s, c, rear, row) => {
      const i = row - nape.length
      if (i < 0) {
        p[1] -= Math.max(0, c) * 1.42
        return [
          x - s * 16,
          skin - (a - d) * 0.32,
          (0.72 + 0.075 * row) * (0.92 + 0.08 * c),
        ]
      }
      const across = Math.abs(s)
      if (i < 4) {
        p[1] -= Math.max(0, c) * (collar ? 3.09 : 5.5) * (1 - i * 0.142)
        if (!collar) p[1] -= 1.09 * (1 - i * 0.228)
      }
      // A cloth hem is squarer than the rib cage. Room over the hip joint
      // keeps the moving legs behind the shirt, even at a running stride.
      const boxy = Math.max(0, Math.min(1, (d - 144) / 32)) * (cop ? 0.49 : 1)
      p[0] *= 1 + 0.184 * c * c * boxy
      p[2] -= h * c * 0.267 * s * s * boxy
      const fold =
        Math.sin(13.23 * s + 0.033 * d) + 0.45 * Math.cos(24 * s - 0.038 * d)
      if (i > 4) p[2] -= c * fold * (0.26 + 0.254 * boxy)
      if (i > 11 && !cop) p[1] += Math.sin(6 * s + 0.01 * d) * 0.78
      const ao =
        light *
        (1 -
          (0.066 + 0.148 * Math.max(0, 1 - Math.abs(d - 111) / 38)) *
            across ** 4)
      if (!rear) {
        const v =
          top +
          (hem - top) * fraction +
          (skin - top) * Math.max(0, 1 - i / 5) * c * c
        const reach = Math.min(width, r * 1.87)
        const u = s * 0.706 + (0.588 * Math.asin(s)) / Math.PI
        return [
          x - u * reach,
          v,
          ao,
          (tee && i > 1) || (clothes && i > 3) ? tint : null,
        ]
      }
      const [u0, u1, v0, v1] = back
      const t = 0.5 + 0.316 * s + (0.368 * Math.asin(s)) / Math.PI
      const seam = collar && (i === 7 || i === 3)
      if (index === 7) {
        const over = d > 145 || Math.abs(across - 0.53) < 0.13
        if (over) return [1645 + 17 * s, 255 + fraction * 69, ao]
      }
      return [
        u0 + t * (u1 - u0),
        v0 + fraction * (v1 - v0),
        ao * (seam ? 0.77 : 1),
        tint,
      ]
    },
    cop ? 16 : 12,
  )

  // Shape the seat and the fly between the moving thighs. The final rows
  // recede into the legs rather than ending on a straight transverse edge.
  const pants = clothes?.trousers ?? index
  const [v] = trousers[pants][0]
  const center = shirts[pants][0]
  cloth.section(
    [
      [177, 36.3, 20, 0, 0, 0.55],
      [184, 39.9, 24.94, 0, 0, 0.76],
      [190, 40.1, 25.14, 0, 0.68, 0.89],
      [196, 39.2, 24, 0, 0.61, 0.953],
      [202, 36, 21.8, 0, 0.72, 0.98],
      [208, 29, 17.78, 0, 0.89, 0.94],
      [215, 18.54, 12, 0, 0.94, 0.882],
      [220, 8.46, 7.54, 0, 0.63, 0.72],
      [222, 0.17, 0.16, 0, 0.58, 0.61],
    ],
    (p, [d, , , , , light], s, c, rear) => {
      p[0] *= 1 + 0.16 * c * c
      p[2] -= 2.87 * c * s * s
      if (cop) p[2] *= 1 - Math.min(0.24, Math.max(0, (d - 184) * 0.014))
      if (cop && rear)
        return [x + 46 + p[0] * 0.62, 424 + (d - 193) * 1.25, light]
      const u = pants === 7 ? center + 40 + s * 18 : center - p[0] * 1.82
      const rise = cop
        ? Math.max(-2, (d - 195) * 2)
        : Math.max(0, d - 195) * (pants === 7 ? 0.38 : 1.39)
      return [u, v + rise, light]
    },
    10,
  )
  if (cop) uniform(trunk, cloth)
  if (clothes) outerwear(cloth, rows, clothes)
  cloth.finish(trunk, 0, 208, 0)
}

export function slacks(leg, knee, side, index, sheet, boots = false) {
  const center = shirts[index][0],
    column = trousers[index]
  const cut = index === 4,
    lean = index === 7
  const taper = lean ? 0.866 : index === 5 ? 1.045 : 0.983
  function cuff(group, pivot, rows) {
    const part = tailor(sheet)
    part.section(
      rows,
      (p, [d, r, h], s, c, rear) => {
        const j = d < 233 ? 0 : d < 291 ? 1 : d < 341 ? 2 : 3
        const [v, u, w] = column[j],
          [vv, uu, ww] = column[j + 1]
        const f = Math.max(
          0,
          Math.min(1, (d - [204, 233, 291, 341][j]) / [29, 58, 50, 35][j]),
        )
        let a = u + (uu - u) * f
        let b = Math.min(w + (ww - w) * f, r * 1.73)
        if (cut && d >= 301) {
          a = 53 + Math.min(5, (d - 301) * 0.082)
          b = Math.min(b, d < 340 ? 12 : 8)
        }
        const shade = Math.max(0.55, Math.min(1, 0.723 + (d - 192) * 0.019))
        p[0] += side * Math.max(-2, Math.min(1.04, (d - 227) * 0.056))
        const fold = 0.38 * Math.sin(16 * s + d * 0.074)
        p[2] += fold * c * Math.min(1, r / 17)
        if (boots && d > 327) {
          // The trouser leg tucks inside the tapered rubber shaft.
          const tuck = Math.max(0.56, 1 - (d - 327) * 0.012)
          p[0] *= tuck
          p[2] *= tuck
        }
        if (d < 233) p[2] -= h * 0.34 * c * s * s * Math.min(1, (233 - d) / 17)
        const blend = index === 7 ? 1 : Math.min(1, Math.max(0, (d - 198) / 32))
        const pos = (side * 21 + p[0]) * 1.82
        const uLeg = side * a + s * b
        const light = shade * (1 - 0.08 * Math.max(0, -s * side))
        let horizontal = center - pos + (pos - uLeg) * blend,
          vertical = v + (vv - v) * f
        // The stance of the work trousers leans left below mid-thigh.
        // Keep both the inner and outer seams inside their own leg.
        if (index === 0)
          horizontal -= Math.max(0, Math.min(10, (vertical - 489) * 0.1))
        if (index === 1 && d < 233) {
          vertical = 397 + Math.max(-2, (d - 195) * 2)
          if (rear) {
            vertical = 424 + (d - 193) * 1.25
            horizontal += (center + 46 + pos * 0.341 - horizontal) * (1 - blend)
          }
        }
        return [horizontal, vertical, light]
      },
      8,
    )
    part.finish(group, 0, pivot, 0)
  }
  cuff(leg, 206, [
    [181, 0.6, 0.6],
    [187, 15.5, 18.42],
    [195, 19.88, 22.51],
    [206, 21.14, 24.49],
    [220, 21.62, 25.34],
    [233, 21.62, 25.1],
    [257, 19.87 * taper, 22.38],
    [278, 18.32 * taper, 20.05],
    [289, 17.19 * taper, 19.74],
    [297, 15.3 * taper, 16.44],
    [304, 9.9 * taper, 10.22],
    [307, 0.32, 0.41],
  ])
  cuff(knee, 293, [
    [279, 0.58, 0.59],
    [282, 10.4 * taper, 10.7],
    [288, 15.66 * taper, 16.74],
    [294, 17.16 * taper, 18.36],
    [301, 17.64 * taper, 18.68],
    [311, cut ? 11.83 : 16.87 * taper, cut ? 13.01 : 17.38, 0, 1.05],
    [327, cut ? 11.12 : 16.39 * taper, cut ? 12.82 : 17.3, 0, 1.48],
    [344, cut ? 9.28 : 16 * taper, cut ? 10.07 : 16.4, 0, 1.5],
    [358, cut ? 7.46 : 15.72 * taper, cut ? 8.71 : 16.35, 0, 1.1],
    [364, cut ? 7.08 : 16.82 * taper, cut ? 8.59 : 17.59, 0, 0.64],
    [372, cut ? 7.15 : 15.54 * taper, cut ? 8.46 : 15.98],
    [375, cut ? 6.36 : 12.59 * taper, cut ? 7.64 : 13.49],
    [378, 6.28, 8.17],
    [379, 0.2, 0.2],
  ])
}
