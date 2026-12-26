// Compositions in the main camera. A blue reflection lies over an actual
// flooded parcel. The bridge view is from the western side of the deck.
export const futureSites = [
  {
    kind: 'future-play',
    x: 51.41,
    z: -6.08,
    yaw: -0.114,
    pitch: -0.054,
    name: 'まつり広場の試作風鈴',
    note: '清さんの試作を聴く',
  },
  {
    kind: 'future-rings',
    x: 74.27,
    z: 24.23,
    yaw: 1.443,
    pitch: -0.033,
    name: '鍋島藩窯橋の七宝',
    note: '西の欄干に沿って歩き、青と金の輪を重ねる',
  },
  {
    kind: 'future-leaf',
    x: 65.05,
    z: -49.56,
    yaw: 1.266,
    pitch: 0.097,
    name: '関所跡の麻の葉',
    note: '田の畦で視点を動かして麻の葉を結ぶ',
  },
  {
    kind: 'future-time',
    x: 52.44,
    z: -6.03,
    yaw: 0.026,
    pitch: -0.079,
    name: '十年ぶんの夕涼み',
    note: '広場に戻り、二つの音を合わせる',
  },
]
export const origin = { x: 52.275, z: -12.94 }
export const rings = { x: 71.83, z: 22.85 }
export const leaves = { x: 60.26, z: -52.79 }
export const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export const look = (p, q) => Math.atan2(p.x - q.x, p.z - q.z)
export const aim = (p, q, yaw) =>
  Math.atan2(Math.sin(look(p, q) - yaw), Math.cos(look(p, q) - yaw))
export const wrap = (n, period) => n - period * Math.round(n / period)
export const period = (n) => (n ? 2.32 : 2.86)
export const width = (n) => (n ? 0.231 : 0.293)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export function createFutureRules(advance) {
  let last,
    stage = -1,
    time = 0,
    action = '',
    label = '',
    offset = 1,
    lock = 0,
    count = 0
  let goal = 0,
    after = 0,
    aligned = false,
    solved = false,
    done = false,
    lit = 0,
    ready = false
  const cues = []
  function sound(name) {
    cues.push(name)
  }
  function set(next) {
    stage = next
    time = after = count = lock = lit = 0
    aligned = solved = done = ready = false
    label = action = ''
    last = undefined
    offset = 1
    goal = 2.16
  }
  function finish() {
    if (done) return
    done = true
    action = ''
    advance(stage + 1)
  }
  function solve() {
    after = time
    solved = true
    lit = 0
    action = ''
    sound('chime')
  }
  function turn(a) {
    return a > 0 ? '←　左を向く' : '右を向く　→'
  }
  function local(p, yaw, dt) {
    const site = futureSites[stage]
    const d = distance(p, site)
    action = ''
    if (solved) {
      const u = time - after
      if (stage === 0) {
        label =
          u < 1.17
            ? 'ちりん。……風は止んでいる。'
            : 'ちりん。　川のほうからもう一度。'
        if (u >= 1.17 && !lit) {
          lit = 1
          sound('chime')
        }
        if (u > 3.57) finish()
      } else if (stage === 3) {
        label =
          u < 1.68
            ? '消えていた音が、重なった。'
            : u < 4.95
              ? '二〇三六年、夏。　同じ広場の音だ。'
              : '「ハル、先に行っとき」……私の声？'
        if (u >= 1.68 && !lit) {
          lit = 1
          sound('chime')
        }
        if (u >= 3.24 && lit === 1) {
          lit = 2
          sound('chime')
        }
        if (u >= 4.95 && lit === 2) {
          lit = 3
          sound('whisper')
        }
        if (u >= 8.86) finish()
      } else {
        label =
          stage === 1
            ? '「二〇三……」　続きは田の水面に。'
            : '「六年、夏」　水車小屋に、対の割印。'
        if (u >= 3.26) finish()
      }
      return
    }
    if (stage === 0) {
      label = '清さんと湊くんの風鈴。耳を澄まして。'
      if (d < 2.57) action = '試作の音を聴く'
      return
    }
    if (stage === 3) {
      const a = aim(p, origin, yaw)
      if (d > 3.29 || Math.abs(a) > 0.248) {
        label = d > 3.29 ? '広場の門の手前へ。' : '風鈴の門　' + turn(a)
        aligned = ready = false
        lit = 0
        goal = time + 2.16
        return
      }
      ready = true
      if (time - goal > period(count) * 0.5) goal += period(count)
      offset = wrap(time - goal, period(count))
      aligned = Math.abs(offset) <= width(count)
      if (!lit && time >= goal - 0.09) {
        lit = 1
        sound('tap')
      }
      if (offset < -0.45) lit = 0
      action = '音を合わせる'
      if (time < after) return
      label = aligned
        ? 'いま、音を合わせて。'
        : count
          ? 'もう一つ。金の針が少し速い。'
          : '金の針が上の印を通る瞬間に。'
      return
    }
    const bridge = stage === 1
    const target = bridge ? rings : leaves
    const turnBy = aim(p, target, yaw)
    offset = bridge ? p.z - rings.z : turnBy
    const inRange = bridge
      ? p.x > 72.55 && p.x < 76.51 && Math.abs(offset) < 5.47
      : d < 2.94
    const angled = Math.abs(turnBy) > (bridge ? 0.29 : 0.104)
    aligned = inRange && !angled && (!bridge || Math.abs(offset) < 0.427)
    lock = aligned ? Math.min(1, lock + dt / 0.47) : 0
    if (lock >= 1) {
      label = bridge ? '七宝がつながった。' : '麻の葉の筋がそろった。'
      action = '音を拾う'
    } else if (!inRange)
      label = bridge ? '橋の西側、絵付けの欄干へ。' : '関所跡の田んぼの畦へ。'
    else if (aligned) label = 'そのまま、音を待つ。'
    else if (bridge && Math.abs(aim(p, { x: p.x - 2, z: p.z }, yaw)) > 0.54)
      label = '西の欄干　' + turn(aim(p, { x: p.x - 2, z: p.z }, yaw))
    else if (bridge && Math.abs(offset) > 0.427)
      label = offset > 0 ? '欄干に沿って右へ歩く　→' : '←　欄干に沿って左へ歩く'
    else label = (bridge ? '七宝の輪　' : '麻の葉　') + turn(turnBy)
    if (lock === 1 && !lit) {
      lit = 1
      sound('tap')
    }
    if (!aligned) lit = 0
  }
  return {
    update(p, yaw, t, index, active) {
      cues.length = 0
      if (stage !== index) set(index)
      if (!active || !futureSites[index] || done) {
        action = ''
        last = undefined
        return
      }
      const dt = last === undefined ? 0 : clamp(t - last, 0, 0.12)
      time += dt
      last = t
      local(p, yaw, dt)
    },
    interact() {
      if (!action || solved || done || time < after) return false
      if (stage !== 3) {
        solve()
        return true
      }
      action = ''
      if (!aligned) {
        label =
          time < goal - period(count) * 0.5
            ? '次に針が上に来るのを待とう。'
            : offset > 0
              ? '少し遅かった。次のひと巡りで。'
              : 'まだ早い。上の印をよく見て。'
        after = time + 0.612
        if (time > goal - 0.75) goal += period(count)
        return true
      }
      count++
      if (count === 2) solve()
      else {
        goal = time + period(count)
        after = time + 0.674
        label = '一音目。次は少し速い。'
        lit = 0
        sound('chime')
      }
      return true
    },
    get action() {
      return action
    },
    get label() {
      return label
    },
    get time() {
      return time
    },
    get offset() {
      return offset
    },
    get count() {
      return count
    },
    get aligned() {
      return aligned
    },
    get solved() {
      return solved
    },
    get elapsed() {
      return time - after
    },
    get ready() {
      return ready
    },
    get lock() {
      return lock
    },
    get cues() {
      return cues
    },
    get beat() {
      return solved ? 0 : wrap(time - goal, period(count)) / period(count)
    },
  }
}
