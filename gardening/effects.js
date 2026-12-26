import { T, ground, scene } from '../engine.js'

const { sin, cos, PI, min, max } = Math

export function createEffects(sound) {
  const o = new T.Object3D(),
    tip = new T.Vector3()
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshPhongMaterial({
      color: 0xb8eaf3,
      emissive: 0x507e87,
      transparent: true,
      opacity: 0.77,
      depthWrite: false,
    }),
    61,
  )
  const debris = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    30,
  )
  for (const inst of [drops, debris]) {
    scene.add(inst)
    inst.frustumCulled = false
    inst.visible = false
  }
  function scatter(action, id) {
    const t = action.time - 0.91
    if (t >= 0.495) return
    const grass = id === 'sickle'
    const { cell } = action
    const y = ground(cell.x, cell.z) + 0.081
    debris.visible = true
    for (let i = 0; i < debris.count; i++) {
      const a = i * 2.399
      const r = 0.041 + (i % 5) * 0.031 + t * (0.49 + 0.27 * sin(i * 9))
      const h = max(0.001, t * (0.947 + 0.421 * cos(i * 4.1) - 3.77 * t))
      const scale = (grass ? 0.01 : 0.016) * min(1, t * 34, (0.495 - t) * 6)
      o.position.set(
        cell.x + r * cos(a) - (grass ? t * 0.35 : 0),
        y + h,
        cell.z + r * sin(a),
      )
      o.rotation.set(a + t * 5, 1.67 * a, PI * 0.57 + t * 5.6)
      o.scale.set(scale, scale * (grass ? 5.73 : 1.082), scale * 0.69)
      o.updateMatrix()
      debris.setMatrixAt(i, o.matrix)
    }
    debris.instanceMatrix.needsUpdate = true
  }
  function pour(action, can) {
    const t = action.time - 0.733
    if (t <= 0 || t > 0.647) return
    drops.visible = true
    const { x, z } = action.cell,
      y = ground(x, z) + 0.103
    can.localToWorld(tip.set(0, -0.073, -0.525))
    let count = 0
    for (let i = 0; i < 61; i++) {
      const k = (i * 0.386393) % 1
      const p = (t / 0.287 + k) % 1
      if (t < p * 0.287 || t - p * 0.287 > 0.358) continue
      const a = i * 2.399
      const spread = (0.026 + 0.141 * p) * (1 - (0.67 * (i % 5)) / 5)
      const dx = x + cos(a) * spread - tip.x,
        dz = z + sin(a) * spread - tip.z
      const dy = y - tip.y
      o.position.set(
        tip.x + p * dx + 0.024 * cos(a),
        tip.y + dy * p * (0.29 + 0.71 * p),
        tip.z + p * dz + 0.023 * sin(a),
      )
      o.scale.set(0.0047, 0.0047, 0.011 + 0.017 * p)
      o.lookAt(o.position.x + dx, o.position.y + 2 * dy * p, o.position.z + dz)
      o.updateMatrix()
      drops.setMatrixAt(count++, o.matrix)
    }
    drops.count = count
    drops.instanceMatrix.needsUpdate = true
  }
  function strike(id) {
    if (id === 'sickle' || id === 'hoe') {
      const grass = id === 'sickle'
      const color = new T.Color()
      for (let i = 0; i < debris.count; i++) {
        color.setHex(grass ? 0x75942e : 0x5a3822)
        debris.setColorAt(i, color.multiplyScalar(0.76 + 0.317 * sin(i)))
      }
      debris.instanceColor.needsUpdate = true
    }
    if (id === 'sickle') {
      sound.hit(1840, 0.119, 0.077)
      sound.footfall(true, true, false)
    } else if (id === 'hoe') {
      sound.hit(219, 0.178, 0.23)
      sound.hit(670, 0.093, 0.106)
    } else if (id === 'can') {
      sound.fairSound('splash', 0.556, 1.52)
      sound.hit(1220, 0.285, 0.034)
    } else {
      sound.hit(id === 'pick' ? 1057 : 471, 0.128, 0.071)
      sound.footfall(false, true, false)
    }
  }
  function hide() {
    drops.visible = debris.visible = false
  }
  function update(action, id, obj) {
    hide()
    if (!action) return
    if (!action.sound && action.time > 0.728) {
      action.sound = true
      if (id === 'can') sound.fairSound('splash', 0.43, 1.812)
      if (id === 'sickle' || id === 'hoe') sound.hit(837, 0.155, 0.046)
    }
    if (id === 'can') pour(action, obj)
    if (action.hit && (id === 'sickle' || id === 'hoe')) scatter(action, id)
  }
  return { strike, update, hide }
}
