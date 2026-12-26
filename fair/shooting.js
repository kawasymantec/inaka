// Cork shooting. All distances, including the arc of a shot, are measured
// in the host's 800 x 800 frame. The clock advances only in draw().
import {
  box,
  oval,
  line,
  ring,
  fade,
  halo,
  glow,
  text,
  random,
  pi,
  tau,
} from './shootingPaint.js'
import {
  booth,
  truck,
  shelves,
  barrel,
  corkPlug,
  spares,
} from './shootingBooth.js'
import { prize } from './shootingPrizes.js'

const { min, max, sin, cos, abs, hypot, atan2, exp } = Math
const clamp = (t) => max(0, min(1, t))
const instruction = '押して狙い、離して撃つ'
const rack = [
  [
    ['daruma', 190, 94, 97],
    ['fox', 400, 96, 126],
    ['jar', 610, 85, 120],
  ],
  [
    ['tea', 123, 75, 115],
    ['ramune', 260, 64, 127],
    ['nuts', 400, 102, 118],
    ['vase', 542, 85, 118],
    ['mandarin', 677, 72, 111],
  ],
  [
    ['pear', 147, 108, 116],
    ['biscuit', 317, 98, 120],
    ['jelly', 480, 114, 118],
    ['soda', 653, 96, 112],
  ],
]
const reload = 0.45
const ready = (age) => age + 1e-8 >= reload
const rail = (t) => 84 * sin(t * 2.18)
const center = (p, t) => (p.row ? p.base : p.base + rail(t))
const inside = (x, y) => x >= 0 && x <= 800 && y >= 0 && y <= 800

function targets() {
  return rack.flatMap((row, i) =>
    row.map(([type, base, w, h], index) => {
      const foot = i ? shelves[i] : 226
      return {
        ...prize(type, w, h, i * 5 + index),
        row: i,
        base,
        foot,
        y: foot - h * 0.5,
        points: 300 - i * 100,
      }
    }),
  )
}

function display(g, p, time) {
  // Tilt and tumble into the collecting bin behind the front board.
  const now = center(p, time),
    f = p.fall,
    t = f ? time - f.start : 0
  if (!p.row) truck(g, now)
  if (t > 0.58) return
  const x = f ? f.x + f.dx * t : now
  const y = p.y + (-147 + 853 * t) * t
  const angle = f ? f.spin * t : 0
  const scale = 1 - 0.56 * t
  g.save()
  if (f) {
    g.beginPath()
    g.rect(48, 0, 704, p.foot + 2)
    g.clip()
  }
  const { w, h } = p
  const contact = clamp(1 - 7 * t)
  if (contact) {
    g.globalAlpha = contact
    halo(g, x, p.foot + 0.65, w * 0.84, h * 0.089, '#100805df')
    halo(g, x, p.foot, w * 0.55, h * 0.038, '#090509ff')
    g.globalAlpha = 1
  }
  if (p.kind === 'fox') {
    box(g, now - 4, 182, 8, 42, '#231818')
    box(
      g,
      now - 25,
      219,
      50,
      7,
      fade(g, 0, 219, 0, 226, '#bb7a31', '#5f3314', '#120e0b'),
    )
  }
  g.translate(x, y)
  g.scale(scale, scale * cos(min(1.2, 2.4 * t)))
  g.rotate(angle)
  g.globalAlpha = 0.44 - 0.65 * t
  g.drawImage(
    p.shade,
    (400 - now) * 0.063 - w * 0.5 - 7,
    -5 - h * 0.5,
    w + 14,
    h + 14,
  )
  g.globalAlpha = 1
  g.drawImage(p.draw, -w * 0.5, -h * 0.5, w, h)
  if (f) {
    g.globalAlpha = clamp(t * 1.39)
    g.drawImage(p.shade, -w * 0.5 - 7, -h * 0.5 - 7, w + 14, h + 14)
  }
  g.restore()
}

function sight(g, x, y, held) {
  g.save()
  g.translate(x, y)
  const radius = 24 - 6 * held
  for (let i = 0; i < 4; i++) {
    g.rotate(pi * 0.5)
    for (const c of [0, 1]) {
      const ink = c ? '#fff8d8' : '#130b08c9'
      g.beginPath()
      g.arc(0, 0, radius, 0.23, pi * 0.5 - 0.23)
      g.lineWidth = c ? 1.8 : 4.5
      g.strokeStyle = ink
      g.stroke()
      line(g, ink, c ? 2 : 4.5, radius * 0.48, 0, radius + 9, 0)
    }
  }
  oval(g, 0, 0, 3.8, 3.8, '#251513')
  oval(g, 0, 0, 3, 3, '#fffae4')
  oval(g, 0, 0, 1.9, 1.9, '#e5290d')
  g.restore()
}

// Put a magnified view away from the aiming finger, without reading pixels
// back from the host canvas. Lens and gun use exactly the same aim point.
function lens(g, x, y, a, scene, k) {
  g.save()
  g.translate(x, y)
  g.globalAlpha = k
  g.scale(0.86 + 0.14 * k, 0.86 + 0.14 * k)
  const r = 89
  halo(g, 3, 9, 121, 121, '#070508fa')
  oval(g, 0, 0, r + 8, r + 8, '#161012')
  ring(
    g,
    0,
    0,
    r + 4,
    3,
    fade(g, -43, -83, 52, 72, '#fff7ba', '#5e3615', '#e7a24c', '#764d22'),
  )
  g.save()
  g.beginPath()
  g.arc(0, 0, r, 0, tau)
  g.clip()
  g.save()
  g.scale(2.15, 2.15)
  g.translate(-a.x, -a.y)
  scene()
  g.restore()
  box(
    g,
    -r,
    -r,
    r * 2,
    r * 2,
    glow(g, 0, 0, r, '#10233900', [0.74, '#10233905'], '#020710ad'),
  )
  for (let i = 0; i < 4; i++) {
    g.rotate(pi * 0.5)
    line(g, '#18110dca', 4, 12, 0, r, 0)
    line(g, '#fff4cf', 1.3, 12, 0, r, 0)
    for (let j = 27; j < r; j += 22) line(g, '#18110df2', 2, j, -4, j, 4)
  }
  ring(g, 0, 0, 7.5, 2.8, '#21120e')
  ring(g, 0, 0, 7.5, 1.4, '#fffaea')
  oval(g, 0, 0, 2, 2, '#cf220d')
  g.restore()
  g.restore()
}

function muzzle(a, t, age) {
  const rise = age < 0.44 ? sin(30 * age) * exp(-12 * age) : 0
  const x = 462 + (a.x - 400) * 0.255 + 2.7 * sin(3 * t)
  const y = 675 + (a.y - 372) * 0.103 + 2 * cos(2.31 * t) + 38 * rise
  const angle = max(-1.04, min(1.04, atan2(a.x - x, max(50, y - a.y))))
  return { x, y, angle }
}
function rifle(g, gun, plug, tip, age, stock) {
  const loading = clamp((age - 0.24) / 0.19)
  spares(g, plug, max(0, stock - (loading > 0.3 ? 1 : 0)))
  g.save()
  g.translate(tip.x, tip.y + 18 * (1 - loading))
  g.rotate(tip.angle)
  g.scale(0.84, 0.84)
  if (stock && loading > 0) {
    g.globalAlpha = loading
    g.drawImage(plug, -10, -22 + 22 * (1 - loading), 20, 27)
    g.globalAlpha = 1
  }
  g.drawImage(gun, -104, -19, 208, 354)
  g.restore()
}
function airborne(g, plug, shot, t) {
  const { tip, x, y, end, start } = shot
  const f = clamp((t - start) / (end - start))
  // The first part of the cork's flight covers more of the frame.
  const u = f / (f + 0.57 * (1 - f))
  const d = 1 - 0.59 * u
  const px = tip.x + (x - tip.x) * u,
    py = tip.y + (y - tip.y) * u - 39 * u * (1 - u)
  g.save()
  g.translate(px, py)
  g.rotate(atan2(x - tip.x, tip.y - y))
  g.scale(d, d)
  for (let i = 1; i <= 3; i++) {
    g.globalAlpha = 0.11 / i
    g.drawImage(plug, -12, -15 + i * 11, 24, 32)
  }
  g.globalAlpha = 1
  g.rotate(0.34 * sin(7 * u))
  g.drawImage(plug, -12, -15, 24, 32)
  g.restore()
}

function feedback(g, plug, e, time) {
  const t = time - e.start
  const fadeOut = clamp((0.9 - t) * 4)
  if (!fadeOut) return
  g.save()
  g.translate(e.x, e.y)
  g.globalAlpha = fadeOut
  if (!e.points) {
    oval(g, 0, 0.9, 4, 3.5, '#eed9b761')
    oval(g, 0, 0, 4, 3.4, '#1e0e0eba')
  }
  if (t < 0.5) {
    for (const d of e.chips) {
      g.globalAlpha = clamp((0.43 - t) * 3)
      oval(
        g,
        d.vx * t,
        d.vy * t + 435 * t * t,
        d.r,
        d.r * 0.5,
        d.color,
        d.r * t * 7,
      )
    }
    g.globalAlpha = clamp((0.45 - t) * 5)
    g.save()
    g.translate(e.vx * t, t * (1230 * t - 105))
    g.rotate(e.vx * t * 0.11)
    const s = 1 + t * 1.72
    g.scale(s, s)
    g.drawImage(plug, -5, -7, 10, 14)
    g.restore()
  }
  if (e.points) {
    g.globalAlpha = fadeOut
    const y = -24 - 54 * t
    halo(g, 0, y, 73, 37, '#100506ef')
    text(g, '+' + e.points, 1.6, y + 2, 38, '#1d0e08', 103)
    text(g, '+' + e.points, 0, y, 38, e.core ? '#ffe28a' : '#fff7e3', 103)
  }
  g.restore()
}

export function create({ ctx: g, sound, status, finish }) {
  const bg = booth(),
    gun = barrel(),
    plug = corkPlug(),
    items = targets()
  const rand = random(4118)
  const effects = []
  let time = 0,
    score = 0,
    stock = 5,
    released = -2,
    flight,
    finished = false
  let x = 400,
    y = 372,
    hold = false,
    began = 0,
    lensX = 667,
    insideBoard = true
  const report = (hint) =>
    status({ stock: '残り ' + stock + '発', score, hint })
  report(instruction)

  function aim() {
    const sway = hold ? 1.5 * exp(-4 * (time - began)) + 0.36 : 0.84
    return { x: x + sway * sin(time * 4.4), y: y + sway * sin(time * 3.3) }
  }

  function scene() {
    g.drawImage(bg, 0, 0, 800, 800)
    for (const item of items) display(g, item, time)
  }

  function resolve({ x, y, end }) {
    // Sample the rail at the exact arrival time, independent of frame rate.
    let points = 0,
      core = false
    for (const p of items) {
      if (p.fall) continue
      const cx = center(p, end),
        dx = x - cx,
        dy = y - p.y
      const level = dy / p.h + 0.5
      if (
        level < -0.023 ||
        level > 1.023 ||
        abs(dx) > p.w * 0.5 * p.radius(clamp(level)) + 3
      )
        continue
      // A shot between the ears passes above the fox's forehead.
      if (
        p.kind === 'fox' &&
        level < 0.173 &&
        abs(dx) < p.w * (0.349 - 1.7 * level)
      )
        continue
      const side = dx < 0 ? -1 : 1
      p.fall = {
        start: end,
        x: cx,
        dx: dx * 2.33 + (p.row ? 0 : 71 * cos(end * 2.18)),
        spin: side * (3.28 + abs(dx) * 0.071),
      }
      core = hypot(dx / p.w, dy / p.h) < 0.18
      points = p.points + (core ? 50 : 0)
      score += points
      sound('can', 0.85, 1.22 - 0.12 * p.row)
      if (core) sound('pop', 0.56, 1.37)
      report(
        p.name + (core ? ' ど真ん中！' : ' 命中！') + ' ＋' + points + '点',
      )
      break
    }
    if (!points) {
      sound('miss', 0.71, 0.9)
      report(stock ? '惜しい！　次を狙おう' : '最後の一発は外れ')
    }
    const chips = Array.from({ length: points ? 12 : 5 }, () => ({
      vx: (rand() - 0.5) * 297,
      vy: rand() * 157 - 178,
      color: rand() > 0.42 ? '#ffe1a6' : '#bf8047',
      r: 0.73 + 2.31 * rand(),
    }))
    effects.push({
      start: end,
      x,
      y,
      points,
      core,
      chips,
      vx: rand() > 0.5 ? 125 : -121,
    })
  }

  function draw(dt) {
    time += dt
    if (flight && time >= flight.end) {
      resolve(flight)
      flight = null
    }
    while (effects.length && time - effects[0].start > 0.91) effects.shift()
    g.save()
    scene()
    const a = aim(),
      age = time - released
    const k = hold && insideBoard ? clamp((time - began - 0.17) * 8) : 0
    if (flight) airborne(g, plug, flight, time)
    for (const fx of effects) {
      if (fx.points && !fx.drop && time - fx.start > 0.39) {
        sound('bounce', 0.36, 0.88)
        fx.drop = true
      }
      feedback(g, plug, fx, time)
    }
    rifle(g, gun, plug, muzzle(a, time, age), age, stock)
    if (stock && ready(age) && insideBoard) {
      sight(g, a.x, a.y, k)
      if (k) lens(g, lensX, 175, a, scene, k)
    }
    g.restore()
    if (!stock && !finished && age > 1.19) {
      finished = true
      finish(score)
    }
  }

  function move(px, py) {
    x = max(0, min(800, px))
    y = max(0, min(800, py))
    insideBoard = inside(px, py)
    if (x < 322) lensX = 667
    if (x > 478) lensX = 133
  }
  function down(px, py) {
    if (hold || !stock || !ready(time - released) || !inside(px, py)) return
    move(px, py)
    hold = true
    began = time
    sound('pull', 0.57)
    report('離して撃つ　枠外で取り消し')
  }
  function cancel() {
    if (!hold) return
    hold = false
    report(instruction)
  }
  function up(px, py) {
    if (!hold) return
    move(px, py)
    if (!insideBoard) return cancel()
    const a = aim()
    hold = false
    const duration = a.y < 278 ? 0.184 : a.y < 479 ? 0.155 : 0.13
    flight = {
      ...a,
      tip: muzzle(a, time, time - released),
      start: time,
      end: time + duration,
    }
    released = time
    stock--
    sound('shot')
    report(stock ? 'コルクを装填中' : '最後の一発')
  }
  return { draw, down, move, up, cancel }
}
