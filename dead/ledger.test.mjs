import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  createNight,
  saveNight,
  loadNight,
  saveKey,
  journal,
  record,
  ending,
  journey,
  random,
  contains,
  getSupply,
  take,
  rescue,
  advanceTime,
} from './ledger.js'
import {
  dawn,
  start,
  villagers,
  gear,
  solved,
  clock,
  clues,
  finale,
} from './records.js'

beforeEach(() => {
  const memory = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem: (k, v) => memory.set(k, v),
      getItem: (k) => memory.get(k),
      removeItem: (k) => memory.delete(k),
    },
  })
})
test('The festival night crosses midnight, the last half hour is the evacuation window', () => {
  const s = createNight()
  const signals = []
  const advance = (n) =>
    advanceTime(s, n, (from, to) => signals.push([from, to]))
  assert.equal(clock(start), '18:30')
  advance(335)
  assert.equal(clock(s.minute), '00:05')
  advance(dawn - s.minute)
  assert.equal(clock(s.minute), '05:30')
  assert.equal(ending(s), '')
  assert.ok(journey(s, { x: 0, z: 0 }, { x: 601, z: 0 }).reason)
  advance(29.9)
  assert.equal(ending(s), '')
  advance(0.11)
  assert.equal(ending(s), 'late')
  assert.equal(signals.length, 4)
  s.flags.broken = true
  advance(60)
  assert.equal(ending(s), '')
  assert.equal(signals.length, 4)
})
test('All seven companions have one-time rewards. Saving just Kiyo suffices for the diagram.', () => {
  const s = createNight()
  assert.equal(rescue(s, 'stranger'), false)
  for (const id of clues) if (id !== 'kiyo') s.flags[id] = true
  assert.equal(solved(s), false)
  assert.ok(rescue(s, 'kiyo'))
  assert.ok(solved(s))
  assert.equal(contains(s, 'hammer'), true)
  assert.equal(s.rescued.length, 1)
  for (const [key] of villagers) {
    rescue(s, key)
    const once = JSON.stringify(s)
    assert.equal(rescue(s, key), false)
    assert.equal(JSON.stringify(s), once)
  }
  assert.ok(contains(s, 'rifle') && contains(s, 'shotgun'))
  assert.equal(s.rescued.length, 7)
  assert.equal(s.pack.cracker, 4)
  s.hp = 10
  assert.ok(take(s, 'kit'))
  assert.equal(s.hp, 88)
})
test('All narrative endings are distinct, and death takes precedence over escape', () => {
  const s = createNight()
  for (const key of [
    'alone',
    'group',
    'all',
    'truth',
    'summer',
    'turned',
    'late',
    'lost',
  ])
    assert.ok(finale[key])
  s.flags.evacuated = true
  assert.equal(ending(s), 'alone')
  rescue(s, 'gen')
  assert.equal(ending(s), 'group')
  s.flags.released = true
  assert.equal(ending(s), 'truth')
  for (const [id] of villagers) rescue(s, id)
  assert.equal(ending(s), 'summer')
  s.flags.released = false
  assert.equal(ending(s), 'all')
  s.poison = 100
  assert.equal(ending(s), 'turned')
  s.hp = 0
  assert.equal(ending(s), 'lost')
})
test('The map accounts for distance, fuel, infection and waves. Medicine is not wasted.', () => {
  const s = createNight(),
    a = { x: 0, z: 0 },
    b = { x: 348, z: -321 }
  const walk = journey(s, a, b)
  assert.equal(walk.reason, '')
  s.riding = 'bike'
  const bike = journey(s, a, b)
  assert.equal(bike.fuel, 0)
  s.riding = 'tractor'
  const motor = journey(s, a, b)
  assert.ok(walk.minutes > bike.minutes && bike.minutes > motor.minutes)
  assert.ok(motor.fuel > 0)
  s.pack.fuel = 0
  assert.ok(journey(s, a, b).reason)
  s.riding = ''
  assert.equal(take(s, 'kit'), '')
  assert.equal(take(s, 'serum'), '')
  s.poison = 99
  assert.ok(journey(s, a, b).reason)
  assert.ok(take(s, 'serum'))
  assert.equal(journey(s, a, b).reason, '')
  s.activeWave = 'fair'
  assert.ok(journey(s, a, b).reason)
  s.activeWave = null
  s.zone = 'kiln'
  assert.ok(journey(s, a, b).reason)
  s.poison = 8
  advanceTime(s, 60)
  assert.ok(s.poison > 8)
  assert.equal(take(s, 'serum'), '')
})
test('Guns, breakable tools and consumables keep their different inventory rules', () => {
  const s = createNight()
  for (const id in gear) {
    getSupply(s, id)
    assert.ok(contains(s, id), id)
  }
  s.wear.rifle = 0
  assert.ok(contains(s, 'rifle'))
  getSupply(s, 'rifle')
  assert.equal(s.wear.rifle, gear.rifle[4])
  s.wear.hammer = 0
  s.pack.bell = 0
  assert.equal(contains(s, 'hammer'), false)
  assert.equal(contains(s, 'bell'), false)
  assert.equal(contains(s, 'hands'), true)
})
test('Resume preserves the RNG, active fight, companions and vehicle. Main story uses a separate key.', () => {
  const s = createNight('story', {}, 194014)
  localStorage.setItem('inaka:main', 'original')
  s.zone = 'kiln'
  s.fight = true
  s.seal = 2
  rescue(s, 'minato')
  s.cars = ['truck', 'bike'].map((id, i) => ({
    id,
    x: 11,
    z: 3 * i,
    hp: 15,
    yaw: 0.08,
  }))
  s.crew = villagers.map(([id], i) => ({ id, x: 10, z: 5 * i, yaw: 1.3 }))
  s.enemies.push({
    id: 81,
    type: 'keeper',
    hp: 391,
    weak: true,
    x: 0,
    z: 1,
    y: 0,
    yaw: 0,
    progress: 0.6,
    span: 2,
  })
  assert.equal(saveNight(s), true)
  const restored = loadNight()
  assert.deepEqual(restored, s)
  assert.equal(random(restored), random(s))
  for (const change of [
    { cars: [] },
    { crew: [null] },
    { pack: { stone: 5 } },
    { riding: 'tractor' },
    { enemies: [] },
    { enemies: [null] },
    { flags: null },
    { drops: [{}] },
    { visited: null },
  ]) {
    saveNight({ ...s, ...change })
    assert.equal(loadNight(), null)
  }
  saveNight(null)
  assert.equal(loadNight(), null)
  assert.equal(localStorage.getItem('inaka:main'), 'original')
  localStorage.setItem(saveKey, '{')
  assert.equal(loadNight(), null)
  saveNight({ ...s, mode: 'x' })
  assert.equal(loadNight(), null)
  saveNight({ ...s, player: { x: null, z: 7 } })
  assert.equal(loadNight(), null)
})
test('Challenges unlock only on surviving, preserve personal bests and use an independent clock', () => {
  const s = createNight()
  localStorage.setItem(
    saveKey + ':journal',
    JSON.stringify({ best: { bad: { kills: '<tag>' } }, ends: ['lost'] }),
  )
  assert.deepEqual(journal().best, {})
  record(s, 'lost')
  assert.ok(!journal().unlocked)
  record(s, 'group')
  record(s, 'group')
  assert.equal(journal().unlocked, true)
  assert.deepEqual(journal().ends, ['lost', 'group'])
  for (const mode of ['siege', 'purge', 'endless']) {
    const game = createNight(mode),
      before = game.minute
    advanceTime(game, 1200)
    assert.equal(game.minute, before)
    assert.equal(ending(game), '')
    game.wave = 4
    game.kills = 21
    record(game, 'lost')
    game.wave = 2
    record(game, 'lost')
    assert.equal(journal().best[mode].wave, 4)
  }
})
test('Custom controls change the actual duration, pressure and infection state', () => {
  const s = createNight('custom', { rate: 1, infection: false, pressure: 0.55 })
  assert.equal(s.infection, false)
  assert.equal(s.pressure, 0.55)
  assert.equal((dawn - start) / s.rate, 660)
  assert.equal((dawn - start) / createNight().rate, 1320)
  assert.ok(createNight('nightmare').hard)
})
