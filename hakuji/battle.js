import { openSky } from './finishes.js'
import * as T from 'three'
import { createMecha, createBeast } from './models.js'
import { createCombat, gateSeconds } from './battleRules.js'
import { createArena } from './arena.js'
import { battleHud } from './battleHud.js'
const { sin, cos, PI } = Math
const { lerp, clamp } = T.MathUtils
const V = T.Vector3
const yaxis = new V(0, 1, 0)

function mesh(parent, geo, color, alpha = 1) {
  const obj = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color,
      transparent: alpha < 1,
      depthWrite: alpha === 1,
      opacity: alpha,
      blending: alpha < 1 ? T.AdditiveBlending : T.NormalBlending,
      side: T.DoubleSide,
    }),
  )
  parent.add(obj)
  return obj
}
function novaGate(scene) {
  const root = new T.Group(),
    frames = []
  root.visible = false
  scene.add(root)
  const swirl = { value: 0 }
  const dark = new T.Mesh(
    new T.CircleGeometry(11.7, 8),
    new T.ShaderMaterial({
      uniforms: { swirl },
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 p; void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: [
        'varying vec2 p;uniform float swirl;void main(){',
        'float r=length(p);float a=atan(p.y,p.x)+r*4.-swirl*.7;',
        'float d=sin(7.*a+swirl)*.06+sin(a*13.-swirl*.5)*.03;',
        'float w=pow(.5+.5*cos((r+d)*41.-swirl*2.6),6.);',
        'vec3 ink=mix(vec3(.003,.009,.053),vec3(.012,.27,.582),r*r*r*r);',
        'vec3 glow=vec3(.012,.39,1.)*(w*.31+pow(r,12.)+.48*pow(1.-r,5.));',
        'gl_FragColor=vec4(ink+glow,1.);',
        '#include <colorspace_fragment>',
        '}',
      ].join('\n'),
    }),
  )
  root.add(dark)
  dark.rotation.z = PI / 8
  const ring = mesh(
    root,
    new T.RingGeometry(11.3, 13.5, 8, 1, PI / 8),
    0x3ecfff,
    0.28,
  )
  ring.position.z = 0.04
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    const edge = mesh(root, new T.BoxGeometry(9.28, 0.49, 0.66), 0x406595)
    edge.position.set(11.32 * sin(a), 11.32 * cos(a), 0.12)
    edge.rotation.z = -a
    frames.push(edge)
    const line = mesh(root, new T.BoxGeometry(8.65, 0.088, 0.16), 0x97eaff)
    line.position.set(10.85 * sin(a), 10.85 * cos(a), 0.16)
    line.rotation.z = -a
    const star = mesh(root, new T.OctahedronGeometry(0.62), 0xb7ffff)
    star.position.set(12.3 * sin(a + PI / 8), 12.3 * cos(a + PI / 8), 0.28)
  }
  const spirals = []
  for (let i = 0; i < 6; i++) {
    const thread = mesh(
      root,
      new T.RingGeometry(
        5 + i * 0.72,
        5.11 + i * 0.72,
        8,
        1,
        PI * i * 0.4,
        PI * 1.4,
      ),
      0x62eeff,
      0.47,
    )
    thread.position.z = 0.2 + i * 0.041
    spirals.push(thread)
  }
  return {
    root,
    animate(s) {
      swirl.value = s.time
      const n = Math.floor(((gateSeconds - s.gate) * 8) / gateSeconds)
      frames.forEach((q, i) =>
        q.material.color.setHex(i < n ? 0xd0ffff : 0x4873ab),
      )
      spirals.forEach(
        (q, i) => (q.rotation.z = s.time * (i % 2 === 1 ? 0.34 : -0.26)),
      )
      if (s.mode === 'gate')
        root.scale.setScalar(
          0.012 + 0.988 * clamp((s.elapsed - 1.1) / 1.8, 0, 1),
        )
      else
        root.scale.setScalar(
          (0.69 + (0.31 * (root.position.y - 9.2)) / 8.8) *
            (1 + 0.015 * sin(s.time * 6)),
        )
    },
  }
}

function beam(scene, tint) {
  const root = new T.Group()
  scene.add(root)
  root.visible = false
  for (let [r, c, a] of [
    [0.58, 0xfffbdb, 1],
    [1, tint, 0.76],
    [1.8, tint, 0.24],
    [2.8, tint, 0.065],
  ]) {
    mesh(root, new T.CylinderGeometry(r, r * 0.72, 1, 12), c, a)
  }
  const dir = new V()
  return (from, to, w) => {
    root.visible = !!w
    if (!w) return
    dir.subVectors(to, from)
    root.scale.set(w, dir.length(), w)
    root.position.copy(from).lerp(to, 0.5)
    root.quaternion.setFromUnitVectors(yaxis, dir.normalize())
  }
}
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
export function createBattle({ host, renderer, finish, sfx = () => {} }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.12, 340)
  const arena = createArena(scene),
    haru = createMecha(),
    monster = createBeast()
  scene.add(haru.root, monster.root)
  openSky(haru.root)
  const fx = sparks(scene),
    gate = novaGate(scene),
    blue = beam(scene, 0x36b8ff),
    orange = beam(scene, 0xff701e)
  const flare = new T.PointLight(0x64dcff, 0, 23)
  scene.add(flare)
  const shot = mesh(scene, new T.SphereGeometry(1, 15, 10), 0x8af4ff, 0.68)
  const shadow = mesh(scene, new T.CircleGeometry(1, 34), 0x3a2739)
  shadow.rotation.x = -PI / 2
  shadow.scale.set(2.9, 1.8, 1)
  shadow.material.transparent = true
  shadow.material.opacity = 0.4
  shadow.material.depthWrite = false
  const beastShadow = shadow.clone()
  scene.add(beastShadow)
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
    disposed = false,
    result = '',
    walk = 0,
    burst = 0
  const hud = battleHud(host, sim, (dx, dy) => {
    camOffset = clamp(camOffset + dx, -1.3, 1.3)
    elev = clamp(elev + dy, -5.8, 9)
    dragDelay = 1.45
  })
  function event(name) {
    if (['win', 'broken', 'timeout'].includes(name)) {
      result = name
      return
    }
    const sounds = {
      hit: 'hit',
      combo: 'smash',
      hurt: 'smash',
      crack: 'smash',
      stagger: 'bell',
      guard: 'click',
      throw: 'step',
      slam: 'smash',
      beam: 'laser',
      charge: 'laser',
      warn: 'bell',
      gate: 'laser',
      link: 'bell',
      blast: 'gun',
      open: 'bell',
      dodge: 'step',
    }
    if (sounds[name]) sfx(sounds[name])
    if (['hit', 'combo', 'hurt', 'crack', 'slam', 'blast'].includes(name)) {
      shake = name === 'blast' ? 0.64 : name === 'slam' ? 0.51 : 0.25
      const hit = name === 'hurt' ? haru : monster
      if (name === 'crack') monster.anchors.weak.getWorldPosition(tmp)
      else
        tmp
          .copy(hit.root.position)
          .addScaledVector(yaxis, name === 'slam' ? 0.2 : 5.9)
      fx.burst(
        tmp,
        name === 'crack' ? 0x98efff : name === 'slam' ? 0xb1e6ed : 0xffcd79,
        32,
        name === 'slam' ? 1.9 : 1,
      )
      if (name === 'hurt') hud.pulse(0.64)
    }
    if (name === 'gate') {
      const angle = Math.atan2(e.x - p.x, e.z - p.z)
      gate.root.position.set(e.x + sin(angle) * 22, 18, e.z + cos(angle) * 22)
      gate.root.rotation.y = angle + PI
      gate.root.visible = true
      arena.smash(e, 8)
    }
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
    let factor = clamp(0.72 - near * 0.18, 0.4, 0.72)
    let high = 5.47
    if (sim.mode === 'gate') {
      eye = 7.3
      side = 9 - 2 * narrow
      high = 10
      back = 11 + 4 * narrow
      factor = 0.95
    }
    if (sim.mode === 'rise' || sim.mode === 'throw') {
      eye = 6.25
      side = 10
      high = 5.2
      back = 10
    }
    if (['allies', 'fire', 'firing'].includes(sim.mode)) {
      const close =
        sim.mode === 'allies' && sim.elapsed > 6.9 && sim.elapsed < 10.8
      if (close) {
        eye = 5.9
        side = 7
        back = -4.61
        factor = 0.03
        high = 7.6
      } else {
        eye = 8
        back = 9 + 6.35 * narrow
        side = 13 - 3.15 * narrow
        high = 8.59
        factor = 0.62
      }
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
  function update(dt, initial = false) {
    if (disposed) return
    dt = clamp(dt, 0, 0.15)
    const input = hud.read(dt)
    for (let left = dt; left > 1e-7; left -= 1 / 60)
      sim.step(Math.min(left, 1 / 60), input)
    if (result) {
      const r = result
      result = ''
      finish(r)
      return
    }
    const { mode: m, elapsed: t, phase } = sim
    A.set(p.x, p.y, p.z)
    B.set(e.x, e.y, e.z)
    haru.root.position.copy(A)
    monster.root.position.copy(B)
    haru.root.rotation.y = p.yaw
    monster.root.rotation.y = e.yaw
    monster.root.rotation.x =
      m === 'throw' && t > 0.42 && t < 1.33
        ? -PI * sin(((t - 0.42) / 0.91) * PI) * 0.52
        : 0
    shadow.position.copy(A)
    shadow.position.y = 0.034
    beastShadow.position.copy(B)
    beastShadow.position.y = 0.034
    haru.update(dt, p)
    monster.update(dt, {
      ...e,
      phase,
      weak: phase === 2,
      crystals: sim.crystals,
    })
    for (const [v, speed] of [
      [A, p.speed],
      [B, e.speed],
    ]) {
      if (v.y < 1.5 && arena.smash(v, 2.54)) {
        sfx('smash')
        shake = 0.36
        fx.burst(tmp.copy(v).addScaledVector(yaxis, 1), 0xbe9578, 50, 1.5)
      }
      if (speed > 0.48 && sim.time >= walk) {
        walk = sim.time + 0.49
        sfx('step')
        fx.burst(
          tmp.copy(v).addScaledVector(yaxis, 0.09),
          Math.abs(v.x) < 26 ? 0xb0d8d9 : 0xcca87b,
          10,
          0.6,
        )
      }
    }
    if (m === 'allies' || m === 'fire' || m === 'firing') {
      // The sluice drags the beast onto the firing line. Freeze the clock
      // and keep the reactor open until the player deliberately fires.
      const angle = Math.atan2(
        gate.root.position.x - p.x,
        gate.root.position.z - p.z,
      )
      const k = clamp(dt * 2.15, 0, 1)
      if (m === 'allies' && t >= 2.56) {
        gate.root.position.y = lerp(gate.root.position.y, 9.2, k)
        gate.root.rotation.y = angle + PI
      }
      if (m === 'allies' && t >= 2.56 && t < 6.9) {
        const distance = Math.max(
          10,
          Math.min(20, A.distanceTo(gate.root.position) * 0.43),
        )
        e.x = lerp(e.x, p.x + sin(angle) * distance, k)
        e.z = lerp(e.z, p.z + cos(angle) * distance, k)
        p.yaw = angle
        fx.burst(tmp.copy(B).addScaledVector(yaxis, 0.45), 0xd7f3ff, 4, 1.23)
      }
    }
    gate.animate(sim)
    shot.visible = false
    flare.intensity = 0
    blue()
    orange()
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
        for (let i = 0.06; i < 0.7; i += 0.05)
          if (arena.smash(tmp.copy(from).lerp(end, i), 1.16))
            fx.burst(tmp, 0xfddbb1, 23)
      }
    }
    if (p.action === 'charge' || m === 'firing') {
      haru.anchors.gun.getWorldPosition(from)
      shot.visible = true
      shot.position.copy(from)
      shot.material.color.setHex(0xff9f4b)
      shot.scale.setScalar(0.3 + 1.07 * (m === 'firing' ? 1 : p.progress))
      flare.position.copy(from)
      flare.color.setHex(0xff8a26)
      flare.intensity = 99
      if (m === 'firing' && t > 0.5) {
        const w = clamp((t - 0.5) * 2.9, 0, 1)
        orange(from, gate.root.position, 2.25 * w)
        if (sim.time > burst) {
          burst = sim.time + 0.08
          fx.burst(tmp.copy(B).addScaledVector(yaxis, 7), 0xffdd7b, 15, 2)
        }
      }
    }
    fx.update(dt)
    follow(dt, initial)
    arena.update(dt, camera)
    hud.draw(dt)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    hud.dispose()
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
    for (const entry of resources) entry.dispose()
    scene.clear()
  }
  update(0, true)
  return { scene, camera, update, dispose, pause: hud.pause }
}
