import * as T from 'three'
import { person, kindForLook } from '../people.js'
import { express } from '../heads.js'

const { sin, cos, hypot, PI, sqrt, abs, max } = Math
const { clamp } = T.MathUtils
const looks = {
  haru: ['haru'],
  gen: [0, 'artisan', 2],
  fumi: ['elder'],
  kiyoshi: ['potter'],
  sayo: [10, 'orchard', 0],
  presenter: [2, 'local', 0],
}
const cast = new Map()
// The detached wardrobe reuses the town portraits, sleeves, shoes and blink
// shaders. Only the pose hierarchy is duplicated. Never animate a live NPC.
function costume(role) {
  if (!cast.has(role)) {
    const [face, outfit, variant] = looks[role]
    const look = outfit ? { face, outfit, variant } : undefined
    const p = person(
      0,
      0,
      undefined,
      look ? kindForLook(look) : face,
      false,
      look,
      new T.Group(),
    )
    p.pivot.traverse((o) => {
      if (o.isMesh) o.userData.crewCast = true
    })
    if (role === 'haru') {
      // Lift lip corners, cheeks and lower lids on the existing portrait
      // surface, keeping the underlying jaw and blink controls independent.
      const skin = p.head.getObjectByName('portrait').levels[0].object.material
      const compile = skin.onBeforeCompile
      const smile = (p.smile = { value: 0 })
      skin.customProgramCacheKey = () => 'crew-haru-smile'
      skin.onBeforeCompile = (shader, renderer) => {
        compile.call(skin, shader, renderer)
        shader.uniforms.haruSmile = smile
        shader.vertexShader =
          'uniform float haruSmile;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `
           vec2 lips=vec2(abs(detail.x-.009)-.148,detail.y-.821);
           float lift=haruSmile*detail.z*(1.-smoothstep(.024,.146,length(lips)));
           transformed.y+=.037*lift;
           transformed.x+=.015*lift*sign(position.x);
           vec2 cheek=vec2(abs(detail.x)-.142,detail.y-.601);
           float squint=haruSmile*detail.z*(1.-smoothstep(.017,.139,length(cheek)));
           transformed.y+=.014*squint;
           transformed.z-=.008*squint;
           #include <project_vertex>
          `,
          )
      }
    }
    cast.set(role, p)
  }
  return cast.get(role)
}
export function warmCast(...roles) {
  for (const role of roles) costume(role)
}
const down = new T.Vector3(0, -1, 0)
export function actor(role) {
  const src = costume(role)
  const root = new T.Group()
  const pivot = src.pivot.clone()
  root.add(pivot)
  pivot.rotation.y = PI
  const copy = (o) =>
    o === src.pivot
      ? pivot
      : copy(o.parent).children[o.parent.children.indexOf(o)]
  const parts = { pivot }
  for (const k of [
    'head',
    'trunk',
    'arms',
    'legs',
    'knees',
    'elbows',
    'feet',
    'hands',
    'apron',
    'knot',
  ])
    if (src[k])
      parts[k] = Array.isArray(src[k]) ? src[k].map(copy) : copy(src[k])
  const { head, trunk, arms, legs, knees, elbows, feet, hands } = parts
  const old = role === 'haru'
  const older = old || ['sayo', 'kiyoshi', 'fumi'].includes(role)
  const scale = pivot.scale.y
  const eyes = scale * (trunk.position.y + head.position.y + (old ? 59 : 30))
  // Camera accessories in metres. Local +Z faces the same way as the actor.
  function socket(parent, x, y, z) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    g.rotation.y = PI
    g.scale.setScalar(1 / scale)
    return g
  }
  const face = socket(head, 0, old ? 59 : 30, 0)
  const palms = elbows.map((o, i) =>
    socket(
      hands[i] || o,
      (i ? -1 : 1) * (old ? 9 : 4),
      old ? -30 : -61,
      old ? -6 : -3,
    ),
  )
  const hand = (side) => palms[side === 'right' ? 1 : 0]
  const pose = (
    t,
    {
      walk = 0,
      phase = t * 5,
      talk = false,
      yaw = 0,
      nod = 0,
      lean = 0,
      roll = 0,
      smile = 0,
    } = {},
  ) => {
    const pulse = sin(t * 1.86)
    const bow = (older ? -0.1 : -0.027) - lean + 0.011 * pulse
    trunk.rotation.set(
      bow,
      0.103 * sin(phase) * walk,
      0.01 * sin(t * 1.17) + roll,
    )
    head.rotation.set(
      -bow + nod - 0.006 * pulse + 0.022 * Number(talk) * sin(t * 4.3),
      yaw + 0.012 * sin(t * 1.42),
      -0.45 * roll,
      'YXZ',
    )
    express(src.head, t, talk)
    if (src.smile) src.smile.value = smile
    let sole = Infinity
    for (let i = 0; i < 2; i++) {
      const k = i ? 1 : -1
      const stride = k * walk * sin(phase),
        flex = walk * max(0, k * cos(phase))
      const angle = stride * 0.39 + 0.067 + 0.216 * flex
      legs[i].rotation.set(angle, 0, k * 0.032)
      knees[i].rotation.x = -0.13 - 0.65 * flex
      const b = angle + knees[i].rotation.x
      const ankle =
        legs[i].position.y +
        knees[i].position.y * cos(angle) -
        (old ? 140 : 94) * cos(b)
      if (old) feet[i].rotation.x = -b * 0.84
      sole = Math.min(
        sole,
        ankle +
          (old
            ? -30
            : 0.55 *
              (-2 * cos(b) + 14 * sin(b) - hypot(6 * cos(b), 49 * sin(b)))),
      )
      arms[i].rotation.set(
        -0.09 - stride * 0.39 + 0.02 * sin(1.8 * t + 0.7 * i),
        0,
        k * (old ? 0.24 : 0.154),
      )
      elbows[i].rotation.set(0.33 + 0.24 * walk - 0.016 * pulse, k * 0.05, 0)
      if (hands[i]) hands[i].rotation.set(0, 0, 0)
    }
    pivot.position.y = 0.002 - sole * scale
  }
  // Solve the shoulder and elbow in torso space, rather than sliding a prop
  // between two hand positions. Targets in metres relative to the actor root.
  const goal = new T.Vector3(),
    lower = new T.Vector3(),
    bend = new T.Vector3(),
    hinge = new T.Vector3()
  const q = new T.Quaternion(),
    r = new T.Quaternion()
  function reach(side, x, y, z, amount = 1) {
    const i = side === 'right' ? 1 : 0
    const upper = arms[i],
      fore = elbows[i]
    trunk.worldToLocal(root.localToWorld(goal.set(x, y, z)))
    goal.sub(upper.position)
    lower.copy(palms[i].position)
    if (hands[i])
      lower.applyQuaternion(hands[i].quaternion).add(hands[i].position)
    const a = -fore.position.y,
      b = lower.length(),
      d = clamp(goal.length(), abs(a - b) + 0.3, a + b - 0.3)
    goal.normalize()
    const u = (d * d + a * a - b * b) / (2 * d)
    bend.set(i ? 0.52 : -0.52, -1, 0.272)
    bend.addScaledVector(goal, -bend.dot(goal)).normalize()
    hinge
      .copy(goal)
      .multiplyScalar(u)
      .addScaledVector(bend, sqrt(max(0, a * a - u * u)))
    goal.multiplyScalar(d).sub(hinge)
    q.setFromUnitVectors(down, hinge.normalize())
    upper.quaternion.slerp(q, amount)
    goal.applyQuaternion(q.invert()).normalize()
    fore.quaternion.slerp(r.setFromUnitVectors(lower.normalize(), goal), amount)
  }
  pose(0)
  return {
    root,
    head,
    face,
    pivot,
    trunk,
    eyes,
    parts,
    hand,
    pose,
    reach,
    leftArm: arms[0],
    rightArm: arms[1],
    leftElbow: elbows[0],
    rightElbow: elbows[1],
  }
}
