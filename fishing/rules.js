import { species } from './record.js'

export const clamp = (n) => Math.min(1, Math.max(0, n))
export const castTime = 0.82
export const low = 0.3
export const high = 0.72
// Choose a fish when casting. Swifter water favours dace and pale chub.
// Small creeks have more little dark chub under their banks.
function shoal(spot, random) {
  const roll = random()
  const fish =
    roll < (spot.narrow ? 0.64 : 0.36)
      ? species[0]
      : roll < (spot.narrow ? 0.94 : 0.73)
        ? species[1]
        : species[2]
  const growth = (random() + random()) / 2
  const length = Math.round(fish.min + (fish.max - fish.min) * growth)
  return {
    fish,
    length,
    power: clamp((length - 80) / 246 + spot.speed * 0.13),
    delay: 2.08 + random() * 3.2,
    seed: random() * Math.PI * 2,
  }
}

export function fishingRound(spot, random = Math.random) {
  const r = {
    phase: 'ready',
    age: 0,
    tension: 0,
    progress: 0,
    pull: 0,
    nibble: 0,
    reason: '',
    paid: null,
  }
  function phase(value, reason = '') {
    r.age = 0
    r.nibble = 0
    r.phase = value
    r.reason = reason
  }
  function strike() {
    if (['ready', 'lost', 'landed'].includes(r.phase)) {
      Object.assign(r, shoal(spot, random))
      r.paid = null
      r.tension = r.pull = r.progress = 0
      phase('cast')
    } else if (r.phase === 'wait') {
      phase('lost', 'early')
    } else if (r.phase === 'bite') {
      // Quick hook sets buy a little line before the first run.
      r.progress = 0.04 + 0.08 * (1 - r.age / r.window)
      r.tension = 0.43
      phase('fight')
    }
  }
  function step(dt, held) {
    r.age += dt
    if (r.phase === 'cast' && r.age >= castTime) phase('wait')
    if (r.phase === 'wait') {
      // Two shallow taps on the float. The full dunk is the hook window.
      const tap = (t) => Math.max(0, 1 - Math.abs(r.age - t) / 0.16)
      r.nibble = tap(0.56) + tap(r.delay * 0.65)
      if (r.age >= r.delay) {
        r.window = 1.57 - 0.41 * r.power
        phase('bite')
      }
    } else if (r.phase === 'bite') {
      if (r.age >= r.window) phase('lost', 'late')
    } else if (r.phase === 'fight') {
      // The fish surges, then tires. Ease off the reel during a run. A
      // player who simply holds down or never reels will always lose.
      const wave = Math.sin(
        r.seed + r.age * 2.12 + 0.71 * Math.sin(r.age * 3.1),
      )
      r.pull = (0.5 + wave * 0.5) ** 2 * (1 - 0.51 * r.progress)
      const drag = (0.29 + 0.24 * r.power) * r.pull
      r.tension = clamp(r.tension + dt * (drag + (held ? 0.38 : -0.49)))
      const sweet = r.tension >= low && r.tension <= high
      const gain = held ? (sweet ? 0.4 : 0.096) : -0.052 * r.pull
      r.progress = clamp(r.progress + (dt * gain) / (1 + 0.72 * r.power))
      if (r.tension >= 1) phase('lost', 'snap')
      else if (r.tension <= 0) phase('lost', 'slack')
      else if (r.progress >= 1) phase('landed')
    }
  }
  return { state: r, strike, step }
}
