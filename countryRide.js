// A resident on a shopping trip uses the left side of the same two OSM
// ways as the player. Build smooth lane offsets and a pair of low-speed
// turns inside the paved width. Distances along the loop are in metres.
import { T, ground } from './engine.js'
import { osm } from './terrain.js'
import { overlaps, intersects, collides, roadMargin } from './collision.js'
import { bicycle } from './cyclist.js'
import { tone, contact } from './sound.js'
const { sin, cos, atan2, abs, max, min, hypot, PI } = Math
const clamp = T.MathUtils.clamp
function lanes() {
  const way = (id) => osm.roads.find((r) => r[0] === id)[1]
  const path = [...way(425640691).slice(1), ...way(420909935).slice(0, 12)]
  const road = new T.CatmullRomCurve3(
    path.map(([x, z]) => new T.Vector3(x, 0, z)),
  )
  road.arcLengthDivisions = 820
  const left = [],
    right = [],
    radius = 2.42
  const sections = Math.ceil(road.getLength() / 2.1)
  const forward = new T.Vector3()
  for (let i = 0; i <= sections; i++) {
    const t = i / sections
    const p = road.getPointAt(t)
    road.getTangentAt(t, forward)
    const offset = new T.Vector3(forward.z, 0, -forward.x)
    left.push(p.clone().addScaledVector(offset, radius))
    right.push(p.clone().addScaledVector(offset, -radius))
    if (i === 0 || i === sections) {
      // Left to right around the far end, right to left at the near end.
      const dir = i ? 1 : -1
      const curve = i ? left : right
      for (let j = 1; j < 14; j++) {
        const angle = (j / 14) * PI
        const q = p
          .clone()
          .addScaledVector(offset, cos(angle) * radius * dir)
          .addScaledVector(forward, sin(angle) * radius * dir)
        if (i) curve.push(q)
        else curve.unshift(q)
      }
    }
  }
  const loop = new T.CatmullRomCurve3([...left, ...right.reverse()], true)
  loop.arcLengthDivisions = 2200
  // Arc-length sampling once at startup also makes probes and braking
  // independent of frame rate.
  const length = loop.getLength(),
    n = Math.ceil(length / 0.282)
  const points = loop.getSpacedPoints(n)
  const probe = (s, out) => {
    const k = ((((s % length) + length) % length) * n) / length
    const i = Math.min(n - 1, Math.floor(k))
    return out.lerpVectors(points[i], points[i + 1], k - i)
  }
  return { points, probe, length }
}
export function countryRide(crowd, alertCop) {
  const { points, probe, length } = lanes()
  const { g, ride, head } = bicycle(),
    p = g.position
  const state = { p, actor: { g }, elapsed: 10 }
  const obstacle = { x: 0, z: 0, c: 1, s: 0, w: 0.309, d: 0.869 }
  const back = new T.Vector3(),
    nose = new T.Vector3(),
    future = new T.Vector3()
  const trail = new T.Vector3(),
    dir = new T.Vector3()
  const clear = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > r * r
  let s = length - 109,
    speed = 3.72,
    wait = 0,
    ring = 0,
    lean = 0,
    wobble = 0,
    contactDelay = 0
  function align(dt, travel, braking) {
    probe(s, p)
    probe(s - 0.54, back)
    probe(s + 0.54, nose)
    dir.subVectors(nose, back).normalize()
    const yaw = atan2(-dir.x, -dir.z)
    const y1 = ground(back.x, back.z),
      y2 = ground(nose.x, nose.z)
    p.y = (y1 + y2) * 0.5
    obstacle.x = p.x
    obstacle.z = p.z
    obstacle.c = -dir.z
    obstacle.s = -dir.x
    if (!g.visible) return
    const a = probe(s + 1.31, trail)
    const bend = atan2(
      (a.z - p.z) * dir.x - (a.x - p.x) * dir.z,
      (a.x - p.x) * dir.x + (a.z - p.z) * dir.z,
    )
    const steer = clamp(-bend * 1.56, -0.5, 0.5)
    const target = clamp((steer * speed * speed) / 11, -0.25, 0.25)
    lean += (target - lean) * (1 - Math.exp(-6.7 * dt))
    g.rotation.set(atan2(y2 - y1, 1.08), yaw, lean + wobble, 'YXZ')
    ride(dt, travel, speed, braking, steer)
  }
  align(0, 0, false)
  const blocks = (x, z, r) =>
    abs(x - p.x) < r + 1 && abs(z - p.z) < r + 1 && overlaps(x, z, obstacle, r)
  function reply(message) {
    if (state.elapsed < 1.26) return
    state.elapsed = 0
    crowd.reply(state, message)
  }
  function bell() {
    if (ring > 0) return
    ring = 4
    tone(1480, 1.28, 0.057)
    tone(2184, 0.768, 0.034)
    tone(1487, 0.82, 0.049)
  }
  function brake(reason) {
    if (contactDelay > 0) return
    contactDelay = 0.95
    wobble = 0.109
    wait = max(wait, 1.2)
    contact(reason)
    reply(
      reason === 'stone' || reason === 'rifle'
        ? '何しよっと、危なかよ！'
        : reason === 'car'
          ? '止まって！　ぶつかるよ！'
          : 'おっと、気をつけてね。',
    )
  }
  function walk(x, z, r) {
    if (!blocks(x, z, r)) return false
    brake('bump')
    return true
  }
  function hitCar(body, v) {
    if (clear(p, body, 3.2) || !intersects(obstacle, body)) return false
    if (abs(v) > 0.34 && contactDelay <= 0) {
      brake('car')
      if (abs(v) > 2.5) alertCop(abs(v) > 7 ? 2 : 1)
    }
    return true
  }
  function stone(q, kind = 'stone') {
    if (!blocks(q.x, q.z, 0.1) || q.y < p.y || q.y > p.y + 1.85) return false
    brake(kind)
    return true
  }
  function horn() {
    if (clear(p, crowd.parked(), 10)) return
    wait = max(wait, 1.65)
    reply('はい、ここで止まっとくね。')
  }
  function update(dt, focus, driving, rain) {
    state.elapsed += dt
    contactDelay = max(0, contactDelay - dt)
    wait = max(0, wait - dt)
    ring = max(0, ring - dt)
    wobble *= Math.exp(-dt * 4)
    const body = crowd.parked()
    g.visible = !clear(p, focus, 82)
    const gap = Math.min(s, length - s, abs(length * 0.5 - s))
    const cruise = (3.887 + 0.287 * sin(s * 0.056)) * (1 - rain * 0.27)
    let desired =
      1.56 + (cruise - 1.56) * T.MathUtils.smoothstep(gap, 4.8, 11.2)
    if (wait > 0) desired = 0
    let available = Infinity
    // Brake before the parked truck, a person or the player. Check the
    // curve ahead rather than projecting a straight line across a bend.
    if (g.visible || !clear(p, body, 12)) {
      for (let d = 0.68; d < 7.6; d += 0.46) {
        probe(s + d, future)
        if (
          overlaps(future.x, future.z, body, 0.55) ||
          (!driving && !clear(future, focus, 0.94)) ||
          crowd.cast.some((a) => !clear(future, a.p, 0.67 + a.r))
        ) {
          available = d
          break
        }
      }
    }
    if (available < Infinity) {
      desired = min(desired, max(0, available - 1.67) * 1.41)
      if (available < 5.4 && speed > 1.68 && !clear(p, focus, 6.8)) {
        bell()
        reply('すみませーん、通ります。')
      }
    }
    const slowing = speed > desired + 0.14
    speed += clamp(desired - speed, -5.7 * dt, 1.41 * dt)
    if (available < 1.79) speed = 0
    const travel = speed * dt
    s = (s + travel) % length
    align(dt, travel, slowing || available < 3.65 || wait > 0)
  }
  return {
    g,
    p,
    head,
    greet(hold = 1.65) {
      wait = Math.max(wait, hold)
      speed = 0
      align(0.38, 0, true)
    },
    blocks,
    walk,
    stone,
    hitCar,
    horn,
    update,
    get speed() {
      return speed
    },
    get progress() {
      return s
    },
    get length() {
      return length
    },
    audit() {
      const errors = []
      let verge = Infinity
      for (const q of points) {
        verge = min(verge, roadMargin(q.x, q.z))
        if (collides(q.x, q.z, 0.346)) errors.push([q.x, q.z])
      }
      return { verge, length, errors }
    },
  }
}
