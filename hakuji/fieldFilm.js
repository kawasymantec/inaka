import * as T from 'three'
import { support } from './support.js'
import { openSky } from './finishes.js'
import { createArena } from './arena.js'
import { createBeast, createMecha } from './models.js'
import { lightBloom, fieldFX } from './fieldFX.js'
import { arrival } from './fieldNews.js'
import { novaGate } from './fieldGate.js'
import { victory, invasion } from './fieldFinale.js'

const { sin, cos, exp } = Math
export function createFieldFilm({ name, valley, damaged }) {
  const news = name === 'news',
    win = name === 'win'
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.052, 340)
  const arena = createArena(scene, {
    detailedPaddy: win,
    news,
    damaged: news ? undefined : damaged,
    valley,
    invasion: !news && !win,
    storm: news ? 0 : 1,
  })
  const monster = createBeast()
  scene.add(monster.root)
  const fx = fieldFX(scene),
    bloom = lightBloom(scene),
    tmp = new T.Vector3()
  function look(x, y, z, X, Y, Z, fov, adapt = 1) {
    const narrow = T.MathUtils.clamp(0.94 / camera.aspect, 1, 1.87)
    const widen = 1 + (narrow - 1) * adapt
    camera.fov =
      2 *
      T.MathUtils.radToDeg(
        Math.atan(Math.tan(T.MathUtils.degToRad(fov / 2)) * widen),
      )
    camera.updateProjectionMatrix()
    camera.position.set(x, y, z)
    camera.lookAt(X, Y, Z)
  }
  function shake(age, strength) {
    if (age < 0 || age > 1.94) return
    const a = strength * exp(-3.82 * age)
    camera.position.y += sin(age * 32) * a
    camera.position.x += cos(age * 23) * a * 0.29
    camera.rotateZ(a * 0.087 * sin(37 * age))
  }
  const context = { scene, camera, arena, monster, fx, bloom, tmp, look, shake }
  if (!news) {
    const mecha = createMecha()
    openSky(mecha.root)
    scene.add(mecha.root)
    Object.assign(context, { mecha, gate: novaGate(scene), name })
  }
  const play = news
    ? arrival(context)
    : win
      ? victory(context)
      : invasion(context)
  function frame(n, t, duration, dt) {
    // The pressure front reaches the valley just after the flash. It
    // recedes with the restoration wave only if Haru destroys the gate.
    if (news)
      arena.setStorm(
        n < 6
          ? 0
          : n === 6
            ? 0.8 * T.MathUtils.smoothstep(t, 0.47, 2)
            : n === 7
              ? 0.8 + 0.2 * T.MathUtils.smoothstep(t, 0, 1.2)
              : 1,
      )
    if (win)
      arena.setStorm(
        n < 64 ? 1 : n === 64 ? 1 - T.MathUtils.smoothstep(t, 0.48, 3.48) : 0,
      )
    // The support posts stay open across the cut to the beam duel.
    // The restoration wave closes each house as it reaches the terrace.
    if (win && n <= 65) {
      for (const [i, post] of arena.batteries.entries()) {
        const at =
          Math.hypot(post.root.position.x, post.root.position.z + 24) / 24
        const open =
          n < 64 ? 1 : n > 64 ? 0 : 1 - T.MathUtils.smoothstep(t, at, at + 1.13)
        post.update(
          open,
          tmp.set(0, 6.4, -4),
          0,
          i === 0 ? open : 0,
          open === 0 ? 0 : support.end + t,
        )
      }
    }
    fx.clear()
    bloom(null, 0)
    play(n, t, T.MathUtils.clamp(t / duration, 0, 1), dt)
    arena.update(dt, camera)
    fx.flush()
  }
  return { scene, camera, frame }
}
