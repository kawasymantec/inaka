import { T, group, box, mesh, cyl, line, ball } from '../engine.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pottery } from '../ceramics.js'
import { table, ledge, solid } from './plot.js'
import {
  beams,
  pine,
  sill,
  iron,
  linen,
  paper,
  print,
  contact,
  series,
} from './finish.js'

const { PI, sin, cos } = Math
const brass = 0xa38452

// Banded rush mats in an eight-mat arrangement. Roll two short courses
// across the weave to break up the light at oblique angles.
function tatami() {
  const rand = series(1901)
  const mat = print(512, 1024, (a, w, h) => {
    const img = a.createImageData(w, h)
    const warp = Array.from({ length: w }, () => rand())
    for (let y = 0; y < h; y++) {
      const broad = rand() * 18 + 4 * cos(y * 0.328)
      for (let x = 0; x < w; x++) {
        const i = 4 * (x + y * w)
        const grain = rand() * 18 + 22 * warp[x] + 4 * sin(x * 0.012) + broad
        const edge = Math.min(x, w - x, y, h - y)
        const seam = 1 - 0.24 * Math.exp(-0.243 * edge)
        const f =
          (0.929 +
            0.042 * sin(y * 1.38) -
            ((x + 2 * (y % 4)) % 36 === 1 ? 0.24 : 0)) *
          seam
        img.data[i] = (166 + grain) * f
        img.data[i + 1] = (154 + grain) * f
        img.data[i + 2] = (99 + grain) * f
        img.data[i + 3] = 255
      }
    }
    a.putImageData(img, 0, 0)
    for (const x of [0, w - 21]) {
      a.fillStyle = '#434638'
      a.fillRect(x, 0, 21, h)
      a.fillStyle = '#b9b587'
      for (let y = 0; y < h; y += 12) {
        for (let j = 0; j < 3; j++) {
          a.fillRect(x + 2 + j * 5, y + 3 + (j % 2) * 4, 3, 2)
          a.fillRect(x + 2 + j * 5, y + 6 + (j % 2) * 4, 3, 1)
        }
      }
    }
  })
  return mat
}
function mats(g) {
  const grass = tatami()
  const template = new T.PlaneGeometry(0.934, 1.872)
  const x = table.x,
    z = table.z
  // Eight jo, avoiding four corners meeting under the low table.
  for (const [i, j, horizontal] of [
    [-1, -1.5, true],
    [1, -1.5, true],
    [-1.5, 0, false],
    [1.5, 0, false],
    [0, -0.5, true],
    [0, 0.5, true],
    [-1, 1.5, true],
    [1, 1.5, true],
  ]) {
    const patch = group(
      g,
      x + i * 0.939,
      0.008,
      z + j * 0.939,
      horizontal ? PI / 2 : 0,
    )
    mesh(patch, template, grass, 0, 0, 0).rotation.x = -PI / 2
  }
  for (const k of [-1, 1]) {
    box(g, beams, x, 0.004, z + k * 1.91, 3.91, 0.016, 0.067)
    box(g, beams, x + k * 1.911, 0.004, z, 0.067, 0.016, 3.89)
  }
}

function cushions(g) {
  const cushion = new RoundedBoxGeometry(0.534, 0.091, 0.525, 2, 0.041)
  const cloth = print(256, 256, (a, w, h) => {
    a.fillStyle = '#37486a'
    a.fillRect(0, 0, w, h)
    for (let y = -4; y < 276; y += 16) {
      a.strokeStyle = '#8394a1'
      a.lineWidth = 1.34
      for (let x = y % 32 ? -26 : -10; x < w + 40; x += 32) {
        a.beginPath()
        a.moveTo(x - 16, y)
        a.lineTo(x, y - 15)
        a.lineTo(x + 16, y)
        a.stroke()
        a.fillStyle = '#b8c4bb'
        a.fillRect(x - 1, y - 8, 3, 3)
      }
    }
    a.fillStyle = '#22304b'
    a.fillRect(0, 0, w, 10)
    a.fillRect(0, h - 10, w, 10)
  })
  for (let i = 0; i < 3; i++) {
    const p = group(
      g,
      [-0.127, 0.12, 1.022][i],
      0.046,
      [0.779, -0.758, 0.013][i],
      [0.101, -0.032, -0.124][i],
    )
    contact(p, 0, -0.045, 0, 0.672, 0.663)
    mesh(p, cushion, cloth, 0, 0.001, 0)
    ball(p, 0x202e4a, 0, 0.045, 0, 0.021, 0.008, 0.021, true)
    for (const k of [-1, 1]) {
      line(
        p,
        0xc2b7a5,
        [-0.026, 0.046, 0.026 * k],
        [0.026, 0.047, -0.026 * k],
        0.0018,
      )
    }
  }
}

function tea(g) {
  const teaTray = group(g, 0.201, table.y, 0.062, 0.136)
  cyl(teaTray, 0x653529, 0, 0.009, 0, 0.172, 0.017, 0.171, 32)
  cyl(teaTray, 0x332520, 0, 0.018, 0, 0.163, 0.005, 0.163, 32)
  pottery(teaTray, 0.063, 0.021, -0.021, 'kyusu', 0.149, 1)
  for (const k of [-1, 1])
    pottery(teaTray, -0.068, 0.021, k * 0.054, 'cup', 0.079, 4)
  pottery(g, 0.48, table.y, -0.123, 'jar', 0.178, 3)
  const sweets = group(g, -0.269, table.y, 0.075)
  pottery(sweets, 0, 0.009, 0, 'dish', 0.204, 2)
  for (let j = 0; j < 3; j++) {
    ball(
      sweets,
      j ? 0xb88650 : 0xd0aa71,
      0.042 * cos(j * 2.081),
      0.033,
      0.042 * sin(j * 2.081),
      0.037,
      0.025,
      0.038,
      true,
    )
  }
  // A folded pair of reading glasses on a little notebook.
  const note = group(g, -0.481, table.y, -0.17, 0.182)
  box(note, 0x70402b, 0, 0.004, 0, 0.167, 0.01, 0.211)
  box(note, 0xe7d9b7, 0, 0.01, 0, 0.159, 0.012, 0.208)
  box(note, 0x965e41, 0, 0.019, 0, 0.167, 0.005, 0.211)
  box(note, 0xede3ce, 0, 0.023, -0.042, 0.101, 0.002, 0.046)
  const frame = new T.TorusGeometry(0.028, 0.0028, 6, 17)
  for (const k of [-1, 1]) {
    const lens = mesh(note, frame, iron, k * 0.032, 0.031, -0.005, 1, 0.82, 1)
    lens.rotation.x = -1.394
    line(note, iron, [k * 0.058, 0.032, 0], [-k * 0.053, 0.045, 0.024], 0.0021)
  }
  box(note, iron, 0, 0.032, 0, 0.016, 0.005, 0.004)
}
function kotatsu(g) {
  const low = group(g, table.x, 0.008, table.z)
  contact(low, 0, 0, 0, 1.635, 1.082)
  for (let i of [-1, 1]) {
    for (let j of [-1, 1]) {
      box(low, beams, i * 0.619, 0.151, j * 0.31, 0.096, 0.303, 0.096)
      contact(low, i * 0.619, 0.001, j * 0.31, 0.172, 0.188)
    }
    box(low, sill, 0, 0.262, 0.324 * i, 1.263, 0.115, 0.055)
    box(low, sill, 0.632 * i, 0.262, 0, 0.055, 0.115, 0.608)
  }
  box(low, beams, 0, 0.299, 0, 1.438, 0.066, 0.808)
  box(low, sill, 0, 0.336, 0, 1.444, 0.038, 0.813)
  cushions(low)
  tea(low)
}

function drawers(g, x, y, w, h, depth, n) {
  for (let j = 0; j < n; j++) {
    const cy = y + (h * (j + 0.5)) / n
    box(g, sill, x, cy, depth, w - 0.013, h / n - 0.011, 0.057)
    box(g, 0x322a23, x, cy, depth + 0.034, 0.138, 0.057, 0.015)
    box(g, brass, x, cy - 0.012, depth + 0.052, 0.092, 0.018, 0.017)
  }
}

function cabinet(g) {
  const oak = group(g, ledge.x, 0, ledge.z)
  contact(oak, 0, 0, 0, 3.212, 0.743)
  box(oak, beams, 0, 0.52, -0.022, 2.782, 1.027, 0.471)
  for (const k of [-1, 1]) {
    drawers(oak, k * 0.866, 0.093, 0.926, 0.851, 0.212, 3)
    for (const x of [0.392, 1.351]) {
      box(oak, beams, k * x, 1.454, 0, 0.071, 1.232, 0.486)
    }
    for (const x of [0.427, 1.303]) {
      box(oak, pine, k * x, 1.295, 0.246, 0.034, 0.463, 0.047)
    }
  }
  drawers(oak, 0, 0.093, 0.747, 0.851, 0.212, 4)
  box(oak, pine, 0, 1.541, -0.233, 2.724, 1.046, 0.051)
  box(oak, sill, 0, ledge.y - 0.038, 0, 2.924, 0.076, 0.537)
  box(oak, beams, 0, 1.56, 0, 2.802, 0.073, 0.495)
  box(oak, sill, 0, 2.034, 0, 2.894, 0.09, 0.529)
  for (const k of [-1, 1]) {
    const p = group(oak, k * 0.857, 1.059, 0, -k * 0.109)
    pottery(p, -k * 0.172, 0, 0.028, 'jar', 0.278, 3)
    pottery(p, k * 0.13, 0, -0.081, 'vase', 0.402, 4)
    pottery(p, k * 0.148, 0, 0.111, 'cup', 0.112, 1)
    const top = group(oak, k * 0.865, 1.596, 0)
    pottery(top, -0.138, 0, -0.082, 'plate', 0.253, 0)
    pottery(top, 0.151, 0, -0.077, 'plate', 0.291, 2)
    for (let j = -1; j <= 1; j++)
      pottery(top, j * 0.157, 0, 0.102, 'cup', 0.097, 4)
  }
  pottery(oak, 0, 1.596, 0, 'bowl', 0.163, 2)
  // A soft hand-woven runner under whichever keepsake is on display.
  box(oak, 0x28364b, 0, ledge.y - 0.002, 0, 0.638, 0.006, 0.443)
  for (const k of [-1, 1]) {
    box(oak, 0xdcc39b, k * 0.291, ledge.y + 0.001, 0, 0.005, 0.002, 0.412)
    box(oak, brass, k * 0.31, ledge.y + 0.001, 0, 0.009, 0.002, 0.431)
  }
}
function pendant(g, x, z) {
  const p = group(g, x, 0, z)
  cyl(p, iron, 0, 2.427, 0, 0.008, 0.366)
  cyl(p, beams, 0, 2.245, 0, 0.082, 0.047, 0.153, 12)
  cyl(p, paper, 0, 2.146, 0, 0.167, 0.168, 0.317, 16)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    line(
      p,
      0x674426,
      [0.169 * cos(a), 2.233, 0.169 * sin(a)],
      [0.322 * cos(a), 2.062, 0.322 * sin(a)],
      0.008,
      5,
    )
  }
  cyl(p, beams, 0, 2.046, 0, 0.328, 0.034, 0.328, 16)
  cyl(p, paper, 0, 2.027, 0, 0.314, 0.008, 0.314, 16)
  line(p, iron, [0.093, 2.038, 0.085], [0.093, 1.771, 0.085], 0.0027)
  ball(p, brass, 0.093, 1.754, 0.085, 0.011, 0.026, 0.011)
}
function shoji(g) {
  // Open leaves at either end of the partition keep the way to the
  // cabinet clear while the kitchen can be seen through the lower hall.
  const x = -1.069
  const screen = group(g, x, 0, 0, PI / 2)
  for (const [u, w] of [
    [1.009, 0.569],
    [6.687, 0.433],
  ]) {
    box(screen, linen, u, 1.08, 0, w, 2.102, 0.038)
    box(screen, beams, u, 0.188, 0, w, 0.346, 0.071)
    for (const k of [-1, 1]) {
      box(screen, sill, u + 0.5 * w * k, 1.267, 0, 0.081, 2.532, 0.103)
      box(screen, pine, u + 0.158 * w * k, 1.17, 0, 0.023, 1.621, 0.057)
    }
    for (let j = 0; j < 8; j++)
      box(screen, pine, u, 0.37 + 0.236 * j, 0, w, 0.024, 0.054)
    solid(x, -u, 0.124, w + 0.058, 2.73)
  }
  box(screen, beams, 3.891, 2.15, 0, 6.423, 0.139, 0.155)
  box(screen, pine, 3.891, 2.501, 0, 6.423, 0.112, 0.164)
  for (let i = 0; i < 41; i++)
    box(screen, pine, 0.884 + i * 0.1516, 2.329, 0, 0.019, 0.258, 0.045)
}
export function sittingRoom(g) {
  shoji(g)
  mats(g)
  kotatsu(g)
  cabinet(g)
  pendant(g, table.x, table.z)
}
