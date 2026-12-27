import { T, ground } from './engine.js'
import { collides, overlaps } from './collision.js'
import { express } from './heads.js'
import { fairSound } from './sound.js'
import './encounters.css'

const { sin, cos, atan2, min, max, hypot, PI } = Math
const clamp = (x) => min(1, max(0, x))
function smooth(a, b, x) {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Establish a camera mark once per shot. The nearest wall, a parked truck
// or a person between the lens and its subject can all spoil a close-up.
function mark(
  subject,
  towards,
  crowd,
  { wide = false, vehicle = false, signal = false } = {},
) {
  const body = crowd.parked(),
    source = subject.clone()
  const ratio = innerWidth / innerHeight
  const acrossCab = vehicle && overlaps(source.x, source.z, body, 0.128)
  const distance = wide
    ? acrossCab
      ? max(2.14, min(5.13, 2.54 / ratio))
      : max(1.89, min(3.56, 1.63 / ratio))
    : signal
      ? max(0.965, min(1.84, 0.794 / ratio))
      : max(0.965, min(1.46, 0.65 / ratio))
  const heading = atan2(towards.x - source.x, towards.z - source.z)
  const span = hypot(source.x - towards.x, source.z - towards.z)
  // Across the cab a more frontal angle keeps the wing mirror clear
  // of the officer's mouth as Haru turns to answer.
  const bias = wide ? (acrossCab ? 1.32 : 1.15) : span > 1.66 ? 0.32 : 0.49
  let best = 0,
    chosen
  for (const offset of [
    bias,
    -bias,
    bias + 0.24,
    -bias - 0.24,
    0.76,
    -0.76,
    1.57,
    -1.57,
    0,
    2,
    -2,
  ]) {
    const yaw = heading + offset,
      vx = sin(yaw),
      vz = cos(yaw)
    let d = 0,
      inside = acrossCab
    for (let r = 0.19; r <= distance + 0.1; r += 0.088) {
      const x = source.x + vx * r,
        z = source.z + vz * r
      // At the passenger window the midpoint is inside the cab. Trace
      // out through the windscreen, but never place the lens in the cab.
      if (overlaps(x, z, body, 0.128)) {
        if (inside) continue
        break
      }
      inside = false
      if (
        collides(x, z, 0.114, true, source.y) ||
        ground(x, z) > source.y - 0.24 ||
        (r > 0.56 && !crowd.free(x, z, 0.116)) ||
        (!wide && hypot(x - towards.x, z - towards.z) < 0.265)
      )
        break
      d = r
    }
    const score = min(distance, d)
    if (score > best || !chosen) {
      chosen = { yaw, source, l: max(0.46, score), sign: offset < 0 ? -1 : 1 }
      best = score
    }
    if (score >= distance) break
  }
  return chosen
}

function look(camera, shot, x, y, dolly = 0) {
  const { yaw, l, source: p } = shot
  const distance = l * (1 - dolly)
  const dx = sin(yaw),
    dz = cos(yaw)
  camera.position.set(p.x + dx * distance, p.y + 0.024, p.z + dz * distance)
  camera.lookAt(
    p.x + dz * x * distance,
    p.y - y * distance,
    p.z - dx * x * distance,
  )
}

function face(actor) {
  return actor.head.localToWorld(new T.Vector3(0, actor.motion ? 61 : 28, -3))
}

export function dialogueShot(npc, hero, crowd) {
  const shot = mark(face(npc), hero.g.position, crowd)
  // Keep the eyeline above the dialogue strip on a phone in landscape.
  return (camera, t) => {
    const small = innerHeight < 510 && innerWidth > innerHeight
    const drift = reduced() ? 0 : smooth(0, 4.7, t) * 0.074
    const offset = small
      ? 0.235 * camera.aspect
      : shot.sign * (camera.aspect > 0.98 ? 0.083 : 0.013)
    look(camera, shot, offset, small ? 0.067 : 0.187, drift)
    hero.g.visible = false
  }
}

const replies = {
  cargo: 'その荷物、いっぺん見せてもらおうか。',
  damage: 'ハルさん、壊したもんは弁償せんばよ。',
  collision: 'ハルさん、そがん飛ばしたら危なかよ。',
  stone: 'こら、ハルさん！ 人に向けて投げたらいかん。',
  rifle: 'ハルさん！ こんなとこで撃ったら危なかよ。',
  bump: 'ハルさん、走るときは前ばよう見てね。',
}
const yen = (amount) => '¥' + amount.toLocaleString('ja-JP')
const duration = 4.82
function gesture(police, reach) {
  police.signal?.(reach)
  police.arms[1].rotation.set(-0.09 + 1.06 * reach, 0, 0.136 + 0.084 * reach)
  police.elbows[1].rotation.x = 0.26 + 1.1 * reach
  police.trunk.rotation.x = -0.045 - 0.04 * reach
}
// The capture sequence uses simulation time. A hidden tab, slow phone or
// skipped shot cannot charge a second time or leave a stale callback behind.
export function caught({
  hero,
  police,
  crowd,
  car,
  driving,
  cause,
  fine,
  money,
  stars,
  delivery,
  skip,
}) {
  const pc = police.g.position
  const focus = driving ? car.position : hero.g.position
  const body = crowd.parked()
  if (driving) {
    // Meet the driver at the cab when the verge is free. On a narrow
    // roadside stay on the accessible side of the truck.
    const side =
      (pc.x - body.x) * body.c - (pc.z - body.z) * body.s >= 0 ? 1 : -1
    for (const [x, z] of [
      [side * 1.42, -0.795],
      [side * 1.405, -1.202],
      [side * 1.25, -0.335],
    ]) {
      const a = body.x + body.c * x + body.s * z,
        b = body.z - body.s * x + body.c * z
      if (crowd.canStand(a, b, 0.32)) {
        pc.set(a, ground(a, b), b)
        break
      }
    }
  }
  const target = driving
    ? new T.Vector3(
        body.x + 0.34 * body.c - 0.84 * body.s,
        focus.y + 1.43,
        body.z - 0.34 * body.s - 0.84 * body.c,
      )
    : focus
  police.g.rotation.y = atan2(pc.x - target.x, pc.z - target.z)
  police.animate(0, 0, 0)
  const facePoint = face(police)
  // Frame the raised hand along with the face on portrait screens. Cache
  // the gesture once so the camera stays still while the arm comes down.
  gesture(police, 1)
  const palm = police.hands[1]
    .localToWorld(new T.Vector3(0, -15, 0))
    .sub(facePoint)
  gesture(police, 0)
  const passenger =
    driving && (pc.x - body.x) * body.c - (pc.z - body.z) * body.s < 0
  const midpoint = facePoint
    .clone()
    .lerp(
      driving ? target : face(hero),
      passenger ? 0.5 : driving ? 0.429 : 0.399,
    )
  midpoint.y -= 0.101
  let one, two, pan, ratio
  function reframe(aspect) {
    ratio = aspect
    one = mark(facePoint, target, crowd, { signal: true })
    two = mark(midpoint, target, crowd, { wide: true, vehicle: driving })
    const c = cos(one.yaw),
      s = sin(one.yaw)
    const across = palm.x * c - palm.z * s,
      near = palm.x * s + palm.z * c
    const offset = (0.38 * across) / max(0.4, one.l * 0.947 - near)
    pan = max(-0.205, min(0.205, offset)) * (1 - smooth(0.67, 1.09, aspect))
  }
  if (!driving) {
    hero.g.visible = true
    hero.motion.reset(false)
    hero.motion.act('talk', pc)
  }
  let elapsed = 0
  const still = reduced()
  const frame = document.createElement('div')
  frame.id = 'stopped'
  frame.setAttribute('role', 'dialog')
  frame.setAttribute('aria-label', '駐在さんに捕まった')
  frame.innerHTML = `
    <div class="stop-bar"><span>伊万里市　大川内山</span><button type="button">スキップ <svg viewBox="0 0 20 20"><path d="m5 4 7 6-7 6zM15 4v12"/></svg></button></div>
    <div class="stop-line" aria-live="polite"><b>駐在さん</b><span>${replies[cause]}</span></div>
    <section class="stop-slip">
      <div class="stop-stars" aria-label="手配度 ${stars}">${'★'.repeat(stars)}<span>${'☆'.repeat(3 - stars)}</span></div>
      <h2>駐在さんに捕まった</h2>
      ${delivery ? '<p>訳ありの荷物　運搬失敗</p>' : ''}
      <div class="stop-total"><span>${cause === 'damage' ? '修理代' : '反則金'} <b>${fine ? '−' : ''}${yen(fine)}</b></span><span>残金 <b>${yen(money)}</b></span></div>
    </section>`
  document.body.classList.add('in-stop')
  document.body.append(frame)
  const button = frame.querySelector('button')
  button.onclick = skip
  button.focus({ preventScroll: true })
  const line = frame.querySelector('.stop-line')
  fairSound('whistle', 0.72)
  function update(dt, time) {
    const before = elapsed
    elapsed += dt
    const crossed = (at) => before < at && elapsed >= at
    if (crossed(0.82)) fairSound('radio', 0.67)
    if (crossed(1.39) && !driving) hero.motion.act('bow', pc)
    if (crossed(2.02)) {
      line.firstElementChild.textContent = 'ハル'
      line.lastElementChild.textContent = delivery
        ? 'あいたた……。もう、こりごりばい。'
        : 'すまんねえ。次は気をつけるけん。'
    }
    if (crossed(2.92)) {
      frame.classList.add('settled')
      fairSound('paper', 0.94)
    }
    const reach = smooth(0, 0.387, elapsed) * (1 - smooth(1.23, 2.24, elapsed))
    police.animate(time, 0, 0)
    gesture(police, reach)
    police.head.rotation.y = 0.018 * sin(elapsed * 3.37)
    police.head.rotation.x =
      -0.113 +
      0.028 * sin(elapsed * 5) -
      0.146 * smooth(1.93, 2.7, elapsed) * (1 - smooth(3.6, 4.5, elapsed))
    express(police.head, time, elapsed > 0.377 && elapsed < 2.03)
    if (!driving) {
      hero.motion.move(dt, 0, 0, 0, () => {})
      hero.motion.update(dt, 0, facePoint, false)
    }
    express(hero.head, time, elapsed > 2.01 && elapsed < 2.98)
    return elapsed >= duration
  }
  return {
    update,
    get look() {
      const side = (pc.x - body.x) * body.c - (pc.z - body.z) * body.s
      return (
        -(side > 0 ? 1 : -1) *
        smooth(0.06, 0.56, elapsed) *
        (1 - smooth(4.12, 4.78, elapsed))
      )
    },
    frame(camera) {
      if (camera.aspect !== ratio) reframe(camera.aspect)
      const wide = (elapsed > 1.76 || still) && two.l > 1.13
      if (!driving) hero.g.visible = wide
      const shot = wide ? two : one
      const dolly = still
        ? 0
        : wide
          ? 0.069 * smooth(1.76, duration, elapsed)
          : 0.087 * smooth(0, 1.76, elapsed)
      look(camera, shot, wide ? 0 : pan, wide ? 0.179 : 0.167, dolly)
    },
    close() {
      frame.remove()
      document.body.classList.remove('in-stop')
      if (!driving) hero.g.visible = true
      police.signal?.(0)
    },
  }
}
