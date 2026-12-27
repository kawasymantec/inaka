import { readHunt, motif as sakura } from '../hunt/record.js'

// Only this small record is persistent. No camera, mesh, timers or half-finished
// puzzles are restored. A saved stage always starts at a playable checkpoint.
export const patterns = ['楓', '千鳥', '蓮', sakura]
export const routes = ['hearth', 'night', 'time']
export const chapters = { hearth: 1, night: 4, time: 5 }
const known = (list, values) =>
  values.filter((v) => Array.isArray(list) && list.includes(v))
const stageOf = (n, limit) =>
  Number.isInteger(n) && n > 0 && n <= limit ? n : 0

export function readTale(raw, step = 0) {
  const hunt = readHunt(raw?.hunt)
  const motifs = known(raw?.motifs, patterns)
  if (hunt.rewarded && !motifs.includes(sakura)) motifs.push(sakura)
  if (motifs.includes(sakura)) hunt.rewarded = true
  const unlocked = step >= 5 && motifs.length >= 3
  const selected =
    unlocked && motifs.includes(raw?.selected) ? raw.selected : ''
  const route =
    step === 5 && selected && routes.includes(raw?.route) ? raw.route : ''
  const endings =
    unlocked && (step === 6 || raw?.hung === true)
      ? known(raw?.endings, routes)
      : []
  return {
    hunt,
    motifs,
    east: motifs.includes('楓') ? 2 : stageOf(raw?.east, 1),
    north: motifs.includes('蓮') ? 2 : stageOf(raw?.north, 1),
    focus:
      step === 5 &&
      !route &&
      patterns.includes(raw?.focus) &&
      !motifs.includes(raw.focus)
        ? raw.focus
        : '',
    selected,
    // Before the finish was saved, the current set of motifs determined it.
    // A stored false must survive a later visit to the mountain.
    selectedGold:
      !!route &&
      motifs.length === 4 &&
      (raw.selectedGold === undefined || raw.selectedGold === true),
    route,
    stage: route ? stageOf(raw?.stage, chapters[route]) : 0,
    endings,
    freeYoung: endings.includes('time') && raw?.freeYoung === true,
    // Older saves could go straight from Kiyo to Chinatsu. They may still
    // finish that evening and start the added chapters at their leisure.
    legacy: step === 5 && !route && (raw == null || raw.legacy === true),
    hung: step === 6 || (step === 5 && raw?.hung === true),
    display:
      patterns.includes(raw?.display) && motifs.includes(raw.display)
        ? raw.display
        : '',
    gold: motifs.length === 4 && raw?.gold === true,
  }
}
export const ready = (s) =>
  s.legacy || (!!s.route && s.stage === chapters[s.route])
// The mystery's dialogue and clues depend on the time slip, not the outfit.
export const isYoung = (s) =>
  s?.route === 'time' && s.stage > 0 && s.stage < chapters.time
export const canSwitchAge = (s) =>
  s.route !== 'time' && s.endings.includes('time')
export const looksYoung = (s) => isYoung(s) || (canSwitchAge(s) && s.freeYoung)
export const lockedHour = (s) =>
  s.route === 'night' ? 1196 : s.route === 'time' ? 1087 : 0

export function study(s, name) {
  if (s.route || !patterns.includes(name) || s.motifs.includes(name))
    return false
  s.focus = name
  s.legacy = false
  return true
}
export function collect(s, name) {
  if (!patterns.includes(name) || s.motifs.includes(name) || name === sakura)
    return false
  s.motifs.push(name)
  if (name === '楓') s.east = 2
  if (name === '蓮') s.north = 2
  if (s.focus === name) s.focus = ''
  return true
}
export function chooseRoute(s, route, name) {
  if (
    s.route ||
    !routes.includes(route) ||
    s.motifs.length < 3 ||
    !s.motifs.includes(name)
  )
    return false
  s.route = route
  s.selected = name
  s.selectedGold = s.motifs.length === 4
  s.focus = ''
  s.stage = 0
  s.legacy = false
  return true
}
export function advance(s, route, next) {
  if (
    !routes.includes(route) ||
    s.route !== route ||
    next !== s.stage + 1 ||
    next > chapters[route]
  )
    return false
  s.stage = next
  return true
}
export function resetEvening(s) {
  s.selected = ''
  s.selectedGold = false
  s.route = ''
  s.stage = 0
  s.legacy = false
  s.focus = ''
}
export function hang(s) {
  if (!ready(s)) return false
  if (s.route) {
    if (!s.endings.includes(s.route)) s.endings.push(s.route)
    s.display = s.selected
    s.gold = s.selectedGold
  }
  const first = !s.hung
  s.hung = true
  resetEvening(s)
  return first
}
