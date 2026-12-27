import { T, scene } from '../engine.js'
import { floatLevel } from './site.js'
import { castTime, clamp } from './rules.js'
import { showCatch } from './fish.js'

const { sin, cos, min } = Math
const smooth = T.MathUtils.smoothstep
const up = new T.Vector3(0, 1, 0)
function dispose(group) {
  const resources = new Set()
  group.traverse((o) => {
    if (o.isMesh || o.isLine) {
      if (o.material.map) resources.add(o.material.map)
      resources.add(o.geometry)
      resources.add(o.material)
    }
  })
  for (const item of resources) item.dispose()
  group.removeFromParent()
}

function tackle(root) {
  const lacquer = new T.MeshPhongMaterial({
    color: 0x442212,
    specular: 0x9d7e58,
    shininess: 58,
  })
  const dark = new T.MeshPhongMaterial({
    color: 0x161e21,
    specular: 0x726048,
    shininess: 64,
  })
  const brass = new T.MeshPhongMaterial({ color: 0xc49747, shininess: 42 })
  const vermilion = new T.MeshBasicMaterial({ color: 0xff531a })
  const white = new T.MeshBasicMaterial({ color: 0xfff7cd })
  const tip = new T.MeshBasicMaterial({ color: 0xfcd733 })

  function mesh(parent, geo, mat, y = 0) {
    const item = new T.Mesh(geo, mat)
    item.position.y = y
    item.layers.set(1)
    parent.add(item)
    return item
  }
  const float = new T.Group()
  root.add(float)
  function stick(mat, r, y, h) {
    mesh(float, new T.CylinderGeometry(r, r, h, 12), mat, y)
  }
  const g = new T.SphereGeometry(1, 20, 12)
  mesh(float, g, white, 0.017).scale.set(0.038, 0.067, 0.038)
  mesh(float, g, vermilion, 0.039).scale.set(0.038, 0.057, 0.038)
  stick(dark, 0.01, 0.135, 0.13)
  stick(white, 0.011, 0.135, 0.041)
  stick(tip, 0.013, 0.193, 0.045)
  stick(vermilion, 0.013, 0.232, 0.044)
  const shaft = []
  const binding = new T.MeshPhongMaterial({ color: 0x953617, shininess: 28 })
  const reel = new T.Group(),
    spool = new T.Group()
  root.add(reel)
  reel.add(spool)
  const post = mesh(reel, new T.CylinderGeometry(0.007, 0.011, 0.083, 12), dark)
  post.position.z = 0.046
  post.rotation.x = Math.PI / 2
  mesh(reel, g, dark).scale.set(0.032, 0.049, 0.032)
  for (const y of [-0.019, -0.013]) {
    const band = mesh(
      reel,
      new T.CylinderGeometry(0.031, 0.031, 0.006, 24),
      brass,
      y,
    )
    band.rotation.x = 0.06
  }
  mesh(reel, new T.CylinderGeometry(0.024, 0.024, 0.012, 24), lacquer, -0.024)
  mesh(reel, new T.CylinderGeometry(0.012, 0.012, 0.017, 16), dark, -0.03)
  mesh(reel, new T.CylinderGeometry(0.006, 0.006, 0.008, 6), brass, -0.04)
  spool.position.y = 0.043
  reel.scale.setScalar(0.8)
  mesh(spool, new T.CylinderGeometry(0.028, 0.028, 0.042, 24), dark)
  mesh(spool, new T.CylinderGeometry(0.023, 0.023, 0.023, 24), brass, 0.023)
  mesh(spool, new T.CylinderGeometry(0.026, 0.026, 0.005, 24), binding, 0.037)
  const guide = mesh(
    spool,
    new T.TorusGeometry(0.033, 0.0018, 5, 22, Math.PI),
    brass,
    0.009,
  )
  guide.rotation.y = 0.57
  const crank = mesh(
    reel,
    new T.CylinderGeometry(0.005, 0.006, 0.059, 12),
    brass,
  )
  crank.rotation.z = Math.PI / 2
  crank.position.x = -0.047
  const arm = mesh(
    reel,
    new T.CylinderGeometry(0.004, 0.004, 0.039, 12),
    dark,
    -0.017,
  )
  arm.position.x = -0.075
  const knob = mesh(
    reel,
    new T.CylinderGeometry(0.01, 0.01, 0.033, 12),
    dark,
    -0.031,
  )
  knob.rotation.z = Math.PI / 2
  knob.position.x = -0.083
  // Short tapered sections allow the tip to flex more than the handle.
  for (let i = 0; i < 17; i++) {
    const r = (k) => 0.0036 + 0.0115 * (1 - k / 17)
    const piece = mesh(
      root,
      new T.CylinderGeometry(r(i + 1), r(i), 1, 12),
      i < 5 ? lacquer : dark,
    )
    if (i === 0 || i % 4 === 3 || i === 16) {
      mesh(
        piece,
        new T.CylinderGeometry(r(i) * 1.1, r(i) * 1.1, 0.096, 12),
        brass,
        0.44,
      )
      mesh(
        piece,
        new T.CylinderGeometry(r(i) * 1.08, r(i) * 1.08, 0.22, 12),
        binding,
        0.276,
      )
    }
    shaft.push(piece)
  }
  const filament = new T.BufferGeometry()
  const cord = new T.BufferAttribute(new Float32Array(51), 3)
  cord.setUsage(T.DynamicDrawUsage)
  filament.setAttribute('position', cord)
  const thread = new T.Line(
    filament,
    new T.LineBasicMaterial({
      color: 0xfff7db,
      opacity: 0.68,
      transparent: true,
      depthWrite: false,
    }),
  )
  thread.layers.set(1)
  thread.frustumCulled = false
  thread.renderOrder = 4
  root.add(thread)
  return { float, shaft, cord, reel, spool }
}

export function streamRod(p, spot, hero) {
  const root = new T.Group()
  const { float, shaft, cord, reel, spool } = tackle(root)
  scene.add(root)
  const eye = new T.Vector3(p.x, p.y + 1.46, p.z)
  const target = new T.Vector3(spot.x, spot.y, spot.z)
  const water = target.clone(),
    tip = new T.Vector3(),
    point = new T.Vector3()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    delta = new T.Vector3()
  const before = hero.g.visible
  let catchModel
  function frame(camera, r, time, turns) {
    hero.g.visible = false
    camera.position.copy(eye)
    camera.lookAt(target)
    // Keep the float above the controls on narrow screens.
    camera.rotateX(-0.035)
    camera.updateMatrixWorld()
    const u = Math.tan((camera.fov * Math.PI) / 360)
    const width = min(1.14, u * camera.aspect * 2)
    const cast = r.phase === 'cast',
      fight = r.phase === 'fight',
      bite = r.phase === 'bite'
    const inWater = fight || bite || r.phase === 'wait'
    const travel = cast ? clamp((r.age / castTime - 0.16) / 0.84) : 0
    const raise = cast ? sin(Math.PI * (r.age / castTime) ** 0.59) : 0
    const pull = fight ? r.tension * (0.79 + 0.21 * sin(17 * time)) : 0
    const heave = fight ? 1 - smooth(r.age, 0, 0.52) : 0
    const wobble = sin(time * 1.68) * 0.011
    const land = r.phase === 'landed' ? smooth(r.age, 0, 0.74) : 0
    const grip = (0.154 + land * 0.071) * width
    a.set(grip, -0.208, -0.35)
    tip.set(
      (0.153 + 0.026 * sin(time * 1.7) - 0.047 * pull - land * 0.58) * width,
      0.22 + wobble + 0.83 * raise + 0.216 * heave + 0.224 * pull + land * 0.34,
      -1.94 + 0.43 * raise,
    )
    const curve =
      0.07 + 0.284 * pull + 0.156 * raise + 0.021 * heave + land * 0.11
    for (let i = 0; i < shaft.length; i++) {
      const t = (i + 1) / shaft.length
      b.set(grip, -0.208, -0.35).lerp(tip, t)
      b.y += 4 * t * (1 - t) * curve
      b.applyQuaternion(camera.quaternion).add(eye)
      if (!i) a.applyQuaternion(camera.quaternion).add(eye)
      delta.subVectors(b, a)
      const piece = shaft[i]
      piece.position.lerpVectors(a, b, 0.5)
      piece.scale.y = delta.length() + 0.001
      piece.quaternion.setFromUnitVectors(up, delta.normalize())
      a.copy(b)
    }
    tip.copy(b)
    // Spool hangs below the rod. The crank stays on the left.
    reel.quaternion.copy(camera.quaternion)
    reel.rotateX(-0.91 + pull * 0.21 + land * 0.41)
    reel.rotateY(0.24)
    reel.position
      .set(0, 0, -0.069)
      .applyQuaternion(reel.quaternion)
      .add(shaft[2].position)
    spool.rotation.y = turns

    water.copy(target)
    const surge = 0.16 + 0.185 * r.pull
    const sway = fight ? 0.294 * sin(4 * r.age) * surge * 4 : 0
    const drift = 0.13 * sin(time * 0.81)
    // Carry the float downstream, keeping the line taut even in a creek.
    for (let k = 1; k >= 0.25; k *= 0.5) {
      const x = spot.x + k * (spot.vx * drift + spot.vz * sway)
      const z = spot.z + k * (spot.vz * drift - spot.vx * sway)
      const y = floatLevel(x, z)
      if (y !== undefined) {
        water.set(x, y, z)
        break
      }
    }
    float.position.copy(water)
    const idle = !inWater && !cast
    if (idle || cast) {
      float.position.copy(tip)
      float.position.x -= 0.175 * width * cos(spot.yaw)
      float.position.z += 0.175 * width * sin(spot.yaw)
      float.position.y -= 0.62 + 0.042 * sin(3 * time)
      if (cast) {
        float.position.lerp(water, travel)
        float.position.y += 0.38 * sin(travel * Math.PI)
      }
    } else {
      const dive = bite
        ? 0.298 * smooth(r.age, 0, 0.26)
        : fight
          ? 0.085 + 0.118 * r.pull
          : 0.033 * r.nibble
      float.position.y +=
        0.009 * sin(5.5 * time) + 0.003 * sin(11 * time) - dive
    }
    float.rotation.set(
      0.055 * sin(5 * time) + 0.11 * spot.vz,
      0,
      0.084 * cos(3 * time) -
        0.11 * spot.vx +
        (fight ? 0.73 * sin(7 * time) : 0),
    )
    float.visible = r.phase !== 'landed'
    if (r.phase === 'landed') {
      if (!catchModel) catchModel = showCatch(root, r.fish)
      // Bring the catch into the light as it clears the water.
      const f = land
      const size =
        0.45 * min(0.82, 0.71 * width) * (0.78 + (0.22 * r.length) / 340)
      catchModel.position.set(0, 0.008 + 0.006 * sin(time * 2.8), -0.45)
      catchModel.position.applyQuaternion(camera.quaternion).add(eye)
      catchModel.position.lerpVectors(water, catchModel.position, f)
      catchModel.position.y += 0.42 * sin(f * Math.PI)
      catchModel.quaternion.copy(camera.quaternion)
      catchModel.rotateY(0.23 * sin(time * 3.7))
      catchModel.rotateZ(-0.12 + 0.067 * cos(time * 5))
      catchModel.scale.setScalar(T.MathUtils.lerp(r.length * 0.001, size, f))
      catchModel.updateMatrixWorld()
      catchModel.localToWorld(point.set(-0.49, 0, 0))
    } else {
      if (catchModel) {
        dispose(catchModel)
        catchModel = null
      }
      float.updateMatrixWorld()
      float.localToWorld(point.set(0, 0.238, 0))
    }
    const sag = fight ? 0.016 : 0.079 + raise * 0.18
    for (let i = 0; i < cord.count; i++) {
      const f = i / (cord.count - 1)
      delta.lerpVectors(tip, point, f)
      cord.setXYZ(i, delta.x, delta.y - sag * 4 * f * (1 - f), delta.z)
    }
    cord.needsUpdate = true
  }
  return {
    frame,
    water,
    dispose() {
      hero.g.visible = before
      dispose(root)
    },
  }
}
