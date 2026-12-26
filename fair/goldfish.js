import {
  clamp,
  smooth,
  sequence,
  tau,
  oval,
  arc,
  bead,
} from './goldfishPaint.js'
import { shoal, swim, drawFish, species, variety } from './goldfishShoal.js'
import { tank } from './goldfishWater.js'
import { drawBowl, drawPoi, radius, bowl } from './goldfishPoi.js'
import {
  collect,
  startle,
  target,
  speedLimit,
  wait,
  touchGrip,
} from './goldfishRules.js'

const { cos, sin, hypot, atan2, min, exp } = Math
const hint = '泳ぐ先で長押し　頭とお腹を輪の中へ'
const net = () => ({
  x: 592,
  y: 609,
  speed: 0,
  angle: 0.741,
  dip: 0,
  h: 0,
  wet: false,
  wear: 0,
  tear: 0,
  intro: true,
})

export function create({
  ctx: g,
  sound,
  status,
  finish,
  practice,
  random = Math.random,
}) {
  const rand = sequence(69310 + Math.floor(random() * 4294967296)),
    water = tank()
  const fish = shoal(rand),
    taken = [],
    drops = [],
    waves = []
  const p = net(),
    aim = { x: p.x, y: p.y }
  let state = 'ready',
    elapsed = 0,
    time = 0,
    score = 0,
    stock = 3,
    colors = 0,
    scared = false,
    handle,
    finger,
    lastHint = '',
    paper = 100
  let catchFish = null,
    origin,
    oldWear,
    splash = 1,
    lastReport
  function tell(text) {
    lastHint = text
    paper = Math.max(0, Math.ceil(100 * (1 - p.wear)))
    const key = [score, stock, text, paper].join('-')
    if (lastReport === key) return
    lastReport = key
    status({ stock: 'ポイ ' + stock + '枚', score, hint: text, colors, paper })
  }
  const touch = navigator.maxTouchPoints > 0
  function instructions() {
    if (!touch) return hint
    const r = g.canvas.getBoundingClientRect()
    const side = r.width
      ? innerHeight - r.bottom < 46
      : matchMedia('(orientation: landscape) and (max-height: 655px)').matches
    return '指の' + (side ? '左' : '上') + 'にポイ　泳ぐ先で長押し'
  }
  tell(instructions())
  function grip(point, e, rect) {
    finger = handle = undefined
    if (e.pointerType === 'touch') {
      finger = { ...point, scale: 800 / rect.width }
      handle = touchGrip(point, rect, innerHeight)
    }
  }
  function angle() {
    return handle ?? atan2(850 - p.y, 856 - p.x)
  }
  function phase(next) {
    state = next
    elapsed = 0
  }
  function ring(x, y, r, a) {
    waves.push({ x, y, r, a, t: 0 })
    for (let j = 0; j < 18; j++) {
      const u = (j * tau) / 18
      water.disturb(
        x + cos(u) * r,
        y + sin(u) * r,
        a * (0.46 + 0.62 * rand()),
        2,
      )
    }
  }
  function spray(x, y, r, n) {
    for (let i = 0; i < n; i++) {
      const u = rand() * tau
      const d = r * rand(),
        v = 34 + rand() * 154
      drops.push({
        x: x + cos(u) * d,
        y: y + sin(u) * d,
        dx: v * cos(u),
        dy: v * sin(u),
        t: 0,
        flight: 0.19 + 0.33 * rand(),
        r: 0.98 + rand() * 2.4,
      })
    }
    ring(x, y, r, 0.828)
  }
  function stir() {
    for (const a of fish)
      if (hypot(a.x - p.x, a.y - p.y) < 113) {
        a.dash = 0.52
        a.flee = 0.38
      }
  }
  function aimAt(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    x = clamp(x, 68, 732)
    y = clamp(y, 68, 732)
    // Keep the moving hoop out of the porcelain catch bowl.
    const d = hypot(x - bowl.x, y - bowl.y)
    if (d < 161) {
      x = bowl.x + ((x - bowl.x) * 161) / d
      y = bowl.y + ((y - bowl.y) * 161) / d
    }
    aim.x = x
    aim.y = y
  }
  function down(x, y) {
    if (state !== 'ready') return
    aimAt(x, y)
    p.intro = false
    p.x = aim.x
    p.y = aim.y
    p.angle = angle()
    p.speed = 0
    scared = startle(fish, p)
    p.wet = true
    oldWear = p.wear
    p.wear = min(1, p.wear + 0.072)
    phase('dip')
    ring(p.x, p.y, radius, 0.656)
    sound('splash', 0.41, 1.28)
    tell(scared ? 'びっくり！　黒と金は少し先を狙おう' : '紙を水にくぐらせて')
  }
  function move(x, y) {
    if (state === 'done') return
    p.intro = false
    aimAt(x, y)
  }
  const candidate = () => target(fish, p, elapsed, radius)
  function tear() {
    p.tear = 0.001
    p.wear = 1
    p.wet = false
    p.speed = 0
    phase('tear')
    stock--
    tell(stock ? '紙が破れた！　新しいポイへ' : '最後のポイが破れた')
    sound('break', 0.89, 1.29)
    spray(p.x, p.y, 47, 19)
    stir()
    origin = { x: p.x, y: p.y, r: p.angle }
  }
  function up(x, y) {
    if (state !== 'dip') return
    aimAt(x, y)
    const a = candidate()
    const weight = a?.size || 0
    const off = a ? hypot(a.x - p.x, a.y - p.y) / radius : 0
    const effort = a ? 0.135 + 0.073 * weight * weight + 0.05 * off : 0.059
    const tooSoon = elapsed + 1e-7 < wait
    const fast = p.speed > speedLimit
    p.wet = false
    p.wear += effort
    if (p.wear > (a ? 1.056 : 1)) {
      tear()
      return
    }
    p.speed = 0
    if (!a) {
      stir()
      phase('miss')
      spray(p.x, p.y, radius * 0.77, 8)
      sound('miss', 0.4, 1.61)
      tell(
        tooSoon
          ? 'もう少し長く押して'
          : fast
            ? 'ゆっくり動かすと逃げにくい'
            : scared
              ? '黒と金は少し先で待とう'
              : '頭とお腹を輪の中に入れよう',
      )
      return
    }
    // Keep the caught fish in the net, moving it into the bowl only when
    // the hand tips the hoop. Supply a stable centre during the whole lift.
    fish.splice(fish.indexOf(a), 1)
    catchFish = a
    origin = { x: p.x, y: p.y, r: p.angle, dx: a.x - p.x, dy: a.y - p.y }
    const type = variety(a.kind)
    const { name, points } = species[type]
    const result = collect(colors, type)
    colors = result.colors
    score += points + result.bonus
    phase('lift')
    if (result.bonus) sound('coin', 0.75)
    tell(
      result.bonus
        ? name + '！　４色揃い　＋' + (points + result.bonus) + '点'
        : name + 'をすくった　＋' + points + '点',
    )
    sound('splash', 0.55, 1.2)
    spray(p.x, p.y, radius * 0.92, 19)
    stir()
  }
  function cancel() {
    if (state !== 'dip') return
    p.wear = oldWear
    p.dip = 0
    p.wet = false
    p.speed = 0
    p.h = 0
    phase('ready')
    tell(instructions())
  }
  function advance(dt) {
    time += dt
    elapsed += dt
    splash += dt
    for (const a of taken) {
      a.phase += dt * 5.72
      a.swimAngle += dt * a.dir * (0.486 + 0.123 * sin(a.phase * 0.28))
    }
    if (state === 'ready' || state === 'dip') {
      const dx = aim.x - p.x,
        dy = aim.y - p.y
      const d = hypot(dx, dy)
      const move =
        state === 'ready'
          ? 1 - exp(-36 * dt)
          : min(1 - exp(-52 * dt), (578 * dt) / (d || 1))
      p.x += dx * move
      p.y += dy * move
      const gripAngle = angle()
      p.angle += (gripAngle - p.angle) * (1 - exp(-15 * dt))
      if (state === 'ready') {
        if (elapsed > 1.7)
          tell(p.wear > 0.8 ? '紙が薄い　すくうならそっと' : instructions())
        return
      }
      const speed = (d * move) / dt
      p.speed += (speed - p.speed) * (1 - exp(-dt * 17))
      p.dip = smooth(elapsed / 0.154)
      p.wear = min(1, p.wear + dt * (0.088 + 0.292 * (speed / 337) ** 2))
      if (speed > 28 && d) {
        water.disturb(
          p.x + (dx / d) * radius,
          p.y + (dy / d) * radius,
          min(1.74, speed / 208) * dt * 30,
          3,
        )
      }
      if (p.wear >= 0.9999) {
        tear()
        return
      }
      if (elapsed >= wait)
        tell(
          practice && candidate()
            ? '今、そっと離して'
            : p.speed > speedLimit
              ? '急ぐと紙が傷みます'
              : p.wear > 0.81
                ? '紙が薄い　そっと動かして'
                : scared && elapsed < 0.94
                  ? '黒と金は進む先で待とう'
                  : '輪に頭とお腹が入ったら離そう',
        )
    } else if (state === 'miss') {
      p.dip = 1 - smooth(elapsed / 0.281)
      if (elapsed > 0.295) phase('ready')
    } else if (state === 'lift') {
      const t = smooth((elapsed - 0.163) / 0.465)
      p.dip = 1 - smooth(elapsed / 0.198)
      p.x = origin.x + (bowl.x + 43 - origin.x) * t
      p.y = origin.y + (bowl.y - 39 - origin.y) * t - 68 * sin(Math.PI * t)
      p.angle = origin.r * (1 - t) + 0.205 * t
      p.h = 97 * sin(Math.PI * clamp(elapsed / 0.729))
      if (catchFish) {
        catchFish.phase += dt * 29
        catchFish.effort = 1
        if (elapsed > 0.613) {
          const a = catchFish
          a.orbit = 34 + rand() * 24
          a.swimAngle = -0.697
          a.dir = rand() < 0.5 ? -1 : 1
          a.effort = 0.51
          taken.push(a)
          catchFish = null
          spray(bowl.x + 37, bowl.y - 31, 21, 8)
          splash = 0
          sound('success', 0.51, 1.377)
        }
      }
      if (elapsed > 0.711) phase('return')
    } else if (state === 'return') {
      const t = smooth(elapsed / 0.254)
      p.x = bowl.x + 43 + (aim.x - bowl.x - 43) * t
      p.y = bowl.y - 39 + (aim.y - bowl.y + 39) * t
      p.angle = 0.205 + (atan2(850 - aim.y, 856 - aim.x) - 0.205) * t
      p.h = 38 * sin(t * Math.PI)
      if (t >= 1) {
        p.h = 0
        if (p.wear >= 1) tear()
        else phase('ready')
      }
    } else if (state === 'tear') {
      p.tear = elapsed
      p.dip = 1 - smooth(elapsed / 0.23)
      const drop = smooth((elapsed - 0.494) / 0.346)
      p.y = origin.y + (910 - origin.y) * drop
      p.x = origin.x + (774 - origin.x) * drop
      p.angle = origin.r + 0.79 * drop
      if (elapsed >= 0.85) {
        if (stock <= 0) {
          phase('done')
          return
        }
        Object.assign(p, net(), { intro: false, x: 732, y: 864 })
        phase('fresh')
      }
    } else if (state === 'fresh') {
      const t = smooth(elapsed / 0.28)
      p.x = 732 + (aim.x - 732) * t
      p.y = 864 + (aim.y - 864) * t
      p.angle = atan2(850 - aim.y, 856 - aim.x)
      if (t >= 1) {
        phase('ready')
        tell(instructions())
      }
    }
  }
  function effects(dt) {
    for (let i = waves.length - 1; i >= 0; i--) {
      const a = waves[i]
      a.t += dt
      if (a.t > 0.82) {
        waves.splice(i, 1)
        continue
      }
      const r = a.r + 102 * a.t
      g.save()
      g.translate(a.x, a.y)
      g.scale(1, 0.94)
      g.globalAlpha = (1 - a.t / 0.82) ** 2 * a.a
      arc(g, '#ebffff', 1.44, 0, 0, r, 0.06, 1.011)
      arc(g, '#d0f0ff', 1.1, 0, 0, r, 2.43, 4.17)
      arc(g, '#e5fffe77', 0.95, 0, 0, r, 4.35, 5.889)
      arc(g, '#0527449f', 2.64, 0, 0, r - 1.91)
      g.restore()
    }
  }
  function draw(dt) {
    if (state === 'done') return
    g.save()
    if (dt > 0) {
      swim(fish, dt, p, rand, water.disturb)
      advance(dt)
      if (paper !== Math.max(0, Math.ceil(100 * (1 - p.wear)))) tell(lastHint)
    }
    water.background(g, dt)
    for (const a of fish) {
      const depth = 11 + 4 * sin(a.age * 0.94 + a.seed)
      drawFish(g, a, a.x + 0.57 * depth, a.y + depth, a.r, 1, true)
    }
    if (state !== 'done') drawPoi(g, p, true)
    const under = state === 'dip' && p.dip > 0.13
    if (under) drawPoi(g, p)
    for (const a of fish) drawFish(g, a, a.x, a.y, a.r)
    water.surface(g)
    effects(dt)
    drawBowl(g, taken, time, splash)
    if (state !== 'done') drawPoi(g, p, false, under && p.wet)
    if (state === 'dip') {
      // Keep the dry part of the red rim legible above the water highlights.
      // The outer ring measures immersion time, not catch probability.
      arc(g, '#1015249a', 6, p.x, p.y, radius + 3)
      arc(
        g,
        practice && candidate() ? '#7dffd9' : '#fff3cb',
        3.1,
        p.x,
        p.y,
        radius + 3,
        -tau / 4,
        tau * (min(1, elapsed / wait) - 0.25),
      )
      if (
        finger &&
        hypot(finger.x - p.x, finger.y - p.y) < radius + 26 * finger.scale
      ) {
        // At the lip of the tank a thumb can still cover the fish. This
        // small live view stays on the opposite side, clear of the fingers.
        const mx = finger.x < 400 ? 670 : 130,
          my = finger.y < 400 ? 670 : 130
        const s = g.canvas.width / 800
        g.save()
        g.beginPath()
        g.arc(mx, my, 102, 0, tau)
        g.clip()
        g.drawImage(
          g.canvas,
          (p.x - 68) * s,
          (p.y - 68) * s,
          136 * s,
          136 * s,
          mx - 102,
          my - 102,
          204,
          204,
        )
        g.restore()
        arc(g, '#152330e0', 11, mx, my, 103)
        arc(g, '#ffefc3', 4, mx, my, 103)
      }
    }
    if (catchFish) {
      const a = catchFish,
        seat = smooth(elapsed / 0.28)
      const x = p.x + origin.dx * (1 - 0.72 * seat) + 2.73 * sin(a.phase)
      const y =
        p.y + origin.dy * (1 - 0.72 * seat) + 3.16 * cos(a.phase * 0.703)
      drawFish(g, a, x - 3, y - 4, a.r, 1, true)
      drawFish(g, a, x, y, a.r + 0.17 * sin(a.phase), 1, false, true)
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]
      d.t += dt
      const x = d.x + d.dx * d.t,
        y = d.y + d.dy * d.t
      if (d.t > d.flight) {
        if (hypot(x - bowl.x, y - bowl.y) > 115) water.disturb(x, y, 0.32, 2)
        drops.splice(i, 1)
      } else {
        const lift = 671 * d.t * (d.flight - d.t)
        oval(g, '#04152052', x + lift * 0.31, y + lift * 0.34, d.r * 0.74)
        bead(g, x, y - lift, d.r * (1 + 0.013 * lift))
      }
    }
    g.restore()
    if (state === 'done') finish(score)
  }
  return { grip, draw, down, move, up, cancel }
}
