// The crew shots are separate sets. The remaining cameras share the battle
// scene, including its damaged roofs, turrets, projectiles and live actors.
import { MathUtils } from 'three'
import { V } from './modelParts.js'
import { support, smooth as S, volleys } from './support.js'

const { exp, sin, tan, atan, PI } = Math
export const relays = [
  [0, 1.88, 36],
  [1.88, 3.96, 32],
  [3.96, 5.7, 35],
  [12.61, 13.76, 33],
  [16.04, 16.96, 34],
  [28.85, 30.54, 33],
  [34.28, 35.72, 32],
]

export function supportCamera(camera, arena, haru, monster, reduced) {
  const eye = new V(),
    focus = new V(),
    tmp = new V()
  const impacts = [...volleys.map(([, , at, d]) => at + d), support.disabled]
  function look(fov, fit = 0.87, roll = 0, sway = 0) {
    const factor = MathUtils.clamp(0.98 / camera.aspect, 1, 2.34)
    camera.fov =
      (360 / PI) * atan(tan((fov * PI) / 360) * (1 + (factor - 1) * fit))
    camera.position.copy(eye)
    camera.position.y += sway * (reduced ? 0.18 : 1)
    camera.lookAt(focus)
    camera.rotateZ(roll * (reduced ? 0.24 : 1))
    camera.updateProjectionMatrix()
    return camera
  }
  function local(i, x, y, z, tx, ty, tz, fov, roll = 0, bump = 0, fit = 0.88) {
    const root = arena.batteries[i].root
    root.localToWorld(eye.set(x, y, z))
    root.localToWorld(focus.set(tx, ty, tz))
    return look(fov, fit, roll, bump)
  }
  function kick(t, start) {
    return t < start ? 0 : 0.54 * sin(48 * (t - start)) * exp(-6 * (t - start))
  }
  return function frame(sim, aspect) {
    const { elapsed: t, enemy: e } = sim
    camera.aspect = aspect
    if (sim.mode !== 'allies') {
      // Use the gun sight, clear of its opening petals, on the same line
      // that runs through the beast's mouth to the heart of the gate.
      const k = sim.mode === 'fire' ? 1 : sim.lock
      eye.set(0, 7.33, 7.9)
      focus.set(0, 7.98, -3.1)
      return look(53 - 4 * k, 0.42)
    }
    const bump = impacts.reduce((a, b) => a + kick(t, b), 0)
    if (t < 9.21) {
      const u = S(t, 5.7, 9.4)
      return local(
        0,
        -3.7 + 7.5 * u,
        2 + 2.8 * u,
        19 - 3.8 * u,
        0,
        3.3,
        0,
        47 - 6 * u,
        -0.036 + 0.051 * u,
        kick(t, 7.46) * 0.47,
      )
    }
    if (t < 11.29) {
      const u = S(t, 9.2, 11.46)
      return local(
        1,
        8.6 - 4 * u,
        6.4 - 4.3 * u,
        15 - u * 1.6,
        0,
        3.83,
        0,
        51 - 8 * u,
        0.044 * (1 - u),
      )
    }
    if (t < 12.62) {
      const u = S(t, 11.29, 12.6)
      return local(
        2,
        -4.76 + u * 2,
        3.41 + u * 2.75,
        16.2 - u * 2.2,
        0,
        2.82,
        0,
        51 - u * 5,
        -0.033,
      )
    }
    if (t < 14.92) {
      const u = S(t, 13.72, 14.95)
      return local(
        0,
        8.3 + u,
        2.3 - u,
        9.4 + u,
        0,
        4.1,
        2.47,
        41 + u * 6,
        0.046,
        kick(t, 14.2) + kick(t, 14.56),
      )
    }
    if (t < 16.41) {
      const u = S(t, 14.91, 16.54)
      eye.set(-11.44, 5.52 + 1.2 * u, 10 + 2 * u)
      focus.set(e.x + 1, 5.16, e.z - 0.83)
      return look(57, 0.57, 0.029, bump)
    }
    if (t < 17.73) {
      return local(
        1,
        -7.2,
        3.42,
        11.87,
        0,
        3.97,
        2.37,
        38,
        0.062,
        kick(t, 17.05),
      )
    }
    if (t < 19.69) {
      const u = S(t, 17.73, 19.7)
      eye.set(14 - 3 * u, 5.84 + 1.76 * u, 14.3)
      focus.set(2.8, 5.52, 1.4)
      return look(51, 0.72, -0.031, bump)
    }
    if (t < 20.99) {
      const u = S(t, 19.5, 21.14)
      return local(
        2,
        7.8 + u * 2,
        2.94,
        12.8 - u,
        0,
        4.59,
        2.83,
        44 + u * 9,
        0.04,
        0.2 * kick(t, 19.88),
      )
    }
    if (t < 22.82) {
      const u = S(t, 20.99, 22.84)
      eye.set(-14, 15 - 7 * u, 17)
      focus.set(e.x - 1, 8.67 - 3 * u, e.z)
      return look(49, 0.58, -0.084 + 0.12 * u, bump)
    }
    if (t < 24.45) {
      const u = S(t, 22.82, 24.47)
      haru.anchors.feet[0].getWorldPosition(tmp)
      eye.set(1.48 - 3.31 * u, 1.62 + 1.48 * u, 17.97)
      focus.set(tmp.x * (1 - u * 2) * 0.38, 0.92, 13.43)
      return look(50, 0.9, -0.06 + 0.036 * u, kick(t, 23.16) + kick(t, 23.81))
    }
    if (t < 26.91) {
      const u = S(t, 24.45, 26.86)
      eye.set(e.x - 9.2 - u * 1.37, 4.42 + u * 2.8, e.z + 10.41 - 2 * u)
      monster.anchors.jaw.getWorldPosition(focus)
      focus.y -= 0.64
      return look(43 - 10 * u, 0.44, 0.041, kick(t, 26.72))
    }
    if (t < 28.86) {
      const u = S(t, 26.9, 28.85)
      return local(
        0,
        9.1 + 3 * u,
        6.8 + 2 * u,
        11.22 + 1.3 * u,
        0,
        3.88,
        1.41,
        46 + 3 * u,
        -0.083,
        bump * 1.54,
      )
    }
    if (t < 31.63) {
      const u = S(t, 30.55, 31.63)
      eye.set(-4.1 + u, 6.01 + 1.4 * u, 18.31)
      focus.set(0, 6.37, 13.62)
      return look(40, 0.71, -0.041)
    }
    if (t < 32.36) {
      const u = S(t, 31.63, 32.36)
      eye.set(6.28 + u, 4.26, 6.73)
      haru.anchors.core.getWorldPosition(focus)
      return look(44 - 5 * u, 0.58, -0.054)
    }
    if (t < 34.29) {
      const u = S(t, 32.36, 34.28)
      eye.set(-8.17 + u * 6, 12.61 - 6.46 * u, 10.7 - u)
      focus.set(e.x, 6.17, e.z - 1.04)
      return look(58 - 7 * u, 0.56, -0.075 + 0.087 * u, bump * 0.74)
    }
    const u = S(t, 35.72, support.end)
    eye.set(7.8 - 3.16 * u, 9.12 + 0.83 * u, 22.46 - 1.56 * u)
    focus.set(-0.27, 7.51 + u * 0.44, -4)
    return look(45 - 6 * u, 0.88, -0.036 + 0.036 * u)
  }
}
