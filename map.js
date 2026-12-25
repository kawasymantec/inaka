import { osm } from './terrain.js'
import { breakables } from './world.js'
const mini = document.getElementById('mini')
const base = document.createElement('canvas')
base.width = 2800
base.height = 4000
{
  const a = base.getContext('2d')
  a.scale(2, 2)
  a.translate(800, 1400)
  a.fillStyle = '#364e40'
  a.fillRect(-800, -1400, 1400, 2000)
  function trace(p, c, w = 0) {
    a.beginPath()
    for (let [x, z] of p) a.lineTo(x, z)
    if (w) {
      a.strokeStyle = c
      a.lineWidth = w
      a.lineJoin = 'round'
      a.stroke()
    } else {
      a.fillStyle = c
      a.fill()
    }
  }
  for (let [, p] of osm.fields) {
    trace(p, '#8e9f64')
    trace(p, '#637858', 1)
  }
  for (let [, p] of osm.parks) trace(p, '#547457')
  for (let [, p, w] of osm.water) trace(p, '#66afce', w + 1)
  for (let [, p] of osm.buildings) {
    trace(p, '#bcaa8f')
    trace(p, '#736a60', 0.75)
  }
  for (let [, p, , w] of osm.roads) {
    trace(p, '#514c44', w + 1)
    trace(p, '#f4ecd7', w)
  }
}
export function drawMap(state, atlas, region = false) {
  const { p, yaw, goal, car, cop, driving, extras } = state
  let canvas = atlas || mini,
    a = canvas.getContext('2d'),
    w = canvas.width,
    u = atlas ? (region ? 0.34 : 1.34) : 3.92,
    r = atlas ? 0 : yaw
  let scale = atlas ? 4.2 / u : 1.47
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
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.font = 'bold ' + size + 'px Arial,sans-serif'
    a.lineWidth = 0.67
    a.strokeStyle = '#172325'
    a.strokeText(str, x, z)
    a.fillStyle = c
    a.fillText(str, x, z)
  }
  a.save()
  a.translate(w / 2, w / 2)
  a.scale(u, u)
  a.rotate(-r)
  a.translate(
    atlas ? (region ? 100 : -104) : -p.x,
    atlas ? (region ? 400 : -143) : -p.z,
  )
  a.fillStyle = '#374d3c'
  a.fillRect(-1800, -2400, 3600, 4000)
  a.drawImage(base, -800, -1400, 1400, 2000)
  if (state.line?.length) {
    a.beginPath()
    a.moveTo(p.x, p.z)
    for (let n of state.line) a.lineTo(n.x, n.z)
    a.lineJoin = 'round'
    a.lineWidth = 6 / u
    a.strokeStyle = '#624214cc'
    a.stroke()
    a.lineWidth = 3.5 / u
    a.strokeStyle = '#ffcf46'
    a.stroke()
  }
  a.scale(scale, scale)
  const convert = (o) => ({ x: o.x / scale, z: o.z / scale })
  if (atlas) {
    for (let [s, x, z] of region
      ? [
          ['大川内山', 91, 121],
          ['大川内の田園', -310, -780],
          ['伊万里川', -570, -1140],
        ]
      : [
          ['水車小屋', 12, 182],
          ['登り窯', -40, 215],
          ['まつり広場', 48, -22],
          ['鍋島藩窯橋', 26, 30],
          ['窯元通り', 145, 219],
          ['陶祖通り坂', 183, 72],
          ['関所跡', 112, -91],
        ])
      label(s, x / scale, z / scale, 4.1)
  } else
    for (let o of breakables)
      if (o.g.visible && !o.can) rect(o.x / scale, o.z / scale, 1, 1, '#895133')
  for (let v of state.vendors.map(convert)) {
    rect(v.x, v.z, 1.4, 1.4, '#e04735')
  }
  if (atlas || driving) {
    let { x, z } = convert(state.depot)
    dot(x, z, 1.9, '#563121')
    label('箱', x, z, 2.7, '#ffd893')
  }
  for (let e of extras.map(convert)) {
    dot(e.x, e.z, 2, '#264950')
    label('?', e.x, e.z, 3.1, '#8df5fb')
  }
  if (!driving) {
    a.save()
    a.translate(car.x / scale, car.z / scale)
    a.rotate(r)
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
    a.rotate(r + Math.PI / 4)
    rect(0, 0, 3.9, 3.9, '#3b311e')
    rect(0, 0, 3.23, 3.23, '#ffcc4e')
    a.rotate(-Math.PI / 4)
    a.fillStyle = '#232220'
    a.font = 'bold 3px Arial'
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.fillText('!', 0, 0.2)
    a.restore()
  }
  a.translate(p.x / scale, p.z / scale)
  a.rotate(yaw)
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
    atlas ? w - 35 : w / 2 - 183 * Math.sin(r),
    atlas ? 38 : w / 2 - 183 * Math.cos(r),
  )
  a.scale(6, 6)
  dot(0, 0, 3, '#152527dd')
  label('N', 0, 0.15, 4)
  a.restore()
}
