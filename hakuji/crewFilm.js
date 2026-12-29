import * as T from 'three'
import { releaseSet } from './releaseSet.js'
import { warmCast } from './crewCast.js'
import { atHome } from './crewHome.js'
import { station } from './crewStations.js'
import { bridgeSpeaker } from './bridge.js'

// Each shot has a moving lens and a real three-dimensional stage. Keep
// invisible sets out of the draw list and dispose them with the reel.
export function createCrewFilm({ name, session, valley }) {
  const home = name === 'news' || name === 'sit'
  // A session owns the warmed deck through launch, fire support and defeat.
  if (!home && session?.crew) return { ...session.crew, dispose() {} }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.018, 30)
  if (name === 'team') warmCast('fumi', 'gen', 'kiyoshi', 'sayo', 'haru')
  else warmCast(home ? 'haru' : 'fumi')
  scene.background = new T.Color(home ? 0x302116 : 0x020912)
  scene.fog = new T.FogExp2(home ? 0xbf9362 : 0x32455e, home ? 0.106 : 0.074)
  const key = new T.DirectionalLight(
    home ? 0xffddaf : 0xffebd1,
    home ? 2.32 : 1.1,
  )
  key.position.set(home ? 2.3 : 1.35, 2.77, 2.22)
  key.target.position.set(0, 1, 0)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -1.28,
    right: 1.28,
    top: 1.28,
    bottom: -1.28,
    near: 0.18,
    far: 8,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.00023
  key.shadow.normalBias = 0.003
  const rim = new T.DirectionalLight(
    home ? 0xffae63 : 0x75c7ff,
    home ? 1.4 : 2.53,
  )
  rim.position.set(-1, 1, -2)
  const fill = new T.HemisphereLight(0xe3f0ff, 0xd3a88f, home ? 1.13 : 0.48)
  scene.add(key, key.target, rim, fill)
  const stages = new Map()
  let previous
  function frame(eye, target, fov, autoFit = true) {
    camera.position.set(...eye)
    camera.lookAt(...target)
    const portrait = autoFit
      ? T.MathUtils.clamp(0.93 / camera.aspect, 1, 1.83)
      : 1
    camera.fov =
      (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * portrait) * 180) /
      Math.PI
    camera.updateProjectionMatrix()
  }
  return {
    scene,
    camera,
    dispose() {
      releaseSet(scene)
      stages.clear()
    },
    frame(n, t, d, dt = 0, relay) {
      const id = bridgeSpeaker(n, t) ? 31 : n
      if (!stages.has(id)) {
        const set = home
          ? atHome(n === 13, false, n === 3)
          : station(id, valley?.get('yama'))
        stages.set(id, set)
        scene.add(set.root)
      }
      if (home) scene.fog.density = n === 3 ? 0.029 : 0.106
      const set = stages.get(id)
      if (previous !== set) {
        if (previous) previous.root.visible = false
        set.root.visible = true
        if (!home) {
          const bridge = id === 31
          const extent = bridge ? 4.75 : 1.28
          // Keep just a warm pool of overhead light and a grazing edge on
          // the hair. The main light on each face comes from its own desk.
          key.position.set(...(bridge ? [4.8, 4.6, 2.1] : [1.35, 2.77, 2.22]))
          key.intensity = bridge ? 0.76 : 1.1
          key.color.setHex(bridge ? 0xffd4ac : 0xffebd1)
          rim.position.set(...(bridge ? [-1.12, 0.88, -2] : [-1, 1, -2]))
          rim.intensity = bridge ? 1.72 : 2.53
          fill.intensity = bridge ? 0.225 : 0.48
          scene.fog.color.setHex(bridge ? 0x0e2038 : 0x32455e)
          scene.fog.density = bridge ? 0.044 : 0.074
          Object.assign(key.shadow.camera, {
            left: -extent,
            right: extent,
            top: extent,
            bottom: -extent,
            far: bridge ? 18 : 8,
          })
          key.shadow.camera.updateProjectionMatrix()
        }
        previous = set
      }
      return set.act(t, d, frame, n, camera.aspect, dt, relay)
    },
  }
}
