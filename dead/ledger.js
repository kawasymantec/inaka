import {
  titles,
  start,
  dawn,
  gear,
  guns,
  toss,
  itemName,
  saved,
  allSaved,
  clamp,
  dist,
  nightStory,
  vehicles,
  finale,
  villagers,
  records,
  mutants,
  purgeSites,
  supplies,
} from './records.js'

export const saveKey = 'inaka:three-knocks:1',
  scoresKey = saveKey + ':journal'
export function createNight(
  mode = 'story',
  options = {},
  seed = (Math.random() * 2147483647) | 0,
) {
  const hard = mode === 'nightmare',
    challenge = !nightStory({ mode })
  const s = {
    version: 1,
    mode,
    seed,
    hard,
    pressure: hard ? 1.37 : mode === 'custom' ? (options.pressure ?? 1) : 1,
    infection: mode !== 'custom' || options.infection !== false,
    rate: mode === 'custom' ? (options.rate ?? 0.5) : 0.5,
    time: 0,
    minute: challenge ? 1430 : start,
    flags: {},
    visited: [],
    read: [],
    target: 'home',
    kills: 0,
    headshots: 0,
    hp: 100,
    poison: 0,
    stamina: 100,
    light: 100,
    torch: false,
    weapon: 'cane',
    wear: { hands: 0, cane: 64 },
    pack: {
      stone: 5,
      kit: hard ? 1 : 2,
      serum: hard ? 0 : 1,
      wood: hard ? 2 : 4,
      torch: 2,
      cracker: 1,
      fuel: 90,
      rounds: 0,
      shells: 0,
      bell: 0,
      bottle: 1,
    },
    player: { x: 0, z: 0, yaw: 0, pitch: 0.16 },
    rescued: [],
    crew: [],
    cars: [],
    riding: '',
    barricades: [],
    drops: [],
    zone: 'village',
    next: 1,
    wave: 0,
    waveAt: 14,
    fight: false,
    door: 0,
    seal: 3,
    cleared: [],
    enemies: [],
    cooldowns: {},
  }
  if (challenge || mode === 'custom') {
    s.wear.shotgun = 2
    s.weapon = 'shotgun'
    Object.assign(s.pack, { shells: 16, kit: 4, wood: 7, torch: 5, bell: 2 })
    if (mode === 'purge') s.target = 'fair'
  }
  return s
}
export function random(s) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export function getSupply(s, id, n = 1) {
  if (gear[id] && !toss.includes(id)) {
    if (guns.includes(id) && id in s.wear)
      s.pack[id === 'rifle' ? 'rounds' : 'shells'] += gear[id][4]
    s.wear[id] = gear[id][4]
    return itemName(id)
  }
  s.pack[id] = (s.pack[id] || 0) + n
  return itemName(id) + ' ×' + n
}
export function contains(s, id) {
  return toss.includes(id)
    ? s.pack[id] > 0
    : id in s.wear && (guns.includes(id) || id === 'hands' || s.wear[id] > 0)
}
export function advanceTime(s, minutes, signal) {
  const before = s.minute
  if (!nightStory(s)) return
  s.minute += minutes
  if (s.poison >= 1)
    s.poison = clamp(s.poison + minutes * (s.hard ? 0.19 : 0.105), 0, 100)
  if (!s.flags.broken) signal?.(before, s.minute)
}
export function ending(s) {
  if (s.hp <= 0) return 'lost'
  if (s.poison >= 100) return 'turned'
  if (s.flags.released) return allSaved(s) ? 'summer' : 'truth'
  if (s.flags.evacuated)
    return allSaved(s) ? 'all' : s.rescued.length ? 'group' : 'alone'
  if (s.flags.secure) return 'cleared'
  if (nightStory(s) && s.minute >= dawn + 30 && !s.flags.broken) return 'late'
  return ''
}
export function rescue(s, id) {
  if (saved(s, id)) return false
  const def = villagers.find((a) => a[0] === id)
  if (!def) return false
  s.rescued.push(id)
  switch (id) {
    case 'gen':
      s.pack.wood += 3
      break
    case 'kiyo':
      getSupply(s, 'hammer')
      s.pack.torch++
      s.flags.kiyo = true
      break
    case 'chinatsu':
      s.pack.kit += 2
      s.pack.serum++
      break
    case 'minato':
      s.pack.cracker += 3
      break
    case 'shu':
      getSupply(s, 'rifle')
      s.pack.rounds += 16
      break
    case 'cop':
      getSupply(s, 'shotgun')
      s.pack.shells += 10
      break
  }
  return true
}
export function take(s, id) {
  if (!s.pack[id]) return ''
  if (id === 'kit' && s.hp < 100)
    s.hp = clamp(s.hp + (saved(s, 'chinatsu') ? 78 : 55), 0, 100)
  else if (id === 'serum' && s.poison > 0) s.poison = 0
  else if (id === 'torch' && s.light < 99) {
    s.light = 100
    s.torch = true
  } else return ''
  s.pack[id]--
  return {
    kit: '傷を手当てした',
    serum: '感染を抑えた',
    torch: '電池を交換した',
  }[id]
}
// Travel is a tactical retreat along the valley. It costs game time (including
// infection) and never bypasses a door, a boss or the evacuation countdown.
export function journey(s, from, to) {
  const d = dist(from, to),
    ride = !!s.riding && s.riding !== 'bike',
    fuel = ride ? Math.ceil(d / 60) : 0
  const minutes = Math.ceil(4 + d / (ride ? 37 : s.riding ? 24 : 16))
  let reason = ''
  if (s.zone !== 'village' || s.mode === 'siege' || s.fight || s.activeWave)
    reason = '今は移動できない'
  else if (d < 15) reason = 'すぐ近くにいる'
  else if (fuel > s.pack.fuel) reason = '燃料が足りない'
  else if (nightStory(s) && s.minute + minutes >= dawn + 30 && !s.flags.broken)
    reason = '救援車の出発に間に合わない'
  else if (s.poison > 0 && s.poison + (s.hard ? 0.19 : 0.105) * minutes >= 100)
    reason = '先に血清を使おう'
  return { minutes, fuel, reason }
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
// Validate before mounting the renderer. A truncated local save should not
// keep the player from starting a new night or returning to the main game.
const finite = Number.isFinite
const known = (catalog, id) =>
  typeof id === 'string' && Object.hasOwn(catalog, id)
const coord = (p) => p && finite(p.x) && finite(p.z)
const list = (a, test) => Array.isArray(a) && a.every(test)
const stats = (o) =>
  !!o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.values(o).every(finite)
const goods = (o) =>
  stats(o) && Object.keys(o).every((k) => known(gear, k) || known(supplies, k))
export function loadNight() {
  const s = read(saveKey)
  if (
    s?.version !== 1 ||
    !known(titles, s.mode) ||
    !known(gear, s.weapon) ||
    !['village', 'kiln'].includes(s.zone)
  )
    return null
  if (
    !coord(s.player) ||
    !finite(s.player.yaw) ||
    !finite(s.player.pitch) ||
    !stats(s.cooldowns) ||
    !s.flags ||
    typeof s.flags !== 'object' ||
    !Object.values(s.flags).every((v) => typeof v === 'boolean') ||
    !goods(s.pack) ||
    !goods(s.wear) ||
    !Object.keys(supplies).every((k) => finite(s.pack[k])) ||
    ![
      s.seed,
      s.minute,
      s.time,
      s.wave,
      s.waveAt,
      s.poison,
      s.hp,
      s.stamina,
      s.light,
      s.pressure,
      s.rate,
      s.kills,
      s.headshots,
      s.next,
      s.door,
      s.seal,
    ].every(finite) ||
    s.rate <= 0 ||
    s.pressure <= 0 ||
    s.hp <= 0 ||
    s.poison >= 100
  )
    return null
  if (
    !list(
      s.cars,
      (v) => coord(v) && known(vehicles, v.id) && finite(v.yaw) && finite(v.hp),
    ) ||
    !['truck', 'bike', s.riding].every(
      (id) => !id || s.cars.some((v) => v.id === id),
    ) ||
    !list(
      s.barricades,
      (b) => coord(b) && [b.hp, b.max, b.c, b.s, b.w, b.d, b.y].every(finite),
    ) ||
    !list(
      s.enemies,
      (a) =>
        coord(a) &&
        known(mutants, a.type) &&
        [a.id, a.hp, a.y, a.yaw, a.progress, a.span].every(finite),
    ) ||
    !list(s.drops, (d) => coord(d) && goods(d.goods)) ||
    !list(
      s.crew,
      (n, i) => coord(n) && n.id === villagers[i]?.[0] && finite(n.yaw),
    ) ||
    s.crew.length !== (nightStory(s) ? villagers.length : 0) ||
    !list(s.rescued, (id) => s.crew.some((n) => n.id === id)) ||
    !list(s.read, (id) => known(records, id)) ||
    !list(s.visited, (id) => typeof id === 'string') ||
    !list(s.cleared, (id) => purgeSites.includes(id)) ||
    (s.rocks && !list(s.rocks, coord)) ||
    (s.surface && !coord(s.surface)) ||
    (s.fight && !s.enemies.some((a) => a.type === 'keeper' && a.hp > 0))
  )
    return null
  if (!contains(s, s.weapon)) s.weapon = contains(s, 'cane') ? 'cane' : 'hands'
  return s
}
export function saveNight(s) {
  return write(saveKey, s)
}
export function journal() {
  const j = read(scoresKey)
  if (
    !list(j?.ends, (id) => known(finale, id)) ||
    !j.best ||
    typeof j.best !== 'object' ||
    Array.isArray(j.best)
  )
    return { ends: [], best: {} }
  const best = Object.fromEntries(
    Object.entries(j.best).filter(
      ([k, v]) =>
        known(titles, k) &&
        v &&
        [v.kills, v.time, v.wave, v.rescued].every(finite),
    ),
  )
  return { best, ends: [...new Set(j.ends)], unlocked: !!j.unlocked }
}
export function record(s, result) {
  const j = journal()
  if (!j.ends.includes(result) && finale[result]) j.ends.push(result)
  if (['alone', 'group', 'all', 'truth', 'summer'].includes(result))
    j.unlocked = true
  const b = (j.best[s.mode] ??= { kills: 0, time: 0, rescued: 0, wave: 0 })
  b.kills = Math.max(b.kills, s.kills)
  b.time = Math.max(b.time, Math.floor(s.time))
  b.rescued = Math.max(b.rescued, s.rescued.length)
  b.wave = Math.max(b.wave, s.wave)
  return write(scoresKey, j)
}
