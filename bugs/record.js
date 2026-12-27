// Measurements are kept as whole millimetres. Winged insects are measured
// at full span, the two tree dwellers from front to back.
export const species = [
  {
    id: 'swallowtail',
    name: 'ナミアゲハ',
    min: 74,
    max: 114,
    measure: '開張',
    hint: '窯元通りや草地。ふわりと向きを変えるときを狙う。',
  },
  {
    id: 'skimmer',
    name: 'シオカラトンボ',
    min: 70,
    max: 83,
    measure: '開張',
    hint: '鍋島藩窯橋の浅瀬や水田で、空中に止まるのを待つ。',
  },
  {
    id: 'cicada',
    name: 'アブラゼミ',
    min: 52,
    max: 66,
    measure: '頭から翅先',
    hint: '窯元通りから西の木立へ。目の高さの幹を探す。',
  },
  {
    id: 'beetle',
    name: 'カブトムシ',
    min: 48,
    max: 84,
    measure: '角を含む体長',
    hint: '関所跡の田んぼ脇など、木陰の低い幹にいる。',
  },
]

export function readBugs(raw) {
  const book = {}
  for (const { id, min, max } of species) {
    const count = raw?.[id]?.count,
      best = raw?.[id]?.best
    if (
      Number.isSafeInteger(count) &&
      count > 0 &&
      Number.isInteger(best) &&
      best >= min &&
      best <= max
    )
      book[id] = { count, best }
  }
  return book
}

export function collect(save, kind, size) {
  const { id } = species[kind]
  const last = save.bugs[id]
  const fresh = !last,
    record = fresh || size > last.best
  save.bugs[id] = {
    count: (last?.count ?? 0) + 1,
    best: record ? size : last.best,
  }
  const complete = fresh && species.every(({ id }) => save.bugs[id])
  const yen = fresh ? (complete ? 600 : 100) : 0
  save.money += yen
  return { fresh, record, complete, yen }
}
