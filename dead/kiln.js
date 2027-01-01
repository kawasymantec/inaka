import * as T from 'three'
import { kilnBlocked } from './kilnSpace.js'
import { kilnSurfaces } from './kilnSurfaces.js'
import { lights, illuminate } from './kilnLight.js'
import { carve, waterfall } from './kilnTunnel.js'
import { buildGate } from './kilnGate.js'
import { workshop } from './kilnWorkshop.js'
import { restingPlace, spirits } from './kilnAshes.js'
export { kilnSites } from './kilnSpace.js'

export function createKiln({ cachedPhoto } = {}) {
  const scene = new T.Scene()
  scene.name = '裏窯'
  scene.background = new T.Color(0x152334)
  scene.fog = new T.FogExp2(0x152334, 0.064)
  const root = new T.Group()
  scene.add(root)
  const { materials, ready, dispose } = kilnSurfaces(cachedPhoto)
  const [crypt, hall, passage, studio, entry] = carve(root, materials, lights)
  const cascade = waterfall(entry)
  const { racks, kiln } = workshop(root, materials, lights)
  const tomb = restingPlace(crypt, materials, lights)
  const souls = spirits(tomb.chamber, tomb.sites)
  const gateRoot = new T.Group()
  root.add(gateRoot)
  const gate = buildGate(gateRoot, materials, lights)
  const lamps = illuminate(root, kiln)
  let opening = 0,
    disposed = false
  return {
    scene,
    ready,
    blocked(x, z, r = 0) {
      return kilnBlocked(x, z, r, opening)
    },
    update(camera, time, dt, state = {}) {
      if (disposed) return
      opening = state.open || 0
      // Cull by doorway and tunnel length as well as the camera frustum.
      // At 32 metres the damp haze masks over 98% of any distant colour.
      const z = camera.position.z
      crypt.visible = opening > 0 && z < 21
      hall.visible = z < 42
      passage.visible = z > -17
      studio.visible = z > -10
      racks.visible = z > -7
      entry.visible = z > -0.01
      kiln.visible = z < 30
      gateRoot.visible = z < 24
      souls(
        state.released,
        dt,
        state.movie === 'spirits' ? state.elapsed : undefined,
      )
      cascade(time)
      gate(state, time, dt)
      lamps.update(camera, time, dt, state)
    },
    dispose() {
      if (disposed) return
      disposed = true
      lamps.dispose()
      dispose()
      const owned = new Set(Object.values(materials))
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (o.material && !owned.has(o.material)) o.material.dispose()
      })
      root.removeFromParent()
      root.clear()
    },
  }
}
