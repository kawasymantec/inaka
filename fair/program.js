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
    threshold: [250, 700, 1250],
    stock: 'ポイ３枚',
    guide:
      '泳ぐ先にポイを沈め、頭とお腹が輪に入ったら離そう。黒と金は真上から狙うと逃げます。紙の残りにも注意！',
    points: '赤100　更紗140　黒180　金200　４色揃い＋300点',
    keys: '矢印で移動　スペースを長押しして離す',
    load: () => import('./goldfish.js'),
  },
  {
    ...menu.bells,
    threshold: [220, 450, 700],
    stock: '全５問',
    guide:
      '風鈴を鳴らして始めよう。光と音を覚え、時間内に同じ順で鳴らします。第３問と第５問は逆順！',
    points: '正解100点　早押し＋20点　連続＋20〜80点　聞き直し１回',
    keys: '左から数字の１〜４で鳴らす　Ｒで聞き直す',
    load: () => import('./bells.js'),
  },
  {
    ...menu.rings,
    threshold: [30, 90, 140],
    stock: '輪５本',
    guide:
      '手前から上に引き、点線の輪で狙います。奥は動く先へ。手前→中段→奥と３投続けて決めれば三段抜き！',
    points: '手前10　中20　奥30　赤50点　各１回　三段抜き＋40点',
    keys: 'スペースを押しながら矢印で狙い、離す',
    load: () => import('./rings.js'),
  },
  {
    ...menu.shooting,
    threshold: [550, 1050, 1750],
    stock: 'コルク５発',
    guide:
      '長押しで力をため、動く景品の少し先を狙って離そう。金札に当てたら４秒以内に次の金札を撃って連続加点！',
    points: '下100　中200　上300　中央＋50　金札＋100〜300点',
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
export const masterTickets = 8
export const tiers = ['参加賞', '三等', '二等', '一等']
export const countStamps = (state) => state.best.filter((v) => v >= 0).length
export const countFirsts = (state) =>
  games.filter((item, i) => state.best[i] >= item.threshold[2]).length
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
      const master =
        previous < game.threshold[2] &&
        tier === 3 &&
        countFirsts(state) === games.length
          ? masterTickets
          : 0
      save.money += amount + bonus
      state.tickets += tickets[tier] + master
      return {
        score,
        tier,
        previous,
        first,
        bonus,
        master,
        fee,
        amount,
        practice,
      }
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
