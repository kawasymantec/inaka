import { stallLocations } from './shopLocations.js'
import { ground } from './engine.js'
import { person, kindForLook } from './people.js'

// The adults tending the stands stay inside the counters. The people strolling
// out front are the same collidable residents encountered during the walk.
const keepers = [
  ['氷屋のまき', '氷は薄う削って、下にも蜜を入れると。最後まで甘かよ。'],
  [
    '風鈴屋の健吉',
    'うちの風鈴、どの順で鳴ったか分かるね？　途中で逆から聞くけん、よく覚えておいて。',
    '３問目と５問目は逆順ばい。まっさきに最後の音を押してみんね。',
  ],
  [
    'たこ焼き屋の鉄ちゃん',
    'おっと、今ちょうど焼けたとこ。熱かけん、まず一つ割ってから食べんしゃい。',
  ],
  [
    '金魚屋の小百合',
    'ポイは三つ。すくえた色はこっちに印を付けとくね。四色そろうとおまけもあるよ。',
    '泳いでくる先で待って、頭とお腹が乗ったときに上げると。金色の子は急に向きを変えるよ。',
  ],
  [
    '輪投げの小夏',
    '瓶の列、よう見てね。後ろの台は動いとるとよ。五つの輪、どこから狙う？',
    '同じ瓶には一回まで。手前、中、奥の順に三つ続けて決めると、四十点のおまけ！',
  ],
  [
    '射的の文明',
    '金札の景品、見えるね？　次の金札が出て四秒以内に当てると、点がぐんと伸びるよ。',
    '指を置いて、上の棚ほど長くためるとよ。的の少し先を狙ってみんね。',
  ],
]
function merchants() {
  const results = []
  for (const location of stallLocations()) {
    const { x, y, z, yaw, kind } = location
    const look = {
      face: [14, 19, 16, 7, 15, 13][kind],
      outfit: 'vendor',
      variant: [4, 2, 0, 6, 5, 10][kind],
    }
    const actor = person(x, z, undefined, kindForLook(look), false, look)
    actor.g.position.y = y
    actor.g.rotation.y = yaw
    actor.g.visible = false
    const [seller, welcome, tip] = keepers[kind]
    results.push({
      ...location,
      actor,
      seller,
      welcome,
      tip,
      phase: results.length * 2.37,
    })
  }
  return results
}
export function fair(crowd, kid, potter, widow, walkers) {
  const stalls = merchants()
  const group = [
    [kid, 46.66, -8.35, 50.66, -8.93, -0.296],
    [potter, 46.14, -7.25, 49.87, -8.27, 0.184],
    [widow, 59.4, -10.4, 58.83, -10.69, -0.377],
    [walkers[3].actor, 58.2, -6.33, 55.37, -7.435, 0.55],
    [walkers[4].actor, 43.98, -10.72, 45.18, -10.961, -0.2],
    [walkers[5].actor, 62.66, -10.27, 63.52, -10.89, -0.286],
  ].map(([actor, x, z, X, Z, r]) => {
    const a = crowd.cast.find((m) => m.actor === actor)
    return {
      a,
      x,
      z,
      X,
      Z,
      r,
      home: a.home.clone(),
      direction: a.heading,
      walk: a.wander,
    }
  })
  let joined = false
  function gather(walk) {
    if (joined) return
    joined = true
    for (const { a, x, z, X, Z, r } of group) {
      for (const offset of [0, 0.81, -0.81, 1.5, -1.5, 2.34, -2.34]) {
        const u = walk ? x : X,
          v = (walk ? z : Z) + offset
        if (!crowd.canStand(u, v, a.r) || !crowd.canStand(X, Z + offset, a.r))
          continue
        a.home.set(X, ground(X, Z + offset), Z + offset)
        a.p.set(u, ground(u, v), v)
        a.actor.g.rotation.y = walk ? Math.atan2(u - X, v - Z - offset) : r
        a.heading = r
        a.wander = a.wait = 0
        break
      }
    }
  }
  function act(t, p, complete, minute) {
    if (complete && !joined && minute >= 1080) gather(false)
    if (joined && (!complete || minute < 1030)) {
      for (const { a, home, direction, walk } of group) {
        a.home.copy(home)
        a.heading = direction
        a.wander = walk
        a.p.copy(home)
      }
      joined = false
    }
    for (const { actor: a, kind: k, phase: b, yaw: r } of stalls) {
      const d = a.g.position.distanceToSquared(p)
      a.g.visible = d < 48 * 48
      if (!a.g.visible) continue
      const work = Math.sin(t * 1.8 + b),
        arm = Math.sin(3.4 * t + b)
      a.animate(t, 0, 0)
      a.g.rotation.y = r + 0.17 * work
      a.head.rotation.y = 0.32 * Math.sin(0.714 * t + b)
      a.head.rotation.x = -0.24 - 0.138 * Math.sin(1.1 * t + b)
      a.trunk.rotation.x = -0.135 - 0.057 * work
      a.arms[1].rotation.set(0.71 + 0.24 * work, -0.1, 0.26 + 0.114 * arm)
      a.elbows[1].rotation.x = k === 2 ? 0.95 + 0.18 * arm : 0.76 + 0.41 * work
      a.arms[0].rotation.set(0.34 - 0.17 * work, 0.16, -0.28)
      a.elbows[0].rotation.x = 0.875 + 0.16 * arm
    }
  }
  return { act, gather, stalls }
}
