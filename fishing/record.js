// Personal bests use whole millimetres. Keep a separate record for each
// species so even a small fish can improve the book back at the river.
export const species = [
  { id: 'kawa', name: 'カワムツ', min: 91, max: 205, value: 80 },
  { id: 'oika', name: 'オイカワ', min: 102, max: 181, value: 110 },
  { id: 'ugui', name: 'ウグイ', min: 147, max: 341, value: 140 },
]

export function readFishing(raw) {
  const best = {}
  for (const fish of species) {
    const n = raw?.best?.[fish.id]
    if (Number.isInteger(n) && n >= fish.min && n <= fish.max) best[fish.id] = n
  }
  const count =
    Number.isSafeInteger(raw?.count) && raw.count > 0 ? raw.count : 0
  return { count: Math.max(count, Object.keys(best).length), best }
}

export function recordCatch(save, round) {
  if (round.phase !== 'landed' || round.paid) return
  const { fish, length } = round
  const book = save.fishing
  const win = length > (book.best[fish.id] || 0)
  if (win) book.best[fish.id] = length
  book.count++
  const yen = fish.value + 10 * Math.round((length - fish.min) / 15)
  save.money += yen
  round.paid = { yen, win }
}
