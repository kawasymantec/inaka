export const rounds = [
  {
    name: '一番水',
    supply: [4, 8, 4],
    target: [3, 7, 6],
    start: [2, 0, 2, 1, 1],
    gates: 3,
    hints: [
      '西の田を３にするには、左端の水路から２、残りの１を下の石から。',
      '上の左門を半分ずつに。そこに上の中門の８が混ざらないようにしよう。',
    ],
  },
  {
    name: '二番水',
    supply: [8, 12, 4],
    target: [8, 10, 6],
    start: [1, 0, 2, 1, 0],
    gates: 5,
    hints: [
      '東の田は６。右端の水だけでは足りない。下の右門から半分を東へ。',
      '東には右端の水路から２、下の右門から４。西の８は上の左門だけでまかなえる。',
    ],
  },
]
export const names = [
  '上の左門',
  '上の中門',
  '上の右門',
  '下の左門',
  '下の右門',
]
export const directions = ['左', '半分ずつ', '右']

// Every branch runs downhill. Outer branches bypass the second pair of
// gates. The two inside streams meet again at the middle paddy.
function split(amount, gate) {
  const right = (amount * gate) / 2
  return [amount - right, right]
}
export function flow(round, gates) {
  const upstream = round.supply.flatMap((source, i) => split(source, gates[i]))
  const [west, w, a, b, e, east] = upstream
  const lower = [w + a, b + e]
  const downstream = lower.flatMap((source, i) =>
    split(source, i + 3 < round.gates ? gates[i + 3] : 1),
  )
  const [left, l, r, right] = downstream
  const fields = [west + left, l + r, east + right]
  const balance = fields.map((n, i) => n - round.target[i])
  return {
    upstream,
    lower,
    downstream,
    fields,
    balance,
    solved: balance.every((n) => n === 0),
  }
}

// The last hint guides one gate at a time. Work from the right edge in
// round two so the player can see where its missing water comes from.
const order = [
  [0, 1, 2],
  [2, 1, 4, 0, 3],
]
const solution = [
  [1, 2, 0],
  [0, 1, 1, 2, 1],
]
export function hint(stage, gates, level) {
  if (level === 0) return null
  const line = rounds[stage].hints[level - 1]
  if (line) return { line }
  const index = order[stage].find((i) => gates[i] !== solution[stage][i])
  if (index === undefined) return null
  const goal = solution[stage][index]
  const steps = (goal + 3 - gates[index]) % 3
  return {
    index,
    line:
      names[index] +
      'を「' +
      directions[goal] +
      '」にしよう。光る門をあと' +
      steps +
      '回押す。',
  }
}
