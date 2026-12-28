import { pilotHands, reachControls } from './pilotHands.js'
import { pilotLens, auxiliary } from './consoleParts.js'
import { diagnostic } from './diagnostic.js'
import { canopy } from './canopy.js'
import { flightDeck } from './flightDeck.js'
import * as T from 'three'
import { disposeLocal } from './releaseSet.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { rig, group, porcelain, PI, V } from './modelParts.js'
import { crt } from './instruments.js'

// Pilot's eye at (0,0,0), nose along -Z. The banks curve back towards the seat.
export function buildPod() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.014, 32)
  scene.background = null
  const moon = new T.HemisphereLight(0x9dbdfa, 0x975e44, 0.48)
  const key = new T.DirectionalLight(0xf6fbff, 1.22)
  key.position.set(-0.71, 0.384, -0.336)
  key.target.position.set(0, -0.506, -0.754)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -0.98,
    right: 0.98,
    bottom: -0.76,
    top: 0.76,
    near: 0.32,
    far: 2.74,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.00021
  key.shadow.normalBias = 0.0017
  scene.add(key.target)
  const spill = new T.PointLight(0x26caff, 0.32, 2.6)
  spill.position.set(-0.305, -0.278, -0.453)
  const consoleLight = new T.PointLight(0x82ccff, 0.07, 1.6)
  consoleLight.position.set(0, -0.289, -0.491)
  const rim = new T.DirectionalLight(0x58adff, 1.1)
  rim.position.set(-1, 0.6, -0.9)
  rim.intensity = 1.14
  scene.add(key, moon, rim, spill, consoleLight)
  const { root, box, cylinder, rod, ball, emit, done, bright, flat } = rig(
    porcelain(),
    '白磁一号・操縦席',
  )
  scene.add(root)
  const ink = 0x0d1925,
    steel = 0x293544,
    silver = 0x63788f,
    rubber = 0x090f18,
    copper = 0x63584d,
    brass = 0xb3a189,
    blue = -0x7edbff,
    gold = -0xc9eeff
  const Z = [PI / 2, 0, 0]
  const panel = (g, c, x, y, z, w, h, d, r = 0.008, paint = 0) => {
    const geo = new RoundedBoxGeometry(w, h, d, 1, r)
    emit(g, geo, c, x, y, z, 1, 1, 1, null, paint)
    geo.dispose()
  }
  function mesh(g, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  function screen(g, t, x, y, z, w, h) {
    return mesh(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: t }),
      x,
      y,
      z,
    )
  }
  const ring = (g, c, x, y, z, r, d = 0.004) =>
    emit(g, new T.TorusGeometry(r, d, 8, 48), c, x, y, z)
  function bolts(g, x, y, z, w, h, r = 0.006) {
    for (let sx of [-1, 1])
      for (let sy of [-1, 1]) {
        cylinder(
          g,
          rubber,
          x + (sx * w) / 2,
          y + (sy * h) / 2,
          z,
          r * 1.2,
          0.004,
          r * 1.2,
          Z,
          12,
        )
        cylinder(
          g,
          silver,
          x + (sx * w) / 2,
          y + (sy * h) / 2,
          z + 0.003,
          r,
          0.004,
          r,
          Z,
          6,
        )
        box(
          g,
          ink,
          x + (sx * w) / 2,
          y + (sy * h) / 2,
          z + 0.0055,
          r * 1.38,
          r * 0.21,
          0.001,
          [0, 0, sx * sy * 0.45],
        )
      }
  }
  box(root, rubber, 0, -1.08, -0.44, 2, 0.21, 3)
  box(root, ink, 0, -0.829, -1.146, 2.4, 1.015, 0.226)
  box(root, ink, 0, -0.78, 1.02, 2.26, 1.51, 0.23)
  for (const k of [-1, 1]) {
    box(root, ink, k * 1.113, -0.696, -0.039, 0.323, 1.117, 1.866)
    panel(root, ink, k * 0.787, -0.504, -0.613, 0.309, 0.594, 0.42, 0.051)
    panel(root, steel, k * 0.86, -0.599, 0.739, 0.228, 1.169, 0.562, 0.074)
  }
  const face = group(root, 0, -0.229, -0.943)
  face.scale.set(0.35, 0.35, 0.35)
  face.rotation.x = -0.231
  panel(face, steel, 0, 0, 0, 1.19, 0.626, 0.134, 0.061)
  panel(face, ink, 0, 0, 0.051, 1.132, 0.594, 0.105, 0.05)
  panel(face, rubber, 0, 0, 0.089, 1.062, 0.548, 0.072, 0.04)
  bolts(face, 0, 0, 0.106, 1.079, 0.527, 0.01)
  const monitor = crt(),
    scan = diagnostic(face)
  const lcd = screen(face, monitor.map, 0, 0, 0.127, 1, 0.5)
  for (const k of [-1, 1]) {
    panel(face, silver, k * 0.597, 0, 0.025, 0.066, 0.621, 0.147, 0.016)
    for (let j = 0; j < 10; j++)
      box(
        face,
        j === 9 ? gold : j < 8 ? blue : steel,
        k * 0.588,
        0.21 - j * 0.047,
        0.099,
        0.024,
        0.018,
        0.003,
      )
  }
  // Direct standby circuit stays independent of the switched instrument bus.
  const standby = mesh(
    root,
    new T.BoxGeometry(0.087, 0.003, 0.006),
    new T.MeshBasicMaterial({ color: 0x3368aa }),
    0,
    -0.125,
    -0.787,
  )
  const blackout = mesh(
    root,
    new T.SphereGeometry(4, 24, 16),
    new T.MeshBasicMaterial({ color: 0x020409, side: T.BackSide }),
    0,
    0,
    0,
  )
  blackout.visible = false
  // Active instruments stay on their moving carriers when static details merge.
  const deck = flightDeck({
    root,
    emit,
    box,
    cylinder,
    panel,
    ring,
    screen,
  })
  const { cameraBase, toggles, center, moving, powerKey, scanner } = deck
  const capFrame = canopy({
    root,
    box,
    rod,
    cylinder,
    panel,
    bolts,
    screen,
    steel,
    ink,
    silver,
    rubber,
    copper,
    brass,
    blue,
    gold,
    Z,
    emit,
  })
  const cameraGlow = capFrame.flare(
    cameraBase,
    0,
    0,
    0.132,
    0.47,
    0.38,
    0x46bdff,
    0.29,
  )
  const scannerGlow = capFrame.flare(
    moving,
    0,
    0,
    0.078,
    0.357,
    0.39,
    0x55caff,
    0.21,
  )
  const aux = auxiliary({
    root,
    box,
    ball,
    rod,
    panel,
    cylinder,
    screen,
    bolts,
    emit,
    ink,
    rubber,
    brass,
    silver,
    steel,
    gold,
    Z,
  })
  const gem = group(cameraBase, 0, 0, 0.091)
  const lens = pilotLens()
  const cap = mesh(
    gem,
    new T.SphereGeometry(0.076, 64, 32),
    lens.material,
    0,
    0,
    0,
  )
  cap.scale.z = 0.54
  const beam = mesh(
    root,
    new T.TorusGeometry(1, 0.006, 6, 96),
    new T.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
    0,
    0,
    0,
  )
  beam.renderOrder = 8
  const marks = [
    null,
    group(moving, 0, 0, 0.0605),
    center,
    group(gem, 0, 0, 0.042),
  ]
  const columns = []
  for (let s of [-1, 1]) {
    // Two control columns, throttle, flexible conduits and guarded triggers.
    const stick = group(root, s * 0.171, -0.794, -0.365)
    columns.push(stick)
    panel(stick, steel, 0, 0.385, 0.031, 0.078, 0.061, 0.083, 0.025)
    panel(stick, ink, 0.003 * s, 0.414, 0.033, 0.077, 0.035, 0.084, 0.017)
    panel(stick, brass, 0.008 * s, 0.429, 0.038, 0.053, 0.014, 0.067, 0.007)
    panel(stick, rubber, 0.008 * s, 0.434, 0.038, 0.049, 0.014, 0.061, 0.007)
    for (let q = 0; q < 4; q++)
      box(
        stick,
        q === 0 ? blue : q === 1 ? gold : steel,
        0.008 * s,
        0.443,
        0.02 + 0.012 * q,
        0.031,
        0.004,
        0.005,
      )
    panel(stick, rubber, s * 0.017, 0.409, 0.072, 0.041, 0.043, 0.029, 0.009)
    cylinder(stick, steel, s * 0.017, 0.407, 0.089, 0.014, 0.009, 0.014, Z, 16)
    for (let q = 0; q < 7; q++)
      box(stick, ink, s * 0.017, 0.397 + 0.0035 * q, 0.094, 0.017, 0.002, 0.003)
    rod(
      stick,
      brass,
      [s * 0.028, 0.365, 0.013],
      [s * 0.04, 0.385, 0.035],
      0.006,
    )
    rod(stick, brass, [s * 0.04, 0.385, 0.035], [s * 0.04, 0.403, 0.061], 0.006)
    pilotHands({ root: stick, side: s, ball, rod, emit })
    const sleeve = stick.getObjectByName('hakuji-grip-' + s)
    panel(
      sleeve,
      0x181e36,
      s * 0.047,
      0.165,
      0.41,
      0.117,
      0.121,
      0.118,
      0.054,
      'skin',
    )
    const upperArm = new T.CatmullRomCurve3([
      new V(s * 0.047, 0.153, 0.399),
      new V(s * 0.049, 0.182, 0.491),
      new V(s * 0.032, 0.245, 0.587),
      new V(-s * 0.022, 0.34, 0.743),
      new V(-s * 0.068, 0.41, 0.823),
    ])
    emit(
      sleeve,
      new T.TubeGeometry(upperArm, 10, 0.069, 16),
      0x181e36,
      0,
      0,
      0,
      1,
      1,
      1,
      null,
      'skin',
    )
    cylinder(stick, rubber, 0, 0.167, 0, 0.052, 0.039, 0.064, null, 18)
    cylinder(stick, steel, 0, 0.182, 0, 0.046, 0.009, 0.05, null, 18)
    cylinder(stick, ink, 0, 0, 0, 0.084, 0.163, 0.091, undefined, 32)
    for (let j = 0; j < 7; j++)
      cylinder(
        stick,
        j % 2 ? steel : rubber,
        0,
        0.069 + j * 0.011,
        0,
        0.076 - 0.006 * j,
        0.012,
        0.079 - 0.006 * j,
        undefined,
        20,
      )
    rod(stick, silver, [0, 0.14, 0], [0, 0.212, 0.039], 0.023)
    panel(stick, ink, 0, 0.286, 0.032, 0.05, 0.183, 0.05, 0.025)
    for (let j = 0; j < 8; j++)
      box(stick, rubber, 0, 0.229 + j * 0.014, 0.057, 0.04, 0.006, 0.007)
    cylinder(stick, rubber, 0, 0.381, 0.031, 0.032, 0.045, 0.033, null, 36)
    cylinder(stick, brass, 0, 0.398, 0.031, 0.033, 0.011, 0.033, null, 36)
    cylinder(stick, silver, 0, 0.405, 0.031, 0.032, 0.006, 0.032, null, 36)
    cylinder(stick, ink, 0, 0.41, 0.031, 0.03, 0.006, 0.032, null, 36)
    cylinder(stick, brass, -s * 0.01, 0.389, 0.062, 0.014, 0.014, 0.015, Z, 21)
    cylinder(
      stick,
      0x932614,
      -s * 0.01,
      0.389,
      0.069,
      0.009,
      0.006,
      0.009,
      Z,
      21,
    )
    for (let j = 0; j < 3; j++) {
      const pts = [
        [s * (0.08 + j * 0.034), -0.565, -0.35],
        [s * (0.35 + j * 0.044), -0.76, -0.32],
        [s * (0.802 + j * 0.038), -0.501, -0.32],
        [s * (0.81 + j * 0.026), -0.29, -0.65],
        [s * 0.776, -0.306, -0.94],
      ]
      const curve = new T.CatmullRomCurve3(pts.map((p) => new V(...p)))
      emit(
        root,
        new T.TubeGeometry(curve, 24, 0.018, 8, false),
        [rubber, copper, ink][j],
        0,
        0,
        0,
      )
      for (let i = 1; i < 8; i++)
        rod(
          root,
          silver,
          curve.getPoint(i / 9).toArray(),
          curve.getPoint(i / 9 + 0.008).toArray(),
          0.022,
        )
    }
  }
  const reach = reachControls({ root, emit, marks, toggles })
  done()
  const metals = new Set(),
    printed = []
  root.traverse((o) => {
    if (o.material?.userData.hallLight) metals.add(o.material)
    if (
      o.isMesh &&
      o.material?.isMeshBasicMaterial &&
      o.material.map &&
      o !== lcd &&
      o !== powerKey &&
      o !== scanner &&
      o !== capFrame.status
    )
      printed.push(o.material)
  })
  // The brushed faces reflect the overhead strip lights at grazing angles.
  // A broad dim highlight keeps the glass legible during a lateral glance.
  for (const m of metals) {
    m.specular.setHex(0x405875)
    m.shininess = 54
  }
  function drive(stage, age, f, time, busy, mask = 15, selected = -1) {
    failure = false
    for (const col of columns) col.rotation.set(0, 0, 0)
    // Switch contact, illuminated bezels, voltage ramp and LCD in that
    // order. A cool reflection identifies the unpowered switch in the dark.
    blackout.visible = false
    const ramp = (start, end) =>
      stage < 2 ? 0 : stage > 2 ? 1 : T.MathUtils.smoothstep(age, start, end)
    const bulbs = ramp(0.03, 0.24),
      dials = ramp(0.15, 0.52),
      screens = ramp(0.28, 0.65)
    standby.visible = stage < 2
    bright.color.setScalar(0.0009 + 0.92 * bulbs)
    for (const mat of printed) mat.color.setScalar(0.018 + 0.92 * dials)
    lcd.material.color.setScalar(screens)
    powerKey.material.color.setScalar(
      (stage === 1 ? 0.58 : 0.084) + 0.886 * bulbs,
    )
    lens.live.value = bulbs
    capFrame.update(stage, time, bulbs)
    aux(stage, screens)
    key.color.setHex(0xf6fbff)
    rim.color.setHex(0x60bcff)
    consoleLight.color.setHex(0x82ccff)
    spill.color.setHex(0x65beff)
    for (const material of metals)
      material.userData.hallLight.value = 0.075 + 0.34 * bulbs
    // Travel is derived from the interaction clock. A contact can be
    // interrupted by pause, replayed or sampled at any frame.
    const ease = (a, b) => T.MathUtils.smoothstep(f, a, b)
    const contact = busy && stage === 1
    const hold = contact ? ease(0.22, 0.25) - ease(0.75, 0.78) : 0
    moving.position.z = -0.009 * hold
    scanner.visible = contact && f >= 0.22 && f <= 0.78
    scanner.position.y = -0.096 + 0.192 * ease(0.22, 0.78)
    const active = stage === 2 && busy ? selected : -1
    const connected = stage < 2 ? 0 : stage === 2 ? mask : 15
    deck.update(dials, connected, active, ease(0.36, 0.62), time)
    const press = busy && stage === 3 ? ease(0.36, 0.51) - ease(0.6, 0.68) : 0
    gem.position.z = 0.091 - 0.015 * press
    reach(stage, f, busy, active)
    lens.lamp.value =
      stage < 3
        ? 0.021
        : stage === 3
          ? 0.56 + 0.14 * Math.sin(5 * time) + press * 0.31
          : 0.37
    const m = stage === 1 || stage === 3 ? marks[stage] : null
    beam.visible = !!m && !busy
    if (beam.visible) {
      m.getWorldPosition(beam.position)
      beam.quaternion.copy(camera.quaternion)
      beam.scale.setScalar(
        (stage === 1 ? 0.135 : 0.111) + 0.005 * Math.sin(time * 5),
      )
      beam.material.opacity = 0.43 + 0.25 * Math.sin(time * 5)
      beam.material.color.setHex(stage === 1 ? 0x91fdff : 0x70d9ff)
    }
    spill.intensity = 0.0032 + 0.039 * bulbs + 0.007 * hold
    consoleLight.intensity =
      stage >= 3 ? 0.036 + 0.009 * Math.sin(time * 6) : 0.006 * bulbs
    cameraGlow.opacity =
      stage < 3 ? 0.035 * bulbs : stage === 3 ? 0.16 + 0.11 * press : 0.22
    scannerGlow.opacity = 0.075 * bulbs + 0.064 * hold
    key.intensity = 0.28 + 1.15 * bulbs
    moon.intensity = 0.205 + 0.55 * dials
    rim.intensity = 0.164 + 1.21 * screens
    scan(stage, age, time, screens, connected)
    monitor.draw(stage, age, f, connected)
  }
  // C074. No input during the loss-of-control shot. The pilot yanks
  // twice against the dead hydraulics, then falls with the pitching hull.
  let failure = false
  function emergency(t, u) {
    const { sin, cos } = Math
    const step = (a, b) => T.MathUtils.smoothstep(u, a, b)
    const tug = (a, b, c, d) => step(a, b) - step(c, d)
    const pull = tug(0.03, 0.23, 0.31, 0.47) + tug(0.45, 0.64, 0.72, 0.89)
    const drop = step(0.64, 0.995)
    const tremor = 0.22 + 0.54 * pull + 0.81 * drop
    const pulse = 0.5 + 0.5 * cos(t * 11)
    const level = 1 - 0.88 * step(0.83, 1)
    if (!failure) {
      reach(5, 1, false, -1)
      blackout.visible = true
      standby.visible = false
      lcd.material.color.setScalar(1)
      lens.live.value = 0.55
      bright.color.setScalar(0.33)
      powerKey.material.color.setScalar(0.18)
      for (const m of printed) m.color.setScalar(0.63)
      moon.intensity = 0.49
      rim.intensity = 0.68
      beam.visible = false
      scanner.visible = false
      moving.position.z = 0
      gem.position.z = 0.091
      failure = true
    }
    for (let i = 0; i < 2; i++) {
      const k = i * 2 - 1
      columns[i].rotation.set(
        (0.224 + 0.037 * k) * pull + 0.021 * sin(t * 37 + k) * tremor,
        0,
        k * (0.051 * pull + 0.039 * sin(19 * t + k) * tremor),
      )
    }
    capFrame.update(6, t)
    aux(6)
    scan(6, t, t)
    lens.lamp.value = 0.035 * pulse
    cameraGlow.opacity = scannerGlow.opacity = 0.025
    deck.update(level * (1 - step(0.1, 0.73)), 15, -1, 1, t, true)
    for (const m of metals) m.userData.hallLight.value = 0.29 * level
    key.color.setHex(0xff6044)
    key.intensity = (1.52 + 0.44 * pulse) * level
    consoleLight.color.setHex(0xff1f0c)
    consoleLight.intensity = (0.14 + 0.155 * pulse) * level
    spill.color.setHex(0xff2306)
    spill.intensity = (0.22 + 0.29 * pulse) * level
    rim.color.setHex(0xff4a29)
    monitor.draw(6, t, u)
    camera.position.set(
      0.027 * sin(19 * t) * tremor,
      -0.238 + 0.017 * sin(38 * t) * tremor - 0.073 * drop,
      0.371 + 0.069 * pull - 0.086 * drop,
    )
    camera.fov = camera.aspect < 0.95 ? 79 : 43
    camera.lookAt(
      0.038 * sin(13 * t) * tremor,
      -0.447 - 0.036 * pull + 0.122 * drop,
      -0.93,
    )
    camera.rotateZ(0.047 * sin(t * 12) * tremor + 0.255 * drop)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function dispose() {
    const mats = new Set(),
      geos = new Set(),
      // The body atlas is shared with the exterior view and outlives it.
      textures = new Set([flat.map])
    scene.traverse((m) => {
      if (m.isMesh || m.isSprite) {
        if (m.isMesh) geos.add(m.geometry)
        mats.add(m.material)
        if (m.material.map) textures.add(m.material.map)
      }
    })
    mats.add(flat)
    for (const x of [...geos, ...mats, ...textures]) disposeLocal(x)
    key.shadow.dispose()
    monitor.dispose()
  }
  return {
    scene,
    camera,
    map: flat.map,
    drive,
    emergency,
    marks,
    dispose,
    toggles,
    monitor,
  }
}
