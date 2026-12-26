import { goal } from './rules.js'

const prices = { tractor: 700, planter: 900, cultivator: 1200 }
export function readFarmBest(value) {
  return Object.fromEntries(
    Object.keys(prices).map((kind) => {
      const q = value?.[kind]
      return [kind, Number.isInteger(q) && q >= 0 && q <= 100 ? q : 0]
    }),
  )
}

export function fee(kind, quality) {
  if (
    !Object.hasOwn(prices, kind) ||
    !Number.isInteger(quality) ||
    quality < 0 ||
    quality > 100
  )
    return 0
  const premium = quality >= 90 ? 300 : 0
  return prices[kind] + 10 * Math.round(0.7 * quality) + premium
}

export function payForField(save, { kind, quality, coverage }) {
  const money = fee(kind, quality)
  if (
    !money ||
    !Number.isInteger(coverage) ||
    coverage < goal ||
    coverage > 100
  )
    return { money: 0, record: false }
  const record = quality > save.farmBest[kind]
  if (record) save.farmBest[kind] = quality
  save.money += money
  return { money, record }
}

export const cropPrice = (harvests) => (harvests === 1 ? 1300 : 900)
