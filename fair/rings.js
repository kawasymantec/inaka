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
  travel,
  shear,
  slide,
} from './ringsLayout.js'
import { vessels } from './ringsWare.js'
import { booth, tray } from './ringsBooth.js'
import { hoopRenderer, shade } from './ringsHoop.js'

const { sin, cos, min, max, abs, hypot, exp } = Math
const gravity = 9.81
const instruction = '上へ引いて投げる　奥は動く先を狙おう'
const throws = 5
const bonus = 40
const rate = tau / 3.1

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
function guide(a, hand, aim, preview) {
  const trajectory = path(hand, aim)
  const ink = '#fff6dc'
  const stop = project(aim.x, lip + tube, aim.z)
  a.save()
  if (preview && aim.target.rear) {
    const b = aim.target
    // Practice shows just the projected mouth at the moment of contact.
    // No colour change or snap tells the player when to release.
    const p = project(b.origin + preview(trajectory.duration), lip, b.z)
    a.lineWidth = 3
    a.strokeStyle = '#173432'
    a.beginPath()
    a.ellipse(p.x, p.y, b.mouth * p.scale, b.mouth * p.scale * 0.46, 0, 0, tau)
    a.stroke()
    a.fillStyle = '#6affd5cc'
    a.fill()
    a.strokeStyle = '#a6ffe8'
    a.lineWidth = 1.4
    a.stroke()
  }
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

function above(a, b, clock, chain) {
  const p = project(b.x, lip, b.z)
  a.save()
  a.translate(p.x, p.y - 23 + 3 * sin(5 * clock))
  // A red and gilt sash singles out the 50 point bottle. Gold chevrons
  // indicate the next row when a three-row run is still possible.
  a.lineJoin = 'round'
  for (let i = 0; i < (chain ? 2 : 1); i++) {
    a.beginPath()
    a.moveTo(-14, -10)
    a.lineTo(0, 0)
    a.lineTo(14, -10)
    a.lineWidth = 6
    a.strokeStyle = '#3b1e0b'
    a.stroke()
    a.lineWidth = 3.6
    a.strokeStyle = i ? '#ffdfa0' : '#ffdb78'
    a.stroke()
    if (!i && b.points === 50) {
      a.fillStyle = '#c52817'
      a.fill()
    }
    a.translate(0, -10)
  }
  a.restore()
}

export function create({
  ctx,
  sound,
  status,
  finish,
  practice = false,
  random = Math.random,
}) {
  const bottles = layout()
  const table = booth(bottles)
  const platform = tray(bottles)
  const ware = vessels(bottles)
  ware.a.scale(gain, gain)
  ware.rear.scale(gain, gain)
  const paint = hoopRenderer(ware)
  const phase = tau * random()
  const offset = (ahead = 0) => travel * sin(phase + (clock + ahead) * rate)
  let stock = throws,
    score = 0,
    chain = 0,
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
  function slideTo(shift) {
    ware.shift = shift
    for (const b of bottles) if (b.rear) b.x = b.origin + shift
  }
  function nearest(x, z) {
    let target,
      distance = Infinity
    for (const b of bottles) {
      const d = hypot(x - b.x, z - b.z)
      if (d < distance) {
        distance = d
        target = b
      }
    }
    return { target, distance }
  }
  function goal() {
    if (!drag || drag.pull < 43) return null
    const x = clamp(drag.across / 530, -0.464, 0.464)
    const z = clamp(((drag.pull - 115) * 0.62) / 210, -0.161, 0.751)
    const { target, distance } = nearest(x, z)
    // Slow the last few centimetres over a bottle. Short drags on a
    // touch screen can still make fine adjustments with no random scatter.
    const assist = target.rear ? 0 : target.z === 0 ? 0.42 : 0.16
    const f = assist * max(0, 1 - (distance / 0.107) ** 2) ** 3
    return {
      x: x + (target.x - x) * f,
      z: z + (target.z - z) * f,
      target,
      distance,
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
    say(nextHint())
  }
  function nextHint() {
    if (chain === 2) return '奥に入れば三段抜き　さらに＋40点'
    if (chain === 1) return '三段抜き　次は中段の20点'
    return '上へ引くほど遠くへ　左右で狙う'
  }
  function move(x, y) {
    if (!drag) return
    const before = drag.pull
    drag.pull = drag.y - y
    drag.across = x - drag.x
    if (drag.pull >= 43 && before < 43) sound('pull', 0.44, 1.04)
    const aim = goal()
    if (!aim) return say(nextHint())
    if (aim.target.rear) {
      if (practice) return say('水色は輪が届く頃の徳利の口')
      return say(chain === 2 ? nextHint() : '奥は約0.5秒先を狙おう')
    }
    if (aim.distance < 0.05 && aim.target.hits)
      return say('その徳利は獲得済み　別の徳利へ')
    say(chain ? nextHint() : '離して投げる　手元に戻すと取消')
  }
  function cancel() {
    if (!drag) return
    drag = null
    say(chain ? nextHint() : instruction)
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
    // Choose the bottle on contact, never when the player let go.
    // Evaluate the precise crossing time even on a slow display.
    slideTo(offset(r.duration - r.age))
    const { target: b, distance } = nearest(r.x, r.z)
    r.aim.target = b
    const clear = radius - tube - b.mouth
    r.age = 0
    r.phase = r.spin
    if (distance <= clear) {
      r.state = 'neck'
      r.contact = true
      r.dx = r.x - b.x
      r.rattle = distance > clear - 0.005
      if (r.rattle) sound('bounce', 0.5, 1.24)
      return
    }
    r.state = 'loose'
    // Measure the miss before the hoop bounces and the tray moves on.
    const dx = r.x - b.x,
      dz = r.z - b.z
    if (abs(dz) > abs(dx))
      r.feedback =
        dz > 0
          ? '奥に外れた　引く距離を短く'
          : '手前に外れた　もう少し長く引こう'
    else
      r.feedback =
        (dx > 0 ? '右に外れた' : '左に外れた') +
        (b.rear ? '　奥は動く先を狙おう' : '　徳利の口を狙おう')
    r.vx = ((r.x - r.start.x) / r.duration) * 0.71
    r.vz = ((r.z - r.start.z) / r.duration) * 0.71
    r.vy = (lip + tube - r.start.y) / r.duration - gravity * r.duration * 0.5
    r.spinRate = 8
    r.wobble = 0.07
    r.bounces = 0
    if (distance < radius + tube + b.mouth) deflect(r, b, true)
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
    r.x = b.x + r.dx * slide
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
        const complete = chain === 2 && b.rear
        const points = b.points + (complete ? bonus : 0)
        score += points
        chain =
          b.z === 0 &&
          stock >= 2 &&
          bottles.some((v) => v.points === 20 && !v.hits)
            ? 1
            : b.points === 20 && chain === 1
              ? 2
              : 0
        sound('ceramic', 0.95, 0.93 + b.points * 0.005)
        if (complete) sound('success', 0.65, 1.19)
        say(
          complete
            ? '三段抜き！　' + b.points + '点 ＋40点'
            : '＋' +
                points +
                '点　' +
                (chain === 1
                  ? '次は中段へ'
                  : chain === 2
                    ? '次は奥で三段抜き！'
                    : '輪が掛かった！'),
        )
      } else {
        chain = 0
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
      chain = 0
      sound('miss', 0.38, 0.9)
      say(stock ? r.feedback : '最後の輪は外れ')
    }
    const onTray =
      r.state === 'neck'
        ? r.aim.target.rear
        : r.z > 0.45 && r.z < 0.73 && abs(r.x - ware.shift) < 0.466
    if (onTray) r.x -= ware.shift
    const layer = onTray ? ware.rear : ware.a
    shade(onTray ? layer : table, r)
    r.contact = true
    paint(layer, r, true)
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
    const steps = shot ? Math.ceil(dt * 150) : 1
    for (let i = 0; i < steps; i++) {
      clock += dt / steps
      slideTo(offset())
      tick(dt / steps)
    }
    if (ended) return
    const aim = goal()
    const hand = !shot && !delay && stock ? held(aim) : null
    ctx.save()
    ctx.drawImage(table.canvas, 0, 0, 800, 800)
    ctx.save()
    ctx.transform(1, 0, shear * ware.shift, 1, slide * ware.shift, 0)
    ctx.drawImage(platform, 0, 0, 800, 400)
    ctx.restore()
    if (shot) shade(ctx, shot)
    ctx.save()
    ctx.transform(1, 0, shear * ware.shift, 1, slide * ware.shift, 0)
    ctx.drawImage(ware.rear.canvas, 0, 0, 800, ware.rear.canvas.height / gain)
    ctx.restore()
    ctx.drawImage(ware.a.canvas, 0, 0, 800, 800)
    if (hand)
      for (const b of bottles) {
        if (b.hits) continue
        const next = chain === 2 ? b.rear : chain === 1 && b.points === 20
        if (next || b.points === 50) above(ctx, b, clock, next)
      }
    if (aim) guide(ctx, hand, aim, practice ? offset : null)
    if (shot || hand) paint(ctx, shot || hand)
    ctx.restore()
  }
  return { draw, down, move, up, cancel }
}
