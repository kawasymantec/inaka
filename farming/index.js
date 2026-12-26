import { T, scene, ground } from '../engine.js'
import { pads } from '../farmyards.js'
import { bayPositions } from '../farmMachines.js'
import { plots } from './plots.js'
import { createMachine } from './machine.js'
import { farmHud } from './hud.js'
import { bed } from './bed.js'
import { headland, beginTurn } from './turns.js'
import {
  equipment,
  goal,
  fieldState,
  machineState,
  pack,
  readFarmPlot,
  score,
  progress,
  drive,
  nextPass,
  liftMark,
} from './rules.js'

const { cos, sin, abs, min, max, hypot, atan2 } = Math
function list(barn) {
  if (!pads[barn]) return []
  const [x, z, r] = pads[barn]
  const { tractor, other, planter } = bayPositions(barn)
  return [tractor, other].map(([u, v, offset], i) => {
    const kind = !i ? 'tractor' : planter ? 'planter' : 'cultivator'
    const { name } = equipment[kind]
    return {
      name,
      label: name + 'を借りる',
      kind,
      barn,
      x: x + u * cos(r) + v * sin(r),
      z: z - u * sin(r) + v * cos(r),
      yaw: r + offset,
    }
  })
}
const choices = pads.map((_, i) => list(i))

export function createFarming({
  player,
  hero,
  sound,
  enter,
  leave,
  reward,
  save,
  persist,
}) {
  const yards = plots.map((plot) => ({ plot, field: fieldState('tractor') }))
  const restored = readFarmPlot(save.farmPlot)
  if (restored)
    yards[restored.barn].field = fieldState(restored.kind, restored.marks)
  const centre = new T.Vector3()
  let mode = '',
    hud,
    view = 0,
    practice = false,
    vehicle,
    item,
    plot,
    m,
    field,
    turn,
    visible
  const isWorking = () => mode === 'work'
  function near() {
    if (mode) return null
    let best = null,
      range = 1.19
    for (const [barn, [x, z, yaw, w, d]] of pads.entries()) {
      const a = player.x - x,
        b = player.z - z
      if (abs(a) > 8 || abs(b) > 8) continue
      const U = a * cos(yaw) - b * sin(yaw),
        V = a * sin(yaw) + b * cos(yaw)
      if (abs(U) > w / 2 - 0.13 || V < -0.985 || V > d / 2 + 0.39) continue
      for (const choice of choices[barn]) {
        const { kind, x, z, yaw: r } = choice
        const unit = equipment[kind]
        const dx = player.x - x,
          dz = player.z - z
        const u = dx * cos(r) - dz * sin(r),
          v = dx * sin(r) + dz * cos(r)
        const dist = hypot(
          max(0, abs(u) - unit.half),
          max(
            0,
            v - unit.front,
            -v - min(unit.back, kind === 'cultivator' ? 1.04 : 2.6),
          ),
        )
        if (dist < range) {
          range = dist
          best = choice
        }
      }
    }
    return best
  }
  function open(which) {
    if (mode || !which) return false
    item = choices[which.barn]?.find((a) => a.kind === which.kind)
    if (!item) return false
    plot = plots[item.barn]
    practice = false
    enter()
    visible = hero.g.visible
    hero.g.visible = false
    mode = 'intro'
    hud = farmHud(item, plot, action)
    hud.show(mode, practice)
    return true
  }
  function pose() {
    const { x, z, c, s } = plot
    const X = x + c * m.u + s * m.v,
      Z = z - s * m.u + c * m.v
    const yaw = m.yaw + plot.yaw
    const front = sin(yaw),
      side = cos(yaw)
    const h = (u, v) =>
      ground(X + u * side + v * front, Z - u * front + v * side)
    const steep = atan2(h(0, -0.71) - h(0, 0.71), 1.42)
    const bank = atan2(h(0.49, 0) - h(-0.49, 0), 0.98)
    const height = h(0, 0) + 0.013
    vehicle.g.position.set(X, height, Z)
    vehicle.g.rotation.set(steep, yaw, bank, 'YXZ')
    centre.set(X, height, Z)
  }
  function start(free) {
    practice = free
    m = machineState(item.kind)
    field = fieldState(item.kind)
    if (!vehicle) {
      vehicle = createMachine(item.kind, item.barn, hero.young, save.fair?.pin)
      scene.add(vehicle.g)
    }
    hero.g.visible = false
    turn = null
    pose()
    view = 0
    mode = 'work'
    hud.show(mode, practice)
    sound?.unlock?.()
    sound?.rev?.(0)
  }
  function end() {
    if (!mode) return
    sound?.rev?.(-1)
    if (vehicle) {
      if (!practice && field.count && progress(yards[item.barn].field) < goal)
        yards[item.barn].field = field
      vehicle.g.removeFromParent()
      vehicle.dispose()
      vehicle = null
    }
    hero.g.visible = visible
    hud.close()
    hud = turn = m = field = null
    mode = ''
    leave()
  }
  function deliver() {
    if (turn || progress(field) < goal) return
    liftMark(m, field)
    mode = 'done'
    sound?.rev?.(-1)
    sound?.chime?.(0.74)
    const report = { kind: item.kind, barn: item.barn, ...score(field) }
    if (!practice) {
      yards[item.barn].field = field
      save.farmPlot = pack(field, item.barn)
      const awards = reward(report)
      report.money = awards?.money
      persist()
    }
    hud.show(mode, practice, report)
  }
  function action(cmd) {
    if (cmd === 'exit') return end()
    if (mode === 'intro') {
      if (cmd === 'pause') return end()
      if (cmd === 'practice' || cmd === 'start') start(cmd === 'practice')
      return
    }
    if (mode === 'done') {
      if (cmd === 'restart') start(false)
      if (cmd === 'pause') end()
      return
    }
    if (mode === 'pause') {
      if (cmd === 'restart') return start(practice)
      if (cmd === 'align') {
        turn = null
        Object.assign(m, nextPass(m, field), {
          steer: 0,
          speed: 0,
          down: false,
          hit: false,
          working: false,
        })
        if (!practice) field.bumps++
        pose()
      }
      mode = 'work'
      hud.show(mode, practice)
      return
    }
    if (!isWorking()) return
    if (cmd === 'pause') {
      mode = 'pause'
      sound?.rev?.(-1)
      hud.show(mode, practice)
    } else if (cmd === 'view') {
      view = (view + 1) % 3
    } else if (cmd === 'deliver') deliver()
    else if (cmd === 'turn' && !turn) {
      const mark = liftMark(m, field)
      turn = beginTurn(m)
      if (turn) {
        hud.clear()
        if (mark !== undefined) hud.feedback(mark)
        sound?.fairSound?.('pull', 0.57, 0.77)
      }
    } else if (cmd === 'lower' && !turn) {
      const mark = liftMark(m, field)
      if (mark !== undefined) hud.feedback(mark)
      m.down = !m.down
      sound?.fairSound?.('hit', 0.52, m.down ? 0.81 : 1.06)
    }
  }
  function step(dt) {
    if (!isWorking()) return
    const input = hud.read()
    while (dt > 0.00001) {
      const d = min(dt, 0.022)
      dt -= d
      const before = m.hit
      if (turn) {
        if (turn(d)) turn = null
      } else drive(m, field, input, d)
      if (m.hit && !before) sound?.hit?.(197, 0.16, 0.1)
      field.seconds += d
      vehicle.animate(d, m.speed, m.steer, m.working)
    }
    sound?.rev?.(abs(m.speed) + (m.working ? 1.08 : 0))
    pose()
  }
  function frame(camera) {
    if (!vehicle) {
      // When borrowing from the bench Haru may be facing the back wall.
      // Look inward from just outside the correct bay to show the machine.
      const { x, z, yaw, kind } = item
      const walking = kind === 'cultivator'
      const d = walking ? 3.15 : 4.84
      const h = ground(x, z)
      const side = (kind === 'tractor' ? 1 : -1) * 0.54
      camera.position.set(
        x + sin(yaw) * d + cos(yaw) * side,
        h + 1.68,
        z + cos(yaw) * d - sin(yaw) * side,
      )
      const shift = camera.aspect > 1.22 ? -d * 0.225 * camera.aspect : 0
      camera.lookAt(
        x + cos(yaw) * shift,
        h + (walking ? 0.67 : 1.06),
        z - sin(yaw) * shift,
      )
      return player
    }
    hero.g.visible = false
    const { x, y, z } = centre
    const a = m.yaw + plot.yaw
    const portrait = camera.aspect < 0.83
    const walking = item.kind === 'cultivator'
    if (view === 1) {
      const high = max(24.7, 14.5 / camera.aspect)
      camera.position.set(
        plot.x - plot.s * 0.32,
        ground(plot.x, plot.z) + high,
        plot.z - plot.c * 0.32,
      )
      camera.lookAt(plot.x, ground(plot.x, plot.z), plot.z)
      return centre
    }
    const shot = a + (view === 2 ? -2.51 : 0)
    const length = walking ? 4.66 : 6.29
    const back = length * (portrait ? 1.31 : 1)
    const side = view === 2 ? 0 : portrait ? 0.31 : 0.75
    const elevate = view === 2 ? 2.23 : walking ? 4.02 : 4.39
    camera.position.set(
      x - sin(shot) * back + cos(shot) * side,
      y + elevate * (portrait ? 1.12 : 1),
      z - cos(shot) * back - sin(shot) * side,
    )
    camera.lookAt(
      x + sin(a) * 0.39,
      y + (walking ? 0.68 : 0.91),
      z + cos(a) * 0.39,
    )
    return centre
  }
  function onCamera(p) {
    if (isWorking()) hud.draw(m, field, practice, !!turn, !!headland(m))
    const clock = performance.now() * 0.001
    for (const yard of yards) {
      const { plot: patch } = yard
      const current = vehicle && plot === patch ? field : yard.field
      if (hypot(p.x - patch.x, p.z - patch.z) > 89) {
        if (yard.bed) yard.bed.root.visible = false
        continue
      }
      yard.bed ??= bed(patch)
      yard.bed.root.visible = true
      yard.bed.refresh(current, clock)
    }
  }
  return {
    near,
    list: (barn) => choices[barn] || [],
    open,
    frame,
    onCamera,
    step,
    get active() {
      return !!mode
    },
  }
}
