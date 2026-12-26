// The street controller owns walking, the camera, menus and cash. This
// controller only changes crops on actual tool contact.
import { gardens } from './plots.js'
import { createBeds } from './beds.js'
import { createTools } from './tools.js'
import {
  readGardens,
  advance,
  apply,
  recommend,
  target,
  tools,
  crops,
  count,
  growthTime,
} from './rules.js'
export { gardenSites } from './plots.js'

const { hypot, min, max, ceil } = Math
const impact = {
  sickle: 0.917,
  hoe: 0.914,
  plant: 0.871,
  can: 0.986,
  pick: 0.91,
}
const duration = {
  sickle: 1.764,
  hoe: 1.791,
  plant: 1.741,
  can: 1.795,
  pick: 1.749,
}

export function createGardening({
  player,
  hero,
  save,
  persist,
  reward,
  sound,
  notify,
}) {
  const states = (save.gardens = readGardens(save.gardens))
  const beds = createBeds(states),
    rig = createTools(hero, sound)
  let plot,
    action,
    id,
    aim,
    elapsed = 0
  function near() {
    if (plot) return null
    for (const garden of gardens) {
      const dx = player.x - garden.x,
        dz = player.z - garden.z
      if (
        Math.abs(dx * garden.c - dz * garden.s) < 2.724 &&
        Math.abs(dx * garden.s + dz * garden.c) < 2.574
      )
        return garden.site
    }
    return null
  }
  function begin(site = near()) {
    if (!site || site.barn !== near()?.barn || plot || hero.motion.busy)
      return false
    plot = gardens[site.barn]
    id = recommend(states[plot.barn])
    action = aim = null
    notify('手前の一株に向いて、' + tools[id].task, 2090)
    return true
  }
  function end() {
    if (!plot) return false
    if (action) hero.motion.act('')
    rig.hide()
    beds.hide()
    plot = action = aim = id = null
    persist()
    return true
  }
  function select(next) {
    if (!plot || action || !Object.hasOwn(tools, next)) return false
    id = next
    aim = null
    return true
  }
  function menu() {
    if (!plot) return []
    const state = states[plot.barn]
    return Object.entries(tools).map(([key, tool]) => {
      const n = state.cells.filter((s) => s === tool.stage).length
      return {
        id: key,
        name: tool.name,
        label: tool.name + '　' + tool.task + '（' + n + '株）',
      }
    })
  }
  function status() {
    if (!plot) return ''
    const state = states[plot.barn]
    const tool = tools[id]
    const ready = state.cells.filter((n) => n === tool.stage).length
    const done = state.cells.filter((n) => n > tool.stage).length
    if (!ready && id === 'pick' && state.cells.includes(4)) {
      const next = min(
        ...state.age.map((age, i) =>
          state.cells[i] === 4 ? growthTime(i) - age : Infinity,
        ),
      )
      return crops[plot.barn] + '　あと' + max(1, ceil(next)) + '秒で実る'
    }
    return tool.task + '　' + done + ' / ' + count
  }
  function use(yaw = hero.g.rotation.y) {
    if (!plot || action || hero.motion.busy) return false
    const state = states[plot.barn]
    const cell = target(plot.cells, state, id, player, yaw)
    if (!cell) {
      notify('畝に一歩近づいて、株の方を向こう', 1290)
      return false
    }
    const stage = state.cells[cell.i]
    if (stage !== tools[id].stage) {
      const next = Object.values(tools).find((a) => a.stage === stage)
      notify(
        next
          ? 'ここは' + next.task + 'ところ。' + next.name + 'に持ち替えよう'
          : stage === 4
            ? '水やり済み。実るまで少し待とう'
            : 'ここは収穫済みだよ',
        1610,
      )
      return false
    }
    action = { cell, x: player.x, z: player.z, time: 0, hit: false }
    hero.motion.act('cut', cell)
    return true
  }
  function contact() {
    const { barn } = plot,
      state = states[barn]
    const result = apply(state, action.cell.i, id)
    action.hit = true
    if (!result) return
    rig.strike(id)
    if (result === 'harvest') {
      const crop = crops[barn]
      const received = reward({ barn, crop, count, harvests: state.harvests })
      notify(
        crop +
          'を収穫！　' +
          count +
          '株' +
          (received?.money
            ? '　＋¥' + received.money.toLocaleString('ja-JP')
            : ''),
        2990,
      )
      action.complete = true
    }
    persist()
  }
  function update(dt, yaw = hero.g.rotation.y, onFoot = true) {
    elapsed += dt
    let changed = false
    for (const state of states) if (advance(state, dt)) changed = true
    if (changed) persist()
    if (!plot) {
      beds.update(elapsed, player)
      return
    }
    if (!onFoot || hypot(player.x - plot.x, player.z - plot.z) > 6.9) {
      end()
      notify('菜園を離れました。続きはいつでもできます', 1960)
      return
    }
    const state = states[plot.barn]
    if (action) {
      action.time += dt
      if (
        !action.hit &&
        (hypot(player.x - action.x, player.z - action.z) > 0.611 ||
          hero.motion.lift > 0.024)
      ) {
        action = null
        hero.motion.act('')
        notify('株の前で足を止めて作業しよう', 1500)
      } else {
        if (!action.hit && action.time >= impact[id]) contact()
        if (action.time >= duration[id]) {
          if (action.complete) {
            end()
            return
          }
          action = null
          if (!state.cells.includes(tools[id].stage)) {
            id = recommend(state)
            notify('持ち替えた道具　' + tools[id].name, 1510)
          }
        }
      }
    }
    aim = action?.cell ?? target(plot.cells, state, id, player, yaw)
    rig.pose(id, action, state, plot.barn)
    beds.update(elapsed, player, plot, action?.hit ? null : aim, id)
  }
  return {
    near,
    begin,
    end,
    use,
    select,
    status,
    menu,
    update,
    get active() {
      return !!plot
    },
    get busy() {
      return !!action
    },
    get tool() {
      return id ? tools[id].name : ''
    },
  }
}
