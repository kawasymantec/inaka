import { Vector3, MathUtils } from 'three'
import { takedown } from './battleRules.js'

const { clamp } = MathUtils

// Use the same clock as combat. Frame-rate changes and a paused episode
// cannot leave a scheduled swipe playing after the beast was interrupted.
export function battleAudio(sim, sfx, lens) {
  const { player, enemy } = sim
  const foot = new Vector3()
  const right = new Vector3()
  const last = new Map()
  function play(name, level, source, offset = 0, interval = 0) {
    if (interval) {
      if (sim.time - (last.get(name) ?? -Infinity) < interval) return
      last.set(name, sim.time)
    }
    let pan = 0
    if (source) {
      const camera = lens()
      right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      const x = source.x - camera.position.x,
        z = source.z - camera.position.z
      const range = Math.hypot(x, z)
      pan = (0.8 * (right.x * x + right.z * z)) / Math.max(6, range)
      // Swing offsets follow the fighter's local X axis as the camera circles.
      if (offset)
        pan +=
          offset *
          (right.x * Math.cos(source.yaw) - right.z * Math.sin(source.yaw))
      level *= Math.min(1, 22 / Math.max(1, range))
    }
    sfx(name, level, clamp(pan, -0.8, 0.8))
  }
  function collapse(point, count) {
    if (count)
      play('smash', Math.min(1.34, 1 + 0.11 * (count - 1)), point, 0, 0.24)
  }
  function event(name) {
    const kick = player.action === 'kick'
    switch (name) {
      case 'hit':
      case 'combo':
        play(
          'wound',
          (kick ? 1.04 : 0.89) + (name === 'combo' ? 0.19 : 0),
          enemy,
        )
        break
      case 'guard':
        play('hit', 0.66, enemy)
        break
      case 'hurt':
        play('armor', enemy.action === 'punch' ? 0.98 : 1.15, player)
        break
      case 'crack':
        play('crack', 1.1, enemy)
        break
      case 'stagger':
      case 'link':
        play('bell', 0.87)
        break
      case 'throw':
        play('strain', 1.21, player, 0, 0.24)
        break
      case 'dodge':
        play('strain', 0.78, player, player.side * 0.19, 0.24)
        break
      case 'slam':
        play('land', 1.26, enemy)
        play('rumble', 1.04, enemy)
        break
      case 'quake':
        play('land', 1.15, enemy)
        break
      case 'beam':
        play('laser', 1, enemy)
        break
      case 'warn':
        play('alarm', 0.86)
        break
      case 'charge':
        play('rumble', 1)
        break
      case 'sight':
        play('switch', 0.69)
        break
      case 'locked':
        play('sync', 1.23)
        break
      case 'blast':
        play('gun', 1)
        break
      case 'open':
        play('roar', 1, enemy)
        break
      case 'windup':
        play('snarl', enemy.action === 'slam' ? 1.21 : 1, enemy)
        break
      case 'swing':
        // The punch signals at wind-up. The sweep already signalled at
        // wind-up and reaches this event as the raised claw moves across.
        if (enemy.action === 'punch') play('snarl', 0.9, enemy)
        else play('swipe', 1.03, enemy, enemy.side * 0.2)
        break
    }
  }
  // Observe full simulation ticks, including those between rendered frames.
  // For example, the sidestep can return to idle in a single slow frame.
  const watch = (who) => {
    let previous = 'idle',
      progress = 0
    return () => {
      const { action, progress: u, side } = who
      const from = action !== previous || u < progress ? -1 : progress
      const crossed = (phase) => u >= phase && from < phase
      previous = action
      progress = u
      if (who === player) {
        if (sim.mode === 'throw' && crossed(0.35)) play('swipe', 0.92, player)
        if (sim.mode === 'broken' && crossed(0.86)) play('land', 0.99, player)
        if (sim.mode !== 'fight') return
        if ((action === 'punch' || action === 'kick') && crossed(0.12))
          play(
            'strain',
            action === 'kick' ? 0.84 : 0.64,
            player,
            side * 0.19,
            0.24,
          )
        if ((action === 'kick' || action === 'dodge') && crossed(0.92))
          play(
            'step',
            action === 'dodge' ? 1.04 : 0.74,
            player,
            side * 0.18,
            0.23,
          )
        return
      }
      if (sim.mode === 'rise') {
        const { rise, unroll, brace, roar, end } = takedown
        const at = (t) => crossed((t - rise) / (end - rise))
        if (at(unroll)) play('snarl', 0.89, enemy)
        if (at(brace + 0.34)) play('stomp', 0.79, enemy, -0.21)
        if (at(brace + 0.64)) play('stomp', 0.9, enemy, 0.21)
        if (at(roar)) play('roar', 1.04, enemy)
      }
      if (sim.mode !== 'fight') return
      if (
        (action === 'punch' && crossed(0.305)) ||
        (action === 'slam' && crossed(0.366)) ||
        (action === 'rush' && crossed(0.33))
      )
        play(
          'swipe',
          action === 'slam' ? 1.1 : 0.86,
          enemy,
          action === 'punch' ? side * 0.2 : 0,
        )
      if (action === 'charge' && crossed(0.51)) play('snarl', 0.79, enemy)
      // Contact and recovery of the lead paw in combatMotion's stamp.
      if (action === 'punch' || action === 'sweep') {
        if (crossed(0.417)) play('stomp', 0.65, enemy, side * 0.16, 0.21)
        if (crossed(0.951)) play('stomp', 0.49, enemy, side * 0.16, 0.21)
      }
      if (action === 'rush' && crossed(0.742))
        play('stomp', 1.17, enemy, 0, 0.21)
    }
  }
  const robot = watch(player),
    beast = watch(enemy)
  function stride(who, anchors) {
    if (sim.mode !== 'fight' || who.speed < 0.15 || who.y >= 0.55) return
    const left = anchors.stride % 2 === 1
    const mecha = who === player
    if (mecha && (who.action === 'kick' || who.action === 'dodge')) return
    const sole = mecha
      ? anchors.feet[Number(left)]
      : left
        ? anchors.leftFoot
        : anchors.rightFoot
    sole.getWorldPosition(foot)
    const level = mecha
      ? 0.54 + 0.34 * who.speed
      : who.action === 'rush' && who.speed > 0.7
        ? 1.12
        : 0.44 + 0.55 * who.speed
    play(mecha ? 'step' : 'stomp', level, foot, 0, 0.21)
  }
  return {
    event,
    collapse,
    stride,
    tick() {
      robot()
      beast()
    },
  }
}
