import * as T from 'three'
import { bake, box, group, cyl, texture, shadow } from '../engine.js'
import { spot, floor, tv } from '../haruHome/plot.js'
import { makeProp } from './arms.js'
import { above, evidence, shuttle, arrived } from './places.js'
import { gear, dist, clamp, nightStory } from './records.js'
const { sin, cos, PI, min } = Math

function bulletin() {
  return texture(640, 400, (a, w, h) => {
    const grad = a.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#173846')
    grad.addColorStop(1, '#08151c')
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
    a.fillStyle = '#c12e24'
    a.fillRect(0, 0, w, 75)
    a.fillStyle = '#fffadc'
    a.font = 'bold 43px sans-serif'
    a.fillText('緊急放送　　佐賀県', 38, 56)
    a.fillStyle = '#f5c668'
    a.font = 'bold 31px sans-serif'
    a.fillText('伊万里市　大川内山地区', 42, 137)
    a.fillStyle = '#fff'
    a.font = 'bold 53px sans-serif'
    a.fillText('外へ出ないでください', 34, 222, 565)
    a.font = '31px sans-serif'
    a.fillText('施錠し、呼びかけに応じないこと', 36, 289, 558)
    a.fillStyle = '#235274'
    a.fillRect(0, 331, w, 69)
    a.font = 'bold 28px sans-serif'
    a.fillStyle = '#ecffff'
    a.fillText('救援車　午前５時３０分　関所跡', 36, 376)
    a.fillStyle = '#08182155'
    for (let y = 0; y < h; y += 4) a.fillRect(0, y, w, 2)
  })
}
function aidBox() {
  const g = new T.Group(),
    tin = 0x35433a
  box(g, tin, 0, 0.125, 0, 0.496, 0.239, 0.323)
  box(g, 0x687566, 0, 0.209, 0, 0.507, 0.021, 0.337)
  box(g, 0xb3a888, 0, 0.244, 0, 0.31, 0.013, 0.218)
  for (const side of [-1, 1]) {
    box(g, 0x272a26, side * 0.195, 0.13, 0, 0.038, 0.25, 0.346)
    box(g, 0xc69450, side * 0.195, 0.151, 0.177, 0.043, 0.056, 0.017)
    box(g, 0xe6dfc6, 0, 0.128, side * 0.164, 0.132, 0.101, 0.009)
    box(g, 0x902d26, 0, 0.128, side * 0.17, 0.085, 0.024, 0.009)
    box(g, 0x902d26, 0, 0.128, side * 0.17, 0.022, 0.083, 0.009)
  }
  box(g, 0x952823, 0, 0.252, 0, 0.143, 0.01, 0.04)
  box(g, 0x952823, 0, 0.252, 0, 0.041, 0.01, 0.144)
  bake(g)
  return g
}
// A painted rear panel shares a single draw call across its seals, number
// plate, window reflections, heating wires, livery and caution chevrons.
function rearPanel() {
  return texture(512, 512, (a, w, h) => {
    const dusk = a.createLinearGradient(0, 0, 0, h)
    for (const [t, c] of [
      [0, '#ffffff'],
      [0.1, '#e8eae8'],
      [0.59, '#cbd4d4'],
      [0.7, '#f4f1ec'],
      [1, '#969fa2'],
    ])
      dusk.addColorStop(t, c)
    a.fillStyle = dusk
    a.fillRect(0, 0, w, h)
    const fill = (x, y, w, h, color) => {
      a.fillStyle = color
      a.fillRect(x, y, w, h)
    }
    const glass = a.createLinearGradient(0, 20, 0, 240)
    for (const [t, c] of [
      [0, '#1e303f'],
      [0.35, '#435268'],
      [0.47, '#918777'],
      [0.55, '#53626d'],
      [1, '#151d28'],
    ])
      glass.addColorStop(t, c)
    const rnd = (x, y, w, h, r, paint) => {
      a.fillStyle = paint
      a.beginPath()
      a.roundRect(x, y, w, h, r)
      a.fill()
    }
    fill(0, 268, 512, 57, '#af251c')
    fill(0, 262, 512, 3, '#981509')
    fill(0, 329, 512, 4, '#99180e')
    for (let x = 0; x < 512; x += 256) {
      rnd(x + 11, 22, 235, 220, 22, '#687079')
      rnd(x + 13, 26, 231, 212, 17, '#131c21')
      rnd(x + 20, 33, 217, 198, 14, glass)
      a.save()
      a.clip()
      a.fillStyle = '#172730c4'
      a.beginPath()
      a.moveTo(x + 15, 146)
      for (let i = 0; i < 225; i += 3)
        a.lineTo(
          x + 16 + i,
          144 +
            Math.sin(i * 0.041 + x) * 12 +
            Math.sin(i * 0.1) * 6 +
            Math.sin(i * 8) * 2,
        )
      a.lineTo(x + 241, 235)
      a.lineTo(x + 14, 235)
      a.fill()
      for (let i = 1; i <= 9; i++)
        fill(x + 20, 35 + i * 19, 218, 1, '#ffda912d')
      a.translate(x + 12, 0)
      a.transform(1, 0, -0.48, 1, 0, 0)
      fill(124, 24, 39, 208, '#d9edf80c')
      fill(168, 24, 10, 208, '#deebff14')
      a.restore()
      fill(x + 2, 0, 2, h, '#ffffff')
      fill(x + 254, 0, 3, h, '#505853')
      fill(x + 16, 341, 220, 4, '#7b8688')
      fill(x + 16, 345, 220, 3, '#f9fcf9')
      for (let i = 0; i < 10; i++) {
        const px = x + 12 + i * 23
        a.fillStyle = i % 2 ? '#cacaca' : '#b52d26'
        a.beginPath()
        a.moveTo(px, 471)
        a.lineTo(px + 21, 471)
        a.lineTo(px + 29, 498)
        a.lineTo(px + 8, 498)
        a.fill()
      }
    }
    a.textAlign = 'center'
    a.fillStyle = '#fff7da'
    a.font = 'bold 41px sans-serif'
    a.fillText('緊 急　 救 援 車', 256, 312, 415)
    a.fillStyle = '#303f48'
    a.font = 'bold 32px sans-serif'
    a.fillText('佐 賀 県', 131, 412)
    rnd(290, 364, 185, 89, 7, '#414952')
    rnd(298, 367, 169, 80, 7, '#ebeede')
    a.fillStyle = '#18362a'
    a.font = 'bold 22px sans-serif'
    a.fillText('佐賀 ８００', 381, 391)
    a.font = 'bold 43px sans-serif'
    a.fillText('さ １８-１７', 380, 433, 148)
  })
}
function bus() {
  const g = new T.Group(),
    cream = 0xd9ded6,
    scarlet = 0xa53122,
    tire = 0x13191a,
    pane = 0x1b292e
  box(g, cream, 0, 1.32, 0, 1.87, 1.74, 4.32)
  box(g, 0x475058, 0, 1.346, 2.167, 1.687, 1.692, 0.025)
  box(g, 0x29353e, 0, 0.39, 2.219, 1.953, 0.211, 0.205)
  box(g, 0x778085, 0, 0.351, 2.33, 1.746, 0.029, 0.023)
  box(g, 0x151a1d, 0, 2.07, 2.211, 0.382, 0.081, 0.1)
  for (let j = -6; j <= 6; j++)
    box(g, 0x495052, j * 0.11, 0.476, 2.332, 0.093, 0.022, 0.023)
  for (const x of [-0.86, 0.86]) {
    box(g, 0xaeb6b8, x, 2.264, 0, 0.055, 0.05, 4.25)
    box(g, 0x252e34, x, 1.112, 2.203, 0.146, 1.022, 0.054)
    box(g, 0x91180e, x, 1.165, 2.24, 0.108, 0.796, 0.05)
    box(g, 0xff8f12, x, 0.781, 2.24, 0.108, 0.153, 0.05)
    box(g, 0xd6d4c6, x, 0.966, 2.27, 0.104, 0.119, 0.012)
    box(g, 0x12171c, x * 0.97, 0.651, 2.25, 0.18, 0.076, 0.07)
    for (const y of [0.673, 1.893])
      box(g, 0x858d8e, x * 0.947, y, 2.269, 0.084, 0.051, 0.045)
    box(g, 0x454c4d, x * 0.484, 1.337, 2.236, 0.617, 0.018, 0.026).rotation.z =
      x * 0.17
  }
  box(g, cream, 0, 0.83, -2.235, 1.861, 0.77, 0.44)
  box(g, cream, 0, 2.195, 0.129, 1.89, 0.15, 4.15)
  box(g, scarlet, 0, 1.048, -0.104, 1.89, 0.172, 4.345)
  box(g, pane, 0, 1.68, -2.164, 1.72, 0.73, 0.072)
  box(g, 0x494148, 0, 0.66, -2.463, 0.86, 0.256, 0.041)
  box(g, pane, 0, 0.381, -0.137, 1.91, 0.162, 4.67)
  for (const side of [-1, 1]) {
    box(g, 0xe9d799, side * 0.677, 0.775, -2.468, 0.41, 0.193, 0.023)
    box(g, 0x5e635e, side * 0.94, 1.312, -1.61, 0.328, 0.058, 0.054)
    box(g, pane, side * 1.101, 1.432, -1.61, 0.125, 0.262, 0.117)
    for (let i = 0; i < 3; i++)
      box(g, pane, side * 0.945, 1.653, -1.4 + i * 1.315, 0.026, 0.675, 1.21)
    for (const z of [-1.458, 1.454]) {
      cyl(g, tire, side * 0.813, 0.34, z, 0.358, 0.304, 0.358, 24).rotation.z =
        PI / 2
      cyl(
        g,
        0x92989b,
        side * 0.977,
        0.34,
        z,
        0.192,
        0.049,
        0.192,
        16,
      ).rotation.z = PI / 2
    }
    box(g, tire, side * 0.143, 1.371, 2.205, 0.161, 0.053, 0.032)
    for (const z of [-0.757, 0.96]) {
      box(g, 0x596368, side * 0.944, 1.355, z, 0.013, 1.541, 0.01)
      box(g, 0x222733, side * 0.955, 1.233, z - 0.132, 0.03, 0.044, 0.171)
    }
    box(g, 0x3e4447, side * 0.94, 0.478, 0.014, 0.044, 0.087, 4.247)
    box(g, 0xbfc4c3, side * 0.95, 0.536, -0.05, 0.041, 0.093, 2.06)
    for (const z of [-1.458, 1.454]) {
      cyl(
        g,
        0x34393b,
        side * 1.004,
        0.34,
        z,
        0.085,
        0.039,
        0.085,
        12,
      ).rotation.z = PI / 2
      for (let j = 0; j < 6; j++)
        cyl(
          g,
          tire,
          side * 1.012,
          0.34 + sin((j * PI) / 3) * 0.141,
          z + 0.141 * cos((j * PI) / 3),
          0.021,
          0.022,
          0.021,
          6,
        ).rotation.z = PI / 2
    }
    box(g, scarlet, side * 0.569, 2.33, -1.275, 0.49, 0.142, 0.327)
    box(g, 0x7d2021, side * 0.954, 1.249, 0.512, 0.012, 0.29, 0.063)
    box(g, 0x7d2021, side * 0.954, 1.249, 0.512, 0.012, 0.075, 0.312)
  }
  bake(g)
  return g
}
function boards() {
  const m = new T.Group()
  for (let i = 0; i < 6; i++) {
    const y = 0.17 + i * 0.305 + (i === 4 ? 0.335 : i === 5 ? 0.282 : 0)
    box(
      m,
      [0x7b5235, 0x946846, 0x613e2b][i % 3],
      0,
      y,
      0,
      2.14,
      0.194,
      0.061,
    ).rotation.z = sin(i * 3.78) * 0.051
    for (const side of [-1, 1])
      box(m, 0x45433e, side * 0.937, y, 0, 0.032, 0.034, 0.081)
  }
  for (const side of [-1, 1])
    box(
      m,
      0x936241,
      0.619 * side,
      1,
      side * 0.072,
      0.147,
      2.034,
      0.062,
    ).rotation.z = -0.34 * side
  bake(m)
  return m
}
export function createScenery(g) {
  const { s, p, scene, sites } = g
  const root = new T.Group(),
    outside = new T.Group()
  scene.add(root, outside)
  const resources = new Set()
  const own = (o) => {
    resources.add(o)
    return o
  }
  function prefab(v) {
    v.traverse((o) => {
      if (o.geometry) own(o.geometry)
    })
    return v
  }
  const crate = prefab(aidBox()),
    van = prefab(bus()),
    wood = prefab(boards())
  outside.add(van)
  function drive(d) {
    const x = shuttle.x - shuttle.s * d,
      z = shuttle.z - shuttle.c * d
    const front = above({ x: x - shuttle.s * 1.46, z: z - shuttle.c * 1.46 })
    const back = above({ x: x + shuttle.s * 1.46, z: z + shuttle.c * 1.46 })
    van.position.set(x, (front + back) / 2 + 0.013, z)
    van.rotation.set(Math.atan2(front - back, 2.92), shuttle.yaw, 0, 'YXZ')
  }
  drive(0)
  const panel = new T.Mesh(
    own(new T.PlaneGeometry(1.585, 1.63)),
    own(new T.MeshLambertMaterial({ map: own(rearPanel()) })),
  )
  panel.position.set(0, 1.333, 2.184)
  van.add(panel)
  shadow(van, 3.06, 5.98)
  const stop = own(new T.MeshBasicMaterial({ color: 0xff3827 }))
  for (const x of [-0.86, 0.86])
    box(van, stop, x, 1.28, 2.27, 0.09, 0.29, 0.025)
  box(van, stop, 0, 2.075, 2.265, 0.326, 0.04, 0.018)
  const bulb = own(new T.MeshBasicMaterial({ color: 0xff4b30 }))
  box(van, bulb, 0, 2.373, -1.262, 1.57, 0.13, 0.34)
  const tvScreen = new T.Mesh(
    own(new T.PlaneGeometry(0.733, 0.49)),
    own(new T.MeshBasicMaterial({ map: own(bulletin()) })),
  )
  tvScreen.rotation.y = spot(tv.x, tv.z, -PI / 2).yaw
  const screen = spot(tv.x - 0.257, tv.z - 0.047)
  tvScreen.position.set(screen.x, floor.y + 0.805, screen.z)
  outside.add(tvScreen)
  tvScreen.visible = false
  const glow = own(
    texture(96, 96, (a) => {
      const grad = a.createRadialGradient(48, 48, 0, 48, 48, 48)
      for (const [t, c] of [
        [0, '#ffffffff'],
        [0.09, '#ffffffca'],
        [0.25, '#ffffff4c'],
        [1, '#ffffff00'],
      ])
        grad.addColorStop(t, c)
      a.fillStyle = grad
      a.fillRect(0, 0, 96, 96)
    }),
  )
  const gleam = own(
      new T.SpriteMaterial({
        map: glow,
        color: 0xfcda88,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    ),
    alarm = own(gleam.clone())
  alarm.color.set(0xfb2f1d)
  const flare = (node, x, y, z, r, mat = gleam) => {
    const o = new T.Sprite(mat)
    o.position.set(x, y, z)
    o.scale.setScalar(r)
    node.add(o)
    return o
  }
  for (const d of [-1, 1]) {
    flare(van, d * 0.6, 2.45, -1.25, 2.85, alarm)
    flare(van, d * 0.86, 1.311, 2.3, 0.76, alarm)
  }
  const bell = makeProp('bell'),
    intro = new T.Group(),
    summer = new T.Group()
  outside.add(intro, summer)
  intro.visible = summer.visible = false
  const ring = (parent, x, y, z, i) => {
    const o = group(parent, x, y, z, -0.35 + 0.63 * i)
    const d = parent === summer ? makeProp('memorialBell', i) : bell.clone()
    d.position.y = -0.256
    d.scale.setScalar(1.44)
    o.add(d)
    return o
  }
  for (let i = -5; i <= 5; i++) ring(intro, 0.73 * i, 0, 0, i)
  box(intro, 0x35251a, 0, 0.019, 0, 7.9, 0.027, 0.027)
  for (const d of [-1, 1])
    box(intro, 0x463327, d * 3.89, -1.04, 0, 0.053, 2.38, 0.053)
  intro.position.set(52, above(sites.fair) + 2.21, -9.46)
  for (let i = 0; i < 17; i++)
    ring(summer, ((i % 9) - 4) * 0.415, 2.32 - 0.62 * Math.floor(i / 9), 0, i)
  for (const d of [-1, 1])
    box(summer, 0x4a2f20, d * 1.91, 1.26, 0, 0.081, 2.57, 0.083)
  for (let i = 0; i < 2; i++)
    box(summer, 0x704532, 0, 2.35 - i * 0.62, 0, 4.14, 0.058, 0.08)
  summer.position.set(sites.shrine.x, above(sites.shrine), sites.shrine.z)
  const objects = new Map(),
    walls = new Map(),
    pieces = [],
    rays = []
  const chips = own(
    new T.InstancedMesh(
      own(new T.TetrahedronGeometry(1)),
      own(new T.MeshBasicMaterial()),
      186,
    ),
  )
  chips.count = 0
  chips.frustumCulled = false
  root.add(chips)
  const temp = new T.Object3D(),
    color = new T.Color()
  const stones = own(
    new T.InstancedMesh(
      own(new T.DodecahedronGeometry(0.395)),
      own(new T.MeshLambertMaterial({ color: 0x68584c })),
      8,
    ),
  )
  const danger = own(
    new T.InstancedMesh(
      own(new T.RingGeometry(0.88, 1.045, 30).rotateX(-PI / 2)),
      own(
        new T.MeshBasicMaterial({
          color: 0xfb5125,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        }),
      ),
      8,
    ),
  )
  stones.frustumCulled = danger.frustumCulled = false
  stones.count = danger.count = 0
  root.add(stones, danger)
  const rayInk = own(
    new T.LineBasicMaterial({
      color: 0xffead0,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
    }),
  )
  function tracer(a, b, t) {
    const v = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), rayInk)
    root.add(v)
    rays.push({ v, t })
  }
  function spray(x, y, z, dx, dz, type, n) {
    const tint = {
      rust: 0x752722,
      ember: 0xffbc5c,
      glass: 0xbaced1,
      wood: 0x8d6546,
      fire: 0xf9dc89,
    }[type]
    while (n--) {
      const u = Math.random() * 6.28,
        v = 3.7 * Math.random()
      pieces.push({
        x,
        y,
        z,
        vx: cos(u) * v + dx,
        vy: v + 0.86,
        vz: sin(u) * v + dz,
        t: 0.26 + Math.random() * 0.54,
        tint,
      })
    }
    if (pieces.length > 186) pieces.splice(0, pieces.length - 186)
  }
  function particulate(dt) {
    let j = 0
    for (const k of pieces) {
      if ((k.t -= dt) <= 0) continue
      k.x += k.vx * dt
      k.y += k.vy * dt
      k.z += k.vz * dt
      k.vy -= 9.81 * dt
      const l = min(0.037, 0.136 * k.t)
      temp.position.set(k.x, k.y, k.z)
      temp.rotation.set(k.t * 16, k.t * 31, 0)
      temp.scale.set(l, l * 0.539, l * 1.74)
      temp.updateMatrix()
      chips.setMatrixAt(j, temp.matrix)
      chips.setColorAt(j, color.setHex(k.tint))
      pieces[j++] = k
    }
    chips.count = pieces.length = j
    if (j) {
      chips.instanceMatrix.needsUpdate = chips.instanceColor.needsUpdate = true
    }
    for (let i = rays.length - 1; i >= 0; i--) {
      const b = rays[i]
      if ((b.t -= dt) <= 0) {
        b.v.removeFromParent()
        b.v.geometry.dispose()
        rays.splice(i, 1)
      }
    }
    let count = 0
    for (const o of s.rocks || []) {
      if (count >= 8) break
      const y = s.zone === 'kiln' ? 0 : above(o)
      temp.position.set(o.x, y + 0.039, o.z)
      temp.rotation.set(0, 0, 0)
      temp.scale.setScalar(1)
      temp.updateMatrix()
      danger.setMatrixAt(count, temp.matrix)
      temp.position.y = y + clamp(o.after / 0.84) ** 2 * 8.46
      temp.rotation.set(o.after * 8.1, 1.2, o.after * 3)
      temp.updateMatrix()
      stones.setMatrixAt(count++, temp.matrix)
    }
    danger.instanceMatrix.needsUpdate = stones.instanceMatrix.needsUpdate = true
    stones.count = danger.count = count
  }
  function loot(entry, id, under, prop) {
    const node = group(root, entry.x, under ? 0 : above(entry), entry.z)
    if (prop === 'document') {
      box(node, 0x553428, 0, 0.107, 0, 0.352, 0.186, 0.285)
      box(node, 0xd5ba8a, 0, 0.2, 0, 0.288, 0.023, 0.191)
      box(node, 0x63221e, -0.05, 0.215, 0, 0.042, 0.008, 0.052)
    } else {
      if (!prop || prop !== 'bell') node.add(crate.clone())
      if (prop) {
        const obj = makeProp(prop)
        if (prop === 'bell') obj.scale.setScalar(1.46)
        obj.rotation.z = PI * 0.5
        obj.rotation.y = -0.471
        obj.position.y = prop === 'bell' ? 0.105 : 0.34
        node.add(obj)
      }
    }
    const light = flare(node, 0, 0.386, 0, 0.441)
    objects.set(id, { node, light })
    return node
  }
  const activeDrops = new Set()
  function draw(dt, t, movie) {
    const under = s.zone === 'kiln'
    outside.visible = !under
    tvScreen.visible = movie === 'tv' || movie === 'air'
    tvScreen.material.color.setScalar(0.921 + 0.088 * sin(t * 65))
    intro.visible = movie === 'bells' || movie === 'title' || movie === 'fair'
    summer.visible = movie === 'summer'
    const arr = summer.visible ? summer : intro
    if (arr.visible)
      arr.children.slice(0, summer.visible ? 17 : 11).forEach((o, i) => {
        o.rotation.z = 0.15 * sin(3.56 * t + i * 2.44)
        o.rotation.x = 0.098 * cos(t * 3.87 - i)
      })
    van.visible =
      movie === 'evac' ||
      movie === 'late' ||
      (!movie && arrived(s) && dist(p, sites.gate) < 85)
    bulb.color.setScalar(0.16).r = sin(t * 10) > 0.21 ? 1 : 0.37
    alarm.opacity = 0.46 + 0.39 * sin(t * 10)
    for (const [b, model] of walls)
      if (b.hp <= 0) {
        model.removeFromParent()
        walls.delete(b)
      }
    for (const b of s.barricades)
      if (!walls.has(b) && b.hp > 0) {
        const o = wood.clone()
        outside.add(o)
        o.position.set(b.x, b.y, b.z)
        o.rotation.y = Math.atan2(b.s, b.c)
        walls.set(b, o)
      }
    activeDrops.clear()
    for (const { id } of s.drops) activeDrops.add(id)
    for (const [id, { node }] of objects) {
      node.visible = false
      if (typeof id === 'number' && !activeDrops.has(id)) {
        node.removeFromParent()
        objects.delete(id)
      }
    }
    if (!movie) {
      for (const entry of s.drops) {
        if (!!entry.below !== under || dist(p, entry) > 28) continue
        const prop = Object.keys(entry.goods).find((k) => gear[k])
        const node =
          objects.get(entry.id)?.node || loot(entry, entry.id, under, prop)
        node.visible = true
      }
      if (!under && nightStory(s))
        for (const [key, k] of Object.entries(evidence)) {
          if (
            s.flags[key] ||
            (key === 'shrine' && !s.flags.map) ||
            dist(p, sites[k]) > 30
          )
            continue
          const node =
            objects.get(k)?.node ||
            loot(sites[k], k, false, key === 'chime' ? 'bell' : 'document')
          node.visible = true
        }
    }
    gleam.opacity = 0.67 + 0.32 * cos(t * 3.72)
    particulate(dt)
  }
  function dispose() {
    for (const { v } of rays) v.geometry.dispose()
    root.removeFromParent()
    outside.removeFromParent()
    for (const o of resources) o.dispose()
    root.clear()
    outside.clear()
  }
  return {
    root,
    van,
    drive,
    draw,
    spray,
    tracer,
    prop(id) {
      const o = makeProp(id)
      root.add(o)
      return o
    },
    dispose,
  }
}
