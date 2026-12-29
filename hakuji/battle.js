import { lookAround } from './pilotLook.js'
import { smooth, support } from './support.js'
import { openSky } from './finishes.js'
import * as T from 'three'
import { disposeLocal } from './releaseSet.js'
import { createMecha, createBeast } from './models.js'
import { mesh, novaGate, beam } from './fieldGate.js'
import { createSalvo } from './salvo.js'
import {
  createCombat,
  shockCenter,
  shockRadius,
  takedown,
} from './battleRules.js'
import { impactDust } from './impactDust.js'
import { throwShot } from './throwShot.js'
import { createArena } from './arena.js'
import { createTheft } from './theft.js'
import { battleHud } from './battleHud.js'
import { battleAudio } from './battleAudio.js'
import { createFlightDeck } from './visor.js'
const { sin, cos, PI } = Math
const { lerp, clamp } = T.MathUtils
const V = T.Vector3
const yaxis = new V(0, 1, 0)

function sparks(scene) {
  const pieces = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    112,
  )
  pieces.frustumCulled = false
  pieces.count = 0
  scene.add(pieces)
  const o = new T.Object3D(),
    c = new T.Color()
  let bodies = []
  return {
    burst(where, tint, n = 22, scale = 1) {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          v = (1 + Math.random() * 7) * scale
        bodies.push({
          p: where.clone(),
          v: new V(cos(a) * v, Math.random() * 9 * scale, sin(a) * v),
          life: 0.52 + 0.56 * Math.random(),
          tint,
          w: (0.08 + Math.random() * 0.16) * scale,
        })
      }
      if (bodies.length > 112) bodies = bodies.slice(-112)
    },
    update(dt) {
      bodies = bodies.filter((b) => b.life > 0 && b.p.y > -0.5)
      pieces.count = bodies.length
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i],
          k = b.w * Math.min(1, b.life * 2)
        b.p.addScaledVector(b.v, dt)
        b.v.y -= 18 * dt
        b.life -= dt
        o.position.copy(b.p)
        o.rotation.set(b.life * 6, i, b.life * 5)
        o.scale.set(k, k * 2.3, k)
        o.updateMatrix()
        pieces.setMatrixAt(i, o.matrix)
        pieces.setColorAt(i, c.setHex(b.tint))
      }
      if (bodies.length) {
        pieces.instanceMatrix.needsUpdate = true
        pieces.instanceColor.needsUpdate = true
      }
    },
  }
}
export function createBattle({
  session,
  host,
  renderer,
  finish,
  score,
  fx: mix,
  valley,
  damaged,
  sfx = () => {},
}) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.12, 340)
  const arena = createArena(scene, {
      storm: 1,
      valley,
      damaged,
      thunder: (strength) => {
        if (sim.mode === 'fight') sfx('thunder', strength)
      },
    }),
    haru = createMecha(),
    monster = createBeast()
  scene.add(haru.root, monster.root)
  openSky(haru.root)
  const fx = sparks(scene),
    dust = impactDust(scene),
    crash = throwShot(
      arena.homes,
      globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    ),
    gate = novaGate(scene),
    blue = beam(scene, 0x36b8ff)
  const flare = new T.PointLight(0x64dcff, 0, 23)
  scene.add(flare)
  const shot = mesh(scene, new T.SphereGeometry(1, 15, 10), 0x8af4ff, 0.68)
  // Fade the contact patch out towards the edge. A hard ellipse underneath
  // a fallen body reads as a hovering marker, especially on shallow water.
  const patch = new T.CircleGeometry(1, 34)
  const rgba = new T.Float32BufferAttribute(
    new Float32Array(patch.attributes.position.count * 4),
    4,
  )
  for (let i = 0; i < rgba.count; i++) rgba.setXYZW(i, 1, 1, 1, i === 0 ? 1 : 0)
  patch.setAttribute('color', rgba)
  const shadow = mesh(scene, patch, 0x090913)
  shadow.material.vertexColors = true
  shadow.rotation.x = -PI / 2
  shadow.scale.set(4, 2.7, 1)
  shadow.material.transparent = true
  shadow.material.opacity = 0.62
  shadow.material.depthWrite = false
  const beastShadow = shadow.clone()
  beastShadow.material = shadow.material.clone()
  scene.add(beastShadow)
  const raid = createTheft({ scene, monster, arena, gate, sfx })
  const salvo = createSalvo({ session, scene, haru, monster, arena, gate, sfx })
  const ripple = mesh(scene, new T.RingGeometry(0.91, 1, 58), 0xffda89, 0.57)
  ripple.rotation.x = -PI / 2
  let cutCamera = null
  const sim = createCombat(event)
  const { player: p, enemy: e } = sim
  const A = new V(),
    B = new V(),
    pos = new V(),
    focus = new V(),
    aim = new V(),
    tmp = new V(),
    end = new V(),
    from = new V()
  let shake = 0,
    camOffset = 0,
    elev = 0,
    dragDelay = 0,
    lookX = 0,
    lookY = 0,
    disposed = false,
    result = '',
    burst = 0,
    cockpit = false,
    deck = null,
    visor = null
  const target = new V()
  const inCabin = () => cockpit && sim.mode === 'fight'
  function switchView() {
    if (sim.mode !== 'fight') return cockpit
    if (!deck) {
      deck = createFlightDeck(host, 'fight', session?.pod)
      visor = new T.PerspectiveCamera(68, camera.aspect, 0.16, camera.far)
      // Only the forearms can enter the field of view of the head camera.
      // Separate layers preserve the complete suit for all exterior shots.
      camera.layers.enable(1)
      haru.root.traverse((o) => {
        if (o.isMesh) o.layers.set(1)
      })
      for (const forearm of [
        haru.anchors.leftForearm,
        haru.anchors.rightForearm,
      ])
        forearm.traverse((o) => {
          if (o.isMesh) o.layers.set(0)
        })
    }
    cockpit = !cockpit
    lookX = lookY = camOffset = elev = dragDelay = 0
    sfx('switch', 0.56)
    return cockpit
  }
  const lastStride = new Map()
  const sounds = battleAudio(
    sim,
    sfx,
    () => cutCamera ?? (inCabin() ? visor : camera),
  )
  const hud = battleHud(
    host,
    sim,
    (dx, dy) => {
      if (inCabin()) {
        lookX =
          T.MathUtils.euclideanModulo(lookX + dx + Math.PI, 2 * Math.PI) -
          Math.PI
        lookY = clamp(lookY + dy * 0.098, -1.57, 1.93)
        return
      }
      camOffset = clamp(camOffset + dx, -1.3, 1.3)
      elev = clamp(elev + dy, -5.8, 9)
      dragDelay = 1.45
    },
    switchView,
    () => {
      lookX = lookY = camOffset = elev = 0
    },
  )
  function event(name) {
    if (['win', 'broken', 'timeout'].includes(name)) {
      result = name
      return
    }
    sounds.event(name)
    if (name === 'slam') {
      tmp.set(e.x, 0, e.z)
      sounds.collapse(tmp, arena.smash(tmp, 4.25))
    }
    if (['hit', 'combo', 'hurt', 'crack', 'blast'].includes(name)) {
      shake = name === 'blast' ? 0.64 : 0.25
      const hit = name === 'hurt' ? haru : monster
      if (name === 'blast') haru.anchors.gun.getWorldPosition(tmp)
      else if (name === 'crack') monster.anchors.weak.getWorldPosition(tmp)
      else tmp.copy(hit.root.position).addScaledVector(yaxis, 5.9)
      fx.burst(tmp, name === 'crack' ? 0x98efff : 0xffcd79, 32)
      if (name === 'hurt') hud.pulse(0.64)
    }
    if (name === 'quake') {
      shake = 0.47
      ripple.position.set(
        e.x + sin(e.yaw) * shockCenter,
        0.19,
        e.z + cos(e.yaw) * shockCenter,
      )
      fx.burst(ripple.position, 0xd2b08b, 40, 1.57)
      sounds.collapse(ripple.position, arena.smash(ripple.position, 3.25))
    }
    if (name === 'gate') raid.begin(sim)
  }
  function follow(dt, initial = false) {
    const aspect =
      renderer.domElement.clientWidth /
      Math.max(1, renderer.domElement.clientHeight)
    const narrow = clamp((0.89 - aspect) * 2.3, 0, 1)
    if (camera.aspect !== aspect || initial) {
      camera.aspect = aspect
      camera.fov = 54 + 18 * narrow
      camera.updateProjectionMatrix()
    }
    dragDelay -= dt
    if (dragDelay <= 0) {
      camOffset *= Math.exp(-dt * 3.15)
      elev *= Math.exp(-dt * 2.62)
    }
    const dist = A.distanceTo(B)
    const a = Math.atan2(B.x - A.x, B.z - A.z) + camOffset
    let eye = 4.44 + 1.84 * narrow + 2.4 * clamp((13 - dist) / 7, 0, 1) + elev
    const near = clamp((14 - dist) / 8, 0, 1)
    let side = 7.5 + near * (5.9 + 3.95 * narrow)
    let back = 10 + 3.4 * narrow - near * (8.7 + 3.4 * narrow)
    const factor = clamp(0.72 - near * 0.18, 0.4, 0.72)
    let high = 5.47
    if (sim.mode === 'rise' || sim.mode === 'throw') {
      eye = 6.25
      side = 10
      high = 5.2
      back = 10
    }
    pos.set(
      A.x - sin(a) * back - cos(a) * side,
      eye + near * 3.2 * narrow,
      A.z - cos(a) * back + sin(a) * side,
    )
    focus.copy(A).lerp(B, factor)
    focus.y = high
    if (dist > 20 && sim.mode === 'fight') {
      pos.y += 3
      focus.y = 4.1
    }
    // Lift the camera before an intact roof can cross the sight line.
    if (!['rise', 'throw'].includes(sim.mode) && back > 0) {
      let closest = 16
      for (const h of arena.homes) {
        if (h.age < 0)
          closest = Math.min(closest, Math.hypot(pos.x - h.x, pos.z - h.z))
      }
      pos.y +=
        Math.max(0, 16.5 - pos.y) *
        (1 - T.MathUtils.smoothstep(closest, 6.1, 10.75))
    }
    const alpha = initial
      ? 1
      : 1 - Math.exp(-dt * (p.action === 'dodge' ? 5.2 : 8.75))
    camera.position.lerp(pos, alpha)
    aim.lerp(focus, alpha)
    shake *= Math.exp(-dt * 5.1)
    camera.lookAt(
      tmp.copy(aim).addScaledVector(yaxis, shake * sin(sim.time * 73)),
    )
  }
  // Keep the chase camera running for the throw and other cinematic beats.
  // The head lens follows the articulated eye while a stabilised reticle
  // stays on the beast's chest, independent of the pilot's shoulder swing.
  function headView(speed) {
    const active = inCabin()
    const distance = A.distanceTo(B)
    monster.anchors.core.getWorldPosition(target)
    if (active) {
      const near = 1 - T.MathUtils.smoothstep(distance, 5.4, 14.5)
      const portrait = 1 - T.MathUtils.smoothstep(camera.aspect, 0.48, 1.13)
      haru.anchors.head.localToWorld(visor.position.set(0, 0.028, 1.076))
      // The beast's snout projects four metres beyond the combat pivot.
      // Ease the optical centre backwards on the viewing axis at grappling
      // distance so neither the beak nor the crystal spines cross the lens.
      const range = Math.hypot(
        visor.position.x - target.x,
        visor.position.z - target.z,
      )
      const retreat = Math.log1p(Math.exp(7.8 - range))
      visor.position.x -= retreat * sin(p.yaw)
      visor.position.z -= retreat * cos(p.yaw)
      visor.position.y += shake * 0.42 * sin(sim.time * 73)
      visor.fov = 54 + near * 18 + portrait * 28
      // Put the sight line above the console, at 39% of the screen.
      visor.setViewOffset(camera.aspect, 1, 0, 0.11, camera.aspect, 1)
      visor.lookAt(target)
      const pitch = visor.rotation.reorder('YXZ').x
      lookY = clamp(lookY, -1.54 - pitch, 1.54 - pitch)
      lookAround(visor, lookX, lookY)
      visor.rotateZ(0.041 * shake * cos(sim.time * 51))
      visor.updateMatrixWorld()
    }
    deck.frame({
      camera: visor,
      lookX,
      lookY,
      clock: sim.time,
      hp: sim.hp,
      alert: !!sim.warning,
      speed,
      distance,
      target,
      active,
    })
  }
  function update(dt, initial = false) {
    if (disposed) return
    dt = clamp(dt, 0, 0.15)
    const input = hud.read(dt)
    for (let left = dt; left > 1e-7; left -= 1 / 60) {
      sim.step(Math.min(left, 1 / 60), input)
      sounds.tick()
    }
    if (result) {
      const r = result
      result = ''
      finish(r)
      return
    }
    const { mode: m, elapsed: t, phase } = sim
    const thrown =
      m === 'throw' ? t : m === 'rise' ? takedown.rise + t : undefined
    const speed = deck && dt ? Math.hypot(p.x - A.x, p.z - A.z) / dt : 0
    A.set(p.x, p.y, p.z)
    B.set(e.x, e.y, e.z)
    haru.root.position.copy(A)
    monster.root.position.copy(B)
    haru.root.rotation.y = p.yaw
    monster.root.rotation.y = e.yaw
    shadow.position.copy(A)
    shadow.position.y = 0.034
    beastShadow.position.copy(B)
    beastShadow.position.y = 0.034
    const prone =
      thrown === undefined
        ? 0
        : smooth(thrown, takedown.impact - 0.33, takedown.impact) *
          (1 - smooth(thrown, takedown.brace, takedown.roar))
    const side =
      prone * (1 - smooth(thrown ?? 0, takedown.unroll, takedown.brace))
    beastShadow.position.x -= 1.36 * cos(e.yaw) * side
    beastShadow.position.z += 1.36 * sin(e.yaw) * side
    beastShadow.material.opacity = (0.62 + 0.27 * prone) / (1 + 0.67 * e.y)
    beastShadow.scale.set(4 + prone * 1.48, 2.7 + prone * 4.3, 1)
    beastShadow.rotation.z = e.yaw
    dust(thrown === undefined ? -1 : thrown - takedown.impact, B, e.yaw)
    if (m === 'aim' || m === 'fire') {
      gate.root.position.set(0, 9.2, -24)
      gate.root.rotation.set(0, 0, 0)
    } else if (m === 'allies') {
      // Settle on the final line during the cut to the command room.
      if (t >= 2.1) {
        gate.root.position.lerp(end.set(0, 9.2, -24), 1 - Math.exp(-dt * 2))
        gate.root.rotation.set(0, 0, 0)
      }
    }
    haru.update(
      dt,
      p.action === 'charge' || m === 'firing'
        ? { ...p, aim: gate.root.position }
        : m === 'allies'
          ? { ...p, load: 0.44 * (1 - smooth(t, 10, 14)) }
          : p,
    )
    monster.update(dt, {
      ...e,
      combat: m === 'fight',
      ...(m === 'allies' && t >= 25.2 && t < 28.09
        ? {
            action: 'charge',
            progress:
              smooth(t, 25.2, support.returnFire) *
              (1 - smooth(t, 27.7, 28.09)),
          }
        : {}),
      thrown,
      phase,
      weak: phase === 2,
      crystals: sim.crystals,
    })
    if (m === 'allies') {
      const { torso, neck, skull, limbs } = monster.rig
      const guard =
        smooth(t, 14.54, 15.35) * (1 - smooth(t, 22.71, 24.32)) +
        smooth(t, 31.6, 32.8) * (1 - smooth(t, 34.46, 36.21))
      torso.rotation.x -= 0.23 * e.recoil
      torso.rotation.z += 0.083 * e.roll
      neck.rotation.x += 0.161 * guard
      skull.rotation.y -= 0.16 * e.roll
      for (const { s, arm, fore } of limbs) {
        arm.rotation.x -= 0.691 * guard
        arm.rotation.z -= s * 0.085 * guard
        fore.rotation.x -= 0.56 * guard
        fore.rotation.y -= s * 0.54 * guard
      }
    }
    for (const [v, fighter, actor] of [
      [A, p, haru],
      [B, e, monster],
    ]) {
      const destruction =
        (m !== 'allies' || t < 2.1 || t > 12.3) &&
        v.y < 1.5 &&
        arena.smash(v, 2.54)
      if (destruction) {
        sounds.collapse(v, destruction)
        shake = 0.36
        fx.burst(tmp.copy(v).addScaledVector(yaxis, 1), 0xbe9578, 50, 1.5)
      }
      // Footfall is the exact half-cycle when the raised knee straightens.
      const stride = actor.anchors.stride
      const landed = lastStride.get(actor) !== stride
      lastStride.set(actor, stride)
      if (landed) sounds.stride(fighter, actor.anchors)
      if (landed && Math.abs(fighter.speed) > 0.48 && v.y < 0.55) {
        const distance = camera.position.distanceTo(v)
        const weight =
          actor === haru ? 0.88 : Math.min(0.81, 16 / Math.max(1, distance))
        shake = Math.max(shake, 0.075 * weight)
        fx.burst(
          tmp.copy(v).addScaledVector(yaxis, 0.09),
          Math.abs(v.x) < 26 ? 0xb0d8d9 : 0xcca87b,
          10,
          0.6,
        )
      }
    }
    gate.animate(sim)
    shot.visible = false
    flare.intensity = 0
    blue()
    ripple.visible =
      e.action === 'slam' && e.progress >= 0.5 && e.progress < 0.72
    if (ripple.visible) {
      ripple.scale.setScalar(shockRadius(e.progress))
      ripple.material.opacity = 0.61 * (1 - (e.progress - 0.5) / 0.22) ** 2
    }
    if (e.action === 'charge' || e.action === 'beam') {
      monster.anchors.jaw.getWorldPosition(from)
      end.set(from.x + sin(e.yaw) * 85, 1, from.z + cos(e.yaw) * 85)
      const charging = e.action === 'charge'
      const power = charging ? e.progress : 0.95 + 0.12 * sin(27 * sim.time)
      shot.visible = true
      shot.material.color.setHex(0x70eaff)
      shot.position.copy(from)
      shot.scale.setScalar(0.3 + power * 1.2)
      flare.position.copy(from)
      flare.color.setHex(0x56d9ff)
      flare.intensity = power * 145
      blue(from, end, charging ? 0.039 : 0.84 * power)
      if (!charging && sim.time > burst) {
        burst = sim.time + 0.09
        for (let i = 0.06; i < 0.7; i += 0.05) {
          tmp.copy(from).lerp(end, i)
          const n = arena.smash(tmp, 1.16)
          if (n) {
            sounds.collapse(tmp, n)
            fx.burst(tmp, 0xfddbb1, 23)
          }
        }
      }
    }
    if (p.action === 'charge' && p.progress < 0.81) {
      haru.anchors.gun.getWorldPosition(from)
      shot.visible = true
      shot.position.copy(from)
      shot.material.color.setHex(0xffad44)
      shot.scale.setScalar(0.075 + 0.18 * p.progress)
      flare.position.copy(from)
      flare.color.setHex(0xff8a26)
      flare.intensity = 13 * p.progress
    }
    if (m === 'firing' && t >= 2.65) {
      mix?.ambience(null)
      score?.play(null)
    }
    fx.update(dt)
    follow(dt, initial)
    if (deck) headView(speed)
    cutCamera =
      raid.frame(sim, camera) ??
      salvo.frame(sim, camera, dt) ??
      crash(thrown, sim, camera)
    arena.update(dt, cutCamera ?? (inCabin() ? visor : camera))
    hud.draw(dt)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    hud.dispose()
    salvo.dispose()
    deck?.dispose()
    const resources = new Set()
    scene.traverse((node) => {
      if (node.isInstancedMesh) resources.add(node)
      if (node.geometry) resources.add(node.geometry)
      if (node.shadow) resources.add(node.shadow)
      if (node.material) {
        resources.add(node.material)
        if (node.material.map) resources.add(node.material.map)
        for (const u of Object.values(node.material.uniforms || {}))
          if (u.value?.isTexture) resources.add(u.value)
      }
    })
    for (const entry of resources) disposeLocal(entry)
    scene.clear()
  }
  update(0, true)
  return {
    get scene() {
      return salvo.scene ?? scene
    },
    get camera() {
      return cutCamera ?? (inCabin() ? visor : camera)
    },
    get overlay() {
      return inCabin() ? deck : null
    },
    get canSkip() {
      return sim.mode === 'allies'
    },
    get command() {
      return sim.mode === 'allies' && sim.elapsed >= 1.8 && sim.elapsed < 3.96
    },
    skipSupport() {
      if (sim.skipSupport()) update(0)
    },
    update,
    dispose,
    pause: hud.pause,
  }
}
