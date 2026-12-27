import { pilotHands, reachControls } from './pilotHands.js'
import { pilotLens, glassPower, auxiliary } from './consoleParts.js'
import { finish } from './finishes.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { rig, group, porcelain, PI, tau, V } from './modelParts.js'
import { canvas, plaque, gauge, crt } from './instruments.js'

// Pilot's eye at (0,0,0), nose along -Z. The banks curve back towards the seat.
export function buildPod() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.014, 32)
  scene.background = new T.Color(0x041020)
  const moon = new T.HemisphereLight(0xc8daff, 0x795648, 0.7)
  const key = new T.DirectionalLight(0xffdfb4, 2.35)
  key.position.set(-0.33, 0.94, 0.5)
  const spill = new T.PointLight(0x58dfff, 0.32, 2.6)
  spill.position.set(0.06, 0.09, -0.58)
  const amber = new T.PointLight(0xff8a30, 0.07, 1.6)
  amber.position.set(0, -0.118, -0.39)
  const rim = new T.DirectionalLight(0x9cc9ff, 1.1)
  rim.position.set(-1, 0.6, -0.9)
  rim.intensity = 0.76
  scene.add(key, moon, rim, spill, amber)
  const { root, box, cylinder, rod, ball, emit, done } = rig(
    porcelain(),
    '白磁一号・操縦席',
  )
  scene.add(root)
  const ink = 0x141a28,
    steel = 0x323949,
    silver = 0x697282,
    rubber = 0x090f18,
    copper = 0xbc7539,
    brass = 0xe0ae59,
    blue = -0x45e7f5,
    gold = -0xffbc56
  const Z = [PI / 2, 0, 0],
    X = [0, 0, PI / 2]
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
  const arch = (radius, z, color, width, sides) => {
    const nodes = []
    for (let i = 0; i <= sides; i++) {
      const a = (i * tau) / sides + PI / sides
      nodes.push([Math.sin(a) * radius, Math.cos(a) * radius * 0.79, z])
    }
    for (let i = 0; i < sides; i++)
      rod(root, color, nodes[i], nodes[i + 1], width, width, 8)
  }
  for (let j = 0; j < 7; j++) {
    const z = 0.68 - 0.356 * j
    arch(1.17, z, ink, 0.244, 12)
    arch(1.013, z, steel, 0.066, 12)
    arch(1.009, z - 0.068, copper, 0.018, 12)
    arch(0.991, z - 0.106, rubber, 0.035, 12)
    for (let s of [-1, 1]) {
      const brace = group(root, s * 0.691, 0.489, z)
      brace.rotation.z = -s * 0.68
      box(brace, ink, 0, 0, 0, 0.28, 0.09, 0.26)
      box(brace, brass, 0, -0.046, 0, 0.213, 0.004, 0.19)
      box(brace, j % 2 ? gold : blue, 0, -0.051, 0, 0.178, 0.008, 0.059)
      for (let i = 0; i < 5; i++)
        box(brace, steel, (i - 2) * 0.041, -0.061, 0, 0.009, 0.022, 0.167)
      for (let y of [-0.14, 0.21])
        rod(root, copper, [s * 0.912, y, z], [s * 0.912, y, z - 0.351], 0.026)
    }
  }
  box(root, rubber, 0, -1.08, -0.44, 2, 0.21, 3)
  box(root, ink, 0, 0, -1.46, 2.5, 2, 0.12)
  const face = group(root, 0, 0.047, -1.074)
  panel(face, steel, 0, 0, 0, 1.19, 0.626, 0.134, 0.061)
  panel(face, ink, 0, 0, 0.051, 1.132, 0.594, 0.105, 0.05)
  panel(face, rubber, 0, 0, 0.089, 1.062, 0.548, 0.072, 0.04)
  bolts(face, 0, 0, 0.106, 1.079, 0.527, 0.01)
  const monitor = crt()
  screen(face, monitor.map, 0, 0, 0.127, 1, 0.5)
  for (let s of [-1, 1]) {
    box(face, silver, 0, 0.285 * s, 0.113, 0.89, 0.014, 0.009)
    box(face, blue, 0, 0.285 * s, 0.119, 0.51, 0.005, 0.006)
    for (let j = 0; j < 7; j++)
      box(
        face,
        j < 5 ? gold : copper,
        s * (0.542 - 0.031 * j),
        -0.302,
        0.086,
        0.019,
        0.011,
        0.012,
      )
    const pod = group(root, s * 0.665, 0.001, -0.849)
    pod.rotation.y = -s * 0.61
    panel(pod, steel, 0, 0, 0, 0.225, 0.64, 0.134, 0.024)
    panel(pod, ink, 0, 0, 0.068, 0.2, 0.59, 0.035, 0.016)
    panel(pod, 0xffffff, 0, 0.216, 0.091, 0.169, 0.126, 0.035, 0.012, 2)
    for (let j = 0; j < 8; j++) {
      box(pod, rubber, 0, -0.049 - j * 0.029, 0.09, 0.173, 0.018, 0.013)
      box(
        pod,
        j % 3 === 0 ? gold : steel,
        0,
        -0.049 - j * 0.029,
        0.099,
        0.15,
        0.003,
        0.005,
      )
    }
    bolts(pod, 0, 0, 0.086, 0.168, 0.55)
  }
  // Active instruments stay on their moving carriers when static details merge.
  const power = group(root),
    lever = group(root),
    fire = group(root)
  const moving = group(root),
    meters = []
  const dial = gauge()
  const glassMat = new T.MeshPhongMaterial({
    color: 0x7acaff,
    opacity: 0.116,
    transparent: true,
    shininess: 105,
    specular: 0xffffff,
    depthWrite: false,
  })
  auxiliary({
    root,
    box,
    ball,
    rod,
    panel,
    cylinder,
    screen,
    ring,
    bolts,
    mesh,
    emit,
    ink,
    rubber,
    brass,
    silver,
    steel,
    gold,
    blue,
    Z,
    X,
  })
  for (const s of [-1, 0, 1]) {
    const deck = group(root, s * 0.43, -0.354, s ? -0.61 : -0.728)
    deck.rotation.order = 'YXZ'
    deck.rotation.y = -s * 0.52
    deck.rotation.x = -0.82
    panel(deck, rubber, 0, 0, -0.084, 0.461, 0.516, 0.146, 0.027)
    panel(deck, steel, 0, 0, -0.021, 0.443, 0.501, 0.046, 0.015)
    panel(deck, ink, 0, 0, 0.001, 0.427, 0.486, 0.021, 0.013)
    panel(deck, steel, 0, -0.016, 0.015, 0.396, 0.322, 0.019, 0.019)
    panel(deck, ink, 0, -0.016, 0.025, 0.371, 0.302, 0.017, 0.013)
    bolts(deck, 0, 0, 0.013, 0.388, 0.445)
    bolts(deck, 0, -0.016, 0.037, 0.344, 0.265, 0.01)
    panel(deck, 0xfaf6ea, 0.098, 0.192, 0.016, 0.125, 0.066, 0.011, 0.005, 2)
    screen(
      deck,
      plaque(['01    主  電  源', '03    炉  点  火', '02    動力接続'][s + 1]),
      -0.066,
      0.19,
      0.017,
      0.198,
      0.046,
    )
    for (let j = 0; j < 9; j++) {
      const x = -0.15 + 0.0375 * j
      box(deck, rubber, x, -0.208, 0.014, 0.032, 0.032, 0.021)
      box(
        deck,
        j % 3 === 1 ? copper : steel,
        x,
        -0.209,
        0.027,
        0.023,
        0.026,
        0.012,
      )
      box(deck, j === 4 ? gold : steel, x, -0.202, 0.035, 0.013, 0.003, 0.003)
    }
    if (s <= 0) {
      const x = s === -1 ? -0.093 : 0,
        y = s === -1 ? 0.026 : -0.012,
        r = s === -1 ? 0.068 : 0.126
      cylinder(deck, rubber, x, y, 0.038, r, 0.035, r, Z, 56)
      ring(deck, silver, x, y, 0.057, r - 0.006, 0.007)
      if (s === -1) {
        mesh(
          deck,
          new T.CircleGeometry(0.055, 48),
          new T.MeshBasicMaterial({ map: dial }),
          x,
          y,
          0.058,
        )
        const needle = group(deck, x, y - 0.014, 0.06)
        meters.push(needle)
        box(needle, 0x98240d, 0, 0.026, 0, 0.003, 0.064, 0.001)
        cylinder(needle, ink, 0, 0, 0.002, 0.006, 0.004, 0.006, Z)
        mesh(
          deck,
          new T.SphereGeometry(0.055, 24, 14),
          glassMat,
          x,
          y,
          0.059,
        ).scale.z = 0.189
        for (let j = 0; j < 3; j++) {
          const x = -0.148 + j * 0.055
          panel(deck, rubber, x, -0.096, 0.043, 0.043, 0.061, 0.034, 0.004)
          panel(deck, silver, x, -0.096, 0.061, 0.03, 0.046, 0.009, 0.004)
          rod(deck, brass, [x, -0.097, 0.062], [x, -0.11, 0.085], 0.005)
          ball(deck, steel, x, -0.11, 0.085, 0.008)
        }
        deck.add(power)
        power.position.set(0.084, 0.004, 0.043)
        panel(deck, rubber, 0.084, 0.004, 0.042, 0.158, 0.188, 0.035, 0.014)
        panel(deck, silver, 0.084, 0.004, 0.059, 0.145, 0.173, 0.02, 0.013)
        panel(deck, ink, 0.084, 0.004, 0.068, 0.134, 0.162, 0.023, 0.012)
        power.add(moving)
        const print = canvas(256, 256, glassPower)
        bolts(deck, 0.084, 0.004, 0.081, 0.129, 0.149, 0.0075)
        panel(moving, 0x056f8b, 0, 0, 0.041, 0.118, 0.143, 0.039, 0.009)
        screen(moving, print, 0, 0, 0.061, 0.109, 0.134)
        screen(
          deck,
          plaque('MAIN BUS', '#a3dcff'),
          0.084,
          -0.112,
          0.031,
          0.132,
          0.029,
        )
      } else {
        deck.add(fire)
        fire.position.set(0, y, 0)
        // Machined steel flange, captive screws and recessed amber segments.
        cylinder(fire, steel, 0, 0, 0.046, 0.132, 0.032, 0.129, Z, 64)
        cylinder(fire, silver, 0, 0, 0.062, 0.125, 0.007, 0.126, Z, 64)
        cylinder(fire, ink, 0, 0, 0.067, 0.11, 0.008, 0.114, Z, 64)
        ring(fire, rubber, 0, 0, 0.068, 0.085, 0.011)
        ring(fire, silver, 0, 0, 0.075, 0.081, 0.003)
        ring(fire, brass, 0, 0, 0.067, 0.108, 0.0016)
        for (let j = 0; j < 8; j++) {
          const a = (tau * j) / 8,
            x = Math.sin(a) * 0.118,
            y = Math.cos(a) * 0.118
          cylinder(fire, rubber, x, y, 0.066, 0.008, 0.003, 0.008, Z, 20)
          cylinder(fire, silver, x, y, 0.068, 0.0068, 0.004, 0.0068, Z, 20)
          box(fire, ink, x, y, 0.0705, 0.012, 0.0014, 0.001, [0, 0, a + 0.5])
          emit(
            fire,
            new T.RingGeometry(0.094, 0.103, 14, 1, a + 0.14, 0.492),
            gold,
            0,
            0,
            0.072,
          )
          emit(
            fire,
            new T.RingGeometry(0.096, 0.1, 14, 1, a + 0.173, 0.427),
            -0xffedaa,
            0,
            0,
            0.0725,
          )
        }
        for (const k of [-1, 1]) {
          const x = 0.154 * k
          for (let j = -1; j <= 1; j++) {
            const y = j * 0.067 - 0.013
            cylinder(deck, rubber, x, y, 0.042, 0.023, 0.015, 0.023, Z, 26)
            cylinder(deck, steel, x, y, 0.052, 0.016, 0.034, 0.019, Z, 24)
            cylinder(deck, brass, x, y, 0.071, 0.013, 0.008, 0.014, Z, 24)
            box(
              deck,
              ink,
              x,
              y + 0.005,
              0.075,
              0.0018,
              0.012,
              0.002,
              [0, 0, -0.38],
            )
          }
        }
      }
    } else {
      panel(deck, rubber, 0, 0, 0.031, 0.135, 0.276, 0.022)
      for (let j = 0; j < 21; j++)
        box(deck, steel, 0, -0.124 + j * 0.012, 0.044, 0.074, 0.006, 0.007)
      for (const k of [-1, 1]) {
        cylinder(deck, silver, k * 0.06, 0, 0.063, 0.035, 0.038, 0.036, X)
        cylinder(deck, brass, k * 0.082, 0, 0.063, 0.024, 0.012, 0.024, X)
        box(deck, steel, k * 0.094, 0, 0.048, 0.009, 0.249, 0.015)
        for (let j = 0; j < 8; j++)
          box(
            deck,
            j > 4 ? gold : 0x272133,
            k * 0.131,
            -0.104 + j * 0.029,
            0.034,
            0.019,
            0.012,
            0.008,
          )
      }
      deck.add(lever)
      lever.position.set(0, 0, 0.07)
      cylinder(lever, ink, 0, 0, 0, 0.028, 0.103, 0.029, X, 24)
      cylinder(lever, silver, 0, 0, 0.072, 0.016, 0.15, 0.019, Z, 20)
      cylinder(lever, ink, 0, 0, 0.121, 0.024, 0.027, 0.021, Z, 20)
      cylinder(lever, copper, 0, 0, 0.139, 0.024, 0.007, 0.024, Z, 20)
      const stripe = canvas(512, 128, (a, w, h) => {
        a.fillStyle = '#141318'
        a.fillRect(0, 0, w, h)
        a.fillStyle = '#ffb825'
        for (let i = -2; i < 12; i++) {
          a.beginPath()
          a.moveTo(0, i * 32)
          a.lineTo(w, i * 32 - 64)
          a.lineTo(w, i * 32 - 48)
          a.lineTo(0, i * 32 + 16)
          a.fill()
        }
      })
      const grip = mesh(
        lever,
        new T.CylinderGeometry(0.032, 0.032, 0.195, 40),
        new T.MeshPhongMaterial({
          map: stripe,
          shininess: 36,
          specular: 0x999589,
        }),
        0,
        0,
        0.169,
      )
      grip.rotation.z = PI / 2
      finish(grip.material, false, 4.1)
      for (let k of [-1, 1]) {
        cylinder(lever, rubber, k * 0.105, 0, 0.169, 0.035, 0.015, 0.035, X, 28)
        cylinder(lever, silver, k * 0.114, 0, 0.169, 0.032, 0.005, 0.032, X, 28)
        cylinder(lever, brass, k * 0.119, 0, 0.169, 0.019, 0.007, 0.019, X, 20)
      }
    }
  }
  const gem = group(fire, 0, 0, 0.08)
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
  const trail = mesh(
    fire,
    new T.RingGeometry(0.089, 0.092, 64),
    new T.MeshBasicMaterial({ color: 0xffed90 }),
    0,
    0,
    0.083,
  )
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
  const point = group(lever, 0, 0, 0.169)
  const marks = [
    null,
    group(moving, 0, 0, 0.062),
    point,
    group(gem, 0, 0, 0.039),
  ]
  for (let s of [-1, 1]) {
    // Two control columns, throttle, flexible conduits and guarded triggers.
    const stick = group(root, s * 0.2, -0.637, -0.365)
    panel(root, ink, s * 0.203, -0.586, -0.349, 0.358, 0.106, 0.274, 0.033)
    panel(root, steel, s * 0.203, -0.531, -0.349, 0.301, 0.017, 0.239, 0.006)
    pilotHands({ root: stick, side: s, ball, rod, emit })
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
        [s * (0.81 + j * 0.026), -0.12, -0.65],
        [s * 0.776, -0.1, -0.94],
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
  const reach = reachControls({
    root,
    rod,
    emit,
    marks,
    lever,
    ball,
    cylinder,
    box,
  })
  done()
  function drive(stage, age, f, time, busy) {
    moving.position.z = stage > 1 || (stage === 1 && busy) ? -0.012 : 0
    meters[0].rotation.z =
      stage > 1 || (stage === 1 && busy)
        ? -0.755 + 0.027 * Math.cos(time * 13)
        : 1.05
    lever.rotation.x = -0.79 + 1.59 * (stage < 2 ? 0 : stage === 2 ? f : 1)
    gem.position.z = 0.08 - (stage > 3 || (stage === 3 && f > 0) ? 0.019 : 0)
    lens.lamp.value = stage < 3 ? 0.025 : stage === 3 ? 0.63 + 0.43 * f : 0.83
    reach(stage, age, f, time, busy)
    trail.geometry.setDrawRange(
      0,
      6 * Math.floor(64 * (stage < 3 ? 0 : stage === 3 ? f : 1)),
    )
    const m = marks[stage]
    if (m) m.getWorldPosition(beam.position)
    beam.visible = !!m && !busy
    if (m) {
      beam.quaternion.copy(camera.quaternion)
      beam.scale.setScalar(
        (stage === 2 ? 0.138 : 0.102) + 0.005 * Math.sin(time * 5),
      )
      beam.material.opacity = 0.43 + 0.25 * Math.sin(time * 5)
      beam.material.color.setHex(stage === 1 ? 0x91fdff : 0xffd475)
    }
    const light = stage > 1 || (stage === 1 && busy)
    spill.intensity = light ? 0.19 : 0.042
    amber.intensity = stage >= 3 ? 0.082 + 0.029 * Math.sin(time * 6) : 0.016
    key.intensity = stage === 0 ? 1.03 : 1.17
    monitor.draw(stage, age, f)
  }
  function dispose() {
    const mats = new Set(),
      geos = new Set(),
      textures = new Set()
    scene.traverse((m) => {
      if (m.isMesh) {
        geos.add(m.geometry)
        mats.add(m.material)
        if (m.material.map) textures.add(m.material.map)
      }
    })
    for (const x of [...geos, ...mats, ...textures]) x.dispose()
    monitor.dispose()
  }
  return { scene, camera, drive, marks, dispose, lever, gem, monitor }
}
