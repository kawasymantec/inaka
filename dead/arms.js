import * as T from 'three'
import { armSolver } from '../hakuji/crewHands.js'
import { heldProp } from './armsModels.js'
export { makeProp, disposeArmsProps } from './armsModels.js'

const { PI, sin, cos, min, max } = Math
const { lerp, clamp, smoothstep } = T.MathUtils
const vec = (...a) => new T.Vector3(...a)
const q = () => new T.Quaternion()
const X = vec(1, 0, 0),
  Y = vec(0, 1, 0),
  Z = vec(0, 0, 1)
const neutral = q()
  .setFromAxisAngle(X, -PI / 2)
  .multiply(q().setFromAxisAngle(Y, PI))
  .invert()
const open = q().setFromAxisAngle(Z, PI),
  identity = q()
const eye = 1.41
const gun = (id) => id === 'rifle' || id === 'shotgun'
const throwable = (id) => id === 'bottle' || id === 'stone' || id === 'bell'
const length = { cane: 0.59, broom: 1.12, hammer: 0.42, sickle: 0.26, hoe: 0.9 }
const reach = { cane: 0.091, broom: 0, hammer: 0.09, sickle: 0.227, hoe: 0.152 }
const at = (t, a, b, c) => smoothstep(t, a, b) * (1 - smoothstep(t, b, c))

// Copy only the two articulated sleeves. The main character remains hidden
// in first person; no second body, face, clothes or skin textures are loaded.
function firstPerson(hero, layer) {
  const g = new T.Group(),
    pivot = new T.Group(),
    trunk = new T.Group()
  g.name = 'Haru · first person'
  g.add(pivot)
  pivot.add(trunk)
  pivot.scale.copy(hero.pivot.scale)
  trunk.position.copy(hero.trunk.position)
  trunk.rotation.x = -0.14
  const arms = hero.arms.map((a) => a.clone())
  const elbows = arms.map(
    (a, i) => a.children[hero.arms[i].children.indexOf(hero.elbows[i])],
  )
  const hands = elbows.map(
    (o, i) => o.children[hero.elbows[i].children.indexOf(hero.hands[i])],
  )
  trunk.add(...arms)
  const own = []
  g.traverse((o) => {
    o.castShadow = o.receiveShadow = false
    o.layers.set(layer)
    if (o.pattern) own.push(o.geometry) // the continuous elbow tube is deformed per pose
  })
  return { g, pivot, trunk, arms, elbows, hands, own }
}

// The contact solver's normal palm is meant for room-scale shots. The thumb
// comes within centimetres of the aiming camera. Carry the skin and nail rings
// along the opposing arc, with full thickness even at the second knuckle.
function closeThumb(original, grasp, side, radius) {
  const g = grasp.clone()
  const { thumb } = original.userData.grip
  const a = g.attributes.position
  const centre = 5.3 + radius
  const pad = radius + 2.27
  const path = new T.CatmullRomCurve3([
    vec(-1.03 * side, -3.4, -2.13),
    vec(-2.42 * side, -6, -5.34),
    vec(-(0.67 * centre) * side, -(14.6 - pad * 1.07), -8.47),
    vec(-(centre + pad * 0.17) * side, -(14.6 - pad), -9.34),
    vec(-(centre + pad * 0.848) * side, -(14.6 - pad * 0.606), -7.5),
    vec(-(centre + pad) * side, -14.9, -6.67),
  ])
  const widths = [1.91, 3.16, 2.94, 2.53, 2.36, 2.27, 2.2, 1.85, 1.43, 0.21]
  const heights = [2.1, 3.26, 3.14, 2.67, 2.48, 2.3, 2.21, 1.83, 1.44, 0.24]
  for (let j = 0; j < thumb.rows; j++) {
    const u =
      (thumb.path[j] - thumb.path[0]) / (thumb.path.at(-1) - thumb.path[0])
    const pt = path.getPointAt(u)
    const along = path.getTangentAt(u)
    const across = vec(-along.y, along.x, 0).normalize()
    const depth = vec().crossVectors(across, along)
    for (let k = 0; k < thumb.stride * 2; k++) {
      const back = k >= thumb.stride
      const i =
        thumb.first +
        (back ? thumb.rows : 0) * thumb.stride +
        j * thumb.stride +
        (k % thumb.stride)
      const angle =
        ((k % thumb.stride) / (thumb.stride - 1) + (back ? 0.5 : -0.5)) * PI
      const x = sin(angle) * widths[j],
        z = cos(angle) * heights[j]
      a.setXYZ(
        i,
        pt.x + across.x * x + depth.x * z,
        pt.y + across.y * x + depth.y * z,
        pt.z + across.z * x + depth.z * z,
      )
    }
  }
  g.computeVertexNormals()
  // Preserve the exact wrist normals of the articulated sleeve.
  const n = g.attributes.normal,
    r = grasp.attributes.normal
  for (let i = 0; i < thumb.first; i++)
    n.setXYZ(i, r.getX(i), r.getY(i), r.getZ(i))
  return g
}

function rig(actor, handsCache) {
  const { g, pivot, trunk, arms, elbows, hands } = actor
  const unit = pivot.scale.y
  const { reach } = armSolver(actor, g, unit)
  const used = new Set()
  const links = hands.map((h, i) => {
    const skin = h.children.find((o) => o.isMesh)
    const existing = h.children.find((o) => o.name === 'contact')
    const point = existing || new T.Group()
    const old = point.position.clone()
    if (!existing) {
      point.name = 'contact'
      h.add(point)
    }
    return {
      point,
      existing,
      old,
      skin,
      rest: skin.geometry,
      unit: skin.scale.y * unit,
      side: i ? 'right' : 'left',
      previous: q(),
      cued: false,
      spread: null,
      shoulder: vec(),
      relative: vec(),
      wrist: vec(),
      orient: q(),
      rotation: q(),
      target: vec(),
      index: i,
      near:
        Math.hypot(
          h.position.y - elbows[i].position.y,
          0.47 * Math.sqrt(h.position.y * elbows[i].position.y),
        ) *
          unit +
        0.001,
      far: (-h.position.y - elbows[i].position.y - 0.12) * unit - 0.001,
    }
  })
  const v = vec(),
    aimLine = vec(),
    pole = vec(),
    thumb = vec(),
    back = vec(),
    direction = vec()
  const basis = new T.Matrix4()
  const space = q(),
    inverse = q()
  let rate = PI
  // A near-parallel forearm and handle admits two different palm solutions.
  // Limit axial roll from the preceding frame so the hand won't snap over.
  function begin(dt, changed) {
    rate = changed ? PI : clamp(dt * 15, 0.06, PI)
    for (const l of links) l.cued = false
  }
  function cue(l, orientation) {
    if (!l.cued) {
      if (rate < PI)
        orientation.copy(l.previous.rotateTowards(orientation, rate))
      else l.previous.copy(orientation)
      l.cued = true
    }
  }
  // Estimate the elbow with the hand included. Sweep the palm about the grip
  // axis to follow the forearm instead of forcing a fixed wrist rotation.
  function along(l, target, axis, gripping, extend = 0) {
    const i = l.index,
      s = i ? 1 : -1
    const a = -elbows[i].position.y * unit
    const b = -hands[i].position.y * unit + 0.057
    space.copy(pivot.quaternion).multiply(trunk.quaternion)
    aimLine
      .copy(target)
      .sub(l.shoulder)
      .applyQuaternion(inverse.copy(space).invert())
    const distance = clamp(aimLine.length(), 0.07, a + b - 0.001)
    aimLine.normalize()
    const raised = smoothstep(aimLine.y, -0.36, 0.5)
    pole.set(s * (0.49 + 0.18 * raised), -1, 0.25 - 0.94 * raised)
    pole.addScaledVector(aimLine, -pole.dot(aimLine)).normalize()
    const u = (distance * distance + a * a - b * b) / (2 * distance)
    direction
      .copy(aimLine)
      .multiplyScalar(distance - u)
      .addScaledVector(pole, -Math.sqrt(max(0, a * a - u * u)))
      .normalize()
      .applyQuaternion(space)
    thumb.copy(axis)
    if (gripping) {
      // A small amount of give where the handle crosses the palm diagonally.
      const dot = thumb.dot(direction)
      thumb
        .addScaledVector(
          direction,
          -dot * (0.37 + 0.3 * smoothstep(Math.abs(dot), 0.7, 0.99)),
        )
        .normalize()
    } else {
      direction.y += extend
      direction.normalize()
    }
    back.crossVectors(direction, thumb)
    if (back.lengthSq() < 0.0001)
      back.crossVectors(direction, Math.abs(direction.y) < 0.92 ? Y : X)
    back.normalize()
    if (gripping) direction.crossVectors(thumb, back)
    else thumb.crossVectors(back, direction)
    return l.orient.setFromRotationMatrix(
      basis.makeBasis(back, direction.negate(), thumb.negate()),
    )
  }
  function shoulder(l) {
    l.shoulder
      .copy(arms[l.index].position)
      .applyQuaternion(trunk.quaternion)
      .add(trunk.position)
      .multiplyScalar(unit)
      .applyQuaternion(pivot.quaternion)
      .add(pivot.position)
  }
  function grip(i, object, x, y, z, radius, axis, transition = false) {
    const l = links[i]
    shoulder(l)
    l.relative.set(x, y, z).applyQuaternion(object.quaternion)
    const wrist = along(
      l,
      l.target.copy(object.position).add(l.relative),
      axis,
      true,
    )
    if (!transition) cue(l, wrist)
    l.radius = radius
    // This vector is the same shaft centre that crewHands curls around.
    // Constrain the wrist joint rather than the tip of the outstretched hand.
    l.wrist
      .set((i ? -1 : 1) * (5.3 * l.unit + radius), -14.6 * l.unit, 0)
      .applyQuaternion(wrist)
      .negate()
      .add(l.relative)
  }
  function place(
    l,
    point,
    orientation,
    radius = 0,
    kind = radius ? 'grip' : 'relax',
  ) {
    cue(l, orientation)
    l.rotation.copy(orientation).multiply(kind === 'ear' ? open : neutral)
    reach(l.side, point.x, point.y, point.z, 1, kind, radius, l.rotation)
    if (radius) {
      const geo = l.skin.geometry
      if (!handsCache.has(geo))
        handsCache.set(
          geo,
          closeThumb(l.rest, geo, l.index ? 1 : -1, radius / l.unit),
        )
      l.skin.geometry = handsCache.get(geo)
    }
    if (l.skin.geometry !== l.rest) used.add(l.skin.geometry)
  }
  function attach(object, both = false) {
    // Alternating projection prevents a hand from floating off a long tool on
    // the highest step of a run, without changing the lengths of Haru's arms.
    for (let j = 0; j < (both ? 6 : 1); j++) {
      let changed = false
      for (let i = both ? 0 : 1; i < 2; i++) {
        const l = links[i]
        v.copy(object.position).add(l.wrist).sub(l.shoulder)
        const d = v.length()
        if (d > l.far || d < l.near) {
          object.position.addScaledVector(
            v,
            clamp(d, l.near, l.far) / max(0.0001, d) - 1,
          )
          changed = true
        }
      }
      if (!changed) break
    }
    for (let i = both ? 0 : 1; i < 2; i++) {
      const l = links[i]
      place(
        l,
        l.target.copy(object.position).add(l.relative),
        l.orient,
        l.radius,
      )
    }
  }
  // Release begins at contact. Blend the same knuckles and nails back to
  // their resting pattern while the wrist follows through the throw.
  function uncoil(weight) {
    if (weight <= 0) return
    const l = links[1],
      from = l.skin.geometry
    if (weight >= 1) {
      l.skin.geometry = l.rest
      return
    }
    if (!l.spread) {
      l.spread = l.rest.clone()
      used.add(l.spread)
    }
    for (const key of ['position', 'normal']) {
      const a = from.attributes[key].array,
        b = l.rest.attributes[key].array
      const out = l.spread.attributes[key]
      for (let j = 0; j < a.length; j++) out.array[j] = lerp(a[j], b[j], weight)
      out.needsUpdate = true
    }
    l.skin.geometry = l.spread
  }
  function reset() {
    for (const l of links) {
      if (l.skin.geometry !== l.rest) l.skin.geometry = l.rest
      l.point.position.copy(l.old)
    }
  }
  function release() {
    reset()
    for (const l of links) if (!l.existing) l.point.removeFromParent()
    return used
  }
  function free(i, target, axis, extend, flat) {
    const l = links[i]
    shoulder(l)
    const posture = along(l, target, axis, false, extend)
    place(l, target, posture, 0, flat ? 'ear' : 'relax')
  }
  return {
    actor,
    links,
    grip,
    attach,
    place,
    free,
    reset,
    release,
    begin,
    uncoil,
  }
}

// Motion already drapes the cotton around the moving knees. Counter-rotate
// only the hem when the upper body twists to attack, preserving that drape.
function apronFit({ trunk, apron }) {
  if (!apron) return { restore() {}, fit() {} }
  const { position, normal } = apron.geometry.attributes
  const count = position.count / 2
  const saved = new Float32Array(count * 6)
  const p = vec(),
    n = vec(),
    r = q(),
    delta = q()
  let version = -1
  function restore() {
    if (version !== position.version) return
    position.array.set(saved.subarray(0, 3 * count))
    normal.array.set(saved.subarray(3 * count))
    position.needsUpdate = normal.needsUpdate = true
  }
  function fit(before) {
    delta.copy(trunk.quaternion).invert().multiply(before)
    saved.set(position.array.subarray(0, count * 3))
    saved.set(normal.array.subarray(0, count * 3), count * 3)
    const room = smoothstep(delta.angleTo(identity), 0.035, 0.51)
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(position, i)
      if (p.y >= 4) continue
      const f = smoothstep(-p.y, -4, 34)
      p.z -= room * (44 * f * (1 - f) + 5 * f)
      r.identity().slerp(delta, f)
      p.applyQuaternion(r)
      n.fromBufferAttribute(normal, i).applyQuaternion(r)
      position.setXYZ(i, p.x, p.y, p.z)
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    position.needsUpdate = normal.needsUpdate = true
    version = position.version
  }
  return { fit, restore }
}

// Keyed beats are shared with the hit test: anticipation, drive through target
// at .55, overshoot, then carry the weight back to the ready position.
// x/y/z (m), shaft pitch, yaw, roll about its axis, torso turn, bow.
// prettier-ignore
const swings={
  cane:[
    [.29,.953,-.245,-.57,-.27,.18,-.1,-.02],
    [.35,1.38,-.13,.29,-1.14,-.38,-.64,.041],
    [.031,1.13,-.494,-1.49,.01,-.12,.23,-.21],
    [-.135,.92,-.386,-1.63,.85,.46,.54,-.18],
  ],
  hammer:[
    [.304,.928,-.196,-.35,-.24,.1,-.17,-.03],
    [.233,1.508,-.118,.81,-.32,-.11,-.37,.12],
    [.06,1.127,-.496,-1.347,.044,.04,.17,-.29],
    [.012,.825,-.403,-1.83,.24,.1,.31,-.28],
  ],
  sickle:[
    [.315,.93,-.236,-.45,-.18,1.03,-.19,-.03],
    [.44,1.256,-.164,-.81,-1.25,1.36,-.62,.06],
    [.073,1.133,-.528,-1.19,-.233,1.39,.26,-.166],
    [-.13,1.047,-.409,-1.45,.741,1.21,.69,-.123],
  ],
  broom:[
    [.214,.877,-.25,-1.048,.711,.28,-.29,-.027],
    [.27,.94,-.234,-1.1,.094,.51,-.73,.035],
    [.062,.941,-.393,-1.415,.071,.31,.104,-.25],
    [-.11,.877,-.315,-1.44,.98,.14,.598,-.229],
  ],
  hoe:[
    [.184,.868,-.276,-.82,.51,.19,-.3,-.039],
    [.216,1.25,-.224,.39,.16,.04,-.575,.09],
    [.078,1.018,-.378,-1.275,.152,.03,.107,-.24],
    [.023,.836,-.357,-1.626,.36,.2,.183,-.246],
  ]
}
function swing(out, t, keys) {
  let from = keys[0],
    to = keys[1],
    s = smoothstep(t, 0, 0.337)
  if (t > 0.337 && t < 0.699) {
    const p = smoothstep(t, 0.337, 0.699)
    const hit = smoothstep(0.55, 0.337, 0.699)
    if (p < hit) {
      from = keys[1]
      to = keys[2]
      s = p / hit
    } else {
      from = keys[2]
      to = keys[3]
      s = (p - hit) / (1 - hit)
    }
  } else if (t >= 0.699) {
    from = keys[3]
    to = keys[0]
    s = smoothstep(t, 0.699, 1)
  }
  for (let i = 0; i < out.length; i++) out[i] = lerp(from[i], to[i], s)
}

function plume() {
  // Very short-lived directional muzzle sparks. No dynamic light or extra pass.
  const points = []
  for (let j = 0; j < 9; j++) {
    const a = (j * PI * 2) / 9,
      x = cos(a),
      y = sin(a),
      d = 0.03 + 0.029 * (1 + sin(j * 23))
    points.push(
      0.013 * y,
      -0.013 * x,
      0,
      d * x,
      d * y,
      -0.109 - 0.056 * cos(j * 37),
      -0.013 * y,
      0.013 * x,
      0,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const m = new T.MeshBasicMaterial({
    color: 0xffd481,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const o = new T.Mesh(g, m)
  o.name = 'muzzle'
  o.visible = false
  return o
}

export function createArms(hero, camera, scene) {
  // Layer one is the engine's non-reflective layer. Standalone cameras
  // may only render layer zero.
  const layer = camera.layers.isEnabled(1) ? 1 : 0
  const fp = firstPerson(hero, layer)
  const view = new T.Group()
  view.add(fp.g)
  view.visible = false
  view.scale.setScalar(0.54)
  fp.g.position.y = -eye
  scene.add(view)
  const handsCache = new Map()
  const outside = rig(hero, handsCache),
    inside = rig(fp, handsCache)
  const flashlight = heldProp('torch')
  flashlight.position
    .set(-0.092, 0.314, -0.131)
    .divideScalar(hero.pivot.scale.y)
  flashlight.rotation.x = 0.12
  flashlight.scale.setScalar(1 / hero.pivot.scale.y)
  flashlight.visible = false
  hero.trunk.add(flashlight)
  const props = new Map()
  const fire = plume()
  const parts = new T.Group()
  const hinge = vec(0, 0.019, -0.205),
    socket = vec(0, 0.028, 0.073)
  const pose = new Float32Array(8)
  const turn = q(),
    left = q(),
    point = vec(),
    target = vec(),
    localTip = vec(),
    axis = vec()
  const cloth = apronFit(hero)
  const offsets = [
    hero.trunk,
    hero.head,
    ...hero.arms,
    ...hero.elbows,
    ...hero.hands,
  ].map((node) => ({ node, original: q(), posed: q() }))
  let current, active, model, barrel, bolt, chime, chain, round, tipNode
  let third = false,
    disposed = false,
    freeze = true
  function restore() {
    if (!third) return
    outside.reset()
    cloth.restore()
    for (const { node, original, posed } of offsets)
      if (node.quaternion.equals(posed)) node.quaternion.copy(original)
    third = false
  }
  function get(id) {
    if (!props.has(id)) props.set(id, heldProp(id))
    return props.get(id)
  }
  function show(id, aim) {
    const use = aim ? inside : outside
    if (active === use && current === id) return
    active = use
    current = id
    parts.clear()
    model = get(id)
    model.position.set(0, 0, 0)
    model.rotation.set(0, 0, 0)
    parts.add(model)
    active.actor.g.add(parts)
    if (gun(id)) {
      barrel = model.getObjectByName('barrel')
      bolt = model.getObjectByName('bolt')
      round = get(id === 'shotgun' ? 'shell' : 'round')
      parts.add(round)
      model.add(fire)
    } else {
      fire.removeFromParent()
      chime = model.getObjectByName('chime')
      chain = model.getObjectByName('teeth')
    }
    parts.traverse((o) => {
      o.layers.set(aim ? layer : 0)
      o.castShadow = o.receiveShadow = !aim && o !== fire
    })
  }
  function tip(out = new T.Vector3()) {
    if (!tipNode) return hero.g.localToWorld(out.set(0, 1.14, -0.52))
    return tipNode.localToWorld(out.copy(localTip))
  }
  function update({
    weapon = 'hands',
    time = 0,
    dt = 1 / 60,
    aim = false,
    pitch = 0,
    attack = -1,
    reload = -1,
    loadCount,
    hurt = 0,
    moving = 0,
    visible = true,
    torch = false,
  } = {}) {
    if (disposed) return
    restore()
    parts.visible = !!visible
    view.visible = !!(visible && aim)
    flashlight.visible = !!(visible && torch && !aim)
    if (!visible) {
      tipNode = null
      freeze = true
      return
    }
    const previous = active,
      id = current
    show(weapon, aim)
    active.begin(dt, freeze || active !== previous || id !== weapon)
    freeze = false
    const { links, grip, attach, place, free } = active
    if (aim) {
      camera.getWorldPosition(view.position)
      camera.getWorldQuaternion(view.quaternion)
    } else {
      for (const o of offsets) o.original.copy(o.node.quaternion)
      third = true
    }
    const t = attack
    const brace = at(t, 0, 0.31, 0.56),
      drive = at(t, 0.319, 0.55, 1)
    const impact = at(t, 0.45, 0.55, 0.694)
    const recovery = at(t, 0.541, 0.686, 0.963)
    const step = sin(time * 9.8) * moving
    const bob = 0.005 * sin(time * 2.26) + 0.014 * sin(time * 19.6) * moving
    const flinch = clamp(hurt, 0, 1)
    const animate = (twist, bend) => {
      if (aim) return
      hero.trunk.rotation.y += twist - 0.13 * flinch
      hero.trunk.rotation.x += bend + 0.16 * flinch
      hero.trunk.rotation.z += 0.105 * flinch
      hero.head.rotation.y -= twist * 0.685
      hero.head.rotation.x -= 0.65 * bend + 0.052 * flinch
      cloth.fit(offsets[0].original)
    }
    const freeHand = (x, y, z, side = 0, extend = -0.164, flat = false) => {
      axis.set(side ? -1 : 1, flat ? 0 : 0.82, flat ? 0 : -0.23)
      free(side, point.set(x, y, z), axis, extend, flat)
    }
    tipNode = model
    model.visible = true
    if (gun(weapon)) {
      const double = weapon === 'shotgun'
      // Match combat.load. The bolt or break action opens only once, and the
      // hand returns to the pouch for every round that is actually available.
      const capacity = double ? 2 : 5
      const rounds = clamp(loadCount ?? capacity, 1, capacity)
      const duration = 0.65 + 0.39 * rounds
      const seconds = reload * duration
      const feed = clamp((seconds - 0.325) / 0.39, 0, rounds)
      const index = min(rounds - 1, Math.floor(feed))
      const phase = feed - index
      const loading =
        smoothstep(seconds, 0, 0.27) * smoothstep(duration - seconds, 0, 0.27)
      const open =
        smoothstep(seconds, 0.12, 0.32) *
        smoothstep(duration - seconds, 0.09, 0.31)
      const cycle = at(t, 0.21, 0.47, 0.81)
      const kick =
        t >= 0 ? (1 - smoothstep(t, 0.068, 0.487)) * (double ? 1 : 0.71) : 0
      const recoil = (aim ? 0.104 : 0.21) * kick
      const lower =
        loading * (aim ? 0.172 : 0.253) +
        (aim ? 0 : clamp(pitch, -0.82, 0.79) * (1 - loading))
      animate(-0.319 - 0.188 * loading, -0.068 + 0.107 * kick - 0.049 * loading)
      model.position.set(
        (aim ? 0.004 : 0.102) + step * 0.007 + (aim ? 0.089 : 0.046) * loading,
        (aim ? eye - 0.15 : 1.172) +
          bob * 0.55 +
          0.009 * kick -
          (aim ? -0.008 : 0.138) * loading,
        -0.285 -
          (aim ? 0.003 : 0) +
          0.038 * kick -
          (aim ? 0.028 : 0.051) * loading,
      )
      model.rotation.set(
        (aim ? 0.018 : -0.045) + recoil - lower - 0.21 * flinch,
        (aim ? 0.002 : 0.101) + (double ? 0.35 : 0.52) * loading + 0.012 * kick,
        0.018 * step + 0.067 * kick + (double ? 0.188 : 0.437) * loading,
        'YXZ',
      )
      barrel.rotation.x = double ? -0.608 * open : 0
      if (double)
        barrel.position
          .copy(socket)
          .applyQuaternion(barrel.quaternion)
          .add(hinge)
      if (bolt) {
        bolt.position.z = 0.099 * max(cycle, open)
        bolt.rotation.z = 0.27 * max(cycle, open)
      }
      grip(
        1,
        model,
        0,
        0,
        0,
        0.019,
        axis.set(0, 0.853, -0.521).applyQuaternion(model.quaternion),
      )
      const other = links[0]
      const fetch =
        smoothstep(seconds, 0.05, 0.32) *
        smoothstep(duration - seconds, 0.05, 0.32)
      grip(
        0,
        model,
        0,
        0.033,
        -0.214,
        0.026,
        axis.set(0, 0, -1).applyQuaternion(model.quaternion),
        fetch > 0,
      )
      attach(model, fetch === 0)
      round.visible = false
      if (fetch > 0) {
        const lift =
          smoothstep(phase, 0.02, 0.422) * (1 - smoothstep(phase, 0.652, 1))
        const insert = smoothstep(phase, 0.39, 0.645)
        if (double) {
          point
            .set(index ? 0.0125 : -0.0125, 0.032, 0.004)
            .applyQuaternion(barrel.quaternion)
            .add(barrel.position)
        } else point.set(0, 0.132, -0.069)
        point.applyQuaternion(model.quaternion).add(model.position)
        round.quaternion.copy(model.quaternion)
        if (double) round.quaternion.multiply(barrel.quaternion)
        const pickup = target.set(-0.17, aim ? 1.177 : 1.03, -0.245)
        if (double)
          point.add(
            axis
              .set(0, 0, 0.067 * (1 - insert))
              .applyQuaternion(round.quaternion),
          )
        else point.y -= 0.049 * insert
        round.position.copy(pickup).lerp(point, lift)
        round.position.y += (aim ? 0.052 : 0.085) * sin(PI * lift)
        round.visible = phase > 0.046 && phase < 0.65
        const radius = double ? 0.011 : 0.007
        left.copy(other.orient)
        target
          .set(0, 0, 0.006)
          .applyQuaternion(round.quaternion)
          .add(round.position)
          .lerp(other.relative.add(model.position), 1 - fetch)
        // Keep the fingertips behind the brass rim as it enters the breech.
        target.y += (double ? 0.015 : 0.026) * insert * lift
        if (!double) target.z += 0.019 * insert * lift
        target
          .sub(round.position)
          .applyQuaternion(turn.copy(round.quaternion).invert())
        grip(
          0,
          round,
          target.x,
          target.y,
          target.z,
          radius,
          axis.set(0, 0, -1).applyQuaternion(round.quaternion),
          true,
        )
        place(other, other.target, left.slerp(other.orient, fetch), radius)
      }
      localTip.set(0, 0.079, double ? -0.798 : -0.749)
      fire.position.copy(localTip)
      fire.visible = t >= 0 && t < 0.126 && reload < 0
      if (fire.visible) {
        fire.rotation.z = time * 97
        fire.scale.setScalar(
          (double ? 1.35 : 1) *
            (0.25 + 0.75 * (1 - smoothstep(t, 0.023, 0.128))),
        )
        fire.material.opacity = 0.95 * (1 - smoothstep(t, 0.028, 0.13))
      }
    } else if (throwable(weapon)) {
      animate(
        -0.17 - 0.57 * brace + 0.52 * drive,
        -0.029 + 0.094 * brace - 0.186 * drive,
      )
      const span = Math.tan((camera.fov * PI) / 360)
      const ready = aim
        ? clamp(camera.aspect * span * 0.267, 0.032, 0.116)
        : 0.313
      const reach = aim ? 0.451 : 0.225
      const release = smoothstep(t, 0.365, 0.552)
      const returnToIdle = smoothstep(t, 0.62, 1)
      const pass = release * (1 - returnToIdle)
      const back = brace * (aim ? 0.76 : 1)
      const height = aim
        ? eye - (weapon === 'stone' ? 0.17 : 0.094) * span
        : 0.99
      model.position.set(
        ready +
          step * 0.012 +
          back * 0.104 -
          pass * (ready + (aim ? -0.011 : 0.063)),
        height +
          bob +
          0.309 * back * (aim ? 0.42 : 1) +
          pass * ((aim ? eye - 0.012 : 1.237) - height) -
          0.197 * recovery,
        -reach +
          back * (aim ? 0.134 : 0.26) -
          pass * (0.539 - reach) +
          0.154 * recovery,
      )
      model.rotation.set(
        (aim ? 0.533 : -0.23) + 0.666 * brace - 0.961 * pass - 0.113 * flinch,
        0.247 * brace,
        (aim ? -0.072 : -0.152) - 0.27 * brace + 0.313 * pass,
        'YXZ',
      )
      const radius = weapon === 'stone' ? 0.026 : 0.014
      grip(
        1,
        model,
        0,
        0,
        0,
        radius,
        axis.copy(Y).applyQuaternion(model.quaternion),
      )
      attach(model)
      if (t >= 0.55) {
        model.visible = false
        active.uncoil(smoothstep(t, 0.55, 0.645) * (1 - smoothstep(t, 0.87, 1)))
      }
      freeHand(
        -0.21 - 0.142 * drive,
        0.92 + brace * 0.226 + 0.145 * drive + bob,
        -0.24 - 0.199 * brace + 0.146 * drive,
      )
      if (chime)
        chime.rotation.x = 0.14 * sin(6 * time) + 0.44 * brace - 0.23 * step
      localTip.set(0, 0, 0)
    } else if (weapon === 'hands') {
      animate(
        -0.033 - 0.12 * brace + 0.083 * drive,
        -0.05 + 0.061 * brace - 0.236 * drive,
      )
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1
        freeHand(
          s * (0.156 + 0.064 * brace + 0.023 * step),
          1.102 + 0.1 * drive + bob + 0.025 * s,
          -0.255 + 0.048 * brace - 0.329 * drive + 0.026 * s * step,
          i,
          0.387 + 0.625 * impact,
          true,
        )
      }
      tipNode = links[1].point
      localTip.set(0, 0, 0)
    } else if (weapon === 'saw') {
      // A sustained cut repeats every .23 s. Keep the housing braced and
      // feed the guide bar into the target, with a short engine vibration.
      animate(-0.235 - 0.041 * brace + 0.083 * drive, -0.088 - 0.059 * drive)
      const motor = sin(time * 115) * (0.001 + 0.004 * drive)
      model.position.set(
        0.118 - 0.036 * drive + 0.012 * brace,
        0.983 + 0.016 * brace + 0.049 * drive + bob + motor,
        -0.212 + 0.027 * brace - 0.086 * drive,
      )
      model.rotation.set(
        0.09 +
          0.054 * brace -
          0.068 * recovery +
          0.014 * sin(99 * time) * drive,
        0.23 - 0.097 * drive - 0.036 * brace + 0.083 * recovery,
        0.031 - 0.083 * drive,
        'YXZ',
      )
      grip(
        1,
        model,
        0,
        0,
        0,
        0.016,
        axis.set(0, 0.95, -0.312).applyQuaternion(model.quaternion),
      )
      grip(
        0,
        model,
        -0.059,
        0.119,
        -0.252,
        0.016,
        axis.copy(X).applyQuaternion(model.quaternion),
      )
      attach(model, true)
      chain.position.z = -0.009 * sin(time * 94)
      localTip.set(0, -0.022, -0.646)
    } else {
      const heavy = weapon === 'broom' || weapon === 'hoe'
      swing(pose, t, swings[weapon] || swings.cane)
      animate(pose[6], pose[7])
      model.position.set(
        pose[0] + 0.023 * step,
        pose[1] + bob - 0.106 * flinch,
        pose[2] + 0.027 * step,
      )
      model.rotation.set(
        pose[3] - 0.12 * flinch + 0.034 * step,
        pose[4],
        0,
        'YXZ',
      )
      model.rotateY(pose[5])
      grip(
        1,
        model,
        0,
        0,
        0,
        heavy ? 0.017 : weapon === 'hammer' ? 0.019 : 0.016,
        axis.copy(Y).applyQuaternion(model.quaternion),
      )
      if (heavy) {
        const d = 0.226 + 0.037 * brace - 0.13 * drive
        grip(0, model, 0, d, 0, 0.017, axis)
      }
      attach(model, heavy)
      if (!heavy)
        freeHand(
          -0.204 - 0.159 * drive + 0.099 * brace,
          0.992 + 0.154 * brace + bob,
          -0.295 - 0.113 * brace + 0.19 * drive + 0.032 * step,
        )
      localTip.set(0, length[weapon], -reach[weapon])
    }
    if (third) for (const o of offsets) o.posed.copy(o.node.quaternion)
  }
  return {
    update,
    tip,
    setScene(next) {
      if (!disposed) next.add(view)
    },
    dispose() {
      if (disposed) return
      disposed = true
      restore()
      for (const o of [view, parts, fire, flashlight]) o.removeFromParent()
      const owned = new Set([
        ...inside.release(),
        ...outside.release(),
        ...fp.own,
      ])
      for (const geo of owned) geo.dispose()
      fire.material.dispose()
      fire.geometry.dispose()
      handsCache.clear()
      props.clear()
    },
  }
}
