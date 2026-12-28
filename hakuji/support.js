// Simulation seconds from 支援要請. The charge, performances, effects and
// instructions share this clock even when the player pauses mid-volley.
export const support = {
  charge: 15.05,
  cease: 34.28,
  full: 36.25,
  end: 38.5,
  tolerance: 0.066,
  dwell: 0.62,
  returnFire: 26.69,
  disabled: 27.4,
}

const lines = [
  [0, 'ハル「充填まで、時間ば稼いで！」'],
  [1.88, 'フミ「全員、戦闘配置！　ハルを援護！」'],
  [3.96, 'サヨ「避難完了。全砲台、展開！」'],
  [6.7, ''],
  [9.15, 'フミ「左右から挟んで、門の前まで追い込むよ！」'],
  [12.4, '源「こいつを撃つ日が来るとはなぁ！」'],
  [15.05, 'ハル「焼成砲、充填開始！」'],
  [16.59, '清「こっちも忘れんなよ！」'],
  [19.55, 'サヨ「そっちには行かせんよ！」'],
  [22.6, 'フミ「あと少しで、門と一直線たい！」'],
  [25.34, '清「源さん、そっちば狙いよる！」'],
  [27.38, ''],
  [28.61, '源「砲身をやられた！　もう撃てんぞ！」'],
  [30.87, 'フミ「清、サヨ！　残りを一斉に！」'],
  [support.cease, 'フミ「射線一致！　全砲台、撃ち方やめ！」'],
  [support.full, 'フミ「今よ！　怪獣ごと門ば撃ち抜いて！」'],
]
export function supportLine(t) {
  return lines.findLast(([at]) => t >= at)?.[1] ?? ''
}
export function chargePercent(t) {
  return Math.floor(
    100 *
      Math.min(
        1,
        Math.max(0, (t - support.charge) / (support.full - support.charge)),
      ),
  )
}

// Battery, tube, launch time and flight time. Rockets curve over the houses.
// The last barrage uses only the two surviving batteries.
export const volleys = [
  [0, 0, 14.2, 0.97],
  [0, 1, 14.56, 0.97],
  [1, 0, 17.05, 0.82],
  [1, 0, 17.63, 0.84],
  ...Array.from({ length: 5 }, (_, i) => [2, i, 19.8 + i * 0.224, 1.74]),
  ...Array.from({ length: 5 }, (_, i) => [2, i + 5, 31.03 + i * 0.244, 1.74]),
  [1, 0, 31.86, 0.82],
  [1, 0, 32.5, 0.84],
]

export const sites = [
  { x: -58, y: 7.2, z: 12, yaw: Math.PI / 2, start: 5.7, duration: 3.61 },
  { x: 58, y: 7.7, z: 13, yaw: -Math.PI / 2, start: 9.09, duration: 2.64 },
  { x: -24, y: 5.5, z: 56, yaw: Math.PI, start: 11.19, duration: 2.58 },
]

export function smooth(t, a, b) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Each impact drives a separate recoil and recovery, so the target is still
// moving when the next round catches it. Final mark matches the impact reel.
export function pushback(t) {
  let x = -6.7,
    z = 3.25,
    shock = 0,
    roll = 0
  for (const [id, , at, travel] of volleys) {
    const age = t - at - travel
    if (age < 0) continue
    const distance = smooth(age, 0, 0.61)
    const kick = Math.sin(Math.PI * Math.min(1, age / 0.58))
    x += (id === 0 ? 5.7 : id === 1 ? -1.8 : 0.25) * distance
    z -= (id === 0 ? 0.56 : id === 1 ? 0.37 : 0.465) * distance
    roll += (id === 0 ? -1 : id === 1 ? 1 : 0.17) * kick
    shock += kick
  }
  if (t >= support.cease) return { x: 0, z: -4, shock: 0, roll: 0 }
  return { x, z, shock: Math.min(1, shock), roll }
}
