// Photograph coordinates used to fit the four festival characters to the
// common articulated body. Each arm and trouser leg has its own centreline.
import { photo } from './engine.js'
export const summer = photo('summer')
const people = [
  {
    x: 244,
    top: 92,
    eyes: 150,
    chin: 200,
    neck: 223,
    hem: 445,
    ankle: 744,
    face: 2.18,
    jacket: 1.61,
    arm: [
      [234, 57, 4],
      [250, 63, 17],
      [310, 85, 19],
      [359, 101, 12],
      [420, 119, 9],
      [473, 130, 9],
      [505, 132, 5],
    ],
    leg: [
      [445, 35, 29],
      [530, 42, 30],
      [592, 46, 28],
      [613, 49, 17],
      [660, 55, 16],
      [716, 58, 10],
      [744, 58, 11],
    ],
  },
  {
    x: 701,
    top: 15,
    eyes: 70,
    chin: 125,
    neck: 142,
    hem: 431,
    ankle: 750,
    face: 1.96,
    jacket: 1.82,
    arm: [
      [152, 65, 7],
      [195, 90, 23],
      [277, 117, 28],
      [314, 124, 16],
      [360, 140, 13],
      [409, 150, 10],
      [443, 157, 13],
      [475, 151, 5],
    ],
    leg: [
      [431, 42, 34],
      [541, 48, 31],
      [645, 53, 29],
      [718, 58, 29],
      [750, 58, 23],
    ],
  },
  {
    x: 1184,
    top: 46,
    eyes: 104,
    chin: 157,
    neck: 176,
    hem: 434,
    ankle: 753,
    face: 2.08,
    jacket: 1.94,
    arm: [
      [186, 58, 4],
      [213, 77, 17],
      [279, 96, 21],
      [321, 102, 14],
      [364, 121, 13],
      [421, 143, 9],
      [465, 151, 10],
      [487, 148, 5],
    ],
    leg: [
      [434, 44, 32],
      [523, 47, 31],
      [603, 49, 26],
      [694, 52, 26],
      [753, 53, 24],
    ],
  },
  {
    x: 1661,
    top: 23,
    eyes: 83,
    chin: 139,
    neck: 162,
    hem: 505,
    ankle: 743,
    face: 2.01,
    jacket: 2.14,
    arm: [
      [181, 72, 5],
      [209, 85, 17],
      [255, 99, 19],
      [314, 117, 16],
      [386, 136, 12],
      [439, 146, 11],
      [473, 152, 9],
      [481, 150, 5],
    ],
    leg: [
      [519, 43, 27],
      [594, 46, 22],
      [694, 48, 22],
      [743, 49, 22],
    ],
  },
]
const remap = (y, a, b, l, h) =>
  l + (h - l) * Math.min(1, Math.max(0, (y - a) / (b - a)))
function sample(path, y) {
  let j = 1
  while (j + 1 < path.length && path[j][0] < y) j++
  const a = path[j - 1],
    b = path[j]
  return [remap(y, a[0], b[0], a[1], b[1]), remap(y, a[0], b[0], a[2], b[2])]
}
export function fitFestival(index, part, side) {
  const a = people[index - 4]
  return (y, s, c, back, row) => {
    let x = a.x,
      v
    if (part === 'head') {
      v =
        y < 36
          ? remap(y, 6, 36, a.top, a.eyes)
          : remap(y, 36, 64, a.eyes, a.chin)
      if (back) v = y < 52 ? a.top + 14 + s * 7 : a.neck - 9
      const nose = back
        ? 0
        : 5.7 * Math.max(0, 1 - Math.abs(y - 42) / 7) * Math.pow(c, 12)
      return [x + s * row[1] * a.face, v, nose]
    }
    if (part === 'body') {
      v =
        y < 74
          ? remap(y, 52, 74, a.chin - 3, a.neck)
          : remap(y, 74, 221, a.neck, a.hem - 7)
      if (back) v = Math.max(v, a.neck + 64)
      return [x + s * row[1] * a.jacket, v]
    }
    const path = a[part]
    const arm = part === 'arm'
    v = remap(y, arm ? 81 : 201, arm ? 228 : 375, path[0][0], path.at(-1)[0])
    const [mid, width] = sample(path, v)
    return [x + side * mid + s * width * 0.91, v]
  }
}
