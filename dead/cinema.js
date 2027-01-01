import * as T from 'three'
import { clamp, heading, clock } from './records.js'
import { above, offset, shuttle } from './places.js'
import { spot, floor, tv } from '../haruHome/plot.js'
import { phase } from './horde.js'
import { footLevel } from '../wading.js'
const { sin, cos, PI } = Math
const { lerp, smoothstep } = T.MathUtils
const titles = {
  intro: [
    25.6,
    [
      [0, '二〇二六年　八月', '佐賀県伊万里市　大川内山'],
      [3.03, 'ハル', '今年は百二十個。みんなに、同じ青い線ば三本描いたとよ。'],
      [7.56, '午後六時十七分', '風は、ぴたりと止んでいた。'],
      [10.9, 'ハル', '……なんで、いっぺんに鳴ると？'],
      [14.33, '緊急放送', '大川内山地区で、住民が次々と人を襲っています。'],
      [
        18,
        '緊急放送',
        '噛まれた方は速やかに手当てを。救援車は明朝五時半、関所跡に到着します。',
      ],
      [22.02, 'ハル', 'うちの戸も……誰か、叩きよる。'],
    ],
  ],
  trap: [
    3.7,
    [
      [0, '戸の外', '……'],
      [0.55, '戸の外', 'トン。'],
      [1.14, '戸の外', 'トン。　トン。'],
      [1.73, '戸の外', 'トン。　トン。　トン。'],
    ],
  ],
  warden: [
    11.85,
    [
      [0, '石壁の奥', 'コツ。　コツ。　コツ。'],
      [2.27, '窯守', '聞こえぬ。……この奥には、誰もおらぬ！'],
      [6.44, 'ハル', 'あんたも、聞こえよるとやね。'],
      [8.91, 'ハル', '耳ば塞がんで。あの声に、返事ばさせて！'],
    ],
  ],
  seal: [
    5.7,
    [
      [0, 'ハル', 'この石札が、里の人ば操って……。'],
      [2.67, 'ハル', 'もう、誰も追わんでよか。'],
    ],
  ],
  spirits: [
    10.61,
    [
      [0, '石壁の奥', '十七人、ここに居ります。'],
      [3.06, '職人の声', '……お千代に、父ちゃんは逃げとらんって。'],
      [7, 'ハル', '伝えるけん。十七人、ひとりも忘れん。'],
    ],
  ],
  summer: [
    8.35,
    [
      [0, '翌年　八月', '名を取り戻した十七人に、ひとつずつ。'],
      [4.8, 'ハル', '今年も、暑うなりそうやねえ。'],
    ],
  ],
  evac: [
    6.8,
    [
      [0, '関所跡', '救援車の赤い灯が、朝霧の中に浮かんでいた。'],
      [3.36, 'ハル', '振り返らんで。もう、振り返らんでよか。'],
    ],
  ],
  parcel: [
    8.3,
    [
      [0, 'その日の午後　福岡市内', '昨日発送された、最後のひと箱。'],
      [3.8, '風のない部屋', '……チリン。'],
      [6.1, '', ''],
    ],
  ],
  lost: [3.8, [[0, '大川内山', '遠くで、三つの音がする。']]],
  turned: [
    4.65,
    [
      [0, 'ハル', '手が、勝手に……。'],
      [2.08, 'ハル', '返事ば……したらいかん……。'],
    ],
  ],
  late: [4.7, [[0, '救援無線', '午前六時。関所跡を出発します。']]],
}
export function cinema(g) {
  const { p, hero, camera, sites, s, sound } = g
  let after = null,
    elapsed = 0,
    last = -1,
    name = '',
    focus = new T.Vector3()
  const demo = []
  function actor(x, z, yaw, variant, phase = 'idle', type = 'walker') {
    const a = {
      id: 810000 + demo.length,
      x,
      z,
      y: footLevel(x, z),
      yaw,
      variant,
      phase,
      type,
      speed: 0,
      hit: 0,
      hp: 56,
      progress: 0,
    }
    demo.push(a)
    return a
  }
  const lead = actor(52.23, -10.32, 0.71, 1)
  for (const [x, z, h, v] of [
    [50.16, -10, 0.63, 0],
    [54.69, -10.74, 2.43, 7],
    [51.12, -14.04, -1.24, 4],
    [53.65, -14.58, 2.32, 2],
    [48.57, -12.61, -1.92, 3],
    [54.74, -7.2, 2.98, 6],
    [49.08, -6.94, -1.11, 5],
  ])
    actor(x, z, h, v)
  const positions = demo.map((a) => ({ ...a }))
  function lens(x, y, z, u, v, w, fov = 47) {
    camera.position.set(x, y, z)
    focus.set(u, v, w)
    camera.lookAt(focus)
    const f = fov + (camera.aspect < 0.84 ? 9 : 0)
    if (camera.fov !== f) {
      camera.fov = f
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    return focus
  }
  function live(kind, callback) {
    name = kind
    g.movieName = name
    after = callback
    elapsed = 0
    last = -1
    g.input.release()
    g.combat?.clear()
    g.subtitle = null
    g.toast = null
    g.ui?.cinema(name)
    if (kind === 'intro') {
      for (let k = 0; k < demo.length; k++) Object.assign(demo[k], positions[k])
      sound.play('bell')
    }
    if (kind === 'warden') sound.knocks(false, true)
    if (kind === 'turned') hero.motion.reset()
  }
  function finish() {
    if (!name) return
    const callback = after
    after = null
    name = g.movieName = ''
    g.ui.cinema('')
    g.subtitle = null
    g.input.release()
    if (!s.riding) hero.g.visible = true
    callback?.()
  }
  function tick(dt) {
    if (!name) return
    const [end, lines] = titles[name]
    elapsed += dt
    const t = elapsed
    function cue(at, fn) {
      if (t >= at && last < at) fn()
    }
    if (name === 'intro') {
      cue(7.47, () => {
        sound.play('bell')
        sound.pulse(75, 2.19, 0.52)
      })
      cue(8.03, () => sound.play('bell'))
      cue(8.58, () => sound.play('bell'))
      cue(10.2, () => sound.play('swarm'))
      cue(12.16, () => sound.play('runner', 0.96))
      cue(14.3, () => sound.pulse(2110, 0.766, 1.57, 221, 0, true))
      cue(21.86, () => sound.knocks())
    } else if (name === 'trap') cue(0.54, () => sound.knocks(false, false))
    else if (name === 'warden') cue(2.27, () => sound.play('keeper'))
    else if (name === 'parcel') {
      cue(3.8, () => sound.play('bell'))
      cue(6.14, () => sound.play('screamer'))
    } else if (name === 'summer') {
      cue(1.28, () => sound.play('bell'))
      cue(5.71, () => sound.play('bell'))
    }
    if (name === 'spirits') {
      cue(0.12, () => sound.play('stone'))
      cue(6.78, () => sound.play('bell'))
    } else if (name === 'lost') {
      cue(0.5, () => sound.pulse(65, 1.38, 0.54, 23))
      cue(1.4, () => sound.knocks())
    } else if (name === 'turned') cue(0.78, () => sound.knocks())
    else if (name === 'late') {
      cue(0.16, () => sound.pulse(318, 0.73, 0.44, 268))
      cue(0.62, () => sound.pulse(82, 3.7, 0.63, 136))
      cue(0.62, () => sound.pulse(240, 3.4, 0.83, 76, 0, true))
    }
    for (const [at, title, line] of lines)
      cue(at, () =>
        g.say(
          name === 'evac' && at === 0 ? clock(s.minute) + '　' + title : title,
          line,
          10,
        ),
      )
    last = t
    if (t >= end) finish()
  }
  function frame(titleTime = -1) {
    const title = titleTime >= 0,
      t = title ? titleTime : elapsed
    const shot = (id, enemies = [], minute = 1100, flash = 0) => ({
      id,
      enemies,
      minute,
      focus,
      flash,
    })
    const a = 52,
      b = -10.43,
      h = footLevel(a, b)
    hero.g.visible = false
    if (title) {
      const z = -7.84 - 0.082 * cos(t * 0.276)
      lead.x = 52.284
      lead.z = -10.43
      lead.yaw = -0.171 + 0.074 * cos(0.5 * t)
      lead.y = footLevel(lead.x, lead.z)
      lead.phase = 'idle'
      lead.speed = 0
      lens(
        52.17 + 0.09 * sin(t * 0.183),
        h + 1.273,
        z,
        52.026 + (camera.aspect > 1 ? -0.6 : 0),
        h + 1.09,
        -10.81,
        39,
      )
      return shot('title', demo, 1200)
    }
    if (name === 'intro') {
      if (t < 4.68) {
        lens(
          47.4 + t * 0.33,
          h + 4.15 - 0.45 * t,
          -1 - t * 0.6,
          52,
          h + 1.43,
          -11,
          50,
        )
        return shot('fair', demo, 1096)
      }
      if (t < 9.7) {
        lens(52.19 + 0.091 * (t - 6), h + 2.014, -8.55, 52, h + 1.93, -9.46, 35)
        return shot('bells', demo, 1097, 0.41 * smoothstep(t, 7.5, 8.3))
      }
      for (const [i, n] of demo.entries()) {
        const speed = smoothstep(t, 10 + i * 0.16, 11.85 + i * 0.1)
        const u = positions[i],
          yaw = heading({ x: n.x, z: n.z }, { x: 52, z: -8.01 }) + PI
        n.yaw = lerp(u.yaw, yaw, speed)
        const rush = clamp(t - 12.71, 0, 1.445)
        n.x = u.x + sin(n.yaw) * rush * 0.957
        n.z = u.z + cos(n.yaw) * rush * 0.957
        n.y = footLevel(n.x, n.z)
        n.phase = rush > 0 ? 'chase' : 'idle'
        n.speed = rush > 0 ? 1 : 0
      }
      if (t < 14.3) {
        lens(
          52.08,
          h + 1.494,
          -7.995 - 0.058 * (t - 10),
          lead.x,
          h + 1.39,
          lead.z,
          41,
        )
        return shot('fair', demo, 1133)
      }
      if (t < 21.91) {
        const target = spot(tv.x - 0.257, tv.z - 0.047)
        const halfAngle = ((camera.aspect < 0.84 ? 26 : 21.5) * PI) / 180
        const distance = Math.max(
          0.801,
          0.433 / (Math.tan(halfAngle) * camera.aspect),
        )
        const ey = spot(
          tv.x - 0.257 - distance - 0.152 + 0.019 * (t - 14.3),
          tv.z - 0.071,
        )
        lens(
          ey.x,
          floor.y + 1.012 - 0.014 * (t - 14.3),
          ey.z,
          target.x,
          floor.y + 0.81,
          target.z,
          43,
        )
        return shot('tv', [], 1105)
      }
      const q = spot(-0.22, -3.08 + 0.28 * (t - 22))
      lens(q.x, floor.y + 1.31, q.z, floor.x, floor.y + 1.21, floor.z, 49)
      return shot('door', [], 1172)
    }
    if (name === 'trap') {
      const n = s.enemies.find((a) => a.id === s.tapper)
      n.progress = clamp((t - 0.1) / 2.66)
      // Three quarter silhouette looking towards the planks.
      const b = offset(n, 2.44, n.yaw + 0.741)
      lens(b.x, n.y + 1.65, b.z, n.x, n.y + 1.169, n.z, 46)
      return shot('trap', [n], s.minute)
    }
    if (name === 'warden') {
      const a = s.enemies.find((v) => v.type === 'keeper')
      a.progress = clamp((t - 2.3) / 4.03)
      if (t < 2.29) lens(0.43, 1.83, -6.168 - 0.45 * t, 0, 1.67, -9.44, 41)
      else if (t < 6.4)
        lens(
          -1.83 - 0.197 * (t - 2),
          0.91 + 0.149 * (t - 2),
          -2.12,
          a.x,
          1.83,
          a.z,
          42,
        )
      else {
        hero.g.visible = true
        lens(1.42 - 0.1 * (t - 6), 1.16, 2.43, a.x + 0.92, 1.39, a.z + 1, 52)
      }
      return shot('warden', [a])
    }
    if (name === 'seal') {
      lens(
        0.9 - 0.079 * t,
        1.61,
        -7.47 - 0.116 * t,
        0,
        1.68,
        -9.43,
        camera.aspect < 0.84 ? 51 : 39,
      )
      return shot('seal', s.enemies)
    }
    if (name === 'spirits' && t > 3.03 && t < 6.9) {
      lens(0.16, 0.89 - t * 0.009, -15.9 - 0.024 * t, 0, 0.58, -17.32, 47)
      return shot('spirits')
    }
    if (name === 'spirits') {
      if (t >= 6.9)
        lens(0.06, 1.31, -12.15 - 0.102 * (t - 6.9), 0, 1.22, -16.42, 53)
      else
        lens(
          0.71 * cos(0.3 * t),
          1.55 - 0.051 * t,
          -10.46 - 0.348 * t,
          0,
          0.89,
          -16.74,
          52,
        )
      return shot('spirits')
    }
    if (name === 'summer') {
      const q = sites.shrine,
        y = above(q)
      const eye = offset(q, 0.93 + Math.max(0, t - 1.4) * 0.485, 0.087)
      lens(
        eye.x,
        y + 2.01,
        eye.z,
        q.x,
        y + 2.01 - 0.26 * smoothstep(t, 1.4, 6.2),
        q.z,
        46,
      )
      return shot('summer', [], 673)
    }
    if (name === 'evac') {
      const start = 3.32,
        depart = Math.max(0, t - start)
      g.fx.drive(0.548 * depart * depart)
      const q = g.fx.van.position
      if (t < start) {
        // Cut from Haru and the people she saved to the tail lights.
        const d = 5.1 - t * 0.52
        p.set(
          q.x + shuttle.s * d - shuttle.c * 0.26,
          0,
          q.z + shuttle.c * d + shuttle.s * 0.26,
        )
        p.y = above(p)
        hero.g.rotation.y = shuttle.yaw
        hero.g.visible = true
        hero.motion.update(
          Math.max(0.016, Math.min(0.095, t - (g.lastShot ?? t))),
          0,
          null,
          false,
        )
        g.lastShot = t
        const dx = camera.aspect < 0.84 ? 1.17 : 2.431
        lens(
          q.x + shuttle.s * 8.82 + shuttle.c * dx,
          q.y + 1.551 + t * 0.103,
          q.z + shuttle.c * 8.82 - shuttle.s * dx,
          q.x + shuttle.s * 2.42,
          q.y + 1.284,
          q.z + shuttle.c * 2.42,
          48,
        )
      } else {
        lens(
          shuttle.x + shuttle.s * 6 + shuttle.c * 1.48,
          q.y + 1.143 + depart * 0.685,
          shuttle.z + shuttle.c * 6 - shuttle.s * 1.48,
          q.x,
          q.y + 1.137,
          q.z,
          46,
        )
      }
      return shot('evac', [], s.minute)
    }
    if (name === 'parcel') {
      g.parcel.visible = t < 6.16
      const q = g.parcel.position
      const j = g.parcel.userData.bell
      const turn =
        t < 3.62 ? 0 : sin(14 * (t - 3.62)) * Math.exp(-2 * (t - 3.62))
      j.rotation.z = turn * 0.5
      j.position.x = -0.013 - 0.03 * turn
      const d = 0.823 - 0.049 * t
      lens(
        q.x + 0.19 + 0.067 * sin(t * 0.51),
        q.y + 0.37 + d * 0.39,
        q.z + d,
        q.x,
        q.y + 0.162,
        q.z - 0.018,
        42,
      )
      return shot('parcel', [], 810)
    }
    if (name === 'late') {
      g.fx.drive(0.548 * Math.max(0, t - 0.25) ** 2)
      const q = g.fx.van.position
      lens(
        shuttle.x + shuttle.s * 6 + shuttle.c * 1.48,
        q.y + 1.14 + t * 0.41,
        shuttle.z + shuttle.c * 6 - shuttle.s * 1.48,
        q.x,
        q.y + 1.137,
        q.z,
        46,
      )
      return shot('late', [], 1800)
    }
    if (name === 'turned') {
      // Mirror the opening knock from the other side of Haru's door.
      const q = spot(1.322, 0.79),
        eye = spot(2.76 + 0.047 * t, 1.71 - 0.085 * t),
        mark = spot(1.433, 0.515)
      const knock = Math.max(
        ...[0.78, 1.37, 1.96].map(
          (at) =>
            smoothstep(t, at - 0.18, at) * (1 - smoothstep(t, at, at + 0.29)),
        ),
      )
      const resign = smoothstep(t, 2.25, 3.34)
      p.set(q.x, above(q), q.z)
      hero.g.rotation.set(0, q.yaw, 0)
      hero.g.visible = true
      hero.motion.update(0.025, 0, null, false)
      hero.trunk.rotation.set(-0.18, -0.03, 0.03)
      hero.head.rotation.set(-0.245 - 0.19 * resign, -0.45 * resign, 0.08)
      hero.arms[1].rotation.set(1.1 + 0.543 * knock - 0.38 * resign, 0.05, 0.14)
      hero.elbows[1].rotation.set(1.43 - 1.135 * knock, 0, 0)
      hero.hands[1].rotation.set(0.12, 0, 0)
      lens(
        eye.x,
        floor.y + 1.27,
        eye.z,
        mark.x,
        floor.y + 1.043,
        mark.z,
        camera.aspect < 0.84 ? 34 : 36,
      )
      return shot('turned', [], s.minute)
    }
    // Fall in place. An orbit here can leave the room through a solid wall.
    let closest = null,
      d = Infinity
    for (const a of s.enemies) {
      const sq = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
      if (a.hp > 0 && sq < d) {
        closest = a
        d = sq
      }
    }
    const yaw = closest ? heading(closest, p) : g.yaw + PI
    const fall = smoothstep(t, 0.31, 1.34)
    if (closest && d < 5) {
      closest.phase = 'attack'
      closest.progress = clamp(0.39 + t * 0.44)
      closest.yaw = heading(p, closest)
    }
    lens(
      p.x,
      p.y + 1.41 - fall * 1.24,
      p.z,
      p.x + sin(yaw),
      p.y + 1.35 - 0.69 * fall,
      p.z + cos(yaw),
      66,
    )
    camera.rotateZ(-1.31 * smoothstep(t, 0.09, 1.52))
    camera.updateMatrixWorld()
    return shot('lost', s.enemies, s.minute)
  }
  return {
    live,
    tick,
    frame,
    finish,
    get name() {
      return name
    },
    get elapsed() {
      return elapsed
    },
  }
}
