// All distances are in metres, the clock is in simulation seconds. The same
// deterministic route drives leg cycles, interaction windows and scoring.
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const ease = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const watchTime = 28,
  entryTime = 2.4
// Keep the feedback on the result slip in sync with the awarded points.
export function points(round) {
  return {
    hit: 100,
    focus: round.focus >= 0.9 ? 80 : 0,
    still: round.animal.stop > 0.75 ? 70 : 0,
    quiet: round.alert < 0.5 ? 50 : 0,
  }
}
export function createRound(random = Math.random) {
  const direction = random() < 0.5 ? 1 : -1
  const depth = 23.4 + random() * 2.5
  const windPhase = random() * Math.PI * 2
  const path = [
    [entryTime, -9.4],
    [6.2, -5.3 + random() * 1.4],
    [9],
    [12.6, -1.95 + random() * 1.5],
    [15.1],
    [18.5, 1.75 + random() * 1.5],
    [21],
    [23.9, 4.55 + random() * 1.1],
    [25.65],
    [watchTime, 8.55],
  ]
  let t = 0,
    moving = 0,
    energy = 1,
    exhausted = false,
    focus = 0,
    alert = 0.12,
    outcome = null
  function animal() {
    let start = -9.4,
      last = entryTime
    for (let i = 1; i < path.length; i += 2) {
      const [arrival, target] = path[i],
        until = path[i + 1]?.[0] ?? arrival
      if (t <= until) {
        const u = clamp((t - last) / (arrival - last)),
          side = start + (target - start) * ease(u)
        const speed = ((target - start) * 6 * u * (1 - u)) / (arrival - last)
        const stop =
          ease((t - arrival + 0.23) / 0.56) * ease((until + 0.23 - t) / 0.56)
        return {
          side: side * direction,
          depth: depth + Math.sin(side * 0.51) * 0.6,
          speed,
          stop,
          sniff: i === 3 || i === 7 ? stop : 0,
          walk: side + 9.4,
        }
      }
      last = until
      start = target
    }
  }
  function breeze() {
    const a = windPhase + t * 0.88 + 0.45 * Math.sin(1.48 * t)
    return { side: Math.cos(a), out: Math.sin(a) }
  }
  function end(reason, score = 0) {
    outcome = { reason, success: reason === 'hit', score }
  }
  return {
    direction,
    get outcome() {
      return outcome
    },
    get time() {
      return t
    },
    get wind() {
      return breeze()
    },
    get animal() {
      return animal()
    },
    get energy() {
      return energy
    },
    get exhausted() {
      return exhausted
    },
    get focus() {
      return focus
    },
    get alert() {
      return alert
    },
    get emerged() {
      return t > entryTime + 0.68 && t < watchTime - 0.19
    },
    tick(dt, hold, travel) {
      if (outcome) return
      t = Math.min(watchTime, t + dt)
      const concentrating = hold && !exhausted
      energy = clamp(energy + dt * (concentrating ? -0.28 : 0.206))
      if (!energy) exhausted = true
      if (energy > 0.48 && !hold) exhausted = false
      focus += clamp((concentrating ? 1 : 0) - focus, -dt * 4, dt * 2.6)
      // Smooth quantised touch/mouse and keyboard steps before comparison.
      moving +=
        (Math.min(1.2, travel / Math.max(dt, 0.001)) - moving) *
        (1 - Math.exp(-dt * 8))
      if (this.emerged) {
        const gust = clamp((breeze().out - 0.16) / 0.76)
        const nose = animal().sniff
        const noise =
          Math.max(0, moving - 0.14) * (0.49 + gust * 1.68 + nose * 0.87)
        alert = clamp(
          alert +
            dt *
              ((noise + gust * (0.15 + nose * 0.08)) * (1 - 0.8 * focus) -
                0.072),
        )
      }
      if (alert >= 1) end('escaped')
      else if (t >= watchTime) end('timeout')
    },
    fire(visible, hit) {
      if (outcome || !this.emerged || !visible) return false
      if (!hit) end('miss')
      else {
        const { hit, focus, still, quiet } = points(this)
        end('hit', hit + focus + still + quiet)
      }
      return true
    },
  }
}
