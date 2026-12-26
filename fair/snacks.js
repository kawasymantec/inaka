// Pocket-sized props in metres. The hand, elbow and shoulder are in the
// character sheet's coordinates, converted only at the wrist attachment.
import { T, group, texture, pi } from '../engine.js'
import { bites } from './snackBites.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const { sin, cos, min, max, sqrt } = Math
const tau = pi * 2
const smooth = T.MathUtils.smoothstep

function noise(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function stain(geo, shade) {
  const p = geo.attributes.position
  const color = new T.Color()
  const colors = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++) {
    if (typeof shade === 'function')
      shade(color, p.getX(i), p.getY(i), p.getZ(i))
    else color.set(shade)
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  geo.setAttribute('color', colors)
  return geo
}
function join(list) {
  return mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))
}
function finish(options = {}) {
  return new T.MeshPhongMaterial({
    transparent: true,
    depthWrite: true,
    forceSinglePass: true,
    specular: 0x4e392e,
    shininess: 19,
    ...options,
  })
}
function attach(parent, mesh) {
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
// Give the reverse face its own unprinted UVs within the same draw.
function reverseFace(geo) {
  const back = geo.clone(),
    idx = back.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i]
    idx[i] = idx[i + 1]
    idx[i + 1] = t
  }
  back.computeVertexNormals()
  return back
}

// A single tapered sheet, creased up on the sides and folded to points at
// the two ends. Broad stripes follow the grain rather than the camera.
function boat() {
  const wood = texture(320, 304, (g) => {
    const rand = noise(83)
    g.fillStyle = '#e4b979'
    g.fillRect(0, 0, 320, 152)
    for (let i = 0; i < 630; i++) {
      const y = rand() * 153,
        x = rand() * 356 - 50
      g.strokeStyle = i % 3 ? '#8d472421' : '#fff4b93b'
      g.lineWidth = 0.28 + rand()
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 64, y + 0.45, x + 201 * rand(), y + 1.35 * rand())
      g.stroke()
    }
    for (const y of [6, 146]) {
      g.fillStyle = '#8a5427'
      g.fillRect(0, y, 320, 2)
    }
    g.drawImage(g.canvas, 0, 0, 320, 152, 0, 152, 320, 152)
    // The sauce leaves an oily ring and tiny crumbs behind each bite.
    for (const x of [82, 160, 238])
      for (const y of [52, 100]) {
        const mark = g.createRadialGradient(
          x + rand() * 8 - 4,
          y + rand() * 7 - 3,
          1,
          x,
          y,
          18 + rand() * 8,
        )
        mark.addColorStop(0, '#77370d31')
        mark.addColorStop(0.7, '#92351837')
        mark.addColorStop(1, '#8b390a00')
        g.fillStyle = mark
        g.fillRect(x - 26, y - 26, 52, 52)
        for (let i = 0; i < 17; i++) {
          g.fillStyle = i % 4 ? '#7c281259' : '#3a451ec0'
          g.fillRect(
            x + rand() * 56 - 28,
            y + rand() * 31 - 16,
            1 + rand() * 4,
            1 + rand(),
          )
        }
      }
  })
  const pos = [],
    uv = [],
    index = []
  const cross = [
    [-1, 0.025],
    [-0.82, 0.004],
    [-0.746, 0.001],
    [0.746, 0.001],
    [0.82, 0.004],
    [1, 0.025],
  ]
  for (let i = 0; i <= 22; i++) {
    const u = i / 11 - 1,
      tip = u ** 6
    for (let j = 0; j < cross.length; j++) {
      const [z, y] = cross[j]
      pos.push(0.0925 * u, y + tip * (0.034 - y), z * (0.056 - 0.049 * tip))
      uv.push(i / 22, 0.75 + (j === 0 || j === 5 ? 0.245 : 0.177) * z)
      if (i && j) {
        const n = pos.length / 3 - 1
        index.push(n - 7, n - 6, n, n - 7, n, n - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const underside = reverseFace(geo)
  const uvBack = underside.attributes.uv
  for (let i = 0; i < uvBack.count; i++) uvBack.setY(i, uvBack.getY(i) - 0.5)
  return new T.Mesh(mergeGeometries([geo, underside]), finish({ map: wood }))
}

function fritter() {
  const rand = noise(36)
  const dough = new T.SphereGeometry(0.0225, 23, 16)
  const p = dough.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r = 1 + 0.049 * sin(x * 364 + cos(y * 144)) * sin(593 * z - 1)
    p.setXYZ(i, x * r, y * r * 0.955, z * r)
  }
  dough.computeVertexNormals()
  const parts = [
    stain(dough, (color, x, y, z) => {
      const glaze = y + 0.002 * cos(697 * z) + 0.004 * sin(x * 394 - z * 311)
      color.set(glaze > 0.002 ? 0x63230c : 0xd4792b)
      color.multiplyScalar(0.46 + rand() * 0.79 + (0.27 * y) / 0.022)
    }),
  ]
  // Two thin lines of mayonnaise draped over the browned, glazed top.
  for (const dx of [-0.006, 0.006]) {
    const arc = []
    for (let j = -4; j <= 4; j++) {
      const z = 0.004 * j,
        x = dx + 0.29 * z
      arc.push(
        new T.Vector3(x, 0.97 * sqrt(0.023 ** 2 - x * x - z * z) + 0.00025, z),
      )
    }
    parts.push(
      stain(
        new T.TubeGeometry(new T.CatmullRomCurve3(arc), 9, 0.00127, 5, false),
        0xffeead,
      ),
    )
  }
  // Aonori and irregular flakes of dried bonito.
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      d = 0.018 * sqrt(rand()),
      x = d * sin(a),
      z = d * cos(a)
    const y = 0.953 * sqrt(0.023 ** 2 - d * d) + 0.00084
    const leaf = i % 4
    const piece = new T.BoxGeometry(
      leaf ? 0.003 : 0.008,
      0.00054,
      leaf ? 0.00162 : 0.003,
    )
    if (!leaf) {
      const p = piece.attributes.position
      for (let j = 0; j < p.count; j++) {
        p.setY(j, p.getY(j) + p.getX(j) * p.getZ(j) * 264)
        p.setZ(j, p.getZ(j) + p.getX(j) * 0.32)
      }
      piece.computeVertexNormals()
    }
    piece
      .rotateY(4 * rand())
      .rotateZ(-x * 45)
      .rotateX(z * 45)
      .translate(x, y, z)
    parts.push(stain(piece, leaf ? (i % 3 ? 0x26481b : 0x628433) : 0xf5b273))
  }
  return join(parts)
}

function takoyaki(root, bite) {
  attach(root, boat())
  const wood = finish({ color: 0xf7d794 })
  const pick = new T.CylinderGeometry(0.00113, 0.0004, 0.078, 6)
  pick.translate(0, 0.039, 0)
  const skewer = attach(root, new T.Mesh(pick, wood))
  const pieces = attach(
    root,
    new T.InstancedMesh(
      fritter(),
      finish({ vertexColors: true, shininess: 34, specular: 0xac815d }),
      6,
    ),
  )
  // Keep the same bounds if the first serving was hidden until nearly empty.
  pieces.boundingSphere = new T.Sphere(new T.Vector3(0, 0.025, 0), 0.081)
  const at = new T.Vector3(),
    spin = new T.Quaternion(),
    size = new T.Vector3(),
    matrix = new T.Matrix4()
  const cells = [
    [-1, 1],
    [-1, -1],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
  ]
  const up = new T.Vector3(0, 1, 0)
  const tool = bite.equip(
    false,
    new T.Mesh(pieces.geometry, pieces.material.clone()),
    wood.clone(),
  )
  function point(p, index) {
    const [x, z] = cells[5 - index]
    p.set(x * 0.0452, 0.024, z * 0.0224)
  }
  let last = -1
  function eat(amount) {
    skewer.visible = !tool.root.visible
    const n = 6 - Math.floor(amount * 6)
    const end = smooth((amount * 6) % 1, 0.68, 1)
    const state = n - end
    if (last === state) return
    last = state
    pieces.count = n
    const rest = n === 0 ? 1 : n === 1 ? end : 0
    skewer.position.set(-0.038, 0.0125 - 0.0097 * rest, 0.02)
    skewer.rotation.set(0.181, 0, -0.471 - 1.084 * rest)
    for (let i = 0; i < pieces.count; i++) {
      const [x, z] = cells[i]
      const r = i === pieces.count - 1 ? 1 - 0.89 * end : 1
      at.set(x * 0.0452, 0.002 + 0.022 * r, z * 0.0224)
      size.setScalar(r)
      spin.setFromAxisAngle(up, i * 0.29)
      pieces.setMatrixAt(i, matrix.compose(at, spin, size))
    }
    pieces.instanceMatrix.needsUpdate = true
  }
  return { tool, point, eat }
}

function paperCup() {
  const label = texture(512, 154, (g) => {
    g.fillStyle = '#fffbea'
    g.fillRect(0, 0, 512, 154)
    for (const y of [6, 132, 143]) {
      g.fillStyle = '#12549a'
      g.fillRect(0, y, 512, 5)
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 13; j++) {
        for (let r = 1; r <= 3; r++) {
          g.strokeStyle = '#165695'
          g.lineWidth = 2.6
          g.beginPath()
          g.arc(j * 44 - 22 * (i % 2), 123 + 9 * i, 7 * r, pi, tau)
          g.stroke()
        }
      }
    g.font = '900 93px "Yu Mincho","Noto Serif CJK JP",serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const x of [85, 256, 427]) {
      g.fillStyle = '#c72014'
      g.fillText('氷', x, 53, 130)
    }
  })
  const skin = new T.CylinderGeometry(
    0.056,
    0.034,
    0.091,
    30,
    1,
    true,
  ).translate(0, 0.0455, 0)
  // The inner wall is unprinted, even once the ice has melted below the rim.
  const liner = reverseFace(skin)
  for (let i = 0; i < liner.attributes.uv.count; i++)
    liner.attributes.uv.setXY(i, 0.018, 0.59)
  return new T.Mesh(mergeGeometries([skin, liner]), finish({ map: label }))
}
function shavedIce(root, bite) {
  attach(root, paperCup())
  const rim = new T.TorusGeometry(0.056, 0.00186, 6, 31)
    .rotateX(pi * 0.5)
    .translate(0, 0.091, 0)
  const base = new T.CylinderGeometry(0.034, 0.033, 0.005, 26).translate(
    0,
    0.002,
    0,
  )
  const syrup = new T.CylinderGeometry(0.0454, 0.0445, 0.004, 23).translate(
    0,
    0.048,
    0,
  )
  const straw = new T.CylinderGeometry(0.0035, 0.0035, 0.164, 10)
    .rotateZ(0.227)
    .translate(-0.029, 0.119, 0.018)
  const edge = new T.CylinderGeometry(0.00252, 0.00252, 0.001, 10)
    .rotateZ(0.227)
    .translate(-0.0475, 0.199, 0.018)
  const cup = join([
    stain(rim, 0xfff6de),
    stain(base, 0xe9cfb4),
    stain(syrup, 0x9b2425),
    stain(straw, 0xe83226),
    stain(edge, 0x581513),
  ])
  attach(root, new T.Mesh(cup, finish({ vertexColors: true })))
  const rand = noise(942)
  // Only the exposed cap of ice. The taper of the paper cup determines
  // its maximum radius at each fill level, down to the last spoonful.
  const snow = new T.SphereGeometry(0.0555, 48, 17, 0, tau, 0, 0.5 * pi)
  const p = snow.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r =
      1 +
      0.035 *
        smooth(y, 0, 0.018) *
        cos(377 * x + 509 * z) *
        sin(489 * y - 262 * x)
    p.setXYZ(i, x * r, y * r * 1.21, z * r)
    snow.attributes.uv.setXY(i, 0.5 + 8.5 * x, 0.5 + 8.5 * z)
  }
  snow.computeVertexNormals()
  const berry = new T.Color(0xd41428)
  stain(snow, (color, x, y, z) => {
    const level =
      y + 0.016 * cos(158 * x - 128 * z) + 0.013 * sin(306 * x + 68 * z)
    color.set(0xf6faff).lerp(berry, smooth(level, 0.005, 0.033))
    color.multiplyScalar(0.72 + rand() * 0.84)
  })
  const crystals = texture(148, 148, (g) => {
    const img = g.createImageData(148, 148)
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] =
        img.data[i + 1] =
        img.data[i + 2] =
          255 - Math.floor(67 * rand() ** 3)
      img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
  })
  const pile = attach(
    root,
    new T.Mesh(
      snow,
      finish({
        map: crystals,
        bumpMap: crystals,
        bumpScale: 0.00155,
        vertexColors: true,
        shininess: 45,
        specular: 0x928383,
      }),
    ),
  )
  const tool = bite.equip(
    true,
    new T.Mesh(snow, pile.material.clone()),
    finish({ color: 0xfff3cf }),
  )
  function point(p, index) {
    p.set(0.011, 0.151 - (0.096 * index) / 4, 0.001)
  }
  function eat(amount) {
    pile.position.y = 0.091 - 0.04 * amount
    const taper = 1 - 0.178 * amount
    pile.scale.set(taper, 1 - 0.857 * amount, taper)
  }
  return { tool, point, eat }
}

// Leave the other arm's gait, the pelvis and the cloth simulation alone.
// Solve the carrying wrist in the ribcage frame and counter the torso lean
// at the wrist, so the food stays level on slopes and during a jog.
export function snacks(hero) {
  const arm = hero.arms[0],
    elbow = hero.elbows[0],
    hand = hero.hands[0]
  const trunk = hero.trunk,
    units = 1 / hero.pivot.scale.y
  const upper = elbow.position.length(),
    lower = hand.position.length()
  const down = new T.Vector3(0, -1, 0),
    up = new T.Vector3(0, 1, 0)
  const target = new T.Vector3(),
    bend = new T.Vector3(),
    travel = new T.Vector3()
  const a = new T.Quaternion(),
    b = new T.Quaternion(),
    wrist = new T.Quaternion()
  const twist = new T.Quaternion()
  // Fitted to the fingertip and thumb pads. The cup rests in a partly
  // closed hand and the tray lies across the upturned fingers.
  const cupPalm = new T.Quaternion()
    .setFromEuler(new T.Euler(0.23, -0.015, 0.13))
    .multiply(new T.Quaternion(Math.SQRT1_2, 0, 0, Math.SQRT1_2))
  const flatPalm = new T.Quaternion()
    .setFromEuler(new T.Euler(-0.012, 0.278, -0.026))
    .multiply(new T.Quaternion(0.5, 0.5, 0.5, 0.5))
  const bite = bites(hero)
  const models = {}
  let food, ice, age, rise, fromHeld, consumed
  const length = 13.47

  function create(id) {
    const root = group(hand)
    root.name = 'snack-' + id
    root.visible = false
    root.scale.setScalar(units)
    const ice = id === 'ice'
    root.quaternion.copy(ice ? cupPalm : flatPalm).invert()
    if (ice) root.position.set(0.0793, -0.0414, -0.099)
    else root.position.set(-0.0018, 0.0296, -0.0832)
    root.position.applyQuaternion(root.quaternion).multiplyScalar(units)
    const serving = ice ? shavedIce(root, bite) : takoyaki(root, bite)
    const mats = []
    root.traverse((o) => {
      if (o.isMesh) mats.push(o.material)
    })
    return { root, ice, ...serving, mats }
  }

  function hold(id) {
    if (id !== 'ice' && id !== 'takoyaki') return
    // A second purchase should not drop the arm for a frame before lifting it.
    fromHeld = food?.root.visible
      ? [arm, elbow, hand].map((o) => o.quaternion.clone())
      : null
    clear(true)
    food = models[id] ??= create(id)
    ice = id === 'ice'
    age = rise = consumed = 0
  }
  function clear(replace = false) {
    bite.reset(replace)
    if (food) food.root.visible = false
    food = null
  }

  function pose(weight, lift, present) {
    // The ordinary walking pose supplies the timing of the small residual
    // swing. The elbow carries the supination, leaving only the last part
    // of the turn at the wrist and the matching ring of the forearm mesh.
    const sway = arm.rotation.x
    target
      .set(
        (ice ? -105 + 36 * present : -94 + 52 * present) +
          lift * 8 +
          1.2 * sin(age * 3),
        119 + lift * 16 + 3.65 * sway + 1.65 * sin(age * 2.2),
        -126 + 24 * present - lift * 4 - 6 * sway,
      )
      .sub(arm.position)
    const reach = min(target.length(), upper + lower - 0.1)
    target.normalize()
    const along = (reach * reach + upper * upper - lower * lower) / (2 * reach)
    bend.set(-0.448, -0.95, 0.126)
    bend.addScaledVector(target, -bend.dot(target)).normalize()
    bend
      .multiplyScalar(sqrt(max(0, upper * upper - along * along)))
      .addScaledVector(target, along)
    travel.copy(target).multiplyScalar(reach).sub(bend)
    a.setFromUnitVectors(down, bend.normalize())
    b.copy(a).invert()
    travel.normalize().applyQuaternion(b)
    b.setFromUnitVectors(down, travel)
    if (!ice) b.multiply(twist.setFromAxisAngle(up, 0.863))
    wrist.copy(trunk.quaternion).multiply(a).multiply(b).invert()
    wrist.multiply(
      twist.setFromAxisAngle(
        up,
        trunk.rotation.y - (ice ? 0.28 : 0.34) + 0.025 * sin(age * 2),
      ),
    )
    wrist.multiply(ice ? cupPalm : flatPalm)
    if (fromHeld) {
      arm.quaternion.copy(fromHeld[0])
      elbow.quaternion.copy(fromHeld[1])
      hand.quaternion.copy(fromHeld[2])
      if (weight === 1) fromHeld = null
    }
    arm.quaternion.slerp(a, weight)
    elbow.quaternion.slerp(b, weight)
    hand.quaternion.slerp(wrist, weight)
  }

  function update(dt, free = true) {
    if (!food) return
    age += dt
    if (age >= length) return clear()
    const { root, eat, mats } = food
    if (!free) {
      root.visible = false
      bite.reset()
      fromHeld = null
      rise = 0
      return
    }
    rise += dt
    const left = length - age
    const portion = max(0, min(1, (age - 0.49) / (length - 1.27)))
    const lift = 0.5 - 0.5 * cos(portion * (ice ? 4 : 6) * tau)
    consumed = max(consumed, bite.plan(food, dt, rise, left, portion))
    pose(
      smooth(rise, 0, 0.53) * smooth(left, 0, 0.48),
      lift * (1 - bite.strength),
      bite.strength,
    )
    bite.perform(food)
    const opacity = smooth(rise, 0.31, 0.55) * smooth(left, 0.35, 0.8)
    root.visible = opacity > 0.001
    if (root.visible) {
      eat(consumed)
      for (const m of mats) m.opacity = opacity
    }
  }
  return {
    hold,
    update,
    clear,
    get active() {
      return !!food
    },
  }
}
