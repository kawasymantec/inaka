import { osm, streetSections } from '../terrain.js'
import { displaySites } from './places.js'
import { dist, saved, clamp } from './records.js'
const { cos, sin, PI, min } = Math

function raster() {
  const c = document.createElement('canvas')
  c.width = 1472
  c.height = 2080
  const a = c.getContext('2d')
  a.fillStyle = '#142625'
  a.fillRect(0, 0, c.width, c.height)
  a.translate(834, 1428)
  function line(points, fill, color, width) {
    a.beginPath()
    for (const [x, z] of points) a.lineTo(x, z)
    if (fill) {
      a.fillStyle = fill
      a.fill()
    }
    if (color) {
      a.strokeStyle = color
      a.lineWidth = width
      a.stroke()
    }
  }
  for (const [, p] of osm.fields) line(p, '#3d4939', '#202e27', 1)
  for (const [, p] of osm.parks) line(p, '#233d32')
  for (const [, p, w] of osm.water) line(p, null, '#477a8e', w + 1)
  for (const [, p] of osm.buildings) line(p, '#7d7c6e', '#303632', 0.51)
  a.lineJoin = 'round'
  a.lineCap = 'round'
  for (const [, p, , w] of streetSections) line(p, null, '#a39d87', w)
  return c
}
export function atlas(g) {
  const { s, p, sites } = g
  const base = raster()
  let taps = []
  function paint(c, large = false, selected = s.target) {
    const w = c.width,
      h = c.height,
      a = c.getContext('2d')
    const under = s.zone === 'kiln'
    const region = g.region || 'local'
    const wide = large && region === 'valley'
    const map =
      large &&
      (under ? { x: 0, z: 12 } : wide ? { x: -88, z: -302 } : { x: 83, z: 81 })
    const scale = large
      ? under
        ? h / 72
        : wide
          ? h / 1840
          : h / 439
      : under
        ? w / 23
        : w / (s.riding ? 116 : 75)
    const cx = large ? map.x : p.x,
      cz = large ? map.z : p.z
    const yaw = large ? 0 : g.yaw
    const tx = (q) => ({
      x: w / 2 + ((q.x - cx) * cos(yaw) - (q.z - cz) * sin(yaw)) * scale,
      z: h / 2 + ((q.x - cx) * sin(yaw) + (q.z - cz) * cos(yaw)) * scale,
    })
    a.save()
    a.fillStyle = '#132423'
    a.fillRect(0, 0, w, h)
    a.translate(w / 2, h / 2)
    a.rotate(yaw)
    a.scale(scale, scale)
    a.translate(-cx, -cz)
    if (!under) a.drawImage(base, -834, -1428)
    else {
      a.fillStyle = '#53554c'
      a.strokeStyle = '#9b8b71'
      a.lineWidth = 0.283
      for (const [x, z, l, d] of [
        [-2.46, 8, 4.92, 35],
        [-5.5, 23, 11, 8],
        [-9, -9.76, 18, 19],
        [-4, -18, 8, 7.67],
      ]) {
        a.fillRect(x, z, l, d)
        a.strokeRect(x, z, l, d)
      }
      if (s.door > 0.83) a.fillRect(-1.8, -11, 3.6, 2.4)
      else {
        a.fillStyle = '#cc5635'
        a.fillRect(-2.4, -10, 4.8, 0.86)
      }
    }
    a.restore()
    if (large) {
      a.strokeStyle = '#d6e4da14'
      a.lineWidth = 1
      a.beginPath()
      for (let j = 0; j <= w; j += 58) {
        a.moveTo(j, 0)
        a.lineTo(j, h)
      }
      for (let j = 0; j <= h; j += 58) {
        a.moveTo(0, j)
        a.lineTo(w, j)
      }
      a.stroke()
      taps = []
    }
    function dot(pt, r, fill, border = '#0c1818', shape = 0) {
      a.save()
      a.translate(pt.x, pt.z)
      if (shape === 1) a.rotate(PI / 4)
      a.beginPath()
      a.fillStyle = fill
      if (shape) a.rect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64)
      else a.arc(0, 0, r, 0, 6.29)
      a.fill()
      a.lineWidth = 2
      a.strokeStyle = border
      a.stroke()
      a.restore()
    }
    if (!large) {
      for (const q of s.drops)
        if (!!q.below === under) dot(tx(q), 4.9, '#f2d088', '#392f27', 2)
      if (!under) {
        for (const n of s.crew)
          if (n.order === 'help' || n.order === 'follow')
            dot(tx(n), 6, n.order === 'help' ? '#b1e4c6' : '#7ac1bb')
        for (const v of s.cars) dot(tx(v), 6.1, '#90b4df', '#c0d3e6', 2)
      }
      for (const a of s.enemies)
        if (
          a.hp > 0 &&
          (saved(s, 'fumi') || dist(p, a) < 14 || a.hunt > 0 || a.wave)
        )
          dot(tx(a), a.type === 'keeper' ? 11.6 : 5.3, '#ed5745', '#3e1912')
      if (s.lure) dot(tx(s.lure), 6.1, '#60d9ec')
    }
    const chosen = sites[selected]
    if (chosen && !!chosen.below === under) {
      const q = tx(chosen),
        u = tx(p)
      a.strokeStyle = '#f0c479'
      a.setLineDash([5, 7])
      a.lineWidth = 2.71
      a.beginPath()
      a.moveTo(u.x, u.z)
      a.lineTo(q.x, q.z)
      a.stroke()
      a.setLineDash([])
      if (!large) {
        const f = min(1, (w * 0.424) / (dist(q, u) || 1))
        dot(
          { x: u.x + (q.x - u.x) * f, z: u.z + (q.z - u.z) * f },
          9.27,
          '#efb247',
          '#ffdcaa',
          1,
        )
      }
    }
    if (large) {
      const occupied = []
      for (const site of displaySites(s, sites).sort(
        (a, b) => (b.id === selected) - (a.id === selected),
      )) {
        const q = tx(site)
        if (q.x < 8 || q.z < 9 || q.z > h - 8 || q.x > w - 9) continue
        const selectedHere = selected === site.id
        const person = s.crew.some(
          (n) => n.site === site.id && n.order === 'help',
        )
        const col = selectedHere ? '#ffd588' : person ? '#afe7d3' : '#f0e2cf'
        taps.push({ ...q, id: site.id })
        dot(q, selectedHere ? 12 : 8.4, col, '#102327', selectedHere ? 1 : 0)
        if (
          !selectedHere &&
          wide &&
          site.x > -50 &&
          site.x < 155 &&
          site.z > -155 &&
          site.z < 250
        )
          continue
        const label = site.name
        a.font = 'bold 23px sans-serif'
        const l = a.measureText(label).width + 13
        let best
        for (const [dx, dz] of [
          [14, -13],
          [-l - 15, -13],
          [14, -39],
          [-l - 15, 11],
          [15, 13],
          [-l - 22, -42],
          [24, -63],
          [-l - 19, 43],
        ]) {
          const x = clamp(q.x + dx, 5, w - l - 5),
            z = clamp(q.z + dz, 4, h - 34)
          if (
            !occupied.some(
              (r) =>
                x < r.x + r.l + 4 &&
                x + l > r.x - 4 &&
                z < r.z + 33 &&
                z + 33 > r.z,
            )
          ) {
            best = { x, z, l }
            break
          }
        }
        if (!best) continue
        occupied.push(best)
        taps.at(-1).label = best
        a.fillStyle = '#101d1edb'
        a.fillRect(best.x, best.z, l, 31)
        a.fillStyle = col
        a.fillText(label, best.x + 6, best.z + 24)
      }
    }
    const loc = tx(p)
    a.save()
    a.translate(loc.x, loc.z)
    if (large) a.rotate(-g.yaw)
    a.beginPath()
    a.moveTo(0, -16)
    a.lineTo(11, 11)
    a.lineTo(0, 6)
    a.lineTo(-11, 11)
    a.closePath()
    a.strokeStyle = '#081a1e'
    a.lineWidth = 4
    a.stroke()
    a.fillStyle = '#ffffff'
    a.fill()
    a.restore()
    a.fillStyle = '#f0e9d9'
    a.font = 'bold 18px sans-serif'
    a.textAlign = 'center'
    a.fillText(
      'N',
      w / 2 + sin(yaw) * (w * 0.417),
      h / 2 - cos(yaw) * h * 0.417 + 6,
    )
    a.textAlign = 'start'
  }
  function pick(e, c) {
    const r = c.getBoundingClientRect()
    const q = {
      x: ((e.clientX - r.left) * c.width) / r.width,
      z: ((e.clientY - r.top) * c.height) / r.height,
    }
    const closest = taps.slice().sort((a, b) => dist(q, a) - dist(q, b))[0]
    if (closest && dist(closest, q) < 20) return closest.id
    return taps.find(
      ({ label: r }) =>
        r && q.x >= r.x && q.x <= r.x + r.l && q.z >= r.z && q.z <= r.z + 31,
    )?.id
  }
  return {
    paint,
    pick,
    dispose() {
      base.width = base.height = 1
    },
  }
}
