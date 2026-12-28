// Two continuous spaces connected by the cradle track. All lengths in metres.
// The pilot is a second pose of the walking rig, not a second game actor.
import { createFlightDeck } from './visor.js'
import { giantTitles } from './giantTitles.js'
import { createVisorView } from './visorView.js'
import * as T from 'three'
import { disposeLocal } from './releaseSet.js'
import { rig, random } from './modelParts.js'
import { createMecha, createBeast } from './models.js'
import { createArena } from './arena.js'
import { drop, touchdown, seal, closed, docked } from './boarding.js'
import { buildRoute } from './liftRoute.js'
import { armSolver } from './crewHands.js'
import { lapCloth } from './ejectionSeat.js'
import { buildSilo } from './liftSilo.js'
import { ascent, release, impact, launchEnd } from './launchMotion.js'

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
  mode,
  host,
  fx,
  hero,
  sfx = () => {},
  caption = () => {},
  finish,
}) {
  const up = mode === 'up'
  let giant = !up && host ? giantTitles(host, true, sfx) : null
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.034, 240)
  camera.layers.enable(1)
  const mecha = createMecha()
  scene.add(mecha.root)
  let time = 0,
    ended = false,
    disposed = false,
    cue = 0
  const context = rig(null, '白磁一号／射出設備')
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
    : buildRoute(props)
  context.done()
  const feed =
    up && host ? createVisorView({ mode: 'up', mecha, scene, beast }) : null
  const destination = new T.Vector3()
  let deck = null,
    onboard = false
  const cues = up
    ? [
        [0, 'lock', 'ハル「田んぼ、開けてよかよ！」'],
        [1.86, 'engine', ''],
        [2.37, 'hiss'],
        [4.08, 'lock'],
        [4.45, 'hiss'],
        [5.39, 'bell'],
        [5.93, 'catapult', 'ハル「白磁一号、発進！」'],
        [6.48, 'hiss'],
        [7.18, 'rattle', undefined, 0.94, -0.5],
        [7.87, 'rattle', '', 0.87, 0.5],
        [8.48, 'rattle', undefined, 0.87, -0.5],
        [9.1, 'rattle', undefined, 0.8, 0.5],
        [release - 0.35, 'hiss'],
        [release, 'rush'],
        [release + 0.29, 'splash', undefined, 0.75],
        [impact - 0.35, 'strain', undefined, 0.55],
        [impact, 'touchdown', ''],
        [impact + 0.69, 'servo', undefined, 0.82, -0.29],
        [impact + 1.14, 'lock', undefined, 0.8, 0.26],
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
        [12.52, 'hiss', ''],
        [13.3, 'lock'],
        [13.59, 'servo'],
        [14.08, 'lock'],
        [14.41, 'hiss'],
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
        [20.14, 'lock'],
        [20.37, 'strain', undefined, 0.97, -0.34],
        [20.48, 'servo', undefined, 0.95, 0.34],
        [20.86, 'rattle', undefined, 0.78],
        [closed, 'seal'],
      ]
  stage(0, 0)
  return {
    scene,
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
      return onboard ? feed.camera : camera
    },
    get overlay() {
      return onboard ? deck : null
    },
    update(dt) {
      if (ended || disposed) return
      time += dt
      while (cue < cues.length && time >= cues[cue][0]) {
        const [at, sound, text, level, pan] = cues[cue++]
        if (up && at === release) fx?.ambience('storm')
        if (sound) sfx(sound, level, pan)
        if (text !== undefined) caption(text)
      }
      stage(time, dt)
      giant?.draw(time)
      if (feed) {
        // Cut from the head camera to an overhead look down the
        // shaft, then regain the target only when the camera clears the field.
        onboard =
          (time >= 5.79 && time < 7.81) ||
          (time >= release - 0.79 && time < release + 1.78)
        // The portrait lens looks almost straight up during the climb.
        // Keep the rim of our own helmet out of the head camera.
        mecha.anchors.head.visible = !onboard
        if (onboard) {
          deck ??= createFlightDeck(host, 'up', session?.pod)
          feed.frame({ lift: time, aspect: innerWidth / innerHeight })
          const { height, speed } = ascent(time)
          const target =
            time > release + 0.43
              ? beast.anchors.core.getWorldPosition(destination)
              : null
          deck.frame({
            camera: feed.camera,
            clock: time,
            speed,
            depth: Math.max(0, -height),
            target,
            distance: destination.distanceTo(feed.camera.position),
          })
        } else if (deck) {
          if (time < release) deck.frame({ active: false })
          else {
            deck.dispose()
            deck = null
          }
        }
      }
      if (time >= (up ? launchEnd : docked)) {
        ended = true
        caption('')
        finish()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      giant?.dispose()
      deck?.dispose()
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
