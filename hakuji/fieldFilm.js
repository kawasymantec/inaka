import * as T from 'three'
import { openSky } from './finishes.js'
import { createArena } from './arena.js'
import { createBeast, createMecha } from './models.js'
import { lightBloom, fieldFX } from './fieldFX.js'
import { arrival } from './fieldNews.js'
import { novaGate } from './fieldGate.js'
import { victory, invasion } from './fieldFinale.js'

const { sin, cos, exp } = Math
export function createFieldFilm({ name }) {
  const news = name === 'news',
    win = name === 'win'
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.052, 340)
  const arena = createArena(scene, { launch: win, invasion: !news && !win })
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
    fx.clear()
    bloom(null, 0)
    play(n, t, T.MathUtils.clamp(t / duration, 0, 1), dt)
    arena.update(dt, camera)
    fx.flush()
  }
  return { scene, camera, frame }
}
