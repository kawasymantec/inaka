// Work in Haru's local metres. Her existing leg and torso solver still
// owns the crouch. The tool follows the actual palm, even at full reach.
import { T, group } from '../engine.js'
import { held, contents } from './implements.js'
import { createEffects } from './effects.js'

const { smoothstep } = T.MathUtils
const { min, max, hypot, sin, cos, sqrt } = Math

// The original fingers are relaxed. Substitute a separate curled mesh
// only while a handle is in the hand, preserving Haru's ordinary gestures.
function handGrip(hand, index) {
  const skin = hand.children[0],
    open = skin.geometry
  const side = index === 1 ? 1 : -1
  let closed
  return (grasp) => {
    if (!grasp) {
      skin.geometry = open
      return
    }
    if (!closed) {
      closed = open.clone()
      const p = closed.attributes.position
      for (let i = 0; i < p.count; i++) {
        const d = -p.getY(i) - 16.6
        if (d <= 0) continue
        const radius = 7.4 + p.getX(i) * side + 0.28 * d,
          a = d / 6.18
        p.setXY(i, side * (radius * cos(a) - 7.4), -16.6 - radius * sin(a))
      }
      closed.computeVertexNormals()
    }
    skin.geometry = closed
  }
}
export function createTools(hero, sound) {
  const rig = group(hero.g)
  const models = {},
    baskets = []
  const p = new T.Vector3()
  const fx = createEffects(sound)
  const grip = hero.hands.map(handGrip)
  const axis = new T.Vector3()
  let current

  function reach(hand, goal) {
    hero.g.localToWorld(goal)
    hero.motion.guideHand(
      hero.trunk.worldToLocal(goal),
      1 - hero.motion.settled,
      hand,
    )
    hero.hands[hand].localToWorld(goal.set(hand === 1 ? -9 : 7, -30, -6))
    return hero.g.worldToLocal(goal)
  }
  function pose(id, action, state, barn) {
    if (current) current.visible = false
    current = models[id] ??= held(rig, id)
    // Let the idle hand open and come away from the side seam first.
    current.visible = hero.motion.settled < 0.19
    if (current.visible) {
      grip[1](id !== 'pick')
      grip[0](id === 'hoe' || id === 'pick')
    }
    const t = action?.time ?? 0
    const bend = smoothstep(t, 0.294, 0.724) * (1 - smoothstep(t, 1.187, 1.773))
    const range = action
      ? hypot(
          action.cell.x - hero.g.position.x,
          action.cell.z - hero.g.position.z,
        )
      : 0
    const reachZ = min(0.143, max(-0.119, range - 0.803)) * bend
    const swing = smoothstep(t, 0.662, 1.169) * bend
    let x = 0.238,
      y = 0.714,
      z = -0.216,
      rx = -0.411,
      ry = -0.097
    if (id === 'sickle') {
      x += 0.059 * bend - 0.275 * swing
      y -= 0.442 * bend
      z -= 0.207 * bend + reachZ
      rx -= 0.043 * bend
      ry += -0.521 * bend + 1.233 * swing
    } else if (id === 'hoe') {
      const lift = smoothstep(t, 0.341, 0.65) * (1 - smoothstep(t, 0.644, 0.93))
      const dig =
        smoothstep(t, 0.648, 0.909) * (1 - smoothstep(t, 1.049, 1.512))
      x -= 0.06 + 0.012 * bend
      y += 0.242 + 0.226 * lift - 0.289 * bend
      z += 0.117 - 0.059 * bend + 0.043 * dig - 0.42 * reachZ
      rx = -0.086 + 0.439 * lift - 0.443 * dig
      ry = 0.622 - 0.318 * bend
    } else if (id === 'plant') {
      x -= 0.131 * bend
      y -= 0.409 * bend
      z -= 0.227 * bend + reachZ
      rx = -0.389 - 0.36 * bend
      ry = 0.021 + 0.276 * bend
    } else if (id === 'can') {
      const tilt =
        smoothstep(t, 0.481, 0.757) * (1 - smoothstep(t, 1.095, 1.412))
      x += 0.066 + 0.019 * bend
      y += 0.049 - 0.06 * bend
      z -= 0.036 + 0.173 * bend
      rx = -0.057 - 0.557 * tilt
      ry = 0.011 + 0.49 * tilt
    } else {
      x = -0.357 - 0.071 * bend
      y -= 0.184 * bend
      z = -0.106 - 0.163 * bend
      rx = 0.04
      ry = -0.164
      const n = action?.complete ? 6 : state.cells.filter((s) => s === 6).length
      const basket = (baskets[barn] ??= contents(current, barn))
      for (const b of baskets) if (b) b.root.visible = b === basket
      basket.piles.forEach((pile, i) => {
        pile.visible = i < n
      })
      reach(
        1,
        p.set(
          0.252 - 0.229 * swing,
          0.71 - 0.349 * bend,
          -0.15 - 0.379 * bend - reachZ,
        ),
      )
    }
    current.position.copy(reach(id === 'pick' ? 0 : 1, p.set(x, y, z)))
    current.rotation.set(rx, ry, 0, 'YXZ')
    if (id === 'hoe') {
      // The left hand slides along the shaft within the arc of its
      // reach. Intersect the shoulder's sphere with the wooden shaft.
      axis.set(0, 0, -1).applyQuaternion(current.quaternion)
      hero.g
        .worldToLocal(hero.arms[0].getWorldPosition(p))
        .sub(current.position)
      const projection = p.dot(axis)
      const radius = 0.482
      const available =
        projection +
        sqrt(max(0, radius * radius - p.lengthSq() + projection * projection))
      const span = min(0.318 + 0.021 * bend, max(0.131, available))
      p.copy(current.position).addScaledVector(axis, span)
      reach(0, p)
    }
    fx.update(action, id, current)
  }
  function hide() {
    if (current) current.visible = false
    grip[0](false)
    grip[1](false)
    fx.hide()
  }
  return { pose, hide, strike: fx.strike }
}
