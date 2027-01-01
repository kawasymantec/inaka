import { spot, floor as home } from '../haruHome/plot.js'
import {
  collides,
  carBlocked,
  vehicleBody,
  intersects,
  overlaps,
} from '../collision.js'
import { galleries } from '../gallery.js'
import { barnDoors } from '../farmyards.js'
import { fallsPoint } from '../fallsProfile.js'
import { shopAt } from '../terrain.js'
import { shrine } from '../shrine.js'
import { memorial } from '../memorial.js'
import { hunter } from '../hunt/site.js'
import { footLevel, fordDepth } from '../wading.js'
import { kilnSites, kilnBlocked } from './kilnSpace.js'
import {
  dist,
  pos,
  villagers,
  vehicles,
  heading,
  nightStory,
  dawn,
} from './records.js'
const { cos, sin, PI } = Math
export const at = (x, z) => ({ x, z })
export const above = (p) => footLevel(p.x, p.z)
export function offset(p, d, yaw = p.yaw) {
  return at(p.x - sin(yaw) * d, p.z - cos(yaw) * d)
}
export function nearPoint(
  p,
  valid,
  start = 0,
  end = 12,
  turn = 0,
  step = 0.44,
) {
  if (start === 0 && valid(p)) return pos(p)
  for (let r = start || step; r <= end; r += step) {
    const n = Math.min(48, Math.ceil((6.28 * r) / step))
    for (let j = 0; j < n; j++) {
      const pt = offset(p, r, turn + (2 * PI * j) / n)
      if (valid(pt)) return pt
    }
  }
}
export function accessible(p, r = 0.43) {
  return !collides(p.x, p.z, r) && fordDepth(p.x, p.z) < 0.08
}
export function safe(p, r = 0.43) {
  return nearPoint(p, (q) => accessible(q, r)) || pos(p)
}
export function vehicleBox(v) {
  const b = vehicleBody(v.x, v.z, v.yaw)
  if (v.id === 'bike') {
    b.w = 0.32
    b.d = 0.9
  }
  if (v.id === 'tractor') {
    b.w = 1.05
    b.d = 2.21
  }
  if (v.id === 'combine') {
    b.w = 1.31
    b.d = 2.47
  }
  return b
}
// Heading of the first stretch of the prefectural road north of the checkpoint.
const laneYaw = Math.atan2(5.8, 11.9)
export const shuttle = {
  x: 61.06,
  z: -88.5,
  s: Math.sin(laneYaw),
  c: Math.cos(laneYaw),
  w: 0.96,
  d: 2.28,
  yaw: laneYaw,
}
export const arrived = (s) =>
  s.minute >= dawn && nightStory(s) && !s.flags.broken
export function clearRoad(v, cars = [], s = null) {
  const b = vehicleBox(v)
  return (
    !(s && arrived(s) && intersects(b, shuttle)) &&
    !carBlocked(b) &&
    !shopAt(v.x, v.z, 0.18) &&
    !cars.some((q) => q.id !== v.id && intersects(b, vehicleBox(q)))
  )
}
export function parking(id, p, yaw, cars, s = null) {
  for (let i = 0; i < 8; i++) {
    const a = yaw + (i * PI) / 8
    const q = nearPoint(
      p,
      (pt) => clearRoad({ ...pt, yaw: a, id }, cars, s),
      0,
      8,
      0,
      0.85,
    )
    if (q) return { ...q, yaw: a }
  }
}
export function blocked(s, x, z, r = 0.285, ignoreCars = false) {
  if (s.zone === 'kiln') return kilnBlocked(x, z, r, s.door)
  if (collides(x, z, r, false, null, true)) return true
  if (arrived(s) && overlaps(x, z, shuttle, r)) return true
  if (
    !ignoreCars &&
    s.cars.some(
      (v) =>
        Math.abs(x - v.x) < 4 &&
        Math.abs(z - v.z) < 4 &&
        overlaps(x, z, vehicleBox(v), r),
    )
  )
    return true
  return s.barricades.some((b) => b.hp > 0 && overlaps(x, z, b, r))
}
export function escapeFrom(s, v) {
  return nearPoint(
    v,
    (p) => !blocked(s, p.x, p.z, 0.38) && accessible(p),
    v.id === 'bike' ? 0.84 : 1.27,
    6.25,
    v.yaw - PI / 2,
    0.24,
  )
}
export const interior = (p) => shopAt(p.x, p.z)
export const doorOf = (f) => ({
  x: f.x,
  z: f.z,
  y: f.y,
  s: f.s,
  c: f.c,
  w: f.home ? 0.979 : 1.08,
  d: 0.16,
  home: !!f.home,
})
export function barrierAt(s, f) {
  return f && s.barricades.find((b) => dist(b, f) < 0.4 && b.hp > 0)
}
export const surfaceSites = () => ({
  home: [
    'ハルの家',
    spot(0, 2.34),
    '戸口で板を打ち付けると、中で時間を進められる。',
  ],
  fair: ['まつり広場', at(51.8, -10.8), '落ちた風鈴に青い三本線がある。'],
  steps: ['登り窯', at(6, 234), '記念風鈴を焼いた清がいる。'],
  gate: [
    '関所跡',
    at(64.6, -84),
    '救援車は午前五時半。関所の人別帳が残っている。',
  ],
  memorial: ['陶工無縁塔', memorial, '供養塔の下に、名前の消えた墓誌。'],
  barn: ['北の納屋', barnDoors[3], '裏窯で働いた窯番の子孫が守ってきた日記。'],
  shrine: ['岳神社', shrine, '風鈴の絵を解いたら、石段の上で書付を探す。'],
  falls: ['木立の二段滝', fallsPoint(10, 2.39), '滝の奥で石を叩く音がする。'],
  lane: ['窯元通り', at(85.8, 69.4), '源の仕事場。戸締まりの材料もある。'],
  park: ['鍋島藩窯公園', at(32, 181), '花火の音で群れを遠ざけられる。'],
  wheel: ['水車小屋', at(46.3, 192.9), '川に近づくときは水面に注意。'],
  hut: ['西の見張り場', hunter, '猟師がここで誰かを待っている。'],
  shed: ['関所跡の納屋', barnDoors[0], 'コンバインと予備の燃料。'],
  farm: ['東の納屋', barnDoors[1], 'トラクターと農具。'],
  bridge: ['鍋島藩窯橋', at(72.8, 24.3), '石橋のたもとに避難袋が置いてある。'],
})
export const below = {
  entry: ['裏窯入口', kilnSites.entry],
  exit: ['滝に戻る', kilnSites.exit],
  desk: ['作業台', kilnSites.clue],
  wall: ['石壁の封印', kilnSites.wall],
  winch: ['巻き上げ機', kilnSites.winch],
  ashes: ['十七人の跡', kilnSites.ashes],
}
export const peopleAt = [
  'lane',
  'wheel',
  'steps',
  'park',
  'fair',
  'hut',
  'gate',
]
export const evidence = {
  chime: 'fair',
  ledger: 'gate',
  barn: 'barn',
  memorial: 'memorial',
  shrine: 'shrine',
}
const outdoors = [
  ['truck', 88.4, 64.1, -2.72],
  ['bike', 79.28, 58.58, -0.058],
  ['tractor', -180, -394, 1.96],
  ['combine', 0.8, -157, -0.23],
]
export function buildSites() {
  const sites = {}
  for (const [key, [name, p, hint]] of Object.entries(surfaceSites()))
    sites[key] = { id: key, name, hint, ...safe(p, 0.48) }
  for (const [key, [name, p]] of Object.entries(below))
    sites[key] = { id: key, name, ...p, below: true }
  return sites
}
export function populate(s, sites) {
  for (const [id, x, z, yaw] of outdoors) {
    const p = parking(id, at(x, z), yaw, s.cars)
    if (p) s.cars.push({ id, ...p, hp: vehicles[id][3] })
  }
  if (nightStory(s))
    for (const [i, [id]] of villagers.entries()) {
      const site = peopleAt[i],
        p = sites[site],
        q =
          nearPoint(
            p,
            (q) => accessible(q) && !blocked(s, q.x, q.z, 0.43),
            1.52,
            6,
            i * 0.57,
          ) || p
      s.crew.push({ id, site, ...pos(q), yaw: heading(q, p), order: 'help' })
    }
  const put = (p, goods, delta = 1.4, t = 0, underground = false) => {
    const q = nearPoint(
      p,
      (q) =>
        underground
          ? !kilnBlocked(q.x, q.z, 0.22, 0)
          : accessible(q, 0.27) &&
            !blocked(s, q.x, q.z, 0.24) &&
            !s.crew.some((n) => dist(q, n) < 0.82) &&
            !s.drops.some((n) => dist(q, n) < 0.86),
      delta,
      delta + 4,
      t,
    )
    if (q) s.drops.push({ id: s.next++, ...q, goods, below: underground })
  }
  const stash = [
    ['home', { broom: 1, wood: 2, kit: 1 }],
    ['fair', { bell: 2, bottle: 3, kit: 1 }],
    ['steps', { hammer: 1, torch: 1, wood: 2 }],
    ['gate', { shotgun: 1, shells: 8, serum: 1 }],
    ['memorial', { serum: 1, stone: 4, torch: 1 }],
    ['barn', { saw: 1, fuel: 36, kit: 2, rounds: 7 }],
    ['shrine', { torch: 2, kit: 1, serum: 1 }],
    ['falls', { rifle: 1, rounds: 10, hammer: 1, kit: 2 }],
    ['lane', { sickle: 1, wood: 2, kit: 1 }],
    ['park', { cracker: 2, fuel: 17, serum: 1 }],
    ['wheel', { hoe: 1, kit: 2, torch: 1 }],
    ['hut', { rifle: 1, rounds: 18, serum: 1 }],
    ['shed', { sickle: 1, wood: 3, fuel: 36 }],
    ['farm', { hoe: 1, fuel: 34, kit: 1 }],
    ['bridge', { bottle: 2, kit: 1, shotgun: 1, shells: 5 }],
  ]
  for (const [i, [key, goods]] of stash.entries()) {
    if (key === 'home') put(spot(-0.18, 3.89), goods, 0)
    else put(sites[key], goods, 1.27, 0.9 * i)
  }
  put(spot(0.14, -2.25), { shotgun: 1, shells: 6, torch: 1 }, 0)
  put(offset(spot(0, 0), -6), { sickle: 1, bell: 2 }, 0)
  for (const [i, f] of galleries.entries()) {
    const key = [
      'kit',
      'torch',
      'wood',
      'serum',
      'rounds',
      'shells',
      'bottle',
      'stone',
    ][i % 8]
    put(
      at(f.x - f.s * 1.03, f.z - f.c * 1.03),
      { [key]: [1, 2, 2, 1, 6, 4, 2, 4][i % 8] },
      0,
    )
  }
  put(at(0.95, 27.3), { hammer: 1, kit: 2, shells: 12, torch: 2 }, 0, 0, true)
  put(at(-5.38, 5.33), { shotgun: 1, shells: 8, serum: 1 }, 0, 0, true)
  put(at(6.29, -3.63), { kit: 2, rounds: 12 }, 0, 0, true)
  if (s.mode === 'siege' || s.mode === 'endless')
    put(
      spot(-0.2, -0.95),
      { rifle: 1, rounds: 28, shells: 14, wood: 5, kit: 2 },
      0,
    )
  s.player = {
    ...pos(sites.home),
    yaw: home.yaw ?? Math.atan2(home.s, home.c) + PI,
    pitch: 0.16,
  }
}
export function displaySites(s, sites) {
  return Object.values(sites).filter(
    (v) =>
      !!v.below === (s.zone === 'kiln') &&
      (v.id !== 'falls' || s.flags.map) &&
      (v.id !== 'shrine' || s.flags.map || s.visited.includes('shrine')) &&
      (v.id !== 'ashes' || s.door > 0.83),
  )
}
export function currentSite(p, sites, under) {
  let closest = null,
    r = Infinity
  for (const v of Object.values(sites))
    if (!!v.below === under) {
      const d = dist(p, v)
      if (d < r) {
        r = d
        closest = v
      }
    }
  return { site: closest, d: r }
}
