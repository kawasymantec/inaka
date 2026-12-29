// Player and enemy decisions tick together in arena metres. Delays are in
// simulation time, so pausing the episode also freezes attacks and the gate.
import { pushback, support, smooth, sites } from './support.js'
const { sin, cos, hypot, PI, atan2, abs } = Math
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const fighter = (z, yaw) => ({
  x: 0,
  y: 0,
  z,
  yaw,
  action: 'idle',
  progress: 0,
  duration: 0,
  speed: 0,
  side: -1,
})
function act(who, action, duration = 0) {
  who.action = action
  who.progress = 0
  who.duration = duration
}
function shift(who, x, z) {
  who.x = clamp(who.x + x, -42, 42)
  who.z = clamp(who.z + z, -34, 36)
}
const look = (a, b) => atan2(b.x - a.x, b.z - a.z)
const dist = (a, b) => hypot(b.x - a.x, b.z - a.z)
const facing = (a, b) => cos(look(a, b) - a.yaw)
const move = (a, yaw, length) => shift(a, sin(yaw) * length, cos(yaw) * length)
export const gateSeconds = 48
// Seconds from the start of the throw, shared by the rig, camera and audio.
export const takedown = {
  release: 0.41,
  impact: 1.32,
  rise: 1.57,
  unroll: 2.23,
  brace: 3.12,
  roar: 4.95,
  end: 6.23,
}
export const shockCenter = 4.6
export const shockRadius = (u) => 1.41 + 52 * (u - 0.5)
export const cannon = { pilot: 2.42, silence: 3.38, blast: 3.65, end: 6.6 }
const durations = {
  punch: 1.63,
  charge: 1.66,
  sweep: 1.98,
  slam: 2.36,
  rush: 2.08,
}
const patterns = [
  ['punch', 'sweep', 'slam', 'rush', 'punch', 'slam'],
  ['charge', 'sweep', 'charge', 'rush', 'charge', 'slam'],
  ['slam', 'rush', 'sweep', 'charge', 'punch', 'rush'],
]
// All cues and the hand-off back to the player use the paused game clock.
export const theft = {
  impact: 1.477,
  below: 1.65,
  grip: 3.12,
  lift: 4.16,
  surface: 5.69,
  release: 7.21,
  end: 9.41,
}
export const attackKeys = {
  KeyJ: 'punch',
  KeyK: 'kick',
  KeyE: 'special',
  Space: 'dodge',
}
export function createCombat(event = () => {}) {
  const player = fighter(12, PI),
    enemy = fighter(-5, 0)
  const sim = {
    player,
    enemy,
    phase: 1,
    mode: 'fight',
    time: 0,
    elapsed: 0,
    hp: 100,
    boss: 100,
    stagger: 0,
    crystals: 3,
    gate: gateSeconds,
    exposed: false,
    behind: false,
    ready: false,
    warning: '',
    tip: '',
    tipTime: 0,
    dodge: 0,
    aimX: 0.23,
    aimY: -0.14,
    lock: 0,
    aim(dx, dy) {
      if (sim.mode !== 'aim') return
      sim.aimX = clamp(sim.aimX + dx, -0.43, 0.43)
      sim.aimY = clamp(sim.aimY + dy, -0.43, 0.43)
      if (hypot(sim.aimX, sim.aimY) > support.tolerance) sim.lock = 0
    },
    skipSupport() {
      if (sim.mode !== 'allies') return false
      // Resolve the same final positions as uninterrupted support, without
      // replaying the intervening cues or locking the player's sight.
      act(player, 'charge')
      player.progress = 1
      step(support.end - sim.elapsed + 1e-6)
      return true
    },
    step,
    press,
  }
  let lineUp
  let last = '',
    cooldown = 1.1,
    iframes = 0,
    chain = 0,
    flight,
    dashYaw = 0,
    hit = false
  let warningHit = false,
    lastOrbit = 1,
    attackNo = 0,
    rushLength = 0,
    impact = false
  const tip = (s, time = 1.15) => {
    sim.tip = s
    sim.tipTime = time
  }
  const mode = (m) => {
    sim.mode = m
    sim.elapsed = 0
    sim.tipTime = 0
    sim.warning = ''
  }
  function press(action, axis = 0) {
    if (sim.mode === 'fire' && action === 'special') {
      mode('firing')
      act(player, 'shoot', cannon.end)
      return true
    }
    if (sim.mode !== 'fight' || sim.hp <= 0) return false
    if (action === 'special' && sim.phase === 3 && sim.ready) {
      lineUp = { px: player.x, pz: player.z, ex: enemy.x, ez: enemy.z }
      sim.ready = false
      mode('allies')
      act(enemy, 'stun')
      act(player, 'idle')
      event('link')
      return true
    }
    if (player.action !== 'idle' && !(sim.ready && action === 'special'))
      return false
    const range = dist(player, enemy)
    if (action === 'dodge') {
      if (sim.dodge > 0) return false
      if (Math.abs(axis) > 0.1) lastOrbit = -Math.sign(axis)
      act(player, 'dodge', 0.39)
      dashYaw = look(player, enemy) + (lastOrbit * PI) / 2
      player.side = lastOrbit
      iframes = 0.49
      sim.dodge = 0.68
      event('dodge')
      return true
    }
    if (action === 'special') {
      if (!sim.ready || sim.phase !== 1) {
        tip(
          sim.phase === 1
            ? '拳と蹴りでひるませる'
            : sim.phase === 2
              ? '結晶は拳か蹴りで砕く'
              : '攻撃を重ねて体勢を崩す',
        )
        return false
      }
      if (range > 9) {
        tip('投げるには、もう少し近くへ')
        return false
      }
      act(player, 'throw', 1.12)
      // Keep the back of the downed beast reachable even after a throw at the boundary.
      let throwYaw = look(player, enemy)
      if (
        Math.abs(enemy.x + sin(throwYaw) * 16) > 31 ||
        enemy.z + cos(throwYaw) * 16 > 25 ||
        enemy.z + cos(throwYaw) * 16 < -24
      ) {
        throwYaw = atan2(-enemy.x, -enemy.z)
      }
      const distance = 17 * (takedown.impact - takedown.release)
      const dx = sin(throwYaw) * distance,
        dz = cos(throwYaw) * distance
      const x = enemy.x + dx,
        z = enemy.z + dz
      const yaw = atan2(player.x - x, player.z - z)
      const turn = yaw - enemy.yaw
      sim.landing = { x, z, yaw }
      flight = {
        x: enemy.x,
        z: enemy.z,
        yaw: enemy.yaw,
        dx,
        dz,
        turn: atan2(sin(turn), cos(turn)),
      }
      mode('throw')
      event('throw')
      return true
    }
    if (action !== 'punch' && action !== 'kick') return false
    act(player, action, action === 'punch' ? 0.45 : 0.62)
    player.side *= -1
    player.yaw = look(player, enemy)
    hit = false
    return true
  }
  function stagger() {
    act(enemy, 'stun', sim.phase === 1 ? 5.2 : 4.8)
    sim.ready = true
    sim.warning = ''
    sim.tipTime = 0
    event('stagger')
  }
  function attack() {
    const k = player.action
    if (dist(player, enemy) > (k === 'kick' ? 8.65 : 7.8)) {
      tip('もう一歩近くへ', 0.77)
      return
    }
    if (sim.phase === 2) {
      if (!sim.exposed) {
        tip('光線を吐くときが隙！', 0.86)
        event('guard')
        return
      }
      if (!sim.behind) {
        tip('横に回避して、光る背中へ', 1)
        event('guard')
        return
      }
      sim.crystals--
      sim.boss = 33 + sim.crystals * 11
      event('crack')
      tip('結晶を破壊　残り ' + sim.crystals, 0.8)
      if (sim.crystals <= 0) {
        mode('gate')
        act(enemy, 'roar', 2.35)
        act(player, 'idle')
        event('gate')
      }
      return
    }
    if (sim.ready) {
      tip(sim.phase === 1 ? '今だ！　投げる' : '今だ！　支援要請を押す')
      return
    }
    const combo = chain > 0 && last !== k
    const add = (k === 'kick' ? 38 : 29) + (combo ? 33 : 0)
    last = k
    chain = 2.35
    sim.stagger = Math.min(
      100,
      sim.stagger + add * (sim.phase === 3 ? 0.48 : 1),
    )
    if (sim.phase === 1)
      sim.boss = Math.max(80, sim.boss - (k === 'kick' ? 8 : 6))
    else sim.boss = Math.max(4, sim.boss - (k === 'kick' ? 6 : 5))
    event(combo ? 'combo' : 'hit')
    if (sim.stagger >= 100) stagger()
    else if (enemy.action === 'idle') act(enemy, 'hit', 0.28)
  }
  function hurt(amt) {
    if (iframes > 0 || warningHit) return
    warningHit = true
    sim.hp = Math.max(0, sim.hp - amt)
    event('hurt')
    iframes = 0.95
    act(player, 'hit', 0.42)
    if (sim.hp === 0) {
      mode('broken')
      act(player, 'fall', 1.07)
    }
  }
  function enemyStep(dt) {
    const { phase } = sim
    const r = dist(enemy, player)
    const a = enemy.action,
      u = enemy.progress
    const angle = look(enemy, player)
    cooldown -= dt
    enemy.speed = enemy.strafe = 0
    if (a === 'idle') {
      const pattern = patterns[phase - 1]
      let next = pattern[attackNo % pattern.length]
      if (r > 10 && attackNo > 0 && next !== 'charge') next = 'rush'
      const range =
        next === 'charge'
          ? Infinity
          : next === 'rush'
            ? 21
            : next === 'slam'
              ? 8.6
              : 6.65
      // Leave the initial opening intact. After a miss, turn and circle
      // instead of snapping the jaw back through a successful dodge.
      const delta = Math.atan2(sin(angle - enemy.yaw), cos(angle - enemy.yaw))
      enemy.yaw += clamp(delta, -dt * 3.2, dt * 3.2)
      if (r > range) {
        enemy.speed = 0.89
        move(enemy, enemy.yaw, dt * (phase === 1 ? 3.38 : 4.35))
      } else if (cooldown <= 0 && abs(delta) < 0.27) {
        attackNo++
        warningHit = impact = false
        rushLength = clamp(r - 2.5, 4.6, 17)
        act(enemy, next, durations[next])
        enemy.side *= -1
        event(
          next === 'charge' ? 'warn' : next === 'punch' ? 'swing' : 'windup',
        )
      } else if (attackNo > 0 && abs(delta) < 1.1 && cooldown > 0.15) {
        const side = attackNo % 3 === 0 ? -1 : 1
        enemy.strafe = side
        enemy.speed = 0.48
        move(enemy, angle + side * PI * 0.5, dt * 2.16)
      }
    } else if (a === 'rush') {
      // Lock the bearing before crouching. A last-second dodge should
      // leave the beast charging straight past the pilot.
      const prev = Math.max(0, u - dt / enemy.duration)
      const travel = (f) =>
        -1.1 * clamp((f - 0.23) / 0.11, 0, 1) +
        rushLength * clamp((f - 0.35) / 0.33, 0, 1)
      const shift = travel(u) - travel(prev)
      if (shift) {
        move(enemy, enemy.yaw, shift)
        enemy.speed = shift > 0 ? 1 : 0.32
      }
      if (
        u >= 0.4 &&
        u < 0.7 &&
        dist(enemy, player) < 6.67 &&
        facing(enemy, player) > 0.53
      )
        hurt(14)
    } else if (a === 'slam') {
      if (u >= 0.5 && !impact) {
        impact = true
        event('quake')
      }
      // A spreading shockwave, centred a few metres beyond the shoulders.
      const dx = player.x - enemy.x - sin(enemy.yaw) * shockCenter
      const dz = player.z - enemy.z - cos(enemy.yaw) * shockCenter
      if (u >= 0.5 && u < 0.62 && hypot(dx, dz) < shockRadius(u)) hurt(16)
    } else if (a === 'sweep') {
      if (u > 0.36 && !impact) {
        impact = true
        event('swing')
      }
      if (u >= 0.45 && u < 0.66 && r < 8.05 && facing(enemy, player) > -0.19)
        hurt(11)
    } else if (a === 'punch') {
      if (u >= 0.43 && u < 0.67 && r < 8.45 && facing(enemy, player) > 0.65)
        hurt(phase === 1 ? 9 : 12)
    } else if (a === 'beam') {
      if (facing(enemy, player) > 0 && abs(sin(angle - enemy.yaw) * r) < 2.22)
        hurt(phase === 2 ? 15 : 13)
    }
    if (enemy.duration && u >= 1) {
      if (a === 'charge') {
        act(enemy, 'beam', phase === 2 ? 3.15 : 1.6)
        event('beam')
      } else {
        if (a === 'stun') {
          sim.ready = false
          sim.stagger = phase === 1 ? 44 : 63
          cooldown = 0.58
        } else if (a !== 'hit') {
          cooldown =
            a === 'beam' && phase === 2
              ? 1.38
              : a === 'rush'
                ? 1.22
                : a === 'slam'
                  ? 1.34
                  : 0.92
        }
        act(enemy, 'idle')
      }
    }
    sim.exposed = phase === 2 && enemy.action === 'beam'
    sim.behind = facing(enemy, player) < -0.12
    sim.warning =
      enemy.action === 'charge'
        ? '口に光が集まる！ 横へ回避'
        : enemy.action === 'beam' && phase !== 2
          ? '光線から離れる！'
          : enemy.action === 'rush' && u < 0.41
            ? '突進が来る！　横へ回避'
            : enemy.action === 'sweep' && u < 0.45
              ? '薙ぎ払い！　後ろへ下がる'
              : enemy.action === 'slam' && u < 0.5
                ? '両腕を振り下ろす！　着地に合わせて回避'
                : enemy.action === 'punch' && u < 0.45
                  ? '打撃に注意　回避！'
                  : ''
  }
  function step(dt, input = {}) {
    if (sim.mode === 'done' || dt <= 0) return
    sim.elapsed += dt
    sim.time += dt
    iframes -= dt
    chain -= dt
    sim.tipTime -= dt
    sim.dodge = Math.max(0, sim.dodge - dt)
    const { elapsed: t, mode: m } = sim
    for (const who of [player, enemy]) {
      who.speed = 0
      if (who.duration > 0)
        who.progress = Math.min(1, who.progress + dt / who.duration)
    }
    if (m === 'broken' || m === 'timeout' || m === 'firing') {
      if (m === 'firing' && t >= cannon.blast && !warningHit) {
        event('blast')
        warningHit = true
      }
      if (t >= (m === 'firing' ? cannon.end : m === 'broken' ? 1.15 : 0.72)) {
        mode('done')
        event(m === 'firing' ? 'win' : m)
      }
      return
    }
    if (m === 'throw') {
      const { release, impact, rise, end } = takedown
      if (t < release) enemy.y = sin((t / release) * PI * 0.5) * 1.25
      else {
        // Land in exactly the same place at any refresh rate. When the throw
        // turns away from an arena edge, finish the turn before touching down.
        const u = Math.min(1, (t - release) / (impact - release))
        enemy.x = flight.x + flight.dx * u
        enemy.z = flight.z + flight.dz * u
        enemy.yaw = flight.yaw + flight.turn * smooth(u, 0, 0.91)
        enemy.y = (1 - u) * (1.25 + 16.5 * u)
        if (t >= impact && sim.phase === 1) {
          enemy.y = 0
          act(enemy, 'fall', rise - impact)
          sim.phase = 2
          sim.boss = 66
          sim.stagger = 0
          sim.ready = false
          event('slam')
        }
        if (t >= rise) {
          player.yaw = look(player, enemy)
          mode('rise')
          sim.elapsed = t - rise
          act(enemy, 'roar', end - rise)
          enemy.progress = sim.elapsed / enemy.duration
          act(player, 'idle')
        }
      }
      return
    }
    if (m === 'rise' || m === 'gate') {
      if (m === 'gate' && t >= theft.release) sim.phase = 3
      if (t >= (m === 'rise' ? takedown.end - takedown.rise : theft.end)) {
        act(enemy, 'idle')
        mode('fight')
        cooldown = m === 'rise' ? 0.96 : 1.04
        attackNo = 0
        chain = 0
        warningHit = false
        sim.exposed = false
      }
      return
    }
    if (m === 'allies') {
      // The retreat to the firing line happens during the crew and
      // battery inserts. Each subsequent hit knocks the beast off balance.
      const path = smooth(t, 2.1, 12.3)
      const motion = pushback(t)
      player.x = lineUp.px * (1 - path)
      player.z = lineUp.pz * (1 - path) + 12 * path
      enemy.x = lineUp.ex * (1 - path) + motion.x * path
      enemy.z = lineUp.ez * (1 - path) + motion.z * path
      enemy.speed = motion.shock * 0.93
      enemy.recoil = motion.shock
      enemy.roll = motion.roll
      const retaliate = smooth(t, 23.72, 25.65) * (1 - smooth(t, 28.3, 31.76))
      enemy.yaw =
        look(enemy, player) * (1 - retaliate) +
        look(enemy, sites[0]) * retaliate
      const turn = look(player, enemy)
      player.yaw =
        turn + ((turn < 0 ? -PI : PI) - turn) * smooth(t, 14.1, 16.55)
      if (t >= 12) enemy.action = 'idle'
      if (t >= support.charge && player.action !== 'charge') {
        act(player, 'charge', support.full - support.charge)
        event('charge')
      }
      if (t >= support.end) {
        mode('aim')
        warningHit = false
        event('sight')
      }
      return
    }
    if (m === 'aim') {
      if (hypot(sim.aimX, sim.aimY) <= support.tolerance) {
        sim.lock = Math.min(1, sim.lock + dt / support.dwell)
        if (sim.lock === 1) {
          sim.aimX = sim.aimY = 0
          mode('fire')
          event('locked')
        }
      }
      return
    }
    if (m === 'fire') return
    if (sim.phase === 3) {
      sim.gate = Math.max(0, sim.gate - dt)
      if (sim.gate === 0) {
        mode('timeout')
        event('open')
        return
      }
    }
    const x = input.x || 0,
      z = input.z || 0
    const len = hypot(x, z)
    if (Math.abs(x) > 0.1) lastOrbit = -Math.sign(x)
    const yaw = look(player, enemy)
    if (player.action === 'dodge') {
      // A sidestep follows the opponent's shoulder at close range and
      // becomes a straight dash when further away.
      const a =
        dist(player, enemy) < 10 ? yaw + (player.side * PI) / 2 : dashYaw
      move(player, a, dt * 28.6)
    } else if (player.action === 'hit') move(player, yaw, -dt * 4.42)
    else {
      const action = player.action
      if (len > 0.03) {
        player.speed = Math.min(1, len)
        move(
          player,
          yaw - atan2(x, z),
          dt * player.speed * (action === 'idle' ? 9.88 : 4.92),
        )
      }
      if (action === 'punch' || action === 'kick') {
        if (player.progress < 0.37 && dist(player, enemy) > 5.45)
          move(player, yaw, dt * 9.78)
        if (!hit && player.progress > 0.42) {
          hit = true
          attack()
        }
      }
    }
    const r = dist(player, enemy)
    if (r < 5.36) {
      move(player, yaw, r - 5.36)
      if (dist(player, enemy) < 4.7) move(enemy, yaw, 4.7 - dist(player, enemy))
    }
    player.yaw = look(player, enemy)
    if (player.duration && player.progress >= 1) act(player, 'idle')
    if (sim.mode === 'fight') enemyStep(dt)
  }
  return sim
}
