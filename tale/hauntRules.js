// This route and its story were invented for the festival. All coordinates
// describe places to stand. The visible clues sit off the route itself.
export const hauntSites = [
  {
    kind: 'echo-voice',
    name: '夜の東屋',
    note: '藩窯公園の東屋で耳を澄ます',
    x: 14.19,
    z: 252.94,
    yaw: 0.72,
    pitch: 0.12,
  },
  {
    kind: 'echo-steps',
    name: '石畳の足跡',
    note: '濡れた足跡をたどって立ち止まる',
    x: 9.84,
    z: 250.23,
    yaw: 0.71,
    pitch: 0.39,
  },
  {
    kind: 'echo-shade',
    name: '道標の三つの火',
    note: '火に向かって影が伸びる提灯を探す',
    x: 8.17,
    z: 241.89,
    yaw: -0.021,
    pitch: 0.34,
  },
  {
    kind: 'echo-chime',
    name: '窯のそばの風鈴',
    note: '青い風鈴が二度鳴るまでじっと待つ',
    x: 5.95,
    z: 237.05,
    yaw: 0.62,
    pitch: 0.15,
  },
]
export const lampPositions = [
  { x: 6.83, z: 238.85, mark: '波' },
  { x: 8.21, z: 238.19, mark: '月' },
  { x: 9.39, z: 238.84, mark: '葉' },
]
export const blueBell = { x: 5.31, z: 235.77 }
export const lane = { x: 7.31, z: 244.99 }
export const stranger = { x: 5.42, z: 244.88 }
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const heading = (p, q) => Math.atan2(p.x - q.x, p.z - q.z)
export const turn = (p, q, yaw) =>
  Math.atan2(Math.sin(heading(p, q) - yaw), Math.cos(heading(p, q) - yaw))

// The second set continues from the paving under the shelter, around the
// bend towards the three lights. Odd and even prints are left and right.
function prints() {
  const points = [
    [14, 252.77],
    [12.63, 253.31],
    [11.53, 252.53],
    [9.82, 250.22],
    [7.93, 248.01],
    [5.41, 244.97],
    [5.88, 242.87],
    [7.83, 241.02],
  ]
  const steps = []
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const n = Math.round(Math.hypot(X - x, Z - z) / 0.53)
    const yaw = Math.atan2(x - X, z - Z)
    for (let j = 0; j < n; j++) {
      const side = steps.length % 2 ? 1 : -1
      steps.push({
        x: x + ((X - x) * j) / n + Math.cos(yaw) * side * 0.092,
        z: z + ((Z - z) * j) / n - Math.sin(yaw) * side * 0.092,
        yaw: yaw - side * 0.08,
        side,
      })
    }
  }
  return steps
}
export const steps = prints()
export const wrongWay = 2
export function nearestLamp(p) {
  let pick = -1,
    best = 1.31
  for (const [i, l] of lampPositions.entries()) {
    const d = distance(p, l)
    if (d < best) {
      pick = i
      best = d
    }
  }
  return pick
}

// No wall-clock timers. Freezing the shared game pauses every beat, and
// re-entering a saved stage needs no remembered screen orientation.
export function createHauntRules(advance) {
  let previous = -1,
    last,
    x,
    z,
    still = 0,
    t = 0,
    phase = 0,
    timer = 0
  let seen = -1,
    choice = -1,
    action = '',
    message = '',
    extra = '',
    until = 0,
    after = 0,
    trail = -1
  let nextStep = 0,
    tread = 0
  const cues = []
  function say(line, sec) {
    extra = line
    until = t + sec
  }
  function cue(name, point) {
    cues.push({ name, point })
  }
  function finish(stage) {
    previous = -2
    action = ''
    advance(stage)
  }
  function focus(p, q, yaw, tolerance = 0.467) {
    const a = turn(p, q, yaw)
    if (Math.abs(a) < tolerance) return ''
    return a > 0 ? '←　左を向く' : '右を向く　→'
  }
  function progress(p, yaw, stage, dt) {
    const d = distance(p, hauntSites[stage])
    const moving = distance(p, { x, z }) > dt * 0.22 + 0.0003
    still = moving ? 0 : still + dt
    x = p.x
    z = p.z
    action = ''
    switch (stage) {
      case 0:
        message = '風がないのに、東屋の灯が揺れている。'
        if (d < 2.18) action = '耳を澄ます'
        break
      case 1: {
        if (trail < 11 && t > nextStep) {
          trail++
          nextStep = t + 0.437
          if (distance(p, steps[trail]) < 7) cue('step', steps[trail])
        }
        if (moving) {
          after = 0.87
          tread = t + 0.24
        }
        if (after > 0 && !moving) {
          after -= dt
          if (t > tread) {
            cue('step', steps[Math.min(steps.length - 1, trail + 2)])
            tread = t + 0.475
          }
        }
        message =
          d > 2
            ? '東屋から、濡れた足跡が続いている。'
            : still < 0.76
              ? '……ここで足を止めてみよう。'
              : '止まったのに、足音がもう二つ。'
        if (d < 2.07 && still > 0.76 && trail >= 9) action = '足跡をたしかめる'
        break
      }
      case 2: {
        if (trail < steps.length - 1 && t > nextStep) {
          trail++
          nextStep = t + 0.398
          if (distance(p, steps[trail]) < 6) cue('step', steps[trail])
        }
        choice = nearestLamp(p)
        if (choice !== seen) until = 0
        message =
          d > 6
            ? '登り窯の道標のほうに、三つの灯。'
            : '火に向かって伸びる影がひとつ。'
        if (choice >= 0) {
          if (seen === choice) message = 'この影は、炎から遠ざかっている。'
          action = '「' + lampPositions[choice].mark + '」の提灯を見る'
        }
        break
      }
      case 3: {
        if (phase === 4) {
          message = '……あの人も、私と同じ声で。'
          if (t - timer >= 3.15) finish(4)
          break
        }
        if (d > 3.12) {
          phase = 0
          timer = t
          message = '窯のそばに、青い風鈴がひとつ。'
          break
        }
        if (phase < 2) {
          const arrow = focus(p, blueBell, yaw)
          const near = distance(p, blueBell) < 3.27
          if (!near || arrow || still < 0.16) {
            phase = 0
            timer = t
            message = !near
              ? 'もう少し風鈴に近づこう。'
              : arrow
                ? '青い風鈴　' + arrow
                : '風鈴の前で足を止めよう。'
          } else {
            if (t - timer > (phase ? 2.41 : 1.06)) {
              phase++
              timer = t
              cue('bell', blueBell)
            }
            message =
              phase === 0
                ? '青い風鈴が、二度鳴るまで。'
                : phase === 1
                  ? 'ちりん。　……まだ、振り向かない。'
                  : 'ちりん。　……後ろに、誰かいる。'
          }
        } else {
          const arrow = focus(p, lane, yaw, 0.175)
          if (phase === 2 && t - timer < 1.54) {
            message = 'ちりん。　……後ろに、誰かいる。'
            break
          }
          if (arrow) {
            message = '東屋の方へ振り向く　' + arrow
          } else {
            if (phase === 2) {
              phase = 3
              timer = t
              cue('step', stranger)
            }
            message = '手を振っている。あの前掛けは……。'
            if (t - timer > 1.9) action = '声をかける'
          }
        }
        break
      }
    }
  }
  return {
    update(p, yaw, clock, stage, active) {
      cues.length = 0
      if (stage !== previous) {
        previous = stage
        x = p.x
        z = p.z
        t = timer = after = still = until = nextStep = phase = 0
        seen = choice = -1
        trail = stage === 2 ? 10 : -1
        last = undefined
      }
      if (!active || stage < 0 || stage > 3) {
        last = undefined
        action = ''
        return
      }
      const dt =
        last === undefined ? 0 : Math.max(0, Math.min(0.12, clock - last))
      t += dt
      last = clock
      if (stage === 1 && t === 0)
        say('「ハル、先に行っとき」　……誰の声？', 4.56)
      progress(p, yaw, stage, dt)
    },
    interact() {
      if (!action) return false
      action = ''
      if (previous === 0) finish(1)
      else if (previous === 1) finish(2)
      else if (previous === 2) {
        if (choice === wrongWay) finish(3)
        else {
          seen = choice
          say('影の頭が、灯から離れている。違うようだ。', 2.72)
        }
      } else if (previous === 3 && phase === 3) {
        phase = 4
        timer = t
      }
      return true
    },
    get phase() {
      return phase
    },
    get time() {
      return t
    },
    get elapsed() {
      return t - timer
    },
    get message() {
      return t < until ? extra : message
    },
    get cue() {
      return cues
    },
    get trail() {
      return trail
    },
    get action() {
      return action
    },
  }
}
