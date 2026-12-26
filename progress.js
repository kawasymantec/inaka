import { readFair } from './fair/program.js'
// Persist only known fields. Older saves, a full storage quota or a missing
// feature must never prevent someone from starting the game.
export const key = 'inaka-summer-v1'
export function readProgress(steps, errands) {
  const save = {
    step: 0,
    money: 3000,
    minute: 570,
    extras: [],
    runs: 0,
    errand: '',
    cut: 0,
    fair: readFair(),
  }
  try {
    const item = JSON.parse(localStorage.getItem(key))
    if (!item || typeof item !== 'object') return save
    for (const field of ['step', 'money', 'runs']) {
      if (
        Number.isSafeInteger(item[field]) &&
        item[field] >= 0 &&
        (field !== 'step' || item.step <= steps)
      )
        save[field] = item[field]
    }
    if (
      Number.isFinite(item.minute) &&
      item.minute >= 370 &&
      item.minute < 1210
    )
      save.minute = item.minute
    save.fair = readFair(item.fair)
    if (Array.isArray(item.extras))
      save.extras = errands.filter((title) => item.extras.includes(title))
    if (
      ['回覧板の行方', '夏の草刈り'].includes(item.errand) &&
      errands.includes(item.errand) &&
      !save.extras.includes(item.errand)
    )
      save.errand = item.errand
    if (save.errand === '夏の草刈り' && [1, 2].includes(item.cut))
      save.cut = item.cut
  } catch {}
  return save
}
export function storeProgress(save) {
  try {
    localStorage.setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
