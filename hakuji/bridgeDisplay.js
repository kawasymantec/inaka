// The command deck's wall display. All overlays use the same projection as
// the underlying DEM, so the tracks stay registered to the valley floor.
import { LinearFilter } from 'three'
import heights from '../data/height.json'
import coasts from './coasts.json'
import { canvas } from './instruments.js'
import { insignia } from './insignia.js'

const w = 1024,
  h = 336
const ice = '#effffb',
  mint = '#6dffe2',
  amber = '#ffc063',
  red = '#ff644c'

function print(g, text, x, y, size, color, align = 'left') {
  g.textAlign = align
  g.fillStyle = color
  const font =
    size < 16
      ? '"DejaVu Sans Mono", monospace'
      : 'Arial, "Liberation Sans", sans-serif'
  g.font = 'bold ' + size + 'px ' + font
  g.fillText(text, x, y)
}

function ring(g, x, y, rx, ry, ink, width = 2) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.lineWidth = width
  g.strokeStyle = ink
  g.stroke()
}

// Looking south from the rice fields. Samples align to the 4 m GSI grid.
function project(x, z) {
  const elev = heights[((z + 1400) / 4) * 351 + (x + 800) / 4] * 0.1
  const d = 520 - z
  return [
    512 - (x + 100) * (0.53 + 0.00021 * d),
    150 + 0.143 * d - 0.34 * (elev - 65),
  ]
}

function relief(g) {
  const line = g.createLinearGradient(0, 46, 0, 315)
  line.addColorStop(0, '#a5ffdf')
  line.addColorStop(0.47, '#27cfd7')
  line.addColorStop(1, '#126193')
  const ground = g.createLinearGradient(0, 25, 0, 312)
  ground.addColorStop(0, '#167b83')
  ground.addColorStop(0.6, '#063451')
  ground.addColorStop(1, '#051832')
  const rim = new Path2D()
  const grid = new Path2D()
  const rows = []
  // Combine the shallow wireframe into three strokes and a single fill to
  // avoid repainting every hidden face when the bridge first appears.
  for (let z = 520; z >= -920; z -= 32) {
    const row = []
    for (let x = 600; x >= -800; x -= 28) {
      const p = project(x, z)
      if (!rows.length) rim.lineTo(...p)
      if (!row.length) grid.moveTo(...p)
      else grid.lineTo(...p)
      row.push(p)
    }
    rows.push(row)
  }
  const body = new Path2D(rim)
  for (const row of rows) body.lineTo(...row[row.length - 1])
  for (let i = rows.length - 1; i >= 0; i--) body.lineTo(...rows[i][0])
  body.closePath()
  g.fillStyle = ground
  g.fill(body)
  g.strokeStyle = line
  g.lineWidth = 2.5
  g.stroke(rim)
  g.lineWidth = 1.5
  g.stroke(grid)
  g.beginPath()
  for (let i = 0; i < rows[0].length; i++) {
    g.moveTo(...rows[0][i])
    for (let j = 1; j < rows.length; j++) g.lineTo(...rows[j][i])
  }
  g.strokeStyle = '#6cfff782'
  g.lineWidth = 1.2
  g.stroke()
  const shade = g.createLinearGradient(0, 0, w, 0)
  shade.addColorStop(0, '#020d20f7')
  shade.addColorStop(0.3, '#020d2000')
  shade.addColorStop(0.7, '#020d2000')
  shade.addColorStop(1, '#020d20f7')
  g.fillStyle = shade
  g.fillRect(0, 0, w, h)
}

// Same Natural Earth coastlines as the orbital cut. Gate times match the
// radar at Fumi's desk, advancing from northern Kyushu to Hokkaido.
function japan(lon, lat) {
  return [512 + (lon - 137.7) * 18, 171 - (lat - 38.1) * 16.8]
}
const gates = [
  [130, 33.2],
  [131.5, 34.1],
  [133.9, 34.6],
  [135.5, 34.7],
  [136.9, 35.2],
  [139.7, 35.7],
  [140.9, 38.3],
  [141.4, 43.1],
]

function national(g) {
  g.fillStyle = '#ae343a'
  g.strokeStyle = '#ff9485'
  g.lineWidth = 2
  for (const island of coasts) {
    if (
      island[0] < 1290 ||
      island[0] > 1460 ||
      island[1] < 310 ||
      island[1] > 455
    )
      continue
    g.beginPath()
    for (let i = 0; i < island.length; i += 2)
      g.lineTo(...japan(island[i] / 10, island[i + 1] / 10))
    g.closePath()
    g.fill()
    g.stroke()
  }
  print(g, 'GATE', 50, 144, 55, ice)
  print(g, 'ALERT', 50, 207, 67, red)
  print(g, 'ACTIVE GATES', 951, 209, 20, ice, 'right')
}

function backdrop(g, alarm) {
  const ink = alarm ? red : mint
  const glow = g.createRadialGradient(520, 142, 3, 520, 142, 480)
  glow.addColorStop(0, alarm ? '#811927' : '#155e76')
  glow.addColorStop(1, alarm ? '#1b0815' : '#020e20')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  g.fillStyle = ink + '2a'
  for (let i = 0; i < w; i += 32) g.fillRect(i, 0, 1, h)
  for (let i = 0; i < h; i += 32) g.fillRect(0, i, w, 1)
  if (alarm) national(g)
  else relief(g)
  g.fillStyle = '#030b18db'
  g.fillRect(0, 0, w, 35)
  g.fillRect(0, h - 31, w, 31)
  insignia(g, 28, 18, 32)
  print(g, 'K-SDF', 56, 25, 21, '#ffcf76')
  g.fillStyle = ink
  g.fillRect(135, 10, 2, 16)
  for (let i = 0; i <= 120; i++) {
    const length = i % 10 ? (i % 5 ? 3 : 7) : 12
    g.fillRect(32 + i * 8, h - 32 - length, 1, length)
    if (i <= 30) {
      g.fillRect(21, 48 + i * 8, length, 1)
      g.fillRect(w - 21 - length, 48 + i * 8, length, 1)
    }
  }
  print(g, alarm ? 'NATIONAL DEFENSE' : 'OKAWACHIYAMA', 154, 26, 21, ice)
  print(
    g,
    alarm ? 'JAPAN    /    WIDE AREA' : 'IMARI    /    SAGA',
    w - 21,
    25,
    15,
    ink,
    'right',
  )
  print(
    g,
    alarm ? 'EMERGENCY  //  GATE DETECTION' : '33.236° N    129.892° E',
    23,
    326,
    14,
    ink,
  )
  print(g, 'HAKUJI    /    COMMAND LINK', w - 21, 326, 14, ink, 'right')
}

// A white armoured figure, split at the knees and visor, at the launch point.
const unit =
  'M-5 -24H5V-20H-5Z M-4 -17H4V-14H-4Z M-9 -15L-17 -17L-22 -7L-14 -6Z M9 -15L17 -17L22 -7L14 -6Z M-19 -4L-13 -5L-11 7L-17 8Z M19 -4L13 -5L11 7L17 8Z M-11 -11H11L6 2H-6Z M-7 4H7L11 12H3L0 7L-3 12H-11Z M-11 14H-4L-6 24H-15Z M11 14H4L6 24H15Z'

function track(g, x, y, threat) {
  const ink = threat ? amber : ice
  g.save()
  g.translate(x, y)
  ring(g, 0, 0, 27, 8, ink)
  g.fillStyle = ink
  g.fillRect(-1, -59, 2, 60)
  g.translate(0, -88)
  g.strokeStyle = ink
  g.lineWidth = 2.5
  g.beginPath()
  const dir = threat ? -1 : 1
  g.moveTo(dir * 28, 0)
  g.lineTo(dir * 58, -30)
  g.lineTo(dir * 244, -30)
  g.stroke()
  const left = threat ? -244 : 58
  g.fillStyle = '#030f22ef'
  g.fillRect(left, -72, 186, 41)
  print(
    g,
    threat ? 'YOIBAMI' : '01 / HAKUJI',
    left + 93,
    -41,
    28,
    ink,
    'center',
  )
  g.beginPath()
  if (threat) {
    g.moveTo(0, -30)
    g.lineTo(30, 0)
    g.lineTo(0, 30)
    g.lineTo(-30, 0)
    g.closePath()
  } else g.arc(0, 0, 29, 0, 2 * Math.PI)
  g.fillStyle = '#021227'
  g.fill()
  g.stroke()
  g.fillStyle = ink
  if (threat) {
    g.fillRect(-3, -14, 6, 17)
    g.fillRect(-3, 7, 6, 6)
  } else g.fill(new Path2D(unit))
  g.restore()
}

const enemy = project(64, 72),
  launch = project(-216, -392)

// The crest appears on the actual curved-deck screen while the four
// channels light up. Let the map take over before the first camera cut.
function identify(g, time) {
  const reveal = Math.min(1, time / 0.53)
  const fade = Math.min(1, (2.09 - time) / 0.49)
  g.save()
  g.fillStyle = '#020c1a'
  g.globalAlpha = 0.89 * fade
  g.fillRect(0, 35, w, 270)
  g.globalAlpha = fade
  const size = 192 + 12 * reveal
  insignia(g, 303, 168, size)
  g.fillStyle = amber
  g.fillRect(441, 169 - 74 * reveal, 3, 148 * reveal)
  g.beginPath()
  g.rect(464, 67, 442 * reveal, 203)
  g.clip()
  print(g, 'K-SDF', 486, 193, 111, ice)
  print(g, 'KAIJU SPECIAL DEFENSE FORCE', 491, 240, 21, amber)
  g.restore()
}

export function bridgeDisplay() {
  const map = canvas(w, h)
  map.generateMipmaps = false
  map.minFilter = LinearFilter
  const g = map.image.getContext('2d')
  const plate = document.createElement('canvas')
  plate.width = w
  plate.height = h
  const base = plate.getContext('2d')
  let mode, frame
  function draw(time, alarm = false, starting = false) {
    const tick = Math.floor(time * 12)
    const opening = starting && time < 2.09
    const key = opening ? -1 - Math.floor(time * 24) : tick
    if (mode === alarm && frame === key) return
    if (mode !== alarm) {
      backdrop(base, alarm)
      if (!alarm) {
        track(base, ...enemy, true)
        track(base, ...launch, false)
      }
      mode = alarm
    }
    frame = key
    g.drawImage(plate, 0, 0)
    if (alarm) {
      let active = 0
      gates.forEach(([lon, lat], i) => {
        const elapsed = time - 0.19 - i * 0.246
        if (elapsed < 0) return
        active++
        const [x, y] = japan(lon, lat)
        const r = 9 + 28 * (elapsed % 1)
        g.globalAlpha = 1 - (elapsed % 1)
        ring(g, x, y, r, r, red, 4)
        g.globalAlpha = 1
        ring(g, x, y, 7, 7, '#ff3011', 6)
        g.fillStyle = ice
        g.fillRect(x - 3, y - 3, 6, 6)
      })
      print(g, String(active).padStart(2, '0'), 951, 178, 92, ice, 'right')
    } else {
      const x = (time * 167) % (w + 160)
      const sweep = g.createLinearGradient(x - 160, 0, x, 0)
      sweep.addColorStop(0, '#45ffff00')
      sweep.addColorStop(1, '#45ffff24')
      g.fillStyle = sweep
      g.fillRect(x - 160, 35, 160, 269)
      g.fillStyle = '#92fff966'
      g.fillRect(x, 35, 1, 269)
      const phase = (time * 0.78) % 1
      g.globalAlpha = 1 - phase
      ring(g, ...enemy, 27 + 65 * phase, 8 + 20 * phase, amber, 3)
      ring(g, ...launch, 27 + 65 * phase, 8 + 20 * phase, mint, 3)
      g.globalAlpha = 1
      if (opening) identify(g, time)
    }
    map.needsUpdate = true
  }
  draw(0)
  return { map, draw }
}
