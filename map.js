import { osm, streetSections } from './terrain.js'
import { breakables } from './world.js'
import { collides } from './collision.js'
import { sights, sightMarks } from './sights.js'
const village = { x: 104, z: 143, pixels: 1.34 }
const valley = { x: -100, z: -400, pixels: 0.34 }
const markRadius = 12.5
const boxRadius = 2.39
const collectionLabels = new WeakMap()
const glyphs = Object.fromEntries(
  Object.entries(sightMarks).map(([kind, mark]) => [
    kind,
    new Path2D(mark.path),
  ]),
)
// Use the inverse of the drawing transform, regardless of CSS canvas size.
// A tap on a chimney, a building or a roof goes to the nearest open ground.
export function markerAt(event, region) {
  const canvas = event.currentTarget
  const rect = canvas.getBoundingClientRect(),
    view = region ? valley : village
  const x =
    view.x +
    (((event.clientX - rect.left) / rect.width - 0.5) * canvas.width) /
      view.pixels
  const z =
    view.z +
    (((event.clientY - rect.top) / rect.height - 0.5) * canvas.height) /
      view.pixels
  const [west, north, east, south] = osm.bounds
  if (x < west || x > east || z < north || z > south) return
  // Only the round mark is a target. The surrounding fields and the
  // ground below a printed place name still accept a free pin.
  for (const item of sights)
    if (
      !item.hidden &&
      Math.hypot(x - item.x, z - item.z) * view.pixels <= markRadius
    )
      return item
  const box = collectionLabels.get(canvas)
  if (box && Math.hypot(x - box.x, z - box.z) <= box.r)
    return { x: box.target.x, z: box.target.z }
  if (!collides(x, z, 0.55)) return { x, z }
  for (let r = 1; r <= 19; r++) {
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12
      const dx = x + Math.cos(a) * r,
        dz = z + Math.sin(a) * r
      if (!collides(dx, dz, 0.55)) return { x: dx, z: dz }
    }
  }
}
const mini = document.getElementById('mini')
// Draw the full map directly at the requested scale when it is opened.
// For navigation, cache a 240 m square around the player. The old full-
// valley bitmap spent almost 45 MB even on a phone showing just one lane.
const cache = document.createElement('canvas')
cache.width = cache.height = 960
const radius = 120
let cachedX = Infinity,
  cachedZ = Infinity
const strokes = []
function layer(points, fill, edge, width = 0, core = null) {
  const shape = new Path2D()
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity
  for (const [x, z] of points) {
    shape.lineTo(x, z)
    x0 = Math.min(x0, x - width)
    x1 = Math.max(x1, x + width)
    z0 = Math.min(z0, z - width)
    z1 = Math.max(z1, z + width)
  }
  strokes.push({ shape, fill, edge, width, core, x0, z0, x1, z1 })
}
for (const [, points] of osm.fields) layer(points, '#8e9f64', '#637858', 1)
for (const [, points] of osm.parks) layer(points, '#547457')
for (const [, points, w] of osm.water) layer(points, null, '#66afce', w + 1)
for (const [, points] of osm.buildings)
  layer(points, '#bcaa8f', '#736a60', 0.75)
for (const [, points, , w] of streetSections)
  layer(points, null, '#514c44', w + 1, '#f4ecd7')
function cartography(a, x, z, extent) {
  a.save()
  a.beginPath()
  a.rect(-800, -1400, 1400, 2000)
  a.clip()
  a.fillStyle = '#364e40'
  a.fillRect(-800, -1400, 1400, 2000)
  a.lineJoin = 'round'
  for (const part of strokes) {
    if (
      part.x0 > x + extent ||
      part.x1 < x - extent ||
      part.z0 > z + extent ||
      part.z1 < z - extent
    )
      continue
    if (part.fill) {
      a.fillStyle = part.fill
      a.fill(part.shape)
    }
    if (part.edge) {
      a.strokeStyle = part.edge
      a.lineWidth = part.width
      a.stroke(part.shape)
    }
    if (part.core) {
      a.strokeStyle = part.core
      a.lineWidth = part.width - 1
      a.stroke(part.shape)
    }
  }
  a.restore()
}
function nearby(a, p) {
  // The 420 px minimap at 3.92 px/m needs a radius under 76 m,
  // including its corners when the driver is turning.
  if (Math.abs(cachedX - p.x) > 40 || Math.abs(cachedZ - p.z) > 40) {
    cachedX = Math.round(p.x)
    cachedZ = Math.round(p.z)
    const local = cache.getContext('2d')
    local.setTransform(
      4,
      0,
      0,
      4,
      4 * (radius - cachedX),
      4 * (radius - cachedZ),
    )
    local.clearRect(cachedX - radius, cachedZ - radius, radius * 2, radius * 2)
    cartography(local, cachedX, cachedZ, radius)
  }
  a.drawImage(cache, cachedX - radius, cachedZ - radius, radius * 2, radius * 2)
}

function landmarks(a, state, atlas, frame, pixels, rotation, compact) {
  const { p, goal, pin } = state
  const radius = atlas ? markRadius : 17
  const region = frame === valley
  for (const item of sights) {
    if (item.hidden) continue
    if (atlas) {
      if (
        Math.abs(item.x - frame.x) * pixels > atlas.width * 0.5 ||
        Math.abs(item.z - frame.z) * pixels > atlas.height * 0.5
      )
        continue
    } else {
      const d = Math.hypot(item.x - p.x, item.z - p.z)
      if (d > 57 || d < (item.kind === 'bicycle' ? 3.42 : 4.1)) continue
    }
    // Cancel the map rotation as well as its zoom so that each glyph
    // stays upright and the hit circle matches the drawing in pixels.
    a.save()
    a.translate(item.x, item.z)
    a.rotate(-rotation)
    a.scale(1 / pixels, 1 / pixels)
    const color = sightMarks[item.kind].color
    const chosen =
      pin && goal && Math.hypot(item.x - goal.x, item.z - goal.z) < 0.01
    a.lineCap = a.lineJoin = 'round'
    a.beginPath()
    a.arc(0, 0, radius, 0, 2 * Math.PI)
    a.fillStyle = color
    a.fill()
    a.lineWidth = 4
    a.strokeStyle = '#11211ee6'
    a.stroke()
    a.lineWidth = 1.8
    a.strokeStyle = chosen ? '#95f5e5' : '#fff2d9'
    a.stroke()
    if (atlas && (item.kind !== 'bicycle' || chosen)) {
      // Give the two neighbouring barns opposite labels. The mountain
      // shrine's name belongs on the valley side of the map edge.
      const left = region && (item.kind === 'shrine' || item.x < -300)
      a.font =
        'bold ' +
        (compact ? 22 : 19) +
        'px Arial, "Noto Sans CJK JP", sans-serif'
      a.textBaseline = 'middle'
      a.textAlign = left ? 'right' : 'left'
      const width = a.measureText(item.name).width
      const x = (left ? -1 : 1) * (radius + 6)
      const mid = x + (left ? -0.5 : 0.5) * width
      const behind = (q) =>
        q &&
        Math.abs((q.x - item.x) * pixels - mid) < width * 0.5 + 11 &&
        Math.abs(q.z - item.z) * pixels < 20
      const y = behind(p) || behind(goal) ? -27 : 1
      a.strokeStyle = '#172629'
      a.lineWidth = 4.7
      a.strokeText(item.name, x, y)
      a.fillStyle = chosen ? '#95f5e5' : '#fff1ce'
      a.fillText(item.name, x, y)
    }
    if (!chosen) {
      a.scale(radius / 15, radius / 15)
      a.translate(-12, -12)
      a.lineWidth = 2.35
      a.strokeStyle = '#fff9e9'
      a.stroke(glyphs[item.kind])
    }
    a.restore()
  }
}
export function drawMap(state, atlas, region = false) {
  const { p, yaw, goal, car, cop, driving, extras } = state
  const frame = region ? valley : village
  const ink = state.pin ? '#95f5e5' : '#ffcc4e'
  let canvas = atlas || mini,
    a = canvas.getContext('2d'),
    w = canvas.width,
    u = atlas ? frame.pixels : 3.92,
    r = atlas ? 0 : yaw
  let scale = atlas ? 4.2 / u : 1.47
  const compact = atlas && (atlas.clientWidth || w) < 400
  function rect(x, z, b, d, c) {
    a.fillStyle = c
    a.fillRect(x - b / 2, z - d / 2, b, d)
  }
  function dot(x, z, r, c) {
    a.fillStyle = c
    a.beginPath()
    a.arc(x, z, r, 0, 7)
    a.fill()
  }
  function label(str, x, z, size, c = '#fff') {
    a.save()
    a.translate(x, z)
    if (str !== 'N') a.rotate(-r)
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.font = 'bold ' + size + 'px Arial,sans-serif'
    a.lineWidth = 0.67
    a.strokeStyle = '#172325'
    a.strokeText(str, 0, 0)
    a.fillStyle = c
    a.fillText(str, 0, 0)
    a.restore()
  }
  a.save()
  a.translate(w / 2, w / 2)
  a.scale(u, u)
  a.rotate(r)
  a.translate(atlas ? -frame.x : -p.x, atlas ? -frame.z : -p.z)
  a.fillStyle = '#374d3c'
  a.fillRect(-1800, -2400, 3600, 4000)
  if (atlas) cartography(a, frame.x, frame.z, w / (2 * u))
  else nearby(a, p)
  if (state.line?.length) {
    a.beginPath()
    a.moveTo(p.x, p.z)
    for (let n of state.line) a.lineTo(n.x, n.z)
    a.lineJoin = 'round'
    a.lineWidth = 6 / u
    a.strokeStyle = '#624214cc'
    a.stroke()
    a.lineWidth = 3.5 / u
    a.strokeStyle = ink
    a.stroke()
  }
  landmarks(a, state, atlas, frame, u, r, compact)
  a.scale(scale, scale)
  const convert = (o) => ({ x: o.x / scale, z: o.z / scale })
  if (atlas) {
    for (let [s, x, z] of region
      ? [
          ['大川内山', -93, 99],
          ['大川内の田園', -310, -780],
          ['伊万里川', -570, -1140],
        ]
      : [
          ['水車小屋', 43, 184],
          ['登り窯', -4, 230],
          ['まつり広場', 48, -22],
          ['鍋島藩窯橋', 26, 30],
          ['窯元通り', 145, 219],
          ['陶祖通り坂', 191, 61],
          ['関所跡', 112, -91],
        ])
      label(s, x / scale, z / scale, compact ? 4.66 : 4.1)
  } else
    for (let o of breakables)
      if (o.g.visible && !o.can) rect(o.x / scale, o.z / scale, 1, 1, '#895133')
  if (atlas || driving) {
    let { x, z } = convert(state.depot)
    // The collection box, a vending machine and the festival volunteer
    // are neighbours. Lead the box label out of the cluster on the atlas.
    if (atlas) {
      a.beginPath()
      a.moveTo(x, z)
      x -= 5.95
      a.lineTo(x, z)
      a.lineWidth = 0.85
      a.strokeStyle = '#563121'
      a.stroke()
      a.lineWidth = 0.36
      a.strokeStyle = '#ffd893'
      a.stroke()
      collectionLabels.set(atlas, {
        x: x * scale,
        z: z * scale,
        r: boxRadius * scale,
        target: state.depot,
      })
    }
    dot(x, z, atlas ? boxRadius : 1.9, '#563121')
    label('箱', x, z, atlas ? 3.57 : 2.7, '#ffd893')
  }
  for (let v of state.vendors.map(convert)) {
    rect(v.x, v.z, 1.4, 1.4, '#e04735')
  }
  for (let e of extras.map(convert)) {
    if (
      atlas &&
      region &&
      Math.hypot(e.x - state.depot.x / scale, e.z - state.depot.z / scale) < 2
    )
      e.x -= 0.72
    dot(e.x, e.z, 2, '#264950')
    label('?', e.x, e.z, 3.1, '#8df5fb')
  }
  if (!driving) {
    a.save()
    a.translate(car.x / scale, car.z / scale)
    a.rotate(-r)
    rect(0, 0, 4.6, 3.8, '#223238')
    rect(0, 0.15, 3.6, 1.41, '#fff')
    rect(0, -0.91, 2.4, 0.58, '#fff')
    a.restore()
  }
  if (cop) dot(cop.x / scale, cop.z / scale, 1.59, '#fc3b20')
  if (goal) {
    let x = goal.x - p.x,
      z = goal.z - p.z,
      s = atlas ? 1 : Math.min(1, 46 / Math.hypot(x, z))
    a.save()
    a.translate((p.x + x * s) / scale, (p.z + z * s) / scale)
    a.rotate(-r + Math.PI / 4)
    rect(0, 0, 3.9, 3.9, '#3b311e')
    rect(0, 0, 3.23, 3.23, ink)
    a.rotate(-Math.PI / 4)
    a.fillStyle = '#232220'
    a.font = 'bold 3px Arial'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillText(state.pin ? '●' : '!', 0, 0.2)
    a.restore()
  }
  a.translate(p.x / scale, p.z / scale)
  a.rotate(-yaw)
  a.beginPath()
  a.moveTo(0, -2.4)
  a.lineTo(1.7, 1.9)
  a.lineTo(0, 1.2)
  a.lineTo(-1.7, 1.9)
  a.closePath()
  a.lineWidth = 0.68
  a.strokeStyle = '#122631'
  a.stroke()
  a.fillStyle = 'white'
  a.fill()
  a.restore()
  a.save()
  a.translate(
    atlas ? w - 35 : w / 2 + 183 * Math.sin(r),
    atlas ? 38 : w / 2 - 183 * Math.cos(r),
  )
  a.scale(6, 6)
  dot(0, 0, 3, '#152527dd')
  label('N', 0, 0.15, 4)
  a.restore()
}
