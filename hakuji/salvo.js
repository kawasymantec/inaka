import * as T from 'three'
import { cannon } from './battleRules.js'
import { createCrewFilm } from './crewFilm.js'
import { warmCast } from './crewCast.js'
import { sheath } from './victoryFX.js'
import { fieldFX, lightBloom } from './fieldFX.js'
import { mesh, beam } from './fieldGate.js'
import { releaseSet } from './releaseSet.js'
import { random, V, PI } from './modelParts.js'

const { sin, cos, exp, max } = Math
const { smoothstep: S, clamp } = T.MathUtils
const tones = [0xa28168, 0x76604c, 0x9a9284, 0x453b2e]
const up = new V(0, 1, 0),
  origin = new V()

// The ally on the radio is at their actual station. Reuse its articulated
// controls, then cut back to the same live battlefield and locked target.
const relays = [
  [0.29, 2.2, 32],
  [2.2, 3.91, 35],
  [4.64, 5.8, 34],
  [5.8, 6.95, 33],
  [8.95, 10.7, 32],
  [10.7, 12.23, 33],
]
// Sayo pulls the sluice handle on camera, then the water reaches the
// paddies. Keep this sequence on simulation time even during face inserts.
const relief = [
  [1.49, 'switch', 0.62, 0.26],
  [2.64, 'servo', 0.75, -0.28],
  [3.6, 'lock', 0.89, -0.12],
  [3.91, 'splash', 1, 0.2],
  [4.63, 'hiss', 0.77, 0.3],
  [5.74, 'strain', 0.81, -0.25],
  [6.93, 'engine', 0.93],
  [9.37, 'alarm', 0.62, 0.33],
  [10.86, 'rattle', 0.8, -0.32],
  [12.24, 'seal', 0.7],
]
const sequence = [
  [0.28, 'lock', 0.93, -0.25],
  [0.62, 'servo', 0.83, 0.13],
  [1.04, 'lock', 1.03, 0.24],
  [1.6, 'lock', 1.15],
  [2.06, 'focus', 0.95],
  [4.29, 'jet', 0.93],
]
export function createSalvo({ scene, haru, gate, sfx }) {
  const camera = new T.PerspectiveCamera(48, 1, 0.046, 338)
  camera.layers.enable(1)
  const glow = lightBloom(scene),
    fx = fieldFX(scene)
  glow(null, 0)
  const beamline = beam(scene, 0xffae49),
    spiral = sheath(scene)
  spiral(null, null, 0, 0)
  warmCast('fumi', 'sayo', 'gen', 'kiyoshi', 'haru')
  const burst = new T.Group()
  burst.visible = false
  scene.add(burst)
  const arcs = []
  // A pulse propagates away from the barrel. Detached segments turn with
  // the rifling, then shear away from the shock front.
  for (let j = 0; j < 4; j++) {
    const core = mesh(burst, new T.RingGeometry(0.972, 1, 64), 0xfff4cb, 0.75)
    const flare = mesh(core, new T.RingGeometry(0.89, 1.07, 64), 0xff872a, 0.19)
    const band = mesh(
      core,
      new T.RingGeometry(1.09, 1.105, 32, 1, PI * j, PI * 1.36),
      0xffbd52,
      0.69,
    )
    arcs.push({ core, flare, band })
  }
  const count = 136
  const rng = random(93)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    count,
  )
  const embers = Array.from({ length: count }, (_, i) => {
    sparks.setColorAt(i, new T.Color(i % 5 ? 0xffaf41 : 0xf4fdff))
    return [rng(), rng() * PI * 2, 0.64 + 1.27 * rng(), 0.021 + rng() * 0.023]
  })
  sparks.frustumCulled = false
  burst.add(sparks)
  const axis = new V(),
    muzzle = new V(),
    target = new V(),
    pivot = new V(),
    focus = new V(),
    eye = new V()
  const blank = new T.Object3D()
  let insert,
    crew,
    reliefCue = 0,
    cue = 0
  const reduced = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches
  function frame(sim, chase, dt) {
    const { mode, elapsed: t } = sim
    insert = null
    if (mode === 'allies') {
      while (reliefCue < relief.length && t >= relief[reliefCue][0]) {
        const [, name, level, pan] = relief[reliefCue++]
        sfx(name, level, pan)
      }
      for (const [start, end, id] of relays) {
        if (t < start || t >= end) continue
        crew ??= createCrewFilm({ name: 'relay' })
        crew.camera.aspect = chase.aspect
        const offset =
          id === 34 ? 1.26 : id === 33 ? 0.85 : id === 32 && start > 8 ? 1 : 0
        crew.frame(id, t - start + offset, end - start + offset + 0.47, dt)
        insert = crew
        return crew.camera
      }
    }
    if (mode !== 'firing') return null
    while (cue < sequence.length && t >= sequence[cue][0]) {
      const [, name, level, pan] = sequence[cue++]
      sfx(name, level, pan)
    }
    if (t >= cannon.pilot && t < cannon.silence) {
      crew ??= createCrewFilm({ name: 'relay' })
      crew.camera.aspect = chase.aspect
      crew.frame(37, t - cannon.pilot, cannon.silence - cannon.pilot, dt)
      insert = crew
      burst.visible = false
      return crew.camera
    }
    const age = t - cannon.blast,
      fired = age >= 0
    camera.aspect = chase.aspect
    const narrow = clamp(0.98 / camera.aspect, 1, 2.02)
    const lens = (fov, fit = 0.76) => {
      camera.fov =
        (2 *
          Math.atan(Math.tan((fov * PI) / 360) * (1 + fit * (narrow - 1))) *
          180) /
        PI
    }
    haru.anchors.gun.getWorldPosition(muzzle)
    axis.copy(gate.root.position).sub(muzzle).normalize()
    burst.visible = true
    burst.position.copy(muzzle)
    burst.quaternion.setFromRotationMatrix(
      blank.matrix.lookAt(axis, origin, up),
    )
    const charge =
      S(t, 0.19, 2.29) * (1 - 0.94 * S(t, cannon.silence, cannon.blast - 0.01))
    // The leading edge stops just short of the beast. The impact shot
    // picks up this same left-to-right movement on the next cut.
    const reach =
      clamp(
        Math.hypot(sim.enemy.x - muzzle.x, sim.enemy.z - muzzle.z) - 3,
        4.7,
        20,
      ) * 0.65
    const distance =
      reach * (0.37 * S(age, 0, 0.29) + 0.63 * S(age, 0.29, 2.95))
    const width = 0.69 + 0.43 * exp(-max(0, age) * 9) + 0.036 * sin(54 * t)
    target.copy(muzzle).addScaledVector(axis, distance)
    beamline(muzzle, target, fired ? width : 0)
    spiral(muzzle, target, fired ? width : 0, t - cannon.end)
    glow(
      muzzle,
      fired ? 11 + 22 * exp(-age * 4) : 3.26 * charge,
      0xffac38,
      fired ? 414 : 18 * charge,
      fired ? 0.88 : charge * 0.46,
    )
    arcs.forEach(({ core, flare, band }, i) => {
      const q = (age - 0.133 * i) / 1.32
      core.visible = q > 0 && q < 1
      if (!core.visible) return
      core.scale.setScalar(1.16 + (7.54 - 1.03 * i) * (1 - (1 - q) ** 2))
      core.position.z = q * reach * 0.76
      core.rotation.z = q * (i % 2 ? 3 : -4)
      const alpha = (1 - q) ** 2
      core.material.opacity = 0.72 * alpha
      flare.material.opacity = 0.25 * alpha
      band.material.opacity = 0.82 * alpha
    })
    for (let i = 0; i < count; i++) {
      const [seed, base, speed, size] = embers[i]
      const phase = (seed + t * speed * (fired ? 1.43 : 0.75)) % 1
      const a = base + phase * (fired ? 0.42 : 1.81)
      const r = fired
        ? 0.64 + phase ** 2 * 3.63
        : 0.25 + 4.15 * (1 - phase) ** 2
      const w = size * sin(PI * phase) * (fired ? 1.07 : charge * 0.75)
      blank.position.set(
        cos(a) * r,
        sin(a) * r,
        fired ? phase * reach : 0.07 + 2.22 * (1 - phase),
      )
      blank.rotation.set(0, fired ? 0.17 * phase : -1.26, a, 'ZXY')
      blank.scale.set(w, w, w * (fired ? 13 : 5))
      blank.updateMatrix()
      sparks.setMatrixAt(i, blank.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
    fx.clear()
    for (const s of [-1, 1]) {
      pivot
        .set(s * 1.46, 0, 0.18)
        .applyQuaternion(haru.root.quaternion)
        .add(haru.root.position)
      fx.plume(age, pivot.x, 0.06, pivot.z, 1.28, false, true)
      fx.burst(age, pivot.x, 0.04, pivot.z, 0.69, tones)
    }
    fx.flush()

    // Camera coordinates are in the gun's frame. Keeping the final camera
    // on its left keeps the direction of fire consistent with the impact.
    function look(x, y, z, dx, dy, dz, roll = 0) {
      eye.set(x, y, z).applyQuaternion(burst.quaternion).add(muzzle)
      focus.set(dx, dy, dz).applyQuaternion(burst.quaternion).add(muzzle)
      camera.position.copy(eye)
      camera.lookAt(focus)
      camera.rotateZ(roll * (reduced ? 0.23 : 1))
    }
    if (t < 1.21) {
      const u = S(t, 0, 1.25)
      look(
        3.26 - 2.23 * u,
        -1.18 + 0.94 * u,
        3.87 - 0.84 * u,
        0,
        0,
        -0.51,
        0.14 - 0.19 * u,
      )
      lens(43 - 4 * u, 0.58)
    } else if (t < cannon.pilot) {
      const u = S(t, 1.21, 2.33)
      look(
        -4.21 - 2.93 * u,
        -1.98 - 2.61 * u,
        3.21 + 4.68 * u,
        0,
        -1.29 * u,
        -1.05 - 0.89 * u,
        -0.085 + 0.052 * u,
      )
      lens(49 + 6 * u, 0.68)
    } else if (!fired) {
      look(0.02, 0.04, 2.35, 0, 0, 0, t * 0.102)
      lens(44 - 8 * S(t, cannon.silence, cannon.blast), 0.59)
    } else if (age < 1.18) {
      const u = S(age, 0, 0.78)
      const shock =
        0.41 * sin(36 * age) * exp(-4.8 * age) * (reduced ? 0.18 : 1)
      look(
        -5.39 - 5.41 * u,
        -1.22 - 2.52 * u + shock,
        1.74 + 0.84 * u,
        0,
        -0.48 - u,
        -1.6,
        0.09 * (1 - u) + 0.1 * shock,
      )
      lens(54 + 4 * u)
    } else {
      const u = S(age, 1.18, 2.95)
      const drift = distance * (0.26 + u * 0.74)
      look(
        -10.12 + 3.11 * u,
        -2.61 + 1.92 * u,
        drift - 0.69,
        0,
        -0.82 + 0.82 * u,
        drift,
        -0.037 + 0.064 * u,
      )
      lens(57 - 12 * u, 0.6)
    }
    camera.updateProjectionMatrix()
    return camera
  }
  return {
    frame,
    get scene() {
      return insert?.scene
    },
    dispose() {
      releaseSet(crew?.scene)
    },
  }
}
