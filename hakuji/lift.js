// Two continuous spaces connected by the cradle track. All lengths in metres.
// The pilot is a second pose of the walking rig, not a second game actor.
import { createFlightDeck } from './visor.js'
import { createVisorView } from './visorView.js'
import * as T from 'three'
import { rig, random } from './modelParts.js'
import { createMecha, createBeast } from './models.js'
import { createArena } from './arena.js'
import { drop, touchdown, seal, closed, docked } from './boarding.js'
import { buildRoute } from './liftRoute.js'
import { buildSilo } from './liftSilo.js'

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
  seat.add(pivot)
  // Child paths refer to the actual player, including hairpin and costume.
  const dupe = (part) =>
    part === hero.pivot
      ? pivot
      : dupe(part.parent).children[part.parent.children.indexOf(part)]
  const trunk = dupe(hero.trunk),
    head = dupe(hero.head)
  pivot.visible = true
  pivot.quaternion.identity()
  pivot.position.set(0, 0.28 - hero.legs[0].position.y * pivot.scale.y, 0.115)
  for (const [j, k] of sides.entries()) {
    dupe(hero.legs[j]).rotation.set(1.205, 0.025 * k, 0)
    dupe(hero.knees[j]).rotation.set(-2.81, 0, 0)
    dupe(hero.feet[j]).rotation.set(0.12, k * 0.11, 0)
    dupe(hero.hands[j]).rotation.set(0.29, k * 0.73, -k * 0.09)
  }
  if (!hero.young) {
    const apron = dupe(hero.apron)
    // Fold the lower apron over the tops of the thighs. Never write into
    // the shared actor's dynamic buffer.
    apron.geometry = apron.geometry.clone()
    const a = apron.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      const lap = smoothstep(-a.getY(i), -8, 9)
      const d = Math.max(0, -a.getY(i) - 10)
      a.setY(
        i,
        a.getY(i) + 0.74 * d + 9.6 * sin((Math.min(d, 156) * Math.PI) / 156),
      )
      a.setZ(
        i,
        a.getZ(i) -
          0.685 * d -
          8 * lap -
          8 * sin((Math.min(d, 70) * Math.PI) / 70),
      )
    }
    apron.geometry.computeVertexNormals()
  }
  const arms = hero.arms.map(dupe),
    elbows = hero.elbows.map(dupe),
    knot = dupe(hero.knot)
  const legs = hero.legs.map(dupe),
    knees = hero.knees.map(dupe),
    feet = hero.feet.map(dupe)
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
      -0.06 +
      0.09 * wind +
      0.097 * reach -
      0.21 * air -
      0.31 * dip +
      0.048 * brace +
      0.013 * sin(4.4 * t)
    pivot.position.y = hip - 0.182 * reach
    pivot.position.z = 0.115 * (1 - reach)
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
      legs[j].rotation.set(1.205 + 0.342 * bend + 0.226 * air, 0.025 * k, 0)
      knees[j].rotation.x = -2.81 + 1.184 * unfold
      feet[j].rotation.set(
        0.12 - 0.084 * reach - 0.29 * air,
        k * (0.11 - 0.073 * reach),
        0,
      )
      arms[j].rotation.set(
        0.19 + 0.037 * reach + 0.62 * air - 0.14 * dip,
        0,
        k * (0.1 + 0.67 * air + 0.09 * reach),
      )
      elbows[j].rotation.set(
        0.73 + 0.64 * reach - 0.41 * air,
        k * (0.37 - 0.32 * reach),
        0,
      )
    }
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
  mode,
  host,
  hero,
  sfx = () => {},
  caption = () => {},
  finish,
}) {
  const up = mode === 'up'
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
        arena: createArena(scene, { launch: true }),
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
        [5.93, 'engine', 'ハル「白磁一号、発進！」'],
        [6.48, 'hiss'],
        [6.97, 'splash'],
        [8.49, 'shock', ''],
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
        [7.63, 'gate'],
        [8.09, 'lock'],
        [8.73, 'lock'],
        [8.81, '', 'ハル「白磁一号……あんたの出番が来たばい」'],
        [10.69, 'click'],
        [12.52, 'hiss', ''],
        [13.3, 'lock'],
        [13.59, 'servo'],
        [14.08, 'lock'],
        [14.41, 'hiss'],
        [drop - 0.1, 'switch'],
        [drop, 'fall'],
        [15.82, 'servo'],
        [touchdown, 'hit'],
        [touchdown + 0.09, 'hiss'],
        [17.38, 'lock'],
        [17.56, 'servo'],
        [18.22, 'rumble'],
        [19.18, 'lock'],
        [seal, 'hiss'],
        [19.93, 'lock'],
        [20.36, 'gate'],
        [20.85, 'rattle'],
        [closed - 0.08, 'shock'],
      ]
  stage(0, 0)
  return {
    scene,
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
        const [, sound, text] = cues[cue++]
        if (sound) sfx(sound)
        if (text !== undefined) caption(text)
      }
      stage(time, dt)
      if (feed) {
        onboard = time >= 5.79 && time < 7.78
        if (onboard) {
          deck ??= createFlightDeck(host, 'up')
          feed.frame({ lift: time, aspect: innerWidth / innerHeight })
          const speed = time < 6 ? 0 : 19 - 10.72 * (time - 6)
          const target =
            time > 6.43
              ? beast.anchors.core.getWorldPosition(destination)
              : null
          deck.frame({
            camera: feed.camera,
            clock: time,
            speed,
            target,
            distance: destination.distanceTo(feed.camera.position),
          })
        } else if (deck) {
          deck.dispose()
          deck = null
        }
      }
      if (time >= (up ? 10.5 : docked)) {
        ended = true
        caption('')
        finish()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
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
          x.dispose?.()
        }
      }
      scene.traverse((o) => {
        if (!o.isSprite) release(o.geometry)
        if (o.isInstancedMesh) release(o)
        if (o.shadow) release(o.shadow)
        release(o.material?.uniforms?.valley?.value)
        release(o.material?.uniforms?.peak?.value)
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
