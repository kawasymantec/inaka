import {
  layout,
  project,
  radius,
  tube,
  lip,
  tau,
  gain,
  clamp,
  oval,
  minZ,
  maxZ,
} from './ringsLayout.js'
import { vessels } from './ringsWare.js'
import { booth } from './ringsBooth.js'
import { hoopRenderer, shade } from './ringsHoop.js'

const { sin, cos, min, max, abs, hypot, exp } = Math
const gravity = 9.81
const instruction = '上へなぞって狙い、離して投げる'
const throws = 5

function point(r, u) {
  const t = r.duration * u
  return {
    x: r.start.x + (r.aim.x - r.start.x) * u,
    z: r.start.z + (r.aim.z - r.start.z) * u,
    y:
      r.start.y +
      (lip + tube - r.start.y) * u +
      gravity * 0.5 * t * (r.duration - t),
  }
}
function path(hand, aim) {
  return {
    start: hand,
    aim,
    duration: 0.288 + 0.17 * hypot(aim.x - hand.x, aim.z - hand.z),
  }
}
function guide(a, hand, aim) {
  const trajectory = path(hand, aim)
  const ink = aim.inside && !aim.target.hits ? '#ffe496' : '#fff6dc'
  const stop = project(aim.x, lip + tube, aim.z)
  a.save()
  // The dots follow the throw, while the open ellipse marks where the
  // centre will come down to rim height, not a point on the table.
  for (let u = 0.12; u < 0.935; u += 0.066) {
    const p = point(trajectory, u)
    const at = project(p.x, p.y, p.z)
    if (at.y < stop.y + radius * stop.scale * 0.83) break
    oval(a, at.x, at.y + 1, 3.95 - u, 3.95 - u, '#26160399')
    oval(a, at.x, at.y, 3 - u, 3 - u, ink)
  }
  a.beginPath()
  for (let i = 0; i <= 56; i++) {
    const p = project(
      aim.x + radius * sin((tau * i) / 56),
      lip + tube,
      aim.z + radius * cos((tau * i) / 56),
    )
    a.lineTo(p.x, p.y)
  }
  a.closePath()
  a.lineWidth = 5.7
  a.strokeStyle = '#341e0a8f'
  a.stroke()
  a.setLineDash([13, 6])
  a.lineWidth = 2.9
  a.strokeStyle = ink
  a.stroke()
  a.restore()
}

export function create({ ctx, sound, status, finish }) {
  const bottles = layout()
  const table = booth(bottles)
  const ware = vessels(bottles)
  ware.a.scale(gain, gain)
  const paint = hoopRenderer(ware)
  let stock = throws,
    score = 0,
    clock = 0,
    drag = null,
    shot = null
  let delay = 0,
    ended = false,
    prompt = ''
  function say(hint) {
    if (hint === prompt) return
    prompt = hint
    status({ stock: '残り ' + stock + '投', score, hint })
  }
  say(instruction)
  function goal() {
    if (!drag || drag.pull < 43) return null
    const x = clamp(drag.across / 530, -0.464, 0.464)
    const z = clamp(((drag.pull - 115) * 0.62) / 210, -0.161, 0.751)
    let near = Infinity,
      target
    for (const b of bottles) {
      const d = hypot(x - b.x, z - b.z)
      if (d < near) {
        near = d
        target = b
      }
    }
    // Slow the last few centimetres over a bottle. Short drags on a
    // touch screen can still make fine adjustments with no random scatter.
    const f = 0.49 * max(0, 1 - (near / 0.107) ** 2) ** 3
    const clear = radius - tube - target.mouth
    return {
      x: x + (target.x - x) * f,
      z: z + (target.z - z) * f,
      target,
      inside: near * (1 - f) <= clear + 0.0035,
      clear,
    }
  }
  function held(aim) {
    const u = aim ? aim.z + 0.2 : 0
    return {
      x: aim ? aim.x * 0.18 : 0,
      y: 0.29 + 0.009 * u,
      z: -0.491 + 0.011 * u,
      bank: 0.089,
      pitch: -0.132,
      spin: stock * 0.483,
      index: throws - stock,
      rest: !aim,
      breathe: 1.7 * (1 + sin(clock * 2)),
    }
  }
  function down(x, y) {
    if (shot || ended || delay > 0 || drag) return
    drag = { x, y, pull: 0, across: 0 }
    say('上へ引くほど遠くへ　左右で狙う')
  }
  function move(x, y) {
    if (!drag) return
    const before = drag.pull
    drag.pull = drag.y - y
    drag.across = x - drag.x
    if (drag.pull >= 43 && before < 43) sound('pull', 0.44, 1.04)
    const aim = goal()
    say(
      !aim
        ? '上へ引くほど遠くへ　左右で狙う'
        : aim.inside && aim.target.hits
          ? 'その徳利は獲得済み　別の徳利へ'
          : '離して投げる　手元に戻すと取消',
    )
  }
  function cancel() {
    if (!drag) return
    drag = null
    say(instruction)
  }
  function up(x, y) {
    if (!drag) return
    move(x, y)
    const aim = goal()
    if (!aim) return cancel()
    const h = held(aim)
    shot = { ...h, ...path(h, aim), age: 0, state: 'air' }
    drag = null
    stock--
    sound('pull', 0.55, 1.63)
    say('投げました')
  }

  // A toss is deterministic up to first contact. After that the normal of
  // the rim and the contour of the bottle decide its bounce and roll.
  function land(r) {
    const b = r.aim.target
    r.age = 0
    r.phase = r.spin
    if (r.aim.inside) {
      r.state = 'neck'
      r.contact = true
      r.rattle = hypot(r.x - b.x, r.z - b.z) > r.aim.clear - 0.005
      if (r.rattle) sound('bounce', 0.5, 1.24)
      return
    }
    r.state = 'loose'
    r.vx = ((r.x - r.start.x) / r.duration) * 0.71
    r.vz = ((r.z - r.start.z) / r.duration) * 0.71
    r.vy = (lip + tube - r.start.y) / r.duration - gravity * r.duration * 0.5
    r.spinRate = 8
    r.wobble = 0.07
    r.bounces = 0
    if (hypot(r.x - b.x, r.z - b.z) < radius + tube + b.mouth)
      deflect(r, b, true)
  }

  function deflect(r, b, lipHit) {
    const d = hypot(r.x - b.x, r.z - b.z) || 0.0001
    const nx = (r.x - b.x) / d,
      nz = (r.z - b.z) / d
    const normal = r.vx * nx + r.vz * nz
    const force = lipHit ? 0.51 : 0.24
    r.vx = 0.48 * (r.vx - normal * nx) + force * nx
    r.vz = 0.48 * (r.vz - normal * nz) + force * nz
    if (lipHit) r.vy = 0.81 + 0.25 * abs(normal)
    else if (r.vy < -0.55) r.vy = -r.vy * 0.24
    r.wobble = lipHit ? 0.55 : 0.32
    r.spinRate *= 0.69
    if (!r.nearMiss) sound('bounce', lipHit ? 0.84 : 0.55, lipHit ? 1.16 : 0.96)
    r.nearMiss = true
  }
  function loose(r, dt) {
    const t = r.age
    r.x += r.vx * dt
    r.z += r.vz * dt
    r.vy -= gravity * dt
    r.y += r.vy * dt
    r.spin += r.spinRate * dt
    r.bank = r.wobble * sin(21 * t)
    r.pitch = r.wobble * cos(19 * t)
    r.wobble *= exp(-2.6 * dt)
    const bottom = tube + radius * hypot(sin(r.bank), sin(r.pitch))
    if (r.y < lip + bottom)
      for (const b of bottles) {
        const dx = r.x - b.x,
          dz = r.z - b.z
        const d = hypot(dx, dz)
        if (d > 0.148 || d < 0.0001) continue
        // A rolling ring touches the widest accessible point on the shoulder.
        const y = clamp(r.y - dx * r.bank - dz * r.pitch, 0, lip)
        let outline = b.mouth
        for (let i = 1; i < b.curve.length; i++) {
          const [rad, h] = b.curve[i]
          if (h < y) continue
          const [prev, g] = b.curve[i - 1]
          outline = prev + ((rad - prev) * (y - g)) / (h - g)
          break
        }
        const gap = d - radius - tube - outline
        if (gap >= 0) continue
        if ((r.vx * dx + r.vz * dz) / d < -0.04) deflect(r, b, false)
        r.x -= (dx / d) * min(0.006, -gap)
        r.z -= (dz / d) * min(0.006, -gap)
      }
    const limit = 0.587 - radius - tube
    if (abs(r.x) > limit) {
      r.x = clamp(r.x, -limit, limit)
      r.vx *= -0.37
    }
    if (r.z > maxZ - radius || r.z < minZ + radius) {
      r.z = clamp(r.z, minZ + radius, maxZ - radius)
      r.vz *= -0.37
    }
    if (r.y <= bottom) {
      r.y = bottom
      if (r.vy < -0.35) {
        r.bounces++
        if (r.bounces <= 2)
          sound(
            'bounce',
            0.18 + min(0.42, -r.vy * 0.115),
            0.74 + r.bounces * 0.11,
          )
        r.vy *= -0.37
        r.wobble = max(0.04, 0.31 / r.bounces)
      } else r.vy = 0
      r.vx *= 0.73
      r.vz *= 0.73
      r.spinRate *= 0.67
      r.contact = true
    } else r.contact = false
    if (
      (r.bounces >= 2 && r.y < tube + 0.003 && abs(r.vy) < 0.18) ||
      t > 1.14
    ) {
      r.y = tube
      r.pitch = r.bank = 0
      settle(r)
    }
  }
  function onNeck(r) {
    const b = r.aim.target
    const t = r.age
    const shelf = 0.145 + b.hits * tube * 2.12
    const u = clamp(t / (r.rattle ? 0.091 : 0.061), 0, 1)
    const knock = max(0, t - (r.rattle ? 0.091 : 0.061))
    const slide = 1 - u * u
    r.x = b.x + (r.aim.x - b.x) * slide
    r.z = b.z + (r.aim.z - b.z) * slide
    r.y =
      shelf +
      (lip + tube - shelf) * slide +
      0.021 * abs(sin(knock * 23)) * exp(-6.8 * knock)
    r.bank = 0.201 * sin(39 * t) * exp(-5.7 * t)
    r.pitch = 0.155 * sin(31 * t) * exp(-6.6 * t)
    r.spin = r.phase + 0.92 * (1 - exp(-7 * t))
    if (!r.counted && u === 1) {
      r.counted = true
      if (!b.hits) {
        score += b.points
        sound('ceramic', 0.95, 0.93 + b.points * 0.005)
        say('輪が掛かった！　＋' + b.points + '点')
      } else {
        sound('bounce', 0.58, 0.84)
        say('同じ徳利は一度まで')
      }
    }
    if (t >= 0.56) {
      b.hits++
      settle(r)
    }
  }
  function settle(r) {
    if (r.state === 'loose') {
      sound('miss', 0.38, 0.9)
      say(
        r.nearMiss
          ? '惜しい！　徳利に当たって弾んだ'
          : stock
            ? '外れ　次の輪を狙おう'
            : '最後の輪は外れ',
      )
    }
    shade(table, r)
    r.contact = true
    paint(ware.a, r, true)
    shot = null
    delay = stock ? 0.045 : 0.72
    if (!stock && score) sound('success', 0.57, 1.1)
  }
  function tick(dt) {
    const r = shot
    if (!r) {
      delay = max(0, delay - dt)
      if (stock === 0 && !delay && !ended) {
        ended = true
        finish(score)
      }
      return
    }
    r.age += dt
    if (r.state === 'air') {
      const u = min(1, r.age / r.duration)
      Object.assign(r, point(r, u))
      r.bank = r.start.bank * (1 - u) + 0.116 * sin(tau * u)
      r.pitch = r.start.pitch * (1 - u) - 0.19 * sin(Math.PI * u)
      r.spin = r.start.spin + r.age * 10.7
      if (u >= 1) land(r)
    } else if (r.state === 'neck') onNeck(r)
    else loose(r, dt)
  }
  function draw(dt) {
    clock += dt
    const steps = Math.ceil(dt * 150)
    for (let i = 0; i < steps; i++) tick(dt / steps)
    if (ended) return
    const aim = goal()
    const hand = !shot && !delay && stock ? held(aim) : null
    ctx.save()
    ctx.drawImage(table.canvas, 0, 0, 800, 800)
    if (shot) shade(ctx, shot)
    ctx.drawImage(ware.a.canvas, 0, 0, 800, 800)
    if (aim) guide(ctx, hand, aim)
    if (shot || hand) paint(ctx, shot || hand)
    ctx.restore()
  }
  return { draw, down, move, up, cancel }
}
