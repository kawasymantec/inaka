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
  random as particles,
  pi,
  tau,
  sans,
} from './shootingPaint.js'
import { booth, truck, barrel, corkPlug, spares } from './shootingBooth.js'
import { prize } from './shootingPrizes.js'
import {
  rack,
  shelves,
  force,
  rowAt,
  flightTime,
  center,
  velocity,
  createTags,
  contact,
  charged,
  chainWindow,
} from './shootingRules.js'

const { min, max, sin, cos, abs, atan2, exp } = Math
const clamp = (t) => max(0, min(1, t))
const instruction = '長押しで力をため、離して撃つ'
const reload = 0.45
const ready = (age) => age + 1e-8 >= reload
const inside = (x, y) => x >= 0 && x <= 800 && y >= 0 && y <= 800

function targets() {
  return rack.flatMap((row, i) =>
    row.map(([type, base, w, h], index) => {
      const foot = shelves[i] - (i < 2 ? 15 : 0)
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

function display(g, p, time, marked) {
  // Tilt and tumble into the collecting bin behind the front board.
  const now = center(p, time),
    f = p.fall,
    t = f ? time - f.start : 0
  if (p.row < 2) truck(g, now, shelves[p.row])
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
  if (marked) halo(g, x, y, w * 1.01, h * 0.84, '#ffd35fce')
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
  if (marked) {
    g.translate(w * 0.39, -h * 0.31)
    g.rotate(0.09 * sin(time * 5))
    halo(g, 0, 2, 37, 37, '#331603fc')
    box(g, -15, -17, 30, 48, '#971e0b')
    oval(g, 0, 0, 23, 23, '#431702')
    oval(
      g,
      0,
      0,
      21.5,
      21.5,
      fade(g, -15, -25, 8, 24, '#be6c20', '#fffbd0', '#ffbd43', '#d77e24'),
    )
    ring(g, 0, 0, 18.5, 1.2, '#a75913')
    text(g, '金', 0, -1, 28, '#742102')
  }
  g.restore()
}

// Each lamp fills as the spring is drawn. The bonus slip stays on the
// same shelf as its tagged prize, clear of the finger and sight.
function lamps(g, charge, tags, time) {
  for (let i = 0; i < 3; i++) {
    const y = shelves[i] + 30 + 5 * i
    const ready = charged(i, charge)
    const progress = ready ? 1 : clamp((charge - force[i + 1]) / 0.3)
    oval(g, 216, y, 16, 16, '#341409')
    ring(g, 216, y, 14, 2.3, '#f5cc83')
    if (ready) halo(g, 216, y, 31, 29, '#ffd446b9')
    oval(g, 216, y, 10, 10, ready ? '#fff9b6' : '#482718')
    if (!ready && progress > 0) {
      g.strokeStyle = '#ffdc63'
      g.lineWidth = 5
      g.beginPath()
      g.arc(216, y, 8, -pi * 0.5, tau * progress - pi * 0.5)
      g.stroke()
    }
    if (tags.target?.row !== i) continue
    box(g, 245, y - 16, 150, 36, '#2e0f07bb')
    box(
      g,
      243,
      y - 18,
      150,
      36,
      fade(g, 240, y, 399, y, '#d58c27', '#fff3a1', '#eba73b'),
    )
    g.strokeStyle = '#853711'
    g.lineWidth = 1.2
    g.strokeRect(246, y - 15, 144, 30)
    text(g, '金札 ＋' + tags.bonus, 318, y - 1, 25, '#702012', 133, sans)
    if (tags.streak) {
      const left = tags.remaining(time)
      const color = left > 1 ? '#fff4bb' : '#ff9c65'
      box(g, 393, y - 18, 177, 36, '#39180df2')
      text(g, Math.ceil(left) + '秒', 425, y - 1, 24, color, 58, sans)
      box(g, 459, y - 6, 101, 12, '#1c0c08')
      box(g, 459, y - 6, (101 * left) / chainWindow, 12, color)
    }
  }
}

// In practice, show where the centre of the moving prize will be when
// the plug gets there. No bonus for a practice round and no auto-aim.
function lead(g, p, time) {
  if (p.row === 2 || p.fall) return
  const x = center(p, time + flightTime(p.y))
  g.save()
  g.setLineDash([6, 5])
  ring(g, x, p.y, 15, 6, '#241101bf')
  ring(g, x, p.y, 15, 3, '#faffef')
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
function lens(g, x, y, a, scene, k, charge) {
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
  g.scale(1.68, 1.68)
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
  const level = rowAt(a.y)
  const progress = charged(level, charge) ? 1 : clamp(charge / force[level])
  g.strokeStyle = progress >= 1 ? '#fff6ae' : '#eb9e4d'
  g.lineWidth = 6
  g.beginPath()
  g.arc(0, 0, r + 6, -pi * 0.5, progress * tau - pi * 0.5)
  g.stroke()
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
    if (e.bonus) {
      for (let i = 0; i < 9; i++) {
        const theta = (tau * i) / 9
        const r = 53 + 47 * clamp(t * 2.6)
        const shine = clamp((0.58 - t) * 2.9) * (0.8 + 0.17 * sin(i + t * 17))
        const x = cos(theta) * r,
          z = y + sin(theta) * r * 0.54
        if (shine) {
          halo(g, x, z, 16 * shine, 16 * shine, '#ffd559cf')
          oval(g, x, z, 8 * shine, 1.33 * shine, '#fff8d8')
          oval(g, x, z, 1.75 * shine, 11 * shine, '#fff8d8')
        }
      }
    }
    halo(g, 0, y, 73, 37, '#100506ef')
    text(g, '+' + e.points, 1.6, y + 2, 38, '#1d0e08', 103)
    text(g, '+' + e.points, 0, y, 38, e.core ? '#ffe28a' : '#fff7e3', 103)
  }
  g.restore()
}

export function create({
  ctx: g,
  sound,
  status,
  finish,
  practice = false,
  random = Math.random,
}) {
  const bg = booth(),
    gun = barrel(),
    plug = corkPlug(),
    items = targets()
  const rand = particles(4118)
  const tags = createTags(items, random)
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
  let last
  function report(hint) {
    if (last === hint) return
    last = hint
    status({ stock: '残り ' + stock + '発', score, hint })
  }
  report(instruction)

  function guide() {
    if (!insideBoard) return report('枠内に戻して狙い直せます')
    const row = rowAt(y)
    if (!charged(row, time - began))
      return report(row ? '中段の灯りを待とう' : '上段の灯りを待とう')
    report(
      row === 2
        ? '離して撃つ　枠外で取り消し'
        : practice
          ? '点線が着弾時の中心'
          : '動く台の少し先を狙って離す',
    )
  }

  function scene() {
    g.drawImage(bg, 0, 0, 800, 800)
    lamps(g, hold ? time - began : 0, tags, flight?.start ?? time)
    for (const item of items) display(g, item, time, item === tags.target)
    if (practice && hold)
      for (const p of items) if (p.row === rowAt(y)) lead(g, p, time)
  }

  function resolve(shot) {
    const { x, y, start, end, weak } = shot
    const hit = contact(items, shot)
    let points = 0,
      core = false,
      bonus = 0
    if (hit) {
      const { item: p, cx, dx } = hit
      const side = dx < 0 ? -1 : 1
      p.fall = {
        start: end,
        x: cx,
        dx: dx * 2.33 + 0.38 * velocity(p, end),
        spin: side * (3.28 + abs(dx) * 0.071),
      }
      core = hit.core
      bonus = tags.advance(p, start, end)
      points = p.points + (core ? 50 : 0) + bonus
      score += points
      sound(
        p.kind === 'vase' || p.kind === 'jar' ? 'ceramic' : 'can',
        0.85,
        1.22 - 0.12 * p.row,
      )
      if (core) sound('pop', 0.56, 1.37)
      if (bonus) sound('coin', 0.74, 1 + (bonus - 100) / 500)
      const label = bonus
        ? '金札' + (tags.streak > 1 ? tags.streak + '連続！' : '')
        : p.name
      report(label + (core ? ' ど真ん中' : ' 命中') + ' ＋' + points + '点')
    } else {
      tags.advance(null, start, end)
      sound('miss', 0.71, 0.9)
      report(
        weak
          ? '届かない！　長押しで力をためよう'
          : !stock
            ? '最後の一発は外れ'
            : rowAt(y) < 2
              ? '惜しい！　台が折り返す所を狙おう'
              : '惜しい！　次を狙おう',
      )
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
      bonus,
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
    if (!flight && stock && tags.expire(time) && !hold)
      report('時間切れ　次の金札は＋100点')
    while (effects.length && time - effects[0].start > 0.91) effects.shift()
    g.save()
    scene()
    const a = { x, y },
      age = time - released
    const k = hold && insideBoard ? clamp((time - began) * 8) : 0
    if (hold) guide()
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
      if (k) lens(g, lensX, y < 315 ? 562 : 175, a, scene, k, time - began)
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
    guide()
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
    hold = false
    const row = rowAt(y)
    const weak = !charged(row, time - began)
    flight = {
      x,
      y: weak ? shelves[row] + 11 : y,
      weak,
      tip: muzzle({ x, y }, time, time - released),
      start: time,
      end: time + flightTime(y),
    }
    released = time
    stock--
    sound('shot')
    report(stock ? 'コルクを装填中' : '最後の一発')
  }
  return { draw, down, move, up, cancel }
}
