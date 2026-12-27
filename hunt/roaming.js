import { T, scene, camera, ground, texture } from '../engine.js'
import { blocks, collides } from '../collision.js'
import { footLevel } from '../wading.js'
import { waterAt } from '../ripples.js'
import { createViewModel, rifleBody } from './view.js'
import { fragileHit, breakFragile } from '../shatter.js'
import { ease, clamp } from './rules.js'
import { traceShot } from './roamingTrace.js'
import './roaming.css'

const cycle = 1.15
const { sin, exp } = Math

function controls(fire, aim, zoom, exit) {
  const ui = document.createElement('section')
  ui.id = 'roaming-rifle'
  ui.setAttribute('aria-label', '猟銃')
  ui.innerHTML = `
    <div class="rr-scope" aria-hidden="true"></div>
    <svg class="rr-cross" viewBox="-24 -24 48 48" aria-hidden="true">
      <path d="M0 -14V-5M14 0H5M0 14V5M-14 0H-5"/>
      <circle r="1.5" fill="currentColor" stroke="none"/>
    </svg>
    <div class="rr-pulse" aria-hidden="true"></div>
    <div class="rr-stock"><b>猟銃</b><span>装填済</span><i></i></div>
    <div class="rr-controls">
      <button data-act="leave" aria-label="しまう">しまう<kbd>H</kbd></button>
      <button data-act="aim" aria-label="構える" aria-pressed="false"><span>構える</span><kbd>X</kbd></button>
      <button data-act="zoom" aria-label="望遠" aria-pressed="false"><span>望遠</span><kbd>Z</kbd></button>
      <button data-act="shoot" aria-label="撃つ">撃つ<kbd>Q</kbd></button>
    </div>`
  const actions = { shoot: fire, aim, zoom, leave: exit }
  const stance = ui.querySelector('[data-act="aim"]')
  const label = ui.querySelector('.rr-stock span')
  const lens = ui.querySelector('[data-act="zoom"]')
  const button = ui.querySelector('[data-act="shoot"]')
  const pulse = ui.querySelector('.rr-pulse')
  const bar = ui.querySelector('.rr-stock i')
  const scope = ui.querySelector('.rr-scope')
  // The second thumb must work while a drag or the stick is captured.
  // An accessibility click with no preceding touch still activates once.
  ui.onpointerdown = (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled || e.button !== 0) return
    e.preventDefault()
    actions[b.dataset.act]()
  }
  ui.onclick = (e) => {
    const b = e.target.closest('button')
    if (b && !e.detail) actions[b.dataset.act]()
  }
  return {
    root: ui,
    aiming(on) {
      const label = on ? '下ろす' : '構える'
      stance.setAttribute('aria-pressed', String(on))
      stance.setAttribute('aria-label', label)
      stance.querySelector('span').textContent = label
    },
    lens(on) {
      const title = on ? '広角' : '望遠'
      lens.querySelector('span').textContent = title
      lens.setAttribute('aria-label', title)
      lens.setAttribute('aria-pressed', String(on))
    },
    optics(value) {
      scope.style.opacity = ease((value - 0.59) / 0.31)
    },
    recharge(age) {
      const loading = age < cycle
      if (loading !== button.disabled) {
        button.disabled = loading
        label.textContent = loading ? '装填中' : '装填済'
      }
      pulse.style.opacity = Math.max(0, 1 - age * 5.8)
      bar.style.transform = 'scaleX(' + clamp(age / cycle) + ')'
    },
  }
}

// One reusable dust puff at the point of impact. Water and ceramic cargo
// have their own game effects, including ripples and persistent fragments.
function dust(parent) {
  const map = texture(64, 64, (ctx) => {
    const cloud = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    cloud.addColorStop(0, '#ffffffee')
    cloud.addColorStop(0.3, '#ffffff77')
    cloud.addColorStop(1, '#ffffff00')
    ctx.fillStyle = cloud
    ctx.fillRect(0, 0, 64, 64)
  })
  const mat = new T.SpriteMaterial({ map, depthWrite: false, color: 0xe9d4af })
  const plume = new T.Sprite(mat)
  plume.layers.set(1)
  parent.add(plume)
  plume.visible = false
  return {
    clear() {
      plume.visible = false
    },
    burst(p, d) {
      plume.position.copy(p).addScaledVector(d, -0.052)
      plume.visible = true
      mat.opacity = 0.86
      plume.scale.setScalar(0.156)
    },
    step(dt, age) {
      if (!plume.visible) return
      plume.position.y += dt * 0.45
      plume.scale.setScalar(0.156 + age * 0.87)
      mat.opacity = 0.86 * (1 - ease(age / 0.48))
      plume.visible = age < 0.48
    },
  }
}

export function createRoamingRifle({
  player,
  hero,
  car,
  crowd,
  cyclist,
  breakables,
  smash,
  splash,
  alertCop,
  sound,
  wildlife,
  award,
  exit,
}) {
  const world = {
    wildlife,
    fragileHit,
    blocks,
    ground,
    footLevel,
    waterAt,
    crowd,
    cyclist,
    car,
    breakables,
  }
  const root = new T.Group()
  const eye = new T.Vector3(),
    direction = new T.Vector3(),
    offset = new T.Vector3(),
    probe = new T.Vector3()
  let carried,
    aimed = false,
    clearance = 2.36
  const previous = new T.Vector3()
  let ui,
    rifle,
    puff,
    before,
    ready = false
  let age = cycle,
    stowedAt = 0,
    raised = false,
    lift = 0,
    elapsed = 0,
    phase = 0,
    walk = 0

  function equip() {
    if (before) return
    if (!rifle) {
      rifle = createViewModel(root)
      carried = rifleBody(hero.g)
      carried.scale.setScalar(0.96)
      // Draw the view model only in the player's camera, never in the
      // river or storefront reflection pass.
      root.traverse((o) => o.layers.set(1))
      puff = dust(root)
      ui = controls(fire, aim, zoom, exit)
    }
    before = {
      position: camera.position.clone(),
      rotation: camera.rotation.clone(),
      fov: camera.fov,
      zoom: camera.zoom,
      visible: hero.g.visible,
    }
    // Toggling the rifle can't skip the reload, and returning later
    // shouldn't resume an old shot or leave dust hanging in the air.
    if (age < cycle)
      age = Math.min(cycle, age + (performance.now() - stowedAt) / 1000)
    ready = false
    walk = lift = 0
    raised = false
    aimed = false
    hero.g.visible = true
    carried.visible = true
    clearance = 2.36
    ui.aiming(false)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    previous.copy(player)
    scene.add(root)
    ui.lens(false)
    ui.optics(0)
    ui.recharge(age)
    document.body.append(ui.root)
    sound.hit(730, 0.16, 0.15)
  }
  function holster() {
    if (!before) return
    stowedAt = performance.now()
    ui.root.remove()
    aimed = false
    carried.visible = false
    puff.clear()
    scene.remove(root)
    hero.g.visible = before.visible
    camera.position.copy(before.position)
    camera.rotation.copy(before.rotation)
    camera.fov = before.fov
    camera.zoom = before.zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    raised = ready = false
    before = null
  }
  function aim() {
    if (!before) return
    aimed = !aimed
    raised = false
    lift = 0
    ui.optics(0)
    ui.aiming(aimed)
    ui.lens(false)
    sound.hit(720, 0.12, 0.1)
  }
  function zoom() {
    if (!before) return
    if (!aimed) aim()
    raised = !raised
    ui.lens(raised)
    sound.hit(1080, 0.132, 0.12)
  }
  function fire() {
    if (!before || !ready || age < cycle) return false
    const { kind, target, location, direction, severity } = traceShot(
      camera,
      world,
      eye,
    )
    age = 0
    ui.recharge(age)
    sound.hit(3490, 0.31, 0.69)
    sound.hit(820, 0.61, 0.82)
    sound.tone(156, 0.32, 0.38, 51)
    const dx = direction.x * 12,
      dz = direction.z * 12
    crowd.gunshot(player)
    const reward = wildlife.shot(player, kind === 'wildlife' ? target : null)
    if (reward) award(reward)
    if (kind === 'glass' || kind === 'pottery')
      breakFragile(target, direction.clone().multiplyScalar(16))
    if (kind === 'cargo') smash(target, dx, dz)
    if (kind === 'water') splash(location, waterAt(location.x, location.z))
    if (kind === 'person')
      crowd.stone(
        new T.Vector3(target.x, target.y + 0.85, target.z),
        dx,
        dz,
        'rifle',
      )
    if (kind === 'wall' || kind === 'truck' || kind === 'earth') {
      puff.burst(location, direction)
      sound.hit(kind === 'truck' ? 1720 : 475, 0.22, 0.26)
    }
    if (severity) alertCop(severity, 'rifle')
    return true
  }
  function step(dt, time) {
    if (!before) return
    elapsed = time
    clearance = Math.min(2.36, clearance + dt * 5)
    const pace = Math.min(
      1,
      (previous.distanceTo(player) / Math.max(dt, 0.001)) * 0.62,
    )
    previous.copy(player)
    walk += (pace - walk) * (1 - exp(-dt * 9))
    phase += dt * (7.6 + walk * 3.5)
    if (age < cycle) {
      const last = age
      age = Math.min(cycle, age + dt)
      if (last < 0.21 && age >= 0.21) sound.hit(647, 0.48, 0.39)
      if (last < 0.66 && age >= 0.66) sound.hit(390, 0.22, 0.33)
      if (age === cycle) sound.hit(1210, 0.13, 0.26)
      puff.step(dt, age)
      ui.recharge(age)
    }
    const next = clamp(lift + dt * (raised ? 4 : -5))
    if (next !== lift) ui.optics(next)
    lift = next
  }
  // Shoulder camera and first-person view converge at a typical clearing.
  // The shot itself always follows the actual centre of the rendered frame.
  function shoulder(yaw, pitch, bob, kick) {
    const c = Math.cos(yaw),
      s = sin(yaw)
    direction.set(-s * Math.cos(pitch), -sin(pitch), -c * Math.cos(pitch))
    const lateral = 0.58 * Math.min(1, camera.aspect * 1.56)
    offset
      .set(c * lateral, 0.24, -s * lateral)
      .addScaledVector(direction, -2.36)
    for (let d = 0.08; d <= clearance + 0.09; d += 0.092) {
      probe.copy(eye).addScaledVector(offset, d / 2.36)
      if (
        collides(probe.x, probe.z, 0.135, true, probe.y) ||
        footLevel(probe.x, probe.z) > probe.y - 0.15 ||
        !crowd.free(probe.x, probe.z, 0.16)
      ) {
        clearance = Math.max(0.06, d - 0.155)
        break
      }
    }
    camera.position.copy(eye).addScaledVector(offset, clearance / 2.36)
    camera.lookAt(probe.copy(eye).addScaledVector(direction, 12))
    camera.rotateX(0.016 * kick)
    camera.updateMatrixWorld()
    hero.g.visible = clearance > 0.61
    carried.visible = hero.g.visible
    rifle(0, 1, 1, 0, 1)
    const y = hero.young ? 1.022 : 0.977
    carried.position.set(
      0.13,
      y + 0.009 * bob * sin(phase) + 0.012 * kick,
      -0.316 + 0.047 * kick,
    )
    carried.rotation.set(
      clamp(-pitch, -0.5, 0.46) - 0.07 + 0.19 * kick,
      0.21,
      -0.085,
      'YXZ',
    )
    for (let i = 0; i < 2; i++) {
      // Solve in the moving ribcage frame, never fix hands in world space.
      probe.set(0, i ? -0.116 : -0.094, i ? 0.075 : -0.202)
      carried.localToWorld(probe)
      hero.motion.guideHand(hero.trunk.worldToLocal(probe), 1, i)
    }
  }
  function frame(yaw, pitch) {
    if (!before) return player
    const optics = ease(lift)
    const kick = age > 0.55 ? 0 : exp(-age * 8) * sin(age * 29)
    const fov = aimed ? 62 - 41 * optics : 54
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const bob = walk * (1 - 0.75 * optics)
    eye.copy(player)
    eye.y += (hero.young ? 1.43 : 1.35) + 0.014 * bob * sin(phase)
    if (!aimed) {
      shoulder(yaw, pitch, bob, kick)
      ready = true
      return player
    }
    hero.g.visible = false
    carried.visible = false
    camera.position.copy(eye)
    camera.rotation.set(
      -pitch + 0.045 * kick,
      yaw,
      0.004 * bob * sin(0.5 * phase),
      'YXZ',
    )
    camera.updateMatrixWorld()
    // On narrow phones reduce horizontal displacement so the stock
    // remains within the lower-right corner of the frame.
    rifle(
      elapsed + walk * sin(phase) * 0.2,
      Math.tan((fov * Math.PI) / 360),
      Math.max(lift, 0.27 * clamp((0.86 - camera.aspect) / 0.4)),
      kick,
      1 - walk,
    )
    ready = true
    return player
  }
  return {
    equip,
    holster,
    frame,
    step,
    fire,
    aim,
    zoom,
    get aimed() {
      return aimed
    },
    get zoomed() {
      return raised
    },
  }
}
