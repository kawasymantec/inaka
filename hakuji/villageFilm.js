import * as T from 'three'
import { scene, ground } from '../engine.js'
import { actor } from './crewCast.js'
import { releaseSet } from './releaseSet.js'
import { lightBloom, fieldFX } from './fieldFX.js'
const { sin, PI } = Math
const { smoothstep, clamp } = T.MathUtils

// Camera and street are the real game world. Place the performers and
// transient effects in one removable group. Never relocate the live player.
export function createVillageFilm({ hero, camera, render, name }) {
  const morning = name === 'win'
  const set = new T.Group()
  const old = hero.g.visible,
    lens = camera.fov
  const haru = morning ? actor('haru') : null
  if (haru) set.add(haru.root)
  scene.add(set)
  hero.g.visible = false
  const focus = new T.Vector3()
  const plan = morning ? morningWalk(set, haru, look) : evening(set, look)
  function look(x, y, z, a, b, c, fov, portrait = 0.48) {
    camera.position.set(x, y, z)
    camera.lookAt(a, b, c)
    const fit = 1 + (clamp(0.9 / camera.aspect, 1, 1.8) - 1) * portrait
    camera.fov = (2 * Math.atan(Math.tan((fov * PI) / 360) * fit) * 180) / PI
    camera.updateProjectionMatrix()
  }
  return {
    frame(n, t, duration) {
      const time = t + (morning ? [0, 3, 6, 8, 13][n - 68] : n === 2 ? 0 : 6.5)
      plan(n, t, t / duration, time)
      focus.copy(haru ? haru.root.position : camera.position)
      render({
        focus,
        minute: morning ? 390 : 1104,
        time,
        blackout: n === 4 ? smoothstep(t, 0.14, 0.67) : 0,
      })
    },
    dispose() {
      hero.g.visible = old
      camera.fov = lens
      camera.updateProjectionMatrix()
      scene.remove(set)
      releaseSet(set)
    },
  }
}

function evening(set, look) {
  const x = 95.37,
    z = 197.46,
    y = ground(x, z)
  const flash = lightBloom(set)
  const flame = new T.Group(),
    fx = fieldFX(flame)
  set.add(flame)
  const point = new T.Vector3()
  const core = new T.Mesh(
    new T.IcosahedronGeometry(0.47, 2),
    new T.MeshBasicMaterial({ color: 0xfff2c3 }),
  )
  set.add(core)
  return (n, t, u, time) => {
    const coming = smoothstep(time, 1, 8.5),
      dive = smoothstep(time, 6.45, 8.5)
    const size = 0.132 + coming * 0.255 + dive * 0.62
    point.set(
      x - 15.8 + 7.1 * coming - 5.57 * dive,
      y + 24.2 - 3.55 * coming - 6.41 * dive,
      z + 35 - 6 * coming - 7.1 * dive,
    )
    core.position.copy(point)
    core.scale.setScalar(size * 1.8)
    flame.position.copy(point)
    flame.scale.setScalar(size)
    fx.clear()
    fx.meteor(time, 0, 0, 0)
    fx.flush()
    flash(point, 21 * size, 0xffbd65, 0, 1.34)
    if (n === 2) {
      const a = 102.76 - 0.94 * u,
        b = 177.14 + 2.77 * u
      const h = ground(a, b) + 1.59
      look(a, h, b, a - 7.02, h + 1.34 + 5.41 * u, b + 18.1, 56 - 7 * u, 0.36)
    } else {
      const a = smoothstep(t, 0, 1.32)
      look(
        x + 0.14,
        y + 1.11,
        z - 1.36,
        x - 0.54 - (12.54 + dive) * a,
        y + 1.98 + (16.6 - 4 * dive) * a,
        z + 0.51 + 26 * a,
        57 - 16 * a,
        0.22,
      )
    }
  }
}

function morningWalk(set, haru, look) {
  const sayo = actor('sayo')
  set.add(sayo.root)
  const wave = new T.Quaternion(),
    aim = new T.Quaternion(),
    tilt = new T.Euler()
  const z = -986.5
  const sx = -326.38,
    sy = ground(sx, z)
  sayo.root.position.set(sx, sy, z)
  return (n, t, u, time) => {
    // Six measured steps. Integrate the start and stop ramps, keeping
    // the gait phase aligned with the distance walked across the paddy.
    const end = 3.72,
      lead = 0.39,
      brake = 0.81
    const ramp = (t, d) => (t < d ? (t * t) / (2 * d) : t - d / 2)
    const advance =
      (ramp(time, lead) - ramp(Math.max(0, time - end + brake), brake)) /
      (end - (lead + brake) / 2)
    const gait = 6 * PI * advance
    const walk =
      smoothstep(time, 0, lead) * (1 - smoothstep(time, end - brake, end))
    const x = -322.81 - 2.19 * advance,
      h = ground(x, z)
    const climb = sin(time * 1.4) * 0.043
    const call =
      smoothstep(time, 3.06, 3.46) * (1 - smoothstep(time, 4.43, 5.65))
    const point =
      smoothstep(time, 9.5, 10.15) * (1 - smoothstep(time, 11.64, 12.81))
    const smile = smoothstep(time, 13.22, 14.63)
    const slow = smoothstep(time, 1.76, 3.79)
    haru.root.position.set(x, h, z + 0.026 * walk * Math.cos(gait))
    haru.root.rotation.y = -PI / 2 - 0.117 * slow
    sayo.root.rotation.y = PI / 2 + 0.23 + 0.51 * point
    haru.pose(time, {
      walk: 0.73 * walk,
      phase: gait,
      talk: n === 70 && t > 0.31 && t < 1.26,
      yaw: 0.159 * slow - 0.48 * point,
      nod:
        climb +
        0.058 * slow -
        0.151 * smile +
        0.088 * sin(time * 8) * smile * (1 - smoothstep(t, 1.54, 2.62)),
      roll: -0.064 * smile,
      smile,
    })
    sayo.pose(time, {
      talk: (n === 69 && t < 1.66) || (n === 71 && t < 4.76),
      lean: 0.061 * call,
      nod: -0.068 + 0.034 * sin(time * 3.93),
      yaw: -0.17 * point + 0.16 * slow,
      roll: 0.044 * call,
    })
    const swing = sin(time * 7.2)
    wave.setFromEuler(tilt.set(-1.17, 0.05, 0.14 * swing, 'ZXY'))
    sayo.reach(
      'right',
      -0.28 - 0.047 * swing,
      sayo.eyes + 0.075 + 0.016 * swing,
      0.253,
      call,
      'palm',
      undefined,
      wave,
    )
    aim.setFromEuler(tilt.set(0.09, 0.29, -0.42, 'YXZ'))
    sayo.reach(
      'left',
      0.343 + 0.042 * point,
      sayo.eyes - 0.261 + 0.036 * point,
      0.498 + 0.063 * point,
      point,
      'point',
      undefined,
      aim,
    )
    const hy = h + haru.eyes,
      ey = sy + sayo.eyes
    switch (n) {
      case 68:
        look(
          x + 3.64 - u * 0.67,
          h + 1.76 - 0.62 * u,
          z + 0.71 - u * 0.42,
          x - 0.62,
          h + 1.12,
          z,
          48,
        )
        break
      case 69:
        look(
          sx + 1.63 - u * 0.43,
          ey - 0.07,
          z - 0.59,
          sx,
          ey - 0.123,
          z,
          39,
          0.7,
        )
        break
      case 70:
        look(
          x - 1.21,
          hy - 0.036 + u * 0.074,
          z - 0.378 + u * 0.071,
          x,
          hy - 0.081,
          z,
          33,
        )
        break
      case 71:
        look(
          sx + 1.59 - u * 0.414,
          ey - 0.14,
          z - 0.78 - u * 0.11,
          sx + 0.114,
          ey - 0.167,
          z - 0.088,
          39,
          0.67,
        )
        break
      case 72:
        look(
          x - 0.84,
          hy + 0.035,
          z - 0.24 - 0.165 * u,
          x,
          hy - 0.036,
          z,
          37 - 6 * u,
        )
    }
  }
}
