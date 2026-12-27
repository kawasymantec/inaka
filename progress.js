import { readTale } from './tale/chronicle.js'
import { readCollection } from './shops/catalog.js'
import { readDisplay } from './haruHome/display.js'
import { readFair } from './fair/program.js'
import { readFarmBest } from './farming/earnings.js'
import { readFarmPlot } from './farming/rules.js'
import { readBugs } from './bugs/record.js'
import { wildSites } from './wildlife/sites.js'
import { readFishing } from './fishing/record.js'
import { readGardens } from './gardening/rules.js'
function readQuarry(raw) {
  return Object.fromEntries(
    wildSites.map(({ id }) => {
      const count = raw?.[id]
      return [id, Number.isSafeInteger(count) && count > 0 ? count : 0]
    }),
  )
}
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
    pots: [],
    farmBest: readFarmBest(),
    farmPlot: null,
    gardens: readGardens(),
    fishing: readFishing(),
    bugs: readBugs(),
    quarry: readQuarry(),
    display: readDisplay(),
    visitedHome: false,
    hakujiCleared: false,
    tale: readTale(),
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
    save.tale = readTale(item.tale, save.step)
    save.fair = readFair(item.fair)
    save.pots = readCollection(item.pots)
    save.farmBest = readFarmBest(item.farmBest)
    save.farmPlot = readFarmPlot(item.farmPlot)
    save.gardens = readGardens(item.gardens)
    save.fishing = readFishing(item.fishing)
    save.bugs = readBugs(item.bugs)
    save.quarry = readQuarry(item.quarry)
    save.display = readDisplay(item.display, save.pots)
    save.hakujiCleared = item.hakujiCleared === true
    save.visitedHome = item.visitedHome === true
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
