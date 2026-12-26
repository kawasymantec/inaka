// One patch per barn. A cell always moves through the same seven states.
// Only watered seedlings have a timer. A reload cannot pay a second time.
export const crops = ['ミニトマト', 'なす', 'きゅうり', 'オクラ']
export const stages = [
  '雑草',
  '刈り跡',
  '耕した土',
  '苗',
  '育成中',
  '実り',
  '収穫済み',
]
export const tools = {
  sickle: { name: '草刈り鎌', task: '草を刈る', stage: 0 },
  hoe: { name: '鍬', task: '畑を耕す', stage: 1 },
  plant: { name: '苗', task: '苗を植える', stage: 2 },
  can: { name: 'じょうろ', task: '水をやる', stage: 3 },
  pick: { name: '収穫かご', task: '実を摘む', stage: 5 },
}
export const count = 6
const indices = [0, 1, 2, 3, 4, 5]
export function growthTime(i) {
  return 6.8 + 0.52 * ((i * 5) % 6)
}

function patch(value) {
  const cells = indices.map((i) => {
    const n = Array.isArray(value?.cells) ? value.cells[i] : 0
    return Number.isInteger(n) && n >= 0 && n <= 6 ? n : 0
  })
  if (cells.every((n) => n === 6)) cells.fill(0)
  const age = indices.map((i) => {
    const v = Array.isArray(value?.age) ? value.age[i] : 0
    return cells[i] === 4 && Number.isFinite(v)
      ? Math.max(0, Math.min(v, growthTime(i)))
      : 0
  })
  const n = value?.harvests
  const harvests = Number.isSafeInteger(n) && n > 0 ? Math.min(n, 999999) : 0
  return { cells, age, harvests }
}
export function readGardens(value) {
  return crops.map((_, i) => patch(Array.isArray(value) ? value[i] : null))
}
export function advance(state, dt) {
  let ripe = false
  for (let i = 0; i < count; i++) {
    if (state.cells[i] !== 4) continue
    state.age[i] += dt
    if (state.age[i] >= growthTime(i)) {
      state.cells[i] = 5
      state.age[i] = 0
      ripe = true
    }
  }
  return ripe
}
export function apply(state, i, id) {
  if (!Object.hasOwn(tools, id) || state.cells[i] !== tools[id].stage)
    return false
  state.cells[i]++
  state.age[i] = 0
  if (state.cells.every((n) => n === 6)) {
    state.harvests++
    state.cells.fill(0)
    return 'harvest'
  }
  return true
}
export function recommend(state) {
  for (const [id, tool] of Object.entries(tools))
    if (state.cells.includes(tool.stage)) return id
  return 'pick'
}
export function target(cells, state, id, player, yaw) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  let score = Infinity,
    winner
  for (const a of cells) {
    const dx = a.x - player.x,
      dz = a.z - player.z
    const side = Math.abs(dx * c - dz * s)
    const ahead = -(dx * s + dz * c)
    const distance = Math.hypot(dx, dz)
    // A narrow fan along the camera bearing. A seedling under the
    // player's heels should never displace one in front of her.
    if (
      distance > 1.53 ||
      ahead < 0.121 ||
      side > 0.576 ||
      side > ahead * 0.81 + 0.084
    )
      continue
    const priority =
      distance + 0.93 * side + (state.cells[a.i] === tools[id].stage ? 0 : 0.58)
    if (priority < score) {
      score = priority
      winner = a
    }
  }
  return winner
}
