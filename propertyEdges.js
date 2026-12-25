// Side courts, rear gardens and entrances. Keep the long runs in metres
// and use the same timber, granite and clay as the adjoining buildings.
import { T, scene, texture, cladding } from './engine.js'
import { plaster, woodwork } from './architecture.js'
import { gardenRandom, plotEdges } from './propertyPlots.js'
import { paveEntrances } from './propertyPaving.js'
import { ground } from './terrain.js'
import { collides, roadMargin, block } from './collision.js'
import { plantRoom } from './planting.js'
import { paddyLevel } from './irrigation.js'

const { ceil, floor, round, sin, cos, abs, PI } = Math

function wireCloth() {
  const map = texture(128, 128, (a, w) => {
    // One repeat is four 54 mm diamonds. Run the highlights through the
    // edge so the continuous panel has no visible texture boundary.
    for (let d of [-1, 1]) {
      for (let i = -4; i <= 8; i++) {
        const x = (i * w) / 4
        a.beginPath()
        a.moveTo(x, 0)
        a.lineTo(x + w * d, w)
        a.strokeStyle = '#394642'
        a.lineWidth = 2.43
        a.stroke()
        a.lineWidth = 1.16
        a.strokeStyle = d < 0 ? '#90a49f' : '#c6cec4'
        a.stroke()
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(4.62, 4.62)
  const mat = cladding('m0', 1, 1)
  mat.map = map
  mat.alphaTest = 0.34
  mat.side = T.DoubleSide
  return mat
}

function hedge() {
  const rnd = gardenRandom(85833)
  const map = texture(488, 488, (a, w, h) => {
    // Paint from the interior to the light-facing shoots. Keep the outer
    // leaves separate, with visible stems instead of an opaque square.
    a.fillStyle = '#273715'
    a.beginPath()
    a.ellipse(w * 0.5, h * 0.55, w * 0.322, h * 0.325, 0, 0, 2 * PI)
    a.fill()
    for (let layer = 0; layer < 4; layer++)
      for (let i = 0; i < 72; i++) {
        const theta = rnd() * 2 * PI,
          r = Math.sqrt(rnd())
        const x = w * (0.5 + 0.423 * r * cos(theta)),
          y = h * (0.55 + 0.412 * r * sin(theta))
        const base = x + (rnd() - 0.5) * 67,
          foot = y + 35 + rnd() * 66
        a.lineWidth = 2.2
        a.strokeStyle = layer > 1 ? '#645729' : '#423d20'
        a.beginPath()
        a.moveTo(base, foot)
        a.lineTo(x, y)
        a.stroke()
        const light = 0.24 + 0.11 * layer + 0.23 * rnd() + 0.29 * (1 - y / h)
        for (let j = 0; j < 9; j++) {
          const t = j / 8
          const u = base + (x - base) * t,
            v = foot + (y - foot) * t
          const angle =
            (j % 2 ? 1 : -1) * (0.45 + 1.16 * rnd()) + (x - base) * 0.006
          const f = light * (0.61 + 0.38 * rnd() + t * 0.16)
          a.save()
          a.translate(u, v)
          a.rotate(angle)
          const l = 19 + rnd() * 25,
            q = l * (0.2 + rnd() * 0.155)
          const tint = (k) =>
            'rgb(' +
            round(24 + f * f * k * 99) +
            ',' +
            round(35 + f * k * 113) +
            ',' +
            round(17 + f * k * 42) +
            ')'
          a.beginPath()
          a.moveTo(0, 0)
          a.bezierCurveTo(-q * 0.72, -l * 0.24, -q, -l * 0.64, 0, -l)
          a.bezierCurveTo(q, -l * 0.72, q * 0.91, -l * 0.23, 0, 0)
          a.fillStyle = tint(0.9)
          a.fill()
          a.beginPath()
          a.moveTo(0, 0)
          a.lineTo(0, -l)
          a.bezierCurveTo(q, -l * 0.72, q * 0.91, -l * 0.23, 0, 0)
          a.fillStyle = tint(1.07)
          a.fill()
          a.fillStyle = 'rgba(236,246,168,.28)'
          a.fillRect(-0.54, -l * 0.8, 1.1, l * 0.77)
          a.restore()
        }
      }
  })
  // A narrow woody core with outward, upward and hanging fans at different
  // azimuths. No pair of neighbouring plants presents the same outline.
  const g = new T.SphereGeometry(0.5, 6, 4)
  const p = g.attributes.position,
    uv = g.attributes.uv
  const pos = [],
    tex = [],
    idx = [...g.index.array],
    tint = []
  function point(x, y, z, u, v, f) {
    pos.push(x, y, z)
    tex.push(u, v)
    tint.push(f, f, f * 0.92)
  }
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const breadth = y < 0 ? 1.122 : 0.93
    point(
      breadth * p.getX(i),
      y * 0.94 - 0.026,
      0.92 * p.getZ(i),
      0.25 + uv.getX(i) * 0.5,
      0.238 + uv.getY(i) * 0.44,
      0.66 + y * 0.43,
    )
  }
  for (let j = 0; j < 11; j++) {
    const angle = j * 2.39996,
      c = cos(angle),
      s = sin(angle),
      high = j > 5
    const width = 0.245 + rnd() * 0.176,
      len = high ? 0.305 : 0.414
    const y = high ? 0.48 + 0.146 * rnd() : 0.049 + 0.24 * rnd()
    const k = pos.length / 3
    for (let i = 0; i < 3; i++)
      for (let a of [-1, 1]) {
        const v = i * 0.5,
          bend = i === 1 ? 0.13 : 0,
          r = (0.245 + len * v) * 0.71 + bend
        const u = a * width * (0.63 + 0.41 * v)
        point(
          c * r - s * u,
          -0.548 * (1 - v) + y * v + bend,
          s * r + c * u,
          0.5 + 0.5 * a,
          v,
          0.36 + 0.96 * v,
        )
      }
    for (let h = k; h < k + 4; h += 2)
      idx.push(h, h + 1, h + 2, h + 2, h + 1, h + 3)
  }
  // Short low branches extend past the next plant's roots. This keeps the
  // hedge connected across the wide interval between taller shoots.
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const k = pos.length / 3,
        tip = -0.015 + 0.192 * rnd()
      for (const v of [0, 1])
        for (const u of [0, 1]) {
          point(
            end * (0.12 + 0.544 * u - 0.075 * v),
            -0.551 + (tip + 0.551) * v,
            side * (0.157 + 0.112 * v + 0.147 * (1 - u)),
            u,
            v,
            v ? 1 : 0.56,
          )
        }
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  return [
    geo,
    new T.MeshLambertMaterial({
      map,
      alphaTest: 0.42,
      side: T.DoubleSide,
      vertexColors: true,
    }),
  ]
}

// Carry the same bond through successive stepped wall sections. Starting
// each box at the bottom-left of the photograph duplicates every stain.
function courses(m) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      #if defined(USE_MAP) && defined(USE_INSTANCING)
        vec3 coursePoint=(instanceMatrix*vec4(position,1.)).xyz;
        vec2 courseAxes=vec2(dot(coursePoint,normalize(instanceMatrix[0].xyz)),
                             dot(coursePoint,normalize(instanceMatrix[2].xyz)));
        vMapUv=vec2(abs(normal.x)>.5?courseAxes.y:courseAxes.x,
                    abs(normal.y)>.5?courseAxes.y:coursePoint.y)*
               vec2(mapTransform[0][0],mapTransform[1][1]);
      #endif
    `,
    )
  }
  m.vertexColors = true
}

// A blue-and-white porcelain crest avoids inventing resident names.
function crest() {
  const map = texture(160, 112, (a, w, h) => {
    a.fillStyle = '#e7e9df'
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#2d4672'
    a.lineWidth = 5
    a.strokeRect(4, 4, w - 8, h - 8)
    a.lineWidth = 1.6
    a.strokeRect(12, 12, w - 24, h - 24)
    a.translate(80, 56)
    for (let i = 0; i < 12; i++) {
      a.rotate(PI / 6)
      a.fillStyle = i % 2 ? '#223d69' : '#47668b'
      a.beginPath()
      a.ellipse(0, -21, 4.14, 13, 0.09, 0, 2 * PI)
      a.fill()
    }
    a.fillStyle = '#b25b42'
    a.beginPath()
    a.arc(0, 0, 6.4, 0, PI * 2)
    a.fill()
  })
  return [new T.PlaneGeometry(), new T.MeshLambertMaterial({ map })]
}

function materials() {
  const box = new T.BoxGeometry(),
    base = box.clone()
  const p = base.attributes.position,
    shades = []
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) < 0 ? 0.42 : 1
    shades.push(t, t, t * 0.96)
  }
  base.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  const granite = cladding('m0', 4.74, 2.38),
    brick = cladding('m3', 1.87, 1.24)
  courses(granite)
  courses(brick)
  const lime = cladding('m2', 1, 1)
  lime.map = plaster.map
  const clay = cladding('m1', 1.72, 1.9)
  const cedar = woodwork(1.23, 2.44)
  const cap = new T.CylinderGeometry(
    0.5,
    0.5,
    1,
    4,
    1,
    false,
    PI / 2,
    PI,
  ).rotateX(PI / 2)
  const steel = new T.MeshLambertMaterial()
  return {
    stone: [base, granite],
    brick: [base, brick],
    lime: [box, lime],
    tile: [box, clay],
    cap: [cap, steel],
    cedar: [box, cedar],
    trim: [box, steel],
    wire: [new T.PlaneGeometry(), wireCloth()],
    leaves: hedge(),
    crest: crest(),
    pot: [new T.CylinderGeometry(0.5, 0.421, 1, 9), steel],
  }
}

// Keep the number of Object3Ds proportional to the occupied tiles. Only
// compact transforms and colour tints are stored per plank, post or cap.
function batches() {
  const parts = materials(),
    tiles = new Map()
  const m = new T.Matrix4(),
    a = new T.Matrix4(),
    tint = new T.Color()
  let edge
  function piece(kind, tone, u, y, v, w, h, d, pitch = 0, twist = 0) {
    const { x, z, c, s, r } = edge
    const X = x + u * c + v * s,
      Z = z - u * s + v * c
    const cell = kind === 'cap' ? 23 : kind === 'leaves' ? 61 : 81
    const key = kind + ':' + (floor(X / cell) * 1000 + floor(Z / cell))
    let batch = tiles.get(key)
    if (!batch) {
      batch = { kind, entries: [] }
      tiles.set(key, batch)
    }
    m.makeRotationY(r + twist)
    if (pitch) m.multiply(a.makeRotationX(pitch))
    m.multiply(a.makeScale(w, h, d)).setPosition(X, y, Z)
    const entries = batch.entries
    m.toArray(entries, entries.length)
    tint.setHex(tone).toArray(entries, entries.length)
  }
  function finish() {
    for (const { kind, entries } of tiles.values()) {
      const [geo, mat] = parts[kind]
      const count = entries.length / 19
      const o = new T.InstancedMesh(geo, mat, count)
      for (let i = 0; i < count; i++) {
        o.setMatrixAt(i, m.fromArray(entries, 19 * i))
        o.setColorAt(i, tint.fromArray(entries, 19 * i + 16))
      }
      o.computeBoundingSphere()
      const { center, radius } = o.boundingSphere
      const fine = kind === 'cap' || kind === 'crest'
      o.userData.tile = [
        center.x,
        center.z,
        radius +
          (fine ? 23 : kind === 'leaves' ? 74 : kind === 'wire' ? 48 : 88),
      ]
      o.castShadow = !fine && kind !== 'wire'
      o.receiveShadow = true
      if (fine || kind === 'wire') o.layers.set(1)
      scene.add(o)
    }
  }
  return {
    draw(e) {
      edge = e
      return piece
    },
    finish,
  }
}

const stoneTints = [0xb3afa2, 0x9c9d95, 0xbebcb1, 0x99988b, 0xc1bbad]
const woodTints = [0xf5e0c6, 0xe8d6c5, 0xb9a698, 0xceb9a2, 0xc3b8b3]
const capTints = [0x505255, 0x49494b, 0x3f4246, 0x484b4e, 0x555456]
const hedgeTints = [0xf2f4d7, 0xfff5d8, 0xededb6, 0xd9e8cd]

function fence(edge, draw) {
  const { style, id, side, parts } = edge
  const rnd = gardenRandom(id * 31 + side)
  const pick = (a) => a[floor(rnd() * a.length)]
  const timber = pick(woodTints),
    stone = pick(stoneTints)
  const wall = style === 'tile' || style === 'stone' || style === 'brick'
  const mesh = style === 'wire'
  const green = style === 'hedge'
  const paint = mesh ? (id % 2 ? 0x556b65 : 0x6c726b) : 0x555351

  const outer = style === 'tile' ? 0.211 : edge.thickness * 0.5
  const corner = outer * (side % 2 ? -1 : 1)
  function gate({ u, floor, y, w, mail }) {
    const finish = id % 3 === 1 ? 0x98948b : 0xb3ac9d
    draw(
      'lime',
      finish,
      u,
      (floor + y) * 0.5 - 0.151,
      0,
      w,
      y - floor + 0.302,
      w,
    )
    draw('trim', 0x5f5b52, u, y - 0.034, 0, w + 0.03, 0.043, w + 0.03)
    draw('lime', 0xbfb9ae, u, y + 0.022, 0, w + 0.089, 0.072, w + 0.089)
    draw('stone', stone, u, floor + 0.036, 0, w + 0.064, 0.462, w + 0.064)
    if (!mail) return
    const z = w * 0.5
    draw('trim', 0x4e4741, u, y - 0.157, z + 0.011, 0.191, 0.129, 0.033)
    draw('crest', 0xffffff, u, y - 0.157, z + 0.029, 0.171, 0.115, 1)
    const box = [0x794135, 0x545d54, 0x55534b, 0x6b6b69][id % 4]
    draw('trim', box, u, y - 0.395, z + 0.04, 0.29, 0.257, 0.094)
    draw('trim', 0x352e29, u, y - 0.305, z + 0.095, 0.255, 0.047, 0.018)
    draw('trim', 0xb2ada1, u, y - 0.284, z + 0.111, 0.263, 0.033, 0.053, 0.34)
    draw('trim', box, u, y - 0.426, z + 0.094, 0.271, 0.17, 0.032)
    // A small embossed postal mark, a pull tab and an intercom below.
    for (const h of [0.389, 0.41])
      draw('trim', 0xe0dbb9, u, y - h, z + 0.112, 0.062, 0.009, 0.005)
    draw('trim', 0xe0dbb9, u, y - 0.429, z + 0.112, 0.01, 0.045, 0.005)
    draw('trim', 0xaaa092, u + 0.106, y - 0.421, z + 0.119, 0.019, 0.031, 0.023)
    draw('trim', 0x383b39, u + 0.058, y - 0.635, z + 0.019, 0.096, 0.131, 0.047)
    draw('trim', 0xb4a992, u + 0.058, y - 0.664, z + 0.047, 0.058, 0.036, 0.019)
    if ((id % 3 === 1 && !green) || edge.length < 1.54) return
    const along = u > 0 ? u - 0.486 : u + 0.486
    const out = 0.375
    const x = edge.x + along * edge.c + out * edge.s,
      b = edge.z - along * edge.s + out * edge.c
    if (
      roadMargin(x, b) > -1.12 ||
      collides(x, b, 0.127) ||
      plantRoom(x, b) < 1.01 ||
      paddyLevel(x, b) !== undefined
    )
      return
    const root = ground(x, b)
    const clay = id % 3 ? 0x975d48 : 0x646c61
    draw('pot', clay, along, root + 0.096, out, 0.282, 0.339, 0.282)
    draw('pot', clay, along, root + 0.234, out, 0.327, 0.066, 0.327)
    draw('pot', 0x373024, along, root + 0.263, out, 0.285, 0.018, 0.285)
    draw(
      'leaves',
      0xd6d4a7,
      along,
      root + 0.418,
      out,
      0.495,
      0.469,
      0.492,
      0.046,
      0.34,
    )
    block(x, b, 0.29, 0.29, false, edge.r, 0.545)
  }
  if (edge.left) gate(edge.left)
  if (edge.right) gate(edge.right)
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i],
      { top, floor, post } = part
    const first = i === 0,
      last = i === parts.length - 1
    const gateLeft = first && edge.left
    const gateRight = last && edge.right
    const start =
      part.u -
      part.width * 0.5 -
      (first && edge.joinStart ? corner : 0) +
      (gateLeft ? gateLeft.w * 0.5 - 0.013 : 0)
    const end =
      part.u +
      part.width * 0.5 +
      (last && edge.joinEnd ? corner : 0) -
      (gateRight ? gateRight.w * 0.5 - 0.013 : 0)
    const width = end - start,
      u = (start + end) * 0.5
    if (!first && abs(top - parts[i - 1].top) > 0.09 && !green) {
      const y = post
      if (wall) {
        const width = style === 'brick' ? 0.117 : 0.144
        draw(
          'stone',
          stone,
          start,
          (floor + y) * 0.5,
          0,
          width,
          y - floor,
          0.411,
        )
        draw(
          'trim',
          style === 'stone' ? 0x8e8b7f : 0x535254,
          start,
          y + 0.027,
          0,
          width + 0.042,
          0.082,
          0.446,
        )
      } else if (!mesh) {
        draw(
          'cedar',
          timber,
          start,
          (floor + y) * 0.5,
          0.062,
          0.091,
          y - floor,
          0.063,
        )
        draw('trim', 0x46433f, start, y + 0.018, 0.023, 0.136, 0.044, 0.173)
        for (const dy of [0.24, 0.714])
          draw('trim', 0x796f5f, start, y - dy, 0.096, 0.029, 0.031, 0.013)
      }
    }
    if (wall) {
      const tiled = style !== 'stone'
      const sill =
        style === 'tile'
          ? top - 0.831
          : style === 'brick'
            ? top - 0.596
            : top - 0.046
      draw(
        'stone',
        stone,
        u,
        (floor + sill) * 0.5,
        0,
        width - 0.001,
        sill - floor,
        tiled ? 0.384 : 0.378,
      )
      if (tiled) {
        draw('lime', 0x868074, u, sill, 0, width - 0.003, 0.072, 0.41)
        if (style === 'brick')
          draw(
            'brick',
            0xb49478,
            u,
            (sill + top) * 0.5,
            0,
            width - 0.003,
            top - sill,
            0.331,
          )
        else {
          draw(
            'lime',
            id % 3 ? 0xe2ddca : 0xf4ecdf,
            u,
            (sill + top) * 0.5,
            0,
            width - 0.001,
            top - sill,
            0.328,
          )
          draw('trim', 0x837e70, u, top - 0.117, 0, width, 0.023, 0.35)
        }
        draw('trim', 0x393737, u, top - 0.045, 0, width + 0.004, 0.085, 0.427)
        // Small ceramic roof over the plaster: two pitches, a ridge, and
        // the visible noses of the round cover tiles on both sides.
        for (let s of [-1, 1]) {
          draw(
            'tile',
            0x919594,
            u,
            top + 0.018,
            s * 0.137,
            width + 0.003,
            0.069,
            0.301,
            s * 0.351,
          )
          const n = ceil(width / 0.223)
          for (let k = 0; k < n; k++)
            draw(
              'cap',
              pick(capTints),
              start + (width * (k + 0.5)) / n,
              top - 0.003,
              s * 0.223,
              0.116,
              0.11,
              0.156,
              s * 0.351,
            )
        }
        draw('trim', 0x555455, u, top + 0.108, 0, width + 0.006, 0.094, 0.142)
      } else {
        const n = ceil(width / 0.857)
        for (let k = 0; k < n; k++)
          draw(
            'lime',
            k % 2 ? 0xaaa595 : 0xa8a596,
            start + (width * (k + 0.5)) / n,
            sill + 0.026,
            0,
            width / n - 0.008,
            0.084,
            0.414,
          )
      }
      continue
    }
    const sill = green ? top - 0.996 : mesh ? top - 0.866 : top - 0.971
    draw(
      'stone',
      stone,
      u,
      (floor + sill) * 0.5,
      0,
      width - 0.001,
      sill - floor,
      green ? 0.427 : mesh ? 0.17 : 0.215,
    )
    draw(
      'lime',
      0xa7a49b,
      u,
      sill,
      0,
      width - 0.002,
      0.058,
      green ? 0.44 : mesh ? 0.191 : 0.23,
    )
    if (green) {
      const n = ceil(width / 0.833)
      for (let k = 0; k < n; k++) {
        const h = 0.827 + rnd() * 0.296
        draw(
          'leaves',
          pick(hedgeTints),
          start + (width * (k + 0.5)) / n,
          sill + h * 0.486,
          (rnd() - 0.5) * 0.08,
          (width / n) * 1.25,
          h,
          0.592 + rnd() * 0.179,
          (rnd() - 0.5) * 0.218,
          (rnd() - 0.5) * 0.52,
        )
        if (k > 0 && rnd() < 0.61) {
          // A second generation of growth, offset from the main planting.
          draw(
            'leaves',
            pick(hedgeTints),
            start + (width * (k + 0.092 * rnd())) / n,
            sill + 0.259,
            0.081 + rnd() * 0.047,
            0.68 + rnd() * 0.167,
            0.547 + rnd() * 0.225,
            0.498,
            0.17,
            rnd() * 0.72,
          )
        }
      }
      continue
    }
    if (mesh) {
      draw(
        'wire',
        id % 2 ? 0xb3d0ba : 0xe0ddce,
        u,
        sill + 0.448,
        0,
        width,
        0.806,
        1,
      )
      for (const y of [sill + 0.073, top - 0.015])
        draw('trim', paint, u, y, 0, width, 0.039, 0.041)
    } else {
      // Vertical burnt cedar is backed by two rails. Individual boards
      // differ slightly in tone and shrinkage; the coping sheds the rain.
      const n = ceil(width / 0.171)
      for (let k = 0; k < n; k++) {
        const h = 0.893 + 0.026 * rnd()
        draw(
          'cedar',
          rnd() < 0.41 ? pick(woodTints) : timber,
          start + (width * (k + 0.5)) / n,
          sill + 0.038 + h * 0.5,
          0.035,
          width / n - 0.007,
          h,
          0.029,
        )
      }
      for (const y of [sill + 0.21, top - 0.224])
        draw('cedar', timber, u, y, -0.006, width, 0.07, 0.057)
      draw('cedar', timber, u, top - 0.025, 0, width + 0.005, 0.064, 0.143)
      draw(
        'trim',
        id % 3 ? 0x484445 : 0x514537,
        u,
        top + 0.007,
        0,
        width + 0.01,
        0.022,
        0.159,
      )
    }
    function upright(at, h) {
      const w = mesh ? 0.047 : 0.091
      draw(
        mesh ? 'trim' : 'cedar',
        mesh ? paint : timber,
        at,
        (floor + h) * 0.5,
        -0.039,
        w,
        h - floor + 0.014,
        w,
      )
      draw('trim', paint, at, h + 0.011, -0.039, w + 0.014, 0.038, w + 0.014)
    }
    if (!gateLeft && !(first && edge.joinStart)) upright(start, post)
    if (last && !gateRight) upright(edge.length, top)
  }
}
export function buildPropertyEdges(layout, excluded) {
  const runs = plotEdges(layout, excluded)
  const batch = batches()
  for (const run of runs) fence(run, batch.draw(run))
  batch.finish()
  paveEntrances(runs)
  return runs
}
