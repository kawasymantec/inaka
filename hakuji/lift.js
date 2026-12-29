// Two continuous spaces connected by the cradle track. All lengths in metres.
// The pilot is a second pose of the walking rig, not a second game actor.
import { launchControls } from './launchControls.js'
import { withStripLights } from './stripLights.js'
import { giantTitles } from './giantTitles.js'
import * as T from 'three'
import { disposeLocal } from './releaseSet.js'
import { rig, random } from './modelParts.js'
import { createMecha, createBeast } from './models.js'
import { createArena } from './arena.js'
import {
  drop,
  touchdown,
  seal,
  innerLock,
  pairStroke,
  closed,
  docked,
} from './boarding.js'
import { buildRoute, buildTransfer, transferEnd } from './liftRoute.js'
import { armSolver } from './crewHands.js'
import { lapCloth } from './ejectionSeat.js'
import { buildSilo } from './liftSilo.js'
import {
  fieldEnd,
  ignition,
  release,
  impact,
  launchEnd,
  paddy,
  shutters,
  unsealTime,
  sealTime,
} from './launchMotion.js'

const { sin } = Math
const { smoothstep } = T.MathUtils
const sides = [-1, 1]
function glowTexture() {
  const n = 96,
    data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = (Math.hypot(x - n / 2, y - n / 2) * 2) / n
      data.set(
        [255, 255, 255, 255 * Math.max(0, 1 - d) ** 2.7],
        (y * n + x) * 4,
      )
    }
  const tex = new T.DataTexture(data, n, n)
  tex.needsUpdate = true
  tex.magFilter = T.LinearFilter
  return tex
}
function beams() {
  const texture = glowTexture()
  const palette = new Map()
  return (p, x, y, z, w, h, color, alpha = 0.6) => {
    const key = color + ' ' + alpha
    if (!palette.has(key))
      palette.set(
        key,
        new T.SpriteMaterial({
          map: texture,
          color,
          opacity: alpha,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
    const glow = new T.Sprite(palette.get(key))
    p.add(glow)
    glow.position.set(x, y, z)
    glow.scale.set(w, h, 1)
    return glow
  }
}

function pilot(seat, hero) {
  if (!hero) return () => {}
  const pivot = hero.pivot.clone()
  // The cradle faces -Z, the same seated IK as the other shots faces +Z.
  const root = new T.Group()
  seat.add(root)
  root.rotation.y = Math.PI
  root.add(pivot)
  // Child paths refer to the actual player, including hairpin and costume.
  const dupe = (part) =>
    part === hero.pivot
      ? pivot
      : dupe(part.parent).children[part.parent.children.indexOf(part)]
  const trunk = dupe(hero.trunk),
    head = dupe(hero.head)
  pivot.visible = true
  pivot.rotation.set(0, Math.PI, 0)
  pivot.position.set(0, 0.367 - hero.legs[0].position.y * pivot.scale.y, -0.115)
  const arms = hero.arms.map(dupe),
    elbows = hero.elbows.map(dupe),
    knot = dupe(hero.knot)
  const legs = hero.legs.map(dupe),
    knees = hero.knees.map(dupe),
    feet = hero.feet.map(dupe)
  const drape = !hero.young && lapCloth(dupe(hero.apron), trunk, legs[0])
  const hands = hero.hands.map(dupe)
  for (const hand of hands) {
    const palm = new T.Group()
    palm.name = 'contact'
    hand.add(palm)
  }
  const { reach: place, relax } = armSolver(
    { arms, elbows, hands, trunk, pivot },
    root,
    pivot.scale.y,
  )
  const lapPitch = new T.Quaternion().setFromEuler(new T.Euler(0.618, 0, 0))
  const panelPitch = new T.Quaternion().setFromEuler(new T.Euler(0.027, 0, 0))
  const hip = pivot.position.y
  function pose(t) {
    const wind = smoothstep(t, 3.25, 3.9) * (1 - smoothstep(t, 6.7, 7.8))
    const air =
      smoothstep(t, drop, 15.49) * (1 - smoothstep(t, 16.03, touchdown))
    const reach = smoothstep(t, 15.36, 16.49)
    const bend = smoothstep(t, 14.96, 15.92)
    const unfold = smoothstep(t, 15.13, 16.33)
    const brace = smoothstep(t, 17.5, 17.96) * (1 - smoothstep(t, 18.69, 19.34))
    const impact = Math.max(0, t - touchdown)
    const dip = sin(impact * 13) * Math.exp(-impact * 5.4)
    const bow =
      -0.11 +
      0.09 * wind +
      0.147 * reach -
      0.21 * air -
      0.31 * dip +
      0.048 * brace +
      0.013 * sin(4.4 * t)
    pivot.position.y = hip - 0.269 * reach
    pivot.position.z = -0.115 * (1 - reach)
    trunk.rotation.set(bow, 0, 0)
    head.rotation.set(
      -bow +
        0.045 +
        0.18 * smoothstep(t, 7.2, 8.7) -
        0.48 * smoothstep(t, 13.6, 14.59) +
        0.268 * reach -
        0.124 * dip,
      -0.07 * sin(2 * t),
      0,
    )
    for (const [j, k] of sides.entries()) {
      legs[j].rotation.set(1.07 + 0.477 * bend + 0.226 * air, 0.025 * k, 0)
      knees[j].rotation.x = -2.64 + 1.014 * unfold
      feet[j].rotation.set(
        -1.05 + 1.086 * unfold + 0.25 * air,
        k * (0.11 - 0.073 * reach),
        0,
      )
      const open = smoothstep(t, 14.56 + 0.047 * k, 15.57 + 0.05 * k)
      const settle = smoothstep(t, 15.68 + 0.051 * k, 16.56 + 0.01 * k)
      const catchRest = smoothstep(t, 16.79 + 0.045 * k, 17.45 + 0.045 * k)
      arms[j].rotation.set(0.73 + 0.08 * k, 0, k * (0.62 + 0.07 * k))
      elbows[j].rotation.set(0.39 - 0.06 * k, k * 0.08, 0)
      relax(j)
      hands[j].rotation.set(0.16, k * 0.94, -k * 0.07)
      const lift = smoothstep(t, 13.86, 14.54)
      const side = j ? 'right' : 'left'
      place(
        side,
        -k * (0.106 + lift * 0.03),
        0.389 + lift * 0.095,
        0.071 + lift * 0.061,
        1 - open,
        'palm',
        0,
        lapPitch,
      )
      place(
        side,
        -k * 0.34,
        0.411 - 0.061 * catchRest,
        0.193 + 0.016 * catchRest,
        settle,
        'palm',
        0,
        panelPitch,
      )
    }
    if (drape) drape(bow)
    if (!hero.young)
      knot.rotation.set(
        -wind * 1.3 + air * 0.94,
        0,
        0.12 * (wind + air) * sin(t * 17),
      )
  }
  pose(0)
  return pose
}

export function createLift({
  session,
  valley,
  damaged,
  clearance,
  mode,
  host,
  fx,
  hero,
  sfx = () => {},
  caption = () => {},
  finish,
}) {
  const up = mode === 'up'
  const transfer = mode === 'transfer'
  let giant = !up && !transfer && host ? giantTitles(host, true, sfx) : null
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.034, 240)
  camera.layers.enable(1)
  const mecha = createMecha()
  scene.add(mecha.root)
  let time = 0,
    ended = false,
    disposed = false,
    cue = 0
  const context = withStripLights(rig(null, '白磁一号／射出設備'))
  scene.add(context.root)
  const setCamera = (
    x,
    y,
    z,
    tx,
    ty,
    tz,
    fov = 54,
    roll = 0,
    absolute = false,
  ) => {
    const aspect = innerWidth / innerHeight
    const vFov = absolute
      ? fov
      : T.MathUtils.radToDeg(
          2 *
            Math.atan(
              Math.tan(T.MathUtils.degToRad(fov / 2)) *
                Math.max(1, Math.min(1.58, 0.94 / aspect)),
            ),
        )
    if (camera.aspect !== aspect || camera.fov !== vFov) {
      camera.aspect = aspect
      camera.fov = vFov
      camera.updateProjectionMatrix()
    }
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    camera.rotateZ(roll)
  }
  const lamp = beams()
  const props = {
    ...context,
    scene,
    camera,
    mecha,
    hero,
    pilot,
    lamp,
    setCamera,
    random: random(57),
  }
  const beast = up ? createBeast() : null
  const stage = up
    ? buildSilo({
        ...props,
        arena: createArena(scene, { launch: true, storm: 1, valley, damaged }),
        beast,
      })
    : transfer
      ? buildTransfer(props)
      : buildRoute(props)
  context.done()
  // The set and the machine stay resident through each input hold.
  // Ground interlock, command authorization and pilot input are separate.
  const haltAt = transfer ? 6.5 : fieldEnd
  let controls,
    command,
    onboard = false
  let hold = 'approach'
  const interactive = (transfer || up) && !!host
  function changeHold(next) {
    hold = next
    host.dataset.interlock = hold
  }
  function authorize() {
    command?.dispose()
    command = null
    changeHold('manual')
    fx?.ambience('cockpit')
    controls = launchControls({
      host,
      session,
      mecha,
      beast,
      scene,
      transfer,
      sfx,
    })
    onboard = true
    controls.manual(0)
  }
  function stopForPilot() {
    time = haltAt
    stage(time, 0)
    caption('')
    if (transfer) authorize()
    else {
      changeHold('clearance')
      fx?.ambience('base')
      command = clearance(authorize)
      command.update(0.001)
    }
  }
  const cues = up
    ? [
        [0, 'lock'],
        [paddy.lower, 'servo'],
        [paddy.down, 'lock', undefined, 0.7],
        [paddy.slide, 'engine', ''],
        [paddy.slide + 0.3, 'splash', undefined, 0.54],
        [paddy.open, 'hiss', undefined, 0.78],
        ...shutters.flatMap(({ open }, i) => [
          [
            open,
            i === 1 ? 'servo' : 'slide',
            undefined,
            0.88,
            i === 1 ? 0.28 : -0.16,
          ],
          [open + unsealTime, i === 2 ? 'seal' : 'lock', undefined, 0.83],
        ]),
        [fieldEnd + 0.08, 'lock'],
        [fieldEnd + 0.45, 'hiss'],
        [ignition - 0.61, 'bell'],
        [ignition - 0.07, 'catapult', 'ハル「白磁一号、発進！」'],
        [ignition + 0.48, 'hiss'],
        [ignition + 1.18, 'rattle', undefined, 0.94, -0.5],
        [ignition + 1.87, 'rattle', '', 0.87, 0.5],
        [ignition + 2.48, 'rattle', undefined, 0.87, -0.5],
        [ignition + 3.1, 'rattle', undefined, 0.8, 0.5],
        [release - 0.35, 'hiss'],
        [release, 'rush'],
        [release + 0.29, 'splash', undefined, 0.75],
        [shutters[2].close, 'slide', undefined, 0.69],
        [shutters[2].close + sealTime, 'lock', undefined, 0.74, -0.27],
        [shutters[1].close + sealTime, 'lock', undefined, 0.79, 0.27],
        [impact - 0.35, 'strain', undefined, 0.55],
        [shutters[0].close + sealTime, 'seal', undefined, 0.68],
        [impact, 'touchdown', ''],
        [paddy.return, 'slide', undefined, 0.7],
        [paddy.raise, 'servo', undefined, 0.82, -0.29],
        [paddy.flush, 'lock', undefined, 0.8, 0.26],
      ]
    : transfer
      ? [
          [0.05, 'alarm', undefined, 1.35, -0.32],
          [0.88, 'hiss', undefined, 1.24, -0.42],
          [1.16, 'lock', undefined, 1.21, -0.37],
          [1.61, 'alarm', undefined, 1.3, 0.26],
          [1.73, 'servo', undefined, 1.28, 0.46],
          [2.57, 'lock', undefined, 1.2, 0.43],
          [2.9, 'slide', undefined, 1.05, -0.36],
          [3.17, 'alarm', undefined, 1.25, -0.27],
          [3.6, 'servo', undefined, 1.07, 0.37],
          [4.73, 'alarm', undefined, 1.18, 0.33],
          [4.96, 'slide', undefined, 0.67, 0.47],
          [5.58, 'lock'],
          [6.66, 'engine'],
          ...Array.from({ length: 6 }, (_, i) => [
            [7.21 + i * 1.1, 'strain', undefined, 0.88, i % 2 ? -0.21 : 0.21],
            [7.75 + i * 1.1, 'step', undefined, 1.18, i % 2 ? -0.17 : 0.17],
          ]).flat(),
          [13.36, 'lock'],
          [13.77, 'hiss'],
          [14.05, 'gate'],
          [14.38, 'slide', undefined, 0.75],
          [15.75, 'seal', '源「背部隔壁、閉鎖。射出準備よし！」'],
          [16.07, 'lock', undefined, 0.68],
        ]
      : [
          [0, 'lock'],
          [0.49, 'engine'],
          [1.97, 'lock'],
          [3.05, 'lock'],
          [3.32, 'click'],
          [3.53, 'engine'],
          [6.57, 'bell'],
          [7.08, 'hiss'],
          [7.63, 'slide', undefined, 0.72],
          [8.09, 'lock', undefined, 0.77, -0.31],
          [8.73, 'lock', undefined, 0.73, 0.31],
          [8.81, '', 'ハル「白磁一号……あんたの出番が来たばい」'],
          [10.69, 'sync', undefined, 0.79],
          [12.52, '', ''],
          [13.59, 'servo', undefined, 0.62],
          [drop - 0.1, 'switch'],
          [drop, 'swipe', undefined, 0.48],
          [15.82, 'servo'],
          [touchdown, 'lock', undefined, 0.77],
          [touchdown + 0.09, 'hiss'],
          [17.38, 'lock'],
          [17.56, 'servo'],
          [18.22, 'rumble'],
          [19.24, 'lock'],
          [seal, 'slide', undefined, 0.83],
          [innerLock, 'lock'],
          [20.37, 'strain', undefined, 0.97, -0.34],
          [20.48, 'servo', undefined, 0.95, 0.34],
          [closed - 2 * pairStroke, 'lock', undefined, 0.87, -0.18],
          [closed - pairStroke, 'armor', undefined, 0.64, 0.18],
          [closed, 'seal'],
        ]
  stage(0, 0)
  return {
    get scene() {
      return command?.scene ?? scene
    },
    get canSkip() {
      return interactive && hold !== 'manual'
    },
    skip() {
      if (!interactive) return
      if (hold === 'approach') {
        while (cue < cues.length && cues[cue][0] <= haltAt) cue++
        stopForPilot()
      } else if (hold === 'clearance') authorize()
      else if (hold === 'moving') finish()
    },
    pause() {
      controls?.pause()
    },
    // Attach UI and sound only when the descent actually begins.
    enter(args) {
      sfx = args.sfx
      caption = args.caption
      finish = args.finish
      giant = giantTitles(args.host, true, sfx)
    },
    preview(t) {
      stage(t, 0)
    },
    get camera() {
      return command?.camera ?? (onboard ? controls.camera : camera)
    },
    get overlay() {
      return onboard ? controls.deck : null
    },
    update(dt) {
      if (ended || disposed) return
      if (command) return command.update(dt)
      if (hold === 'manual') {
        if (controls.manual(dt)) {
          changeHold('moving')
          fx?.ambience('bay')
          onboard = false
        }
        return
      }
      time += dt
      if (interactive && hold === 'approach' && time >= haltAt)
        return stopForPilot()
      while (cue < cues.length && time >= cues[cue][0]) {
        const [at, sound, text, level, pan] = cues[cue++]
        if (up && at === release) fx?.ambience('storm')
        if (sound) sfx(sound, level, pan)
        if (text !== undefined) caption(text)
      }
      stage(time, dt)
      giant?.draw(time)
      if (controls) onboard = controls.live(time, dt)
      if (time >= (up ? launchEnd : transfer ? transferEnd + 1.68 : docked)) {
        ended = true
        caption('')
        finish()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      giant?.dispose()
      controls?.dispose()
      command?.dispose()
      if (interactive) delete host.dataset.interlock
      // Keep every mesh, portrait and texture that belongs to the main game.
      const shared = new Set(),
        released = new Set()
      if (hero)
        hero.pivot.traverse((o) => {
          shared.add(o.geometry)
          shared.add(o.material)
        })
      const release = (x) => {
        if (x && !shared.has(x) && !released.has(x)) {
          released.add(x)
          disposeLocal(x)
        }
      }
      scene.traverse((o) => {
        if (!o.isSprite) release(o.geometry)
        release(o.graspTransition)
        if (o.isInstancedMesh) release(o)
        if (o.shadow) release(o.shadow)
        release(o.material?.uniforms?.valley?.value)
        release(o.material?.uniforms?.peak?.value)
        release(o.material?.uniforms?.squall?.value)
        if (!o.material || shared.has(o.material)) return
        for (const m of [o.material].flat()) {
          if (!shared.has(m)) {
            release(m.map)
            release(m.alphaMap)
            release(m.normalMap)
            release(m)
          }
        }
      })
      scene.clear()
    },
  }
}
