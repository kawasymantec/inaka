import {
  T,
  scene,
  group,
  mesh,
  box,
  cyl,
  line,
  texture,
  bake,
} from '../engine.js'
import { roofscape, plaster } from '../architecture.js'
import { glass, glassFront } from '../reflections.js'
import { bellRow } from '../furin.js'
import { spot, floor, width, length, homeId } from './plot.js'
import {
  beams,
  pine,
  sill,
  stone,
  iron,
  linen,
  paper,
  panel,
  print,
  series,
} from './finish.js'

const half = width / 2
const eave = 2.96
const { PI } = Math

// Include the house roof in the village's existing tile sheets and shadow
// batches, before finishRoofscape packs those pieces into the street.
export function addRoof() {
  const center = spot(0, -length / 2)
  const g = group(scene, center.x, floor.y, center.z, center.yaw)
  roofscape(g, width, length, eave, homeId, 'home', 8, center.z)
  bake(g)
  g.userData.tile = [center.x, center.z, 162]
}

const meshMap = texture(128, 128, (a, w, h) => {
  a.fillStyle = '#a3a8a70c'
  a.fillRect(0, 0, w, h)
  a.fillStyle = '#252a29a6'
  for (let i = 0; i < w; i += 8) {
    a.fillRect(i, 0, 1.1, h)
    a.fillRect(0, i, w, 1.1)
  }
})
meshMap.wrapS = meshMap.wrapT = T.RepeatWrapping
meshMap.repeat.set(13, 24)
const net = new T.MeshBasicMaterial({
  map: meshMap,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})

// The sliding panes and a mesh screen occupy different tracks. One front
// sash is open, with the screen in its place on the outside.
function windowBay(g, w, h, bottom, screen) {
  const cy = bottom + h / 2
  box(g, plaster, 0, bottom / 2, 0, w, bottom, 0.143)
  const spare = eave - bottom - h
  box(g, plaster, 0, eave - spare / 2, 0, w, spare, 0.143)
  const span = (w - 0.12) / 3
  for (const k of [-1, 1]) {
    box(g, beams, k * (w / 2 - 0.048), cy, 0, 0.105, h + 0.08, 0.205)
    box(g, beams, 0, cy + (k * h) / 2, 0, w, 0.102, 0.245)
    box(g, pine, 0, cy + k * (h / 2 - 0.051), -0.094, w - 0.13, 0.028, 0.061)
  }
  for (let j = 0; j < 3; j++) {
    const x = span * (j - 1),
      z = 0.044 - (j % 2) * 0.054
    const outside = j === 2 && screen
    panel(g, outside ? net : glass, x, cy, z, span - 0.045, h - 0.12)
    for (const sign of [-1, 1]) {
      box(
        g,
        iron,
        x + sign * (span / 2 - 0.019),
        cy,
        z,
        0.038,
        h - 0.092,
        0.039,
      )
      box(g, iron, x, cy + sign * (h / 2 - 0.081), z, span, 0.06, 0.036)
    }
    box(g, iron, x, bottom + h * 0.364, z, span, 0.042, 0.037)
    box(
      g,
      0x928676,
      x + span / 2 - 0.036,
      cy - 0.095,
      z - 0.033,
      0.027,
      0.077,
      0.031,
    )
    if (!outside && screen) {
      // Low translucent paper screens inside the front room.
      box(g, linen, x, bottom + h * 0.187, -0.068, span, 0.353 * h, 0.014)
      for (let k = -1; k <= 1; k++)
        box(
          g,
          pine,
          x + span * k * 0.293,
          bottom + h * 0.18,
          -0.085,
          0.017,
          h * 0.355,
          0.024,
        )
      for (let k = 1; k <= 3; k++)
        box(g, pine, x, bottom + h * 0.12 * k, -0.085, span, 0.019, 0.027)
    }
  }
}

function doorstep(g) {
  // The first tread and the stone below it follow footing()'s short ramp.
  box(g, stone, 0, -0.168, 0.191, 2.08, 0.318, 0.443)
  box(g, stone, 0, -0.239, 0.542, 2.21, 0.243, 0.268)
  box(g, beams, 0, 0.014, 0.01, 1.96, 0.052, 0.195)
  box(g, 0xa38f74, 0, 0.04, 0.045, 1.96, 0.009, 0.027)
  for (const k of [-1, 1]) {
    const u = 1.456 * k
    box(g, beams, k * 0.989, 1.111, 0.067, 0.112, 2.222, 0.157)
    box(g, plaster, u, 1.115, 0, 0.964, 2.23, 0.146)
    box(g, beams, u, 1.064, 0.121, 0.903, 2.047, 0.058)
    box(g, linen, u, 1.237, 0.155, 0.798, 1.528, 0.016)
    for (let i = -4; i <= 4; i++)
      box(g, beams, u + i * 0.091, 1.235, 0.18, 0.023, 1.658, 0.036)
    for (let i = 0; i < 4; i++)
      box(g, beams, u, 0.442 + i * 0.524, 0.184, 0.837, 0.04, 0.028)
    box(g, iron, u - k * 0.378, 0.947, 0.193, 0.036, 0.168, 0.031)
  }
  box(g, plaster, 0, 2.594, 0, 3.872, 0.738, 0.149)
  box(g, beams, 0, 2.17, 0, 3.946, 0.166, 0.257)
  box(g, beams, 0, 2.411, 0.126, 3.91, 0.089, 0.145)
  for (let i = -9; i <= 9; i++)
    box(g, sill, i * 0.197, 2.31, 0.096, 0.069, 0.176, 0.054)
  // A shallow gable-side landing canopy, worn cedar below folded zinc.
  const canopy = group(g, 0, 2.54, 0.512)
  canopy.rotation.x = 0.139
  box(canopy, beams, 0, 0, 0, 3.656, 0.108, 1.165)
  box(canopy, 0x424649, 0, 0.07, 0, 3.715, 0.048, 1.205)
  for (let i = -5; i <= 5; i++)
    box(canopy, sill, i * 0.311, -0.075, 0, 0.051, 0.064, 1.156)
  for (const i of [-1, 1])
    line(
      g,
      0x4f3523,
      [i * 1.54, 2.021, 0.149],
      [i * 1.54, 2.417, 0.721],
      0.039,
      6,
    )
  box(g, iron, -1.063, 1.32, 0.211, 0.098, 0.171, 0.041)
  cyl(g, 0xdbd4bd, -1.063, 1.285, 0.244, 0.024, 0.023).rotation.x = PI / 2
  box(g, iron, 0, 2.397, 0.604, 0.287, 0.094, 0.194)
  box(g, paper, 0, 2.331, 0.604, 0.248, 0.071, 0.166)
}

function nameplate(g) {
  const board = print(208, 447, (a, w, h) => {
    const rand = series(41)
    a.fillStyle = '#d5b37a'
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < 400; i++) {
      a.strokeStyle = i % 2 ? '#843c1824' : '#ffe0a335'
      const x = rand() * w
      a.lineWidth = 0.7 + rand() * 2.5
      a.beginPath()
      a.moveTo(x, 0)
      a.bezierCurveTo(x - 10, 84, x + 12, 290, x + 3, h)
      a.stroke()
    }
    a.strokeStyle = '#623c24'
    a.lineWidth = 3
    a.strokeRect(10, 10, w - 20, h - 20)
    a.font = 'bold 145px "Yu Mincho","Noto Serif CJK JP",serif'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillStyle = '#251b15'
    a.fillText('は', w / 2, 125)
    a.fillText('る', w / 2, 299)
    a.strokeStyle = '#9f3823'
    a.strokeRect(28, 361, 36, 36)
    a.font = '30px serif'
    a.fillStyle = '#9f3823'
    a.fillText('春', 46, 380)
  })
  box(g, 0x624129, 1.098, 1.485, 0.199, 0.212, 0.461, 0.057)
  panel(g, board, 1.098, 1.485, 0.23, 0.198, 0.444)
}

export function building(g) {
  box(g, stone, 0, -0.33, -length / 2, width + 0.151, 0.556, length + 0.158)
  box(g, beams, 0, -0.058, -length / 2, width + 0.133, 0.101, length + 0.105)
  box(g, pine, 0, -0.025, -length / 2, width, 0.049, length)
  box(g, sill, 0, 2.681, -length / 2, width, 0.106, length)
  box(g, plaster, 0, eave * 0.5, -length, width, eave, 0.148)
  for (let i = 0; i <= 6; i++) {
    box(
      g,
      beams,
      0,
      2.58,
      -0.14 - (i * (length - 0.28)) / 6,
      width,
      0.13,
      0.125,
    )
  }
  for (const k of [-1, 1]) {
    const front = group(g, k * 3.108, 0, 0)
    windowBay(front, 2.372, 1.593, 0.493, k === 1)
    const p = spot(k * 3.108, 0.043)
    glassFront(p.x, floor.y + 1.286, p.z, p.yaw, 2.33)
    const side = group(g, k * half, 0, -length / 2, (k * PI) / 2)
    const sillHeight = k === 1 ? 0.497 : 1.041
    windowBay(side, 3.477, 2.111 - sillHeight, sillHeight, k === 1)
    for (const corner of [-1, 1]) {
      const u = (corner * (length + 3.477)) / 4
      box(side, plaster, u, eave / 2, 0, (length - 3.477) / 2, eave, 0.145)
      box(side, beams, u, 0.347, 0.082, (length - 3.477) / 2, 0.665, 0.056)
      box(side, beams, u, 0.687, 0.106, (length - 3.477) / 2, 0.067, 0.075)
      box(
        g,
        beams,
        k * half,
        1.366,
        corner < 0 ? -length : 0,
        0.183,
        2.761,
        0.183,
      )
    }
    box(side, beams, 0, 2.153, 0, length, 0.135, 0.244)
    box(side, beams, 0, 2.762, 0, length + 0.312, 0.193, 0.241)
    box(side, beams, 0, 0.041, 0, length, 0.111, 0.208)
    box(g, beams, k * 1.929, 1.394, 0, 0.143, 2.792, 0.223)
    cyl(g, 0x524639, k * 4.198, 1.25, 0.155, 0.048, 2.962)
    line(g, 0x524639, [k * 4.198, 2.7, 0.155], [k * 4.198, 2.753, 0.804], 0.049)
    for (const h of [0.37, 1.732, 2.56])
      cyl(g, 0x998576, k * 4.198, h, 0.155, 0.057, 0.034)
    for (const z of [0, -length]) {
      if (k === 1) box(g, beams, 0, 2.77, z, width + 0.26, 0.197, 0.231)
      box(g, beams, k * 2.81, 0.04, z, 2.927, 0.135, 0.226)
    }
  }
  doorstep(g)
  nameplate(g)
  bellRow(group(g, 3.38, 2.623, 0.641), [[0, 0, 3, 1.73]])
}
