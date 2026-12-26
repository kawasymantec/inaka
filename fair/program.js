// The position is the customer side of each counter, not its occupied centre.
// All distances are measured in metres in the same grid as the main map.
export const counters = [
  ['takoyaki', 2, 'たこ焼き', 450, -1, 0],
  ['bells', 1, '風鈴あわせ', 200, -1, 1],
  ['goldfish', 3, '金魚すくい', 300, -1, 2],
  ['ice', 0, 'かき氷', 250, 1, 0],
  ['rings', 4, '輪投げ', 300, 1, 1],
  ['shooting', 5, '射的', 400, 1, 2],
].map(([id, kind, name, fee, s, j]) => {
  const origin = 52 + (7 + j * 4.4) * s,
    yaw = -s * 0.18
  return {
    id,
    kind,
    name,
    fee,
    s,
    j,
    origin,
    yaw,
    x: origin + Math.sin(yaw) * 2.38,
    z: -14 + Math.cos(yaw) * 2.38,
  }
})
export const menu = Object.fromEntries(counters.map((item) => [item.id, item]))
export const games = [
  {
    ...menu.goldfish,
    threshold: [200, 500, 900],
    stock: 'ポイ３枚',
    guide:
      '水面を押してポイを沈め、金魚の下でそっと離そう。急いで動かしたり、長く浸したりすると紙が破れます。',
    points: '和金 100点　更紗 140点　黒出目金 180点　黄金 200点',
    keys: '矢印で移動　スペースを長押しして離す',
    load: () => import('./goldfish.js'),
  },
  {
    ...menu.bells,
    threshold: [200, 300, 500],
    stock: '全５問',
    guide:
      '風鈴をひとつ鳴らしたら、お手本の光と音を覚えよう。２音から始まり、同じ順に鳴らせば正解です。',
    points: '１問 100点　音を消しても光と数字が手がかり',
    keys: '左から数字の１〜４で風鈴を鳴らす',
    load: () => import('./bells.js'),
  },
  {
    ...menu.rings,
    threshold: [20, 50, 90],
    stock: '輪５本',
    guide:
      '手前から上に引くと輪が遠くまで飛びます。左右に動かし、点線の輪を徳利の口に重ねて離そう。',
    points: '手前 10点　中段 20点　奥 30点　赤い徳利 50点　各１回',
    keys: 'スペースを押しながら矢印で狙い、離す',
    load: () => import('./rings.js'),
  },
  {
    ...menu.shooting,
    threshold: [500, 900, 1250],
    stock: 'コルク５発',
    guide:
      '欲しい景品を押したまま、照準を合わせて離そう。上段は動くので、先回りして狙うのがコツ。',
    points: '下段 100点　中段 200点　上段 300点　ど真ん中 ＋50点',
    keys: '矢印で照準　スペースで構えて離す',
    load: () => import('./shooting.js'),
  },
]
export const snacksById = {
  ice: {
    ...menu.ice,
    boost: 135,
    description: '削りたての氷に、いちごの蜜をたっぷり。',
  },
  takoyaki: {
    ...menu.takoyaki,
    boost: 270,
    description: 'ソースと青のりの香る、焼きたてのひと舟。',
  },
}
export function byCounter(p) {
  let nearest = 1.88,
    slot = null
  for (const item of counters) {
    const d = Math.hypot(item.x - p.x, item.z - p.z)
    if (
      d < nearest &&
      (p.z + 14) * Math.cos(item.yaw) +
        (p.x - item.origin) * Math.sin(item.yaw) >
        1.21
    ) {
      nearest = d
      slot = item
    }
  }
  return slot
}
export const yen = (n) => '¥' + n.toLocaleString('ja-JP')
export const charges = [2, 3, 4, 6, 8, 12]
export const stampPrize = 1200
export const tiers = ['参加賞', '三等', '二等', '一等']
export const countStamps = (state) => state.best.filter((v) => v >= 0).length
export const tickets = [1, 2, 3, 5]
export function purse(game, tier) {
  return tier === 3 ? game.fee + 200 : tier === 2 ? game.fee : 0
}
const valid = (n) => Number.isSafeInteger(n) && n >= 0
export function readFair(data) {
  const pins = charges.map((_, i) => data?.pins?.[i] === true)
  const pin = data?.pin
  return {
    tickets: valid(data?.tickets) ? data.tickets : 0,
    best: games.map((_, i) => (valid(data?.best?.[i]) ? data.best[i] : -1)),
    pins,
    pin: valid(pin) && pins[pin] ? pin : -1,
  }
}

// Pay after the first successful draw. The token has exactly one terminal
// action, so a blur, pointer release, or final frame cannot pay out twice.
export function enterRound(save, index, practice = false) {
  const game = games[index]
  if (!game || (!practice && save.money < game.fee)) return null
  const fee = practice ? 0 : game.fee
  save.money -= fee
  let pending = true
  return {
    fee,
    fail() {
      if (!pending) return
      pending = false
      save.money += fee
    },
    cancel() {
      pending = false
    },
    finish(score) {
      if (!pending || !valid(score)) return null
      pending = false
      const tier = game.threshold.filter((value) => score >= value).length
      const state = save.fair
      const previous = state.best[index]
      if (practice) return { score, tier, practice, previous }
      const first = previous < 0
      state.best[index] = Math.max(score, previous)
      const bonus =
        first && countStamps(state) === games.length ? stampPrize : 0
      const amount = purse(game, tier)
      save.money += amount + bonus
      state.tickets += tickets[tier]
      return { score, tier, previous, first, bonus, fee, amount, practice }
    },
  }
}
export function choosePin(state, index) {
  if (index === -1) {
    state.pin = -1
    return true
  }
  if (!Number.isInteger(index) || index < 0 || index >= charges.length)
    return false
  if (!state.pins[index]) {
    if (state.tickets < charges[index]) return false
    state.tickets -= charges[index]
    state.pins[index] = true
  }
  state.pin = index
  return true
}
