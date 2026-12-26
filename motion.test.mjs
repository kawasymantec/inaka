import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import * as T from 'three'

// Drive the actual motion solver without a WebGL context. Ground height is
// a plane here so the world-space clearance of the shoe can be checked.
const hooks = registerHooks({
  load(url, context, next) {
    const stub = (source) => ({ format: 'module', shortCircuit: true, source })
    if (url.endsWith('/terrain.js'))
      return stub('export const footing = () => 0')
    if (url.endsWith('/collision.js'))
      return stub('export const collides = () => false')
    if (url.endsWith('/sound.js')) return stub('export const door = () => {}')
    if (url.endsWith('/grannyLighting.js'))
      return stub('export const grannyLighting = () => () => {}')
    if (url.endsWith('/heads.js'))
      return {
        format: 'module',
        shortCircuit: true,
        source:
          'export const fitStudentHead = () => () => {}, openMouth = () => {}',
      }
    if (url.endsWith('/engine.js'))
      return {
        format: 'module',
        shortCircuit: true,
        source: `
   import * as T from 'three'
   export {T}
   export const texture = () => new T.Texture(), pi = Math.PI
   export function group(parent,x=0,y=0,z=0) {
     const o=new T.Group()
     o.position.set(x,y,z)
     parent.add(o)
     return o
   }
   export function mesh(parent,geometry,material) {
     const o=new T.Mesh(geometry,material)
     parent.add(o)
     return o
   }
   export const shadow=group, ball=group, cyl=group, bake=(o)=>o
   export const scene=new T.Group(), ground=()=>0, line=(parent)=>group(parent), box=line
 `,
      }
    if (url.endsWith('/wading.js'))
      return {
        format: 'module',
        shortCircuit: true,
        source: `
   let gradient=0
   export const footLevel=(x,z)=>gradient*(x*.5-z),fordDepth=()=>0
   export function slope(value){gradient=value}
 `,
      }
    return next(url, context)
  },
})
const { createMotion, walkingSpeed, runningSpeed, teaSpeed } =
  await import('./motion.js')
const { group } = await import('./engine.js')
const { footLevel, slope } = await import('./wading.js')
const { sleeves } = await import('./sleeves.js')
const { setSchoolDays } = await import('./schoolDays.js')
const { snacks } = await import('./fair/snacks.js')
const { getInOrOut } = await import('./boarding.js')
const { grannyBike } = await import('./grannyBike.js')
const { createTools } = await import('./gardening/tools.js')
hooks.deregister()

// Same hinges as people.js. Keep the real finger mesh to test transitions
// between free hands and the separate bicycle and gardening handgrips.
function rig(young = true) {
  const g = new T.Group(),
    pivot = group(g),
    trunk = group(pivot, 0, 361),
    head = group(trunk, 0, 200, -18)
  pivot.scale.setScalar(1.55 / 674)
  const apron = new T.Mesh(new T.BoxGeometry(70, 200, 22))
  trunk.add(apron)
  const sides = [-1, 1]
  const legs = sides.map((s) => group(pivot, s * 40, 323))
  const knees = legs.map((o) => group(o, 0, -150))
  const feet = knees.map((o) => group(o, 0, -140))
  const arms = sides.map((s) => group(trunk, s * 73, 166, -6))
  const elbows = arms.map((o) => group(o, 0, -110))
  const sheet = { map: new T.Texture() }
  const hands = elbows.map(
    (o, i) => sleeves(arms[i], o, sides[i], 8, sheet).hand,
  )
  const k = {
    g,
    pivot,
    trunk,
    head,
    legs,
    knees,
    feet,
    arms,
    elbows,
    hands,
    apron,
    knot: group(trunk, 0, 51, 51),
    shade: group(g),
    young,
  }
  k.motion = createMotion(k)
  if (young) {
    k.school = { drape: (_, time) => (k.clock = time) }
    for (const knee of knees) knee.position.y -= 11
    for (const foot of feet) foot.position.y -= 11
  }
  k.motion.reset()
  return k
}

function dressableRig() {
  const k = rig(false)
  k.jacket = group(k.trunk)
  // The neck takes its skin map from the portrait's nearest LOD.
  const portrait = new T.LOD()
  portrait.name = 'portrait'
  portrait.addLevel(new T.Mesh())
  k.head.add(portrait)
  return k
}

test('school fitting keeps both bent wrists joined and restores the older pose', () => {
  const k = dressableRig()
  // Identify the two matching edges in the rest pose before bending.
  // Both halves share the same point order, including the UV seam.
  function edge(mesh, y) {
    const { position, normal } = mesh.geometry.attributes
    const indices = Array.from({ length: position.count }, (_, i) => i).filter(
      (i) => Math.abs(position.getY(i) - y) < 1e-6,
    )
    assert.ok(indices.length >= 8)
    return () => {
      const m = mesh.matrixWorld
      const n = new T.Matrix3().getNormalMatrix(m)
      return indices.map((i) => [
        new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(m),
        new T.Vector3().fromBufferAttribute(normal, i).applyNormalMatrix(n),
      ])
    }
  }
  const wrists = k.hands.map((hand, i) => {
    const sleeve = edge(
      k.elbows[i].children.find((o) => o.isMesh),
      hand.position.y,
    )
    const palm = edge(hand.children[0], 0)
    k.elbows[i].rotation.set(1.1, 0.2, -0.08)
    hand.rotation.set(i ? 1.35 : -1.17, 0.38, 0.24)
    return () => {
      const a = sleeve(),
        b = palm()
      assert.equal(a.length, b.length)
      for (const [j, [point, normal]] of a.entries()) {
        assert.ok(point.distanceTo(b[j][0]) < 1e-6, 'wrist gap')
        assert.ok(normal.distanceTo(b[j][1]) < 1e-5, 'wrist lighting seam')
      }
      return Math.max(...a.map(([p]) => p.distanceTo(a[0][0])))
    }
  })
  function widths() {
    k.g.updateMatrixWorld(true)
    return wrists.map((measure) => measure())
  }
  const old = widths()
  const reach = (i) =>
    -(k.knees[i].position.y + k.feet[i].position.y) * k.pivot.scale.y
  const original = reach(0)
  for (let cycle = 0; cycle < 2; cycle++) {
    setSchoolDays(k, null, true)
    const student = widths()
    assert.ok(k.school.addedReach > 0)
    for (const i of [0, 1])
      assert.ok(Math.abs(reach(i) - original - k.school.addedReach) < 1e-6)
    assert.ok(k.school.skirt.visible && !k.apron.visible)
    // The wrist angle stays fixed here. Changing only the fitting
    // must still move the forearm's final ring with the hand.
    k.school.posture(0.5)
    const halfway = widths()
    for (const [i, width] of old.entries()) {
      assert.ok(student[i] > 0.75 * width && student[i] < width)
      assert.ok(Math.abs(halfway[i] - (student[i] + width) / 2) < 1e-6)
    }
    setSchoolDays(k, null, false)
    assert.deepEqual(widths(), old)
    for (const i of [0, 1]) assert.equal(reach(i), original)
    assert.ok(!k.school.skirt.visible && k.apron.visible)
  }
})

function step(k, speed = 0, dt = 1 / 60, yaw = 0, focus, free = true) {
  const p = k.g.position
  k.motion.move(
    dt,
    -speed * Math.sin(yaw),
    -speed * Math.cos(yaw),
    0,
    (x, z) => {
      p.x += x
      p.z += z
    },
  )
  const e = k.motion.update(dt, 0, focus, free)
  k.g.updateMatrixWorld(true)
  return e
}
function world(o) {
  return new T.Euler().setFromRotationMatrix(
    new T.Matrix4().extractRotation(o.matrixWorld),
    'YXZ',
  )
}
function grounded(k) {
  const pos = new T.Vector3()
  for (const [i, f] of k.motion.contacts.entries()) {
    if (f.flight) continue
    const sole = k.feet[i].matrixWorld
    pos.setFromMatrixPosition(sole)
    assert.ok(
      Math.hypot(f.x - pos.x, f.z - pos.z) < 1e-6,
      'shoe must stay on the planned contact',
    )
    // Rear, centre and toe of the curved sole in schoolUniform.js.
    let gap = Infinity
    for (const r of [-1, 0, 0.5, 0.75, 1]) {
      pos
        .set(0, -19 + 3.6 * Math.max(0, r) ** 4, -18 - 47.9 * r)
        .applyMatrix4(sole)
      gap = Math.min(gap, pos.y - footLevel(pos.x, pos.z))
    }
    assert.ok(gap >= -0.001 && gap < 0.012, 'shoe clearance ' + gap)
  }
}

function schoolRig() {
  const k = dressableRig()
  setSchoolDays(k, null, true)
  k.motion.reset()
  return k
}

test('both loose ends of the scarf clear the front of the blouse', () => {
  const shirt = schoolRig().trunk.getObjectByName('summer-sailor-blouse')
  // Work in local coordinates. The navy scarf and white cotton share a mesh.
  const blouse = new T.Mesh(shirt.geometry, shirt.material)
  const { position, color } = blouse.geometry.attributes
  const ray = new T.Raycaster()
  ray.ray.direction.set(0, 0, 1)
  const tips = new Set()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (y >= 112 || z >= 0 || color.getX(i) > 0.1) continue
    ray.ray.origin.set(x, y, -100)
    const cotton = ray
      .intersectObject(blouse, false)
      .find((hit) => color.getX(hit.face.a) > 0.4)
    assert.ok(cotton && cotton.point.z < 0, 'cotton behind scarf')
    const gap = cotton.point.z - z
    assert.ok(gap > 0.5 && gap < 13, 'scarf clearance ' + gap)
    if (y < 80) tips.add(Math.sign(x))
  }
  assert.deepEqual(tips, new Set([-1, 1]))
})

test('standing on her right leg, she rests an open right palm at the waist', () => {
  const k = schoolRig()
  const right = k.hands[1].children[0]
  const p = new T.Vector3()
  for (let i = 0; i < 91; i++) {
    step(k)
    grounded(k)
    const [l, r] = k.motion.contacts
    const mid =
      (k.legs[0].matrixWorld.elements[12] +
        k.legs[1].matrixWorld.elements[12]) /
      2
    assert.ok((mid - l.x) / (r.x - l.x) > 0.79 && mid < r.x)
    assert.ok(
      -k.knees[1].rotation.x < 0.15 &&
        k.knees[0].rotation.x < k.knees[1].rotation.x,
    )
    assert.ok(r.z - l.z > 0.05 && r.z - l.z < 0.08 && l.yaw > 0.14)
    assert.ok(r.x - l.x > 0.15 && r.x - l.x < 0.19)
    if (i < 30) continue
    assert.ok(world(k.trunk).x > 0.025 && world(k.trunk).x < 0.065)
    assert.ok(Math.abs(world(k.head).x) < 0.024)
    assert.ok(
      k.hands[0].matrixWorld.elements[12] <
        k.elbows[0].matrixWorld.elements[12] - 0.035,
    )
    assert.ok(
      k.elbows[1].matrixWorld.elements[12] >
        k.arms[1].matrixWorld.elements[12] + 0.1,
    )
    // Check the grip with the actual morphed vertices in blouse coordinates.
    const { digits, thumb } = right.geometry.userData.grip
    const handToChest = new T.Matrix4()
      .copy(k.trunk.matrixWorld)
      .invert()
      .multiply(right.matrixWorld)
    const tips = digits.map(({ first, stride, joints }) =>
      right
        .getVertexPosition(
          first + (joints.length - 1) * stride,
          new T.Vector3(),
        )
        .applyMatrix4(handToChest),
    )
    for (const [j, tip] of tips.entries()) {
      assert.ok(
        tip.x > 50 && tip.x < 73 && tip.y > 5 && tip.y < 52 && tip.z < 0,
      )
      if (j > 0) {
        const spacing = tips[j - 1].distanceTo(tip)
        assert.ok(spacing > 5 && spacing < 13, 'four fingers together')
      }
    }
    // Opposite points on each ring give the thumb's centre line in the
    // hand frame. An excessive spread used to turn it back at the wrist.
    const opposite = new T.Vector3()
    let reach = 0
    for (let row = 0; row < thumb.rows; row++) {
      const start = thumb.first + row * thumb.stride
      right.getVertexPosition(start, p)
      right.getVertexPosition(start + thumb.rows * thumb.stride, opposite)
      p.lerp(opposite, 0.5)
      assert.ok(-p.y > reach, 'thumb folds back towards the wrist')
      reach = -p.y
    }
    assert.ok(reach > 12 && reach < 21, 'thumb follows the palm')
    p.applyMatrix4(handToChest)
    // Compare the thumb to the fingertips in the same pose, independently
    // of the precise wrist angle and the idle breathing cycle.
    const span = p.distanceTo(tips[0])
    assert.ok(span > 30 && span < 56, 'comfortable thumb spread')
    assert.ok(p.y > tips[0].y && p.z > Math.max(...tips.map((tip) => tip.z)))
  }
  setSchoolDays(k, null, false)
  k.motion.reset()
  for (let i = 0; i < 50; i++) step(k, runningSpeed)
  assert.equal(k.motion.running, 0)
  assert.equal(k.motion.settled, 0)
  assert.equal(right.morphTargetInfluences, undefined)
  assert.equal(k.head.userData.runDelta, 0)
})

test('left foot leads out of the pose, hand releases and settles only once shoes are down', () => {
  for (const fps of [40, 60, 120]) {
    const k = rig()
    const dt = 1 / fps
    step(k)
    for (const speed of [walkingSpeed, runningSpeed, teaSpeed]) {
      const [left, right] = k.motion.contacts
      assert.equal(k.motion.settled, 1)
      const mark = [right.x, right.z]
      let lead = false,
        prev = 1,
        through = false
      for (let i = 0; i < fps; i++) {
        step(k, speed, dt)
        if (!lead) {
          assert.equal(right.flight, 0)
          assert.deepEqual([right.x, right.z], mark)
          if (left.flight) lead = true
        }
        const amount = k.motion.settled
        assert.ok(prev >= amount && prev - amount < 0.21)
        if (amount > 0.1 && amount < 0.9) through = true
        prev = amount
      }
      assert.ok(lead && through)
      assert.equal(k.motion.settled, 0)
      for (let j = 0; j < 1.55 * fps; j++) {
        step(k, 0, dt)
        if (k.motion.settled > 0.01) assert.ok(!left.flight && !right.flight)
      }
      assert.equal(k.motion.settled, 1)
      assert.ok(right.z - left.z > 0.035)
    }
  }
})

test('the pleats fall from the blouse and clear the forward knee on a bank', () => {
  const k = schoolRig()
  const cloth = k.school.skirt.geometry.attributes.position
  const blouse = k.trunk.getObjectByName('summer-sailor-blouse').geometry
    .attributes.position
  const v = new T.Vector3()
  try {
    for (const grade of [-0.17, 0, 0.17]) {
      slope(grade)
      k.motion.reset()
      for (let i = 0; i < 75; i++) {
        step(k)
        if (i % 12) continue
        let front = Infinity,
          hem = Infinity,
          waist = Infinity
        const knee = k.knees[0].position
          .clone()
          .applyQuaternion(k.legs[0].quaternion)
          .add(k.legs[0].position)
        for (let j = 0; j < blouse.count; j++) {
          v.fromBufferAttribute(blouse, j)
          // The tie ends above the lower seam. Only measure the blouse here.
          if (v.y >= 47 && v.y <= 61)
            waist = Math.min(waist, v.applyQuaternion(k.trunk.quaternion).z)
        }
        for (let j = 0; j < cloth.count; j++) {
          v.fromBufferAttribute(cloth, j)
          if (v.y < 340 && v.y > 216) front = Math.min(front, v.z)
          if (v.y < 162) hem = Math.min(hem, v.z)
          if (
            Math.abs(v.y - knee.y) < 12 &&
            Math.abs(v.x - knee.x) < 14 &&
            v.z < knee.z
          )
            assert.ok(
              Math.hypot(v.x - knee.x, v.z - knee.z) > 22,
              'knee through an inward pleat',
            )
        }
        if (!grade) {
          assert.ok(
            front >= waist - 1.5 && front < waist + 5,
            'no bulge above the knees',
          )
          assert.ok(
            Math.abs(hem - front) < 2.5,
            'front falls straight to the hem',
          )
        }
      }
    }
  } finally {
    slope(0)
  }
})

test('a snack borrows the right hand and releases the utensil cleanly at both ages', () => {
  const k = dressableRig()
  const treat = snacks(k)
  const mesh = k.hands[1].children[0],
    rest = mesh.geometry
  const dt = 1 / 60
  for (const young of [true, false]) {
    setSchoolDays(k, null, young)
    k.motion.reset()
    for (const [id, tool] of [
      ['ice', 'snack-spoon'],
      ['takoyaki', 'snack-pick'],
    ]) {
      for (let j = 0; j < 60; j++) step(k)
      treat.hold(id)
      assert.ok(treat.active)
      for (let j = 0; j < 60; j++) {
        step(k, 0, dt, 0, null, false)
        treat.update(dt)
      }
      assert.equal(k.motion.settled, 0)
      const spoon = k.hands[1].getObjectByName(tool)
      assert.ok(spoon.visible)
      assert.deepEqual(mesh.morphTargetInfluences, [1])
      const { digits } = rest.userData.grip
      const { first, stride, joints } = digits[1]
      const tip = first + stride * (joints.length - 1)
      const before = new T.Vector3().fromBufferAttribute(
        rest.attributes.position,
        tip,
      )
      assert.ok(
        mesh.getVertexPosition(tip, new T.Vector3()).distanceTo(before) > 5,
      )
      assert.equal(
        mesh
          .getVertexPosition(0, new T.Vector3())
          .distanceTo(
            new T.Vector3().fromBufferAttribute(rest.attributes.position, 0),
          ),
        0,
      )
      for (let j = 0; j < 80; j++) {
        step(k, runningSpeed, dt, 0, null, false)
        treat.update(dt)
      }
      assert.ok(!spoon.visible)
      if (young) assert.ok(mesh.morphTargetInfluences[0] > 0.75)
      treat.clear()
      assert.equal(treat.active, false)
      for (let j = 0; j < 95; j++) step(k)
      if (young) assert.deepEqual(mesh.morphTargetInfluences, [0, 1])
      else assert.equal(mesh.geometry, rest)
    }
  }
})

test('student walks tall and reaches the top of each running stride in the air', () => {
  for (const fps of [40, 60, 120]) {
    for (const speed of [walkingSpeed, runningSpeed, teaSpeed]) {
      const k = rig()
      let overFoot = 0,
        strides = 0,
        flying = 0
      let apex = -Infinity,
        low = Infinity,
        airborneAtApex,
        hadStep = false
      for (let i = 0; i < fps * 3.5; i++) {
        const event = step(k, speed, 1 / fps)
        if (i < fps) continue
        const feet = k.motion.contacts
        const airborne = feet.every((f) => f.flight > 0)
        const height = k.legs[0].matrixWorld.elements[13] - k.g.position.y
        if (speed === walkingSpeed) {
          assert.ok(!airborne, 'at least one shoe stays planted when walking')
          for (const [j, f] of feet.entries()) {
            if (f.flight || Math.abs(f.z - k.g.position.z) > 0.038) continue
            const flex = (-k.knees[j].rotation.x * 180) / Math.PI
            assert.ok(
              flex > 5 && flex < 17,
              'knee flexion over the foot ' + flex,
            )
            overFoot++
          }
          continue
        }
        if (event.step) {
          if (hadStep) {
            assert.ok(airborneAtApex)
            assert.ok(height > low, 'the landing precedes the lowest point')
            assert.ok(apex - low > 0.064 && apex - low < 0.1)
            assert.ok(flying / fps >= 0.085 && flying / fps <= 0.17)
            strides++
          }
          hadStep = true
          low = Infinity
          apex = -Infinity
          flying = 0
        }
        if (height > apex) {
          apex = height
          airborneAtApex = airborne
        }
        low = Math.min(low, height)
        if (airborne) flying++
      }
      assert.ok(speed === walkingSpeed ? overFoot >= 8 : strides >= 6)
    }
  }
})

test('a change of pace blends the rebound and a jump takes precedence', () => {
  const k = rig()
  let last
  for (const [speed, frames] of [
    [0, 36],
    [walkingSpeed, 108],
    [runningSpeed, 120],
    [teaSpeed, 96],
    [0, 89],
    [runningSpeed, 105],
  ]) {
    for (let n = 0; n < frames; n++) {
      step(k, speed)
      const hip = k.legs[0].matrixWorld.elements[13] - k.g.position.y
      if (last != null)
        assert.ok(
          Math.abs(hip - last) < 0.024,
          'pelvis snapped on a speed change',
        )
      last = hip
    }
  }
  k.motion.jump()
  let launches = 0,
    landings = 0
  for (let i = 0; i < 90; i++) {
    const event = step(k, runningSpeed)
    launches += +event.takeoff
    landings += +event.landing
    if (k.motion.lift > 0) assert.equal(k.motion.running, 0)
  }
  assert.equal(launches, 1)
  assert.equal(landings, 1)
  assert.ok(k.motion.running > 0.9)
})

test('walking, running and a tea boost maintain alternating planted steps and a steady gaze', () => {
  for (const fps of [40, 60, 120])
    for (const [speed, low, high] of [
      [walkingSpeed, 126, 138],
      [runningSpeed, 182, 198],
      [teaSpeed, 201, 220],
    ]) {
      const k = rig(),
        hits = []
      let phase = 0,
        legs = 0,
        arms = 0
      for (let i = 0; i < fps * 6; i++) {
        const e = step(k, speed, 1 / fps)
        grounded(k)
        if (i < fps) continue
        if (e.step) hits.push([i, e.step.side])
        const h = world(k.head)
        assert.ok(Math.abs(h.x) < 0.054 && Math.abs(h.y) < 0.025)
        const spread =
          k.feet[0].matrixWorld.elements[14] -
          k.feet[1].matrixWorld.elements[14]
        const swing =
          k.hands[0].matrixWorld.elements[14] -
          k.hands[1].matrixWorld.elements[14]
        phase += spread * swing
        legs += spread ** 2
        arms += swing ** 2
      }
      assert.ok(
        phase / Math.sqrt(legs * arms) < -0.86,
        'opposite arm must lead',
      )
      assert.ok(hits.length > 8)
      for (let i = 1; i < hits.length; i++)
        assert.notEqual(hits[i][1], hits[i - 1][1])
      const cadence =
        (60 * fps * (hits.length - 1)) / (hits.at(-1)[0] - hits[0][0])
      assert.ok(low < cadence && cadence < high, 'cadence ' + cadence)
    }
})
test('braking, reversing, restarting and turning on a slope preserve the support foot', () => {
  try {
    for (const grade of [-0.17, 0, 0.17]) {
      slope(grade)
      for (const speed of [walkingSpeed, runningSpeed, teaSpeed]) {
        const k = rig()
        for (const [pace, yaw] of [
          [speed, 0],
          [speed, Math.PI],
          [0, Math.PI],
          [speed, Math.PI],
          [speed, 0.38],
          [0, 0.38],
        ]) {
          for (let i = 0; i < 91; i++) {
            step(k, pace, 1 / 60, yaw)
            grounded(k)
          }
        }
      }
    }
  } finally {
    slope(0)
  }
})
test('idle breathing and two glances yield to a nearby speaker', () => {
  const k = rig()
  let low = Infinity,
    high = -Infinity
  for (let i = 0; i < 840; i++) {
    step(k)
    const h = world(k.head)
    if (i > 40 && i < 216) {
      assert.ok(Math.abs(h.x) < 0.021)
      const b = world(k.trunk).x
      low = Math.min(low, b)
      high = Math.max(high, b)
    }
    if (i === 360) assert.ok(h.y > 0.16)
    if (i === 811) assert.ok(h.y < -0.24 && h.x > 0.09)
  }
  assert.ok(high - low > 0.01 && high - low < 0.016)
  assert.ok(Math.abs(k.clock - 14) < 1e-6)
  for (let i = 0; i < 58; i++)
    step(k, 0, 1 / 60, 0, { x: -0.85, z: -1.5, y: 1.5 })
  assert.ok(world(k.head).y > 0.43)
})
test('jogging relaxes the fingers without changing the wrist, tool grip or older hand', () => {
  const k = rig()
  const mesh = k.hands[1].children[0]
  const rest = mesh.geometry
  const tool = rest.clone()
  mesh.geometry = tool
  for (let i = 0; i < 70; i++) step(k, runningSpeed)
  assert.equal(mesh.geometry, tool)
  mesh.geometry = rest
  step(k, runningSpeed)
  assert.ok(mesh.morphTargetInfluences[0] > 0.74)
  const curled = mesh.geometry.morphAttributes.position[0]
  const plain = rest.attributes.position
  let tip = 0
  for (let i = 0; i < plain.count; i++) {
    if (plain.getY(i) > -15) assert.equal(curled.getX(i), plain.getX(i))
    else tip = Math.max(tip, plain.getX(i) - curled.getX(i))
  }
  assert.ok(tip > 3 && tip < 14)
  mesh.geometry = tool
  step(k)
  assert.equal(mesh.geometry, tool)
  mesh.geometry = rest
  k.young = false
  for (let i = 0; i < 95; i++) step(k, runningSpeed)
  assert.equal(mesh.geometry, rest)
  assert.equal(mesh.morphTargetInfluences, undefined)
  assert.ok(world(k.trunk).x < -0.2)
})

test('the hand shades the blouse and skirt only while resting on the hip', () => {
  const k = schoolRig()
  const clothes = [
    k.trunk.getObjectByName('summer-sailor-blouse'),
    k.school.skirt,
  ]
  const colors = clothes.map((o) => o.geometry.attributes.color)
  const clear = colors.map((a) => a.array.slice())
  function hasHandShadow() {
    for (const [i, color] of colors.entries()) {
      const dark = color.array.filter((c, j) => c < clear[i][j] * 0.98)
      assert.ok(dark.length > 0 && dark.length < color.array.length / 8)
    }
  }
  function clearFabric() {
    for (const [i, a] of colors.entries()) assert.deepEqual(a.array, clear[i])
  }
  step(k)
  hasHandShadow()
  const versions = colors.map((a) => a.version)
  for (let i = 0; i < 20; ++i) step(k)
  assert.deepEqual(
    colors.map((a) => a.version),
    versions,
  )
  for (let i = 0; i < 24; i++) step(k, walkingSpeed)
  clearFabric()
  for (let i = 0; i < 108; i++) step(k)
  hasHandShadow()
  setSchoolDays(k, null, false)
  clearFabric()
})

function transitionRig() {
  const k = schoolRig()
  const wrist = k.hands[1]
  const hand = wrist.children[0]
  const rest = hand.geometry
  const position = () => wrist.getWorldPosition(new T.Vector3())
  const open = () => hand.morphTargetInfluences?.[1] ?? 0
  // Check the weight and the continuity of the wrist in metres. No
  // absolute hand position or pose angles depend on the uniform fit.
  function settle(frames = 1) {
    for (let i = 0; i < frames; i++) step(k)
    assert.equal(k.motion.settled, 1)
    assert.equal(open(), 1)
  }
  function release() {
    assert.equal(k.motion.settled, 0)
    assert.equal(open(), 0)
    const before = position()
    step(k)
    assert.ok(position().distanceTo(before) < 0.06, 'wrist jumped to the waist')
    assert.equal(hand.geometry, rest)
    settle(72)
  }
  return { k, hand, rest, position, open, settle, release }
}

test('leaving the cab keeps the hand down until Haru is standing again', () => {
  const { k, release } = transitionRig()
  const car = new T.Group()
  car.rig = { open() {} }
  const crowd = { canStand: () => true, free: () => true }
  let done = false
  const exit = getInOrOut(k, car, crowd, false, 0, () => {
    done = true
  })
  for (let i = 0; i < 120 && !done; i++) exit.update(1 / 60, 0)
  assert.ok(done)
  release()
})

test('mounting without approach steps releases the hand before gripping the bars', () => {
  const { k, hand, rest, position, open, settle, release } = transitionRig()
  // The seated cloth borrows the material from the left trouser leg.
  k.legs[0].add(new T.Mesh())
  const bike = grannyBike(k)
  const landing = { x: 0.548, z: 0.035 }
  k.g.position.set(landing.x, 0, landing.z)
  k.motion.reset()
  settle()
  const before = position()
  for (const on of [true, false]) {
    const transfer = bike.transfer(on, 1, landing)
    let done = false
    for (let i = 0; i < 150 && !done; i++) {
      done = transfer(1 / 60)
      if (on && i === 0)
        assert.ok(position().distanceTo(before) < 0.08, 'jump on mounting')
    }
    assert.ok(done)
    if (on) {
      assert.equal(open(), 0)
      assert.notEqual(hand.geometry, rest)
    }
  }
  release()
})

test('the sickle waits for the open hand to leave the waist', () => {
  const { k, hand, rest, position, open, settle } = transitionRig()
  const tools = createTools(k)
  settle()
  const before = position()
  for (let i = 0; i < 20; i++) {
    step(k, 0, 1 / 60, 0, null, false)
    tools.pose('sickle')
    if (!i)
      assert.ok(
        position().distanceTo(before) < 0.08,
        'jump on picking up the sickle',
      )
    if (open() > 0)
      assert.ok(hand.geometry.morphAttributes.position?.length >= 2)
  }
  assert.equal(open(), 0)
  assert.notEqual(hand.geometry, rest)
  tools.hide()
  assert.equal(hand.geometry, rest)
  assert.equal(k.motion.settled, 0)
  settle(72)
})
