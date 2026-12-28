import * as T from 'three'
import { group, PI, tau, random } from './modelParts.js'
import { cannon } from './battleRules.js'

const { sin, cos, max, exp } = Math
const { smoothstep: S } = T.MathUtils
const iron = 0x292d3a,
  black = 0x10131e,
  brass = 0xc68a4d,
  steel = 0x797e90
const axial = [PI / 2, 0, 0]

// Times are absolute from the player's trigger press. The victory shot
// continues the same pose and phase on a second copy of the machine.
export function discharge(pose, progress) {
  const firing = pose.action === 'shoot'
  const time = firing ? progress * cannon.end + (pose.sustain || 0) : 0
  const release = pose.release || 0
  const live = 1 - S(release, 0, 0.56)
  const draw = S(time, 0.05, 1.93) * (1 - S(release, 0.25, 0.88))
  const brace = S(time, 0.38, 2.24) * (1 - S(release, 0.21, 0.96))
  const age = time - cannon.blast
  const recoil = S(age, 0, 0.194) * (1 - S(age, 0.194, 0.82))
  const shove = S(age, 0.29, 0.85) * (1 - S(release, 0.1, 0.76))
  const strain =
    S(age, 0.05, 0.37) * live * (sin(61 * age) + 0.45 * sin(83 * age))
  const squeeze = S(time, cannon.silence, cannon.blast) * (1 - S(age, 0, 0.12))
  return {
    time,
    release,
    live,
    draw,
    brace,
    age,
    recoil,
    shove,
    strain,
    squeeze,
  }
}

// The focus is a hot volume over the moving bore. Both the white heart and
// the surrounding amber corona are depth-tested against the muzzle hardware.
function ignition(parent) {
  const light = new T.Mesh(
    new T.SphereGeometry(1, 32, 24),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { heat: { value: 0 }, clock: { value: 0 } },
      vertexShader: `
      varying vec3 view, normalV, local;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        local=position; normalV=normalMatrix*normal; view=-p.xyz;
        gl_Position=projectionMatrix*p;
      }
    `,
      fragmentShader: `
      varying vec3 view, normalV, local;
      uniform float heat,clock;
      void main(){
        float ray=clamp(dot(normalize(view),normalize(normalV)),0.,1.);
        float turbulence=sin(18.*local.z+clock*14.)*sin(13.*local.x+clock*9.);
        float light=pow(ray,3.)*.28+pow(ray,17.)*1.1+pow(ray,52.)*1.2;
        vec3 tint=mix(vec3(1.,.18,.016),vec3(1.,.95,.66),pow(ray,12.));
        gl_FragColor=vec4(tint,(light+.12*pow(ray,5.)*turbulence)*heat);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  parent.add(light)
  const rng = random(217)
  const streaks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    112,
  )
  streaks.frustumCulled = false
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(streaks)
  const tint = new T.Color(),
    pose = new T.Object3D()
  const seeds = Array.from({ length: 112 }, (_, i) => {
    streaks.setColorAt(i, tint.setHex(i % 3 ? 0xffbd62 : 0xfff8d9))
    return {
      angle: tau * rng(),
      rate: 0.71 + 0.82 * rng(),
      phase: rng(),
      width: 0.009 + 0.027 * rng(),
    }
  })
  return (power, time, age, live) => {
    light.material.uniforms.clock.value = time
    light.material.uniforms.heat.value = power
    light.scale.setScalar(0.48 + power * 0.63)
    const blast = age >= 0
    const gather =
      S(time, 0.88, 2.14) * (1 - S(time, cannon.silence, cannon.blast))
    const surge = blast ? 1 - S(age, 0.12, 0.55) : 0
    streaks.visible = surge + gather > 0
    if (!streaks.visible) return
    for (const [i, { angle, rate, phase, width }] of seeds.entries()) {
      const u = blast
        ? Math.min(1, max(0, age * rate * 2.31 - phase * 0.18))
        : (phase + time * rate * 1.08) % 1
      const a = angle + (blast ? 0 : 1.63 * u + time * 0.91)
      const d = blast ? 0.38 + u * (3.21 + rate) : 0.18 + 2.29 * (1 - u)
      pose.position.set(
        cos(a) * d,
        sin(a) * d,
        blast ? u * (1.7 + phase * 4.9) : 0.88 * (1 - u),
      )
      pose.rotation.set(
        0,
        blast ? -0.78 : -0.28,
        a + (blast ? 0 : -0.73),
        'ZYX',
      )
      const size = width * sin(u * PI) * live * (blast ? surge : gather)
      pose.scale.set(size * (blast ? 13 : 6), size, size)
      pose.updateMatrix()
      streaks.setMatrixAt(i, pose.matrix)
    }
    streaks.instanceMatrix.needsUpdate = true
  }
}

// A two-stage telescoping kiln. The rings travel with the moving parts.
// Construction happens only when a scene first calls for the charged suit.
export function kiln(ctx) {
  const { chest, anchors, glaze, block, box, emit, rod, cylinder } = ctx
  const axis = group(chest, 0, 2.971, 1.43)
  axis.name = '白磁一号／窯砲'
  const outer = group(axis),
    inner = group(outer),
    iris = group(inner)
  outer.name = '白磁一号／外筒'
  inner.name = '白磁一号／内筒'
  const muzzle = anchors.gun,
    home = muzzle.position.clone()
  const exit = group(inner, 0, 0, 0.148)
  const glow = ignition(exit)
  const sleeves = []
  function shell(parent, profile, material, wall, atlas = 0) {
    const shell = group(parent)
    shell.rotation.x = PI / 2
    glaze(shell, profile, {
      color: material,
      wall,
      atlas,
      bevel: 0.016,
      segs: 32,
    })
  }
  function ring(parent, z, r, tone, width) {
    const geo = new T.TorusGeometry(r, width, 8, 48)
    emit(parent, geo, tone, 0, 0, z)
  }
  function filament(parent, z, r, width = 0.022) {
    const mat = new T.MeshBasicMaterial({ color: 0xffa242 })
    const thread = new T.Mesh(new T.TorusGeometry(r, width, 7, 48), mat)
    parent.add(thread)
    thread.position.z = z
    sleeves.push(mat)
  }
  shell(
    axis,
    [
      [-0.46, 0.605],
      [-0.01, 0.646],
      [0.156, 0.667],
    ],
    iron,
    0.098,
  )
  ring(axis, 0.094, 0.653, brass, 0.047)
  shell(
    outer,
    [
      [-0.843, 0.58],
      [-0.135, 0.58],
      [-0.09, 0.666],
      [0.035, 0.666],
    ],
    steel,
    0.116,
  )
  ring(outer, -0.12, 0.648, black, 0.044)
  filament(outer, 0.037, 0.613)
  shell(
    inner,
    [
      [-1, 0.448],
      [-0.51, 0.449],
      [-0.37, 0.484],
      [-0.125, 0.484],
      [-0.076, 0.636],
      [0.047, 0.637],
    ],
    iron,
    0.115,
  )
  // A dark return surface inside the bore hides the back of the slide rails
  // when the camera looks into the muzzle at a shallow angle.
  const liner = new T.LatheGeometry(
    [
      [0.406, 0.057],
      [0.36, -0.083],
      [0.333, -0.546],
      [0.323, -1],
    ].map(([r, z]) => new T.Vector2(r, z)),
    32,
  )
  emit(inner, liner, black, 0, 0, 0, 1, 1, 1, axial)
  for (const z of [-0.093, -0.312, -0.592, -0.828])
    ring(inner, z, 0.344, z < -0.4 ? iron : brass, 0.022)
  shell(
    inner,
    [
      [-0.102, 0.648],
      [0.005, 0.688],
      [0.131, 0.691],
    ],
    0xfffbee,
    0.098,
    3,
  )
  ring(inner, 0.131, 0.679, brass, 0.029)
  ring(inner, 0.121, 0.528, steel, 0.063)
  filament(inner, 0.122, 0.579, 0.024)
  filament(inner, 0.073, 0.406, 0.038)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      c = cos(a),
      s = sin(a)
    block(
      outer,
      i % 2 ? black : brass,
      0.6 * c,
      0.6 * s,
      -0.466,
      0.072,
      0.076,
      0.648,
      0.013,
      [0, 0, a],
    )
    block(
      inner,
      steel,
      0.473 * c,
      0.473 * s,
      -0.527,
      0.074,
      0.058,
      0.687,
      0.016,
      [0, 0, a],
    )
    block(
      inner,
      black,
      0.609 * c,
      0.609 * s,
      0.12,
      0.069,
      0.061,
      0.039,
      0.009,
      [0, 0, a],
    )
    box(inner, -0xffc46a, 0.609 * c, 0.609 * s, 0.142, 0.039, 0.013, 0.005, [
      0,
      0,
      a,
    ])
  }
  // Eight ceramic petals hinge away from the central line in opposed pairs.
  // A copper rail and two short link rods remain visible inside each petal.
  const leaf = new T.Group()
  cylinder(leaf, brass, 0, 0, 0, 0.107, 0.313, 0.107, null, 12)
  block(leaf, black, 0.02, 0, 0.435, 0.138, 0.383, 0.914, 0.026)
  block(leaf, 0xf6f6ef, 0.103, 0, 0.445, 0.104, 0.396, 0.758, 0.03, null, 3)
  block(leaf, brass, 0.147, 0, 0.801, 0.066, 0.437, 0.088, 0.021)
  block(leaf, steel, 0.018, 0, 0.882, 0.155, 0.344, 0.113, 0.023)
  for (const side of [-1, 1]) {
    const y = 0.141 * side
    rod(leaf, steel, [-0.063, y, 0.061], [-0.063, y, 0.801], 0.027)
    rod(leaf, brass, [-0.063, y, 0.071], [-0.063, y, 0.343], 0.041)
    box(leaf, -0xff9a37, -0.052, y * 0.44, 0.438, 0.011, 0.037, 0.653)
  }
  const brassArc = new T.TorusGeometry(0.813, 0.05, 8, 10, 0.577)
  const hotArc = new T.TorusGeometry(0.816, 0.032, 7, 10, 0.469)
  for (let i = 0; i < 8; i++) {
    const b = (i * PI) / 4
    emit(iris, brassArc, brass, 0, 0, -0.063, 1, 1, 1, [0, 0, b])
    emit(iris, hotArc, -0xffc052, 0, 0, -0.02, 1, 1, 1, [0, 0, b + 0.044])
    block(
      iris,
      steel,
      0.77 * cos(b),
      0.77 * sin(b),
      -0.044,
      0.239,
      0.091,
      0.147,
      0.013,
      [0, 0, b],
    )
    box(
      iris,
      -0xfffcda,
      0.798 * cos(b),
      0.798 * sin(b),
      0.032,
      0.104,
      0.024,
      0.009,
      [0, 0, b],
    )
  }

  // Seal one leaf, then reuse its glazed and metal meshes. Each hinge
  // still has independent articulation and a separate start time.
  ctx.done()
  const petals = Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) * PI) / 4
    const hinge = group(axis, 0.681 * cos(angle), 0.681 * sin(angle), 0.052)
    hinge.rotation.z = angle
    const part = i ? leaf.clone() : leaf
    hinge.add(part)
    return part
  })
  const target = new T.Vector3()
  return (state, charge, aim) => {
    // The hot barrel remains visible after the beam goes dark. Telescope
    // the sleeves back inside before the ceramic petals close over them.
    axis.visible = state?.time > 0 ? state.release < 1 : charge > 0.81
    if (!axis.visible) {
      muzzle.position.copy(home)
      muzzle.quaternion.identity()
      return
    }
    const { time, age, recoil, live, strain, squeeze, release } = state
    const cooling = 1 - S(release, 0.52, 0.88)
    const unlocking = time > 0 ? 1 - S(release, 0.8, 1) : S(charge, 0.81, 1)
    const extend = S(time, 0.26, 0.645) * cooling
    const stage1 = S(time, 0.64, 1.04) * (1 - S(release, 0.31, 0.67))
    const stage2 = S(time, 1.14, 1.6) * (1 - S(release, 0.06, 0.38))
    const spin = S(time, 1.55, 2.27)
    if (aim) axis.lookAt(target.copy(aim))
    else axis.quaternion.identity()
    axis.scale.setScalar(0.77 + 0.23 * unlocking)
    for (const [i, leaf] of petals.entries()) {
      const open =
        S(time, 0.225 + (i % 4) * 0.054, 0.519 + (i % 4) * 0.054) * cooling
      leaf.rotation.y = 0.046 + open * 1.108 + 0.069 * recoil
      leaf.position.z = -0.703 * (1 - open) - 0.07 * recoil
    }
    outer.position.z = 0.127 + 0.827 * stage1 - 0.193 * recoil
    inner.position.z = 0.025 + 0.915 * stage2 - 0.278 * recoil + 0.012 * strain
    iris.visible = extend > 0
    iris.rotation.z = 1.24 * extend + 5.49 * spin + max(0, time - 2.27) * 3.52
    iris.scale.setScalar(0.76 + 0.24 * stage2)
    muzzle.position
      .set(
        0,
        0,
        (outer.position.z + inner.position.z + exit.position.z) * axis.scale.z,
      )
      .applyQuaternion(axis.quaternion)
      .add(axis.position)
    muzzle.quaternion.copy(axis.quaternion)
    const pulse = 0.053 * sin(time * 23.4) + 0.035 * sin(time * 38.9)
    const flash = age >= 0 ? exp(-10.5 * age) : 0
    const flow = age >= 0 ? 0.66 + 0.074 * strain : 0
    const power =
      live *
      max(
        0.05,
        0.3 + 0.61 * spin + flow - 0.79 * squeeze + pulse + 1.98 * flash,
      )
    for (const [i, material] of sleeves.entries()) {
      const heat =
        live *
        (0.14 +
          S(time, 0.747 + 0.42 * i, 1.024 + 0.42 * i) * (0.85 + flow) +
          0.19 * sin(time * 24 - i * 1.98))
      material.color.setRGB(
        0.18 + heat * 1.83,
        0.023 + heat * 0.608,
        0.002 + heat * heat * 0.182,
      )
    }
    glow(power, time, age, live)
  }
}

// Both halves of the finish use the same two ground anchors and the
// radiators. Keep the heel points local to the feet, including on recoil.
export function emplace({ chest, anchors, cylinder, box, rod, done }) {
  const iron = 0x373745,
    steel = 0x848ea3,
    brass = 0xba894a,
    enamel = 0xeff0e9
  const locks = anchors.feet.map((foot, i) => {
    const heel = group(foot, 0, 0.03, -0.64)
    heel.name = '白磁一号／駐鋤' + i
    for (const s of [-1, 1]) {
      box(heel, iron, s * 0.38, 0, -0.39, 0.16, 0.49, 0.95)
      cylinder(heel, brass, s * 0.51, 0, -0.74, 0.14, 0.18, 0.14, [
        0,
        0,
        PI / 2,
      ])
      rod(heel, steel, [s * 0.43, 0.44, 0], [s * 0.43, 0.11, -0.71], 0.076)
    }
    const spike = group(heel, 0, 0, -0.81)
    box(spike, steel, 0, 0, 0, 1.23, 0.31, 0.46)
    for (const s of [-1, 0, 1]) {
      cylinder(spike, 0xc8c0b0, s * 0.419, -0.38, 0, 0.122, 0.64, 0.094)
      cylinder(spike, brass, s * 0.419, -0.68, 0, 0.109, 0.21, 0.004)
      box(spike, -0x8bfaff, s * 0.419, 0.026, -0.244, 0.203, 0.066, 0.03)
    }
    return { heel, spike }
  })
  const fins = []
  for (const s of [-1, 1]) {
    const rack = group(chest, 0.659 * s, 2.67, -1.116)
    rack.name = '白磁一号／放熱板' + s
    box(rack, iron, 0, 0, 0, 0.854, 2.17, 0.427)
    for (let i = 0; i < 5; i++) {
      const vane = group(rack, 0, 0.84 - 0.417 * i, -0.167)
      box(vane, steel, 0, 0, -0.658, 0.78, 0.092, 1.286)
      box(vane, enamel, 0, 0.068, -1.221, 0.791, 0.11, 0.22)
      for (let j = -2; j <= 2; j++)
        box(
          vane,
          j % 2 ? -0x60edff : brass,
          0.142 * j,
          0.084,
          -0.628,
          0.077,
          0.063,
          0.905,
        )
      fins.push({ rack, vane, s, i })
    }
  }
  done()
  return (power) => {
    for (const [i, { heel, spike }] of locks.entries()) {
      const u = power - i * 0.031
      heel.visible = u > 0.28
      if (!heel.visible) continue
      heel.position.z = -0.13 - 0.51 * S(u, 0.28, 0.353)
      heel.rotation.x = 1.26 * (1 - S(u, 0.28, 0.369))
      spike.position.y = 0.27 - 0.746 * S(u, 0.37, 0.384)
    }
    for (const { rack, vane, s, i } of fins) {
      const u = S(power, 0.55, 0.81)
      rack.visible = u > 0
      rack.scale.setScalar(0.54 + u * 0.46)
      rack.rotation.y = -s * 0.64 * u
      rack.position.x = s * (0.56 + 0.19 * u)
      vane.rotation.x =
        0.02 + 0.71 * S(power, 0.58 + i * 0.026, 0.687 + i * 0.026)
      vane.scale.z = 0.04 + 0.96 * S(power, 0.58 + i * 0.026, 0.687 + i * 0.026)
    }
  }
}
