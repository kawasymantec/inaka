// Player and enemy decisions tick together in arena metres. Delays are in
// simulation time, so pausing the episode also freezes attacks and the gate.
const { sin, cos, hypot, PI, atan2 } = Math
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
    step,
    press,
  }
  let last = '',
    cooldown = 1.1,
    iframes = 0,
    chain = 0,
    throwYaw = 0,
    dashYaw = 0,
    hit = false
  let warningHit = false,
    lastOrbit = 1,
    attackNo = 0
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
      act(player, 'shoot', 2.6)
      return true
    }
    if (sim.mode !== 'fight' || sim.hp <= 0) return false
    if (action === 'special' && sim.phase === 3 && sim.ready) {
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
      throwYaw = look(player, enemy)
      if (
        Math.abs(enemy.x + sin(throwYaw) * 16) > 31 ||
        enemy.z + cos(throwYaw) * 16 > 25 ||
        enemy.z + cos(throwYaw) * 16 < -24
      ) {
        throwYaw = atan2(-enemy.x, -enemy.z)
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
      tip(sim.phase === 1 ? '今だ！　投げる' : '今だ！　連携を押す')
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
    const a = enemy.action
    cooldown -= dt
    enemy.speed = 0
    if (a === 'idle') {
      enemy.yaw = look(enemy, player)
      if (r > 6.65 && phase !== 2 && !(phase === 3 && attackNo % 2 === 0)) {
        enemy.speed = 0.88
        move(enemy, enemy.yaw, dt * (phase === 1 ? 3.38 : 4.35))
      } else if (cooldown <= 0) {
        const beam = phase === 2 || (phase === 3 && attackNo % 2 === 0)
        attackNo++
        warningHit = false
        act(enemy, beam ? 'charge' : 'punch', beam ? 1.66 : 1.63)
        enemy.side *= -1
        event(beam ? 'warn' : 'swing')
      }
    } else if (a === 'punch') {
      if (
        enemy.progress >= 0.43 &&
        enemy.progress < 0.67 &&
        r < 8.45 &&
        facing(enemy, player) > 0.65
      )
        hurt(phase === 1 ? 9 : 12)
    } else if (a === 'beam') {
      if (
        facing(enemy, player) > 0 &&
        Math.abs(sin(look(enemy, player) - enemy.yaw) * r) < 2.22
      )
        hurt(phase === 2 ? 15 : 13)
    }
    if (enemy.duration && enemy.progress >= 1) {
      if (a === 'charge') {
        act(enemy, 'beam', phase === 2 ? 3.15 : 1.6)
        event('beam')
      } else if (a === 'stun') {
        sim.ready = false
        sim.stagger = phase === 1 ? 44 : 63
        act(enemy, 'idle')
        cooldown = 0.58
      } else if (a === 'beam') {
        act(enemy, 'idle')
        cooldown = phase === 2 ? 1.38 : 0.88
      } else {
        act(enemy, 'idle')
        if (a === 'punch') cooldown = 0.92
      }
    }
    sim.exposed = phase === 2 && enemy.action === 'beam'
    sim.behind = facing(enemy, player) < -0.12
    sim.warning =
      enemy.action === 'charge'
        ? '口に光が集まる！ 横へ回避'
        : enemy.action === 'beam' && phase !== 2
          ? '光線から離れる！'
          : enemy.action === 'punch' && enemy.progress < 0.45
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
      if (m === 'firing' && t >= 0.5 && !warningHit) {
        event('blast')
        warningHit = true
      }
      if (t >= (m === 'firing' ? 2.8 : m === 'broken' ? 1.15 : 0.72)) {
        mode('done')
        event(m === 'firing' ? 'win' : m)
      }
      return
    }
    if (m === 'throw') {
      if (t < 0.41) enemy.y = sin((t / 0.41) * PI * 0.5) * 1.25
      else {
        const p = Math.min(1, (t - 0.41) / 0.91)
        enemy.y = 1.25 * (1 - p) + sin(p * PI) * 4.3
        if (p < 1) move(enemy, throwYaw, dt * 17)
        if (enemy.y <= 0.38 && sim.phase === 1) {
          enemy.y = 0
          act(enemy, 'fall', 0.48)
          sim.phase = 2
          sim.boss = 66
          sim.stagger = 0
          sim.ready = false
          event('slam')
        }
        if (t >= 1.57) {
          player.yaw = look(player, enemy)
          enemy.yaw = look(enemy, player)
          mode('rise')
          act(enemy, 'roar', 1.7)
          act(player, 'idle')
        }
      }
      return
    }
    if (m === 'rise' || m === 'gate') {
      if (m === 'gate' && t > 1.45) sim.phase = 3
      if (t > (m === 'rise' ? 2.27 : 3.66)) {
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
      const yaw = look(player, enemy)
      player.yaw = yaw
      if (t >= 2.56 && t < 4.65) {
        enemy.y = Math.sin(((t - 2.56) / 2.09) * PI) * 1.22
        move(enemy, yaw, dt * 3.2)
      } else enemy.y = 0
      if (t >= 6.9 && player.action !== 'charge') {
        act(player, 'charge', 3.85)
        event('charge')
      }
      if (t >= 12.72) {
        mode('fire')
        warningHit = false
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
