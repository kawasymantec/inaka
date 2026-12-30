// Four dry gaps between the mapped farmhouses, lanes and paddies. These
// outbuildings and the equipment inside are an interpretation of local use.
import {
  T,
  scene,
  ground,
  group,
  mesh,
  box,
  cyl,
  line,
  bake,
  photo,
  texture,
} from './engine.js'
import { adjustGround } from './terrain.js'
import { shadeGround } from './groundShade.js'
import { block, overhang, riverMargin, roadMargin } from './collision.js'
import { implementsInBay, bayPositions } from './farmMachines.js'
import { stockBarn } from './farmSupplies.js'
import { reserveGround } from './planting.js'

export const farmLots = new Set([
  1219538123, 1219538146, 1219538167, 1219537882, 1219537897,
])
const { sin, cos, abs, max, min, floor, ceil, hypot, PI } = Math
export const pads = [
  // x,z, front bearing, clear width and depth, tie beam height, ridge rise
  [-0.7, -149.15, 2.90459, 9.4, 7.7, 3.27, 1.72],
  [-174.31, -395.9, -1.17799, 9.4, 7.7, 3.47, 1.57],
  [-317.31, -426.63, 2.11882, 7.7, 7.1, 3.18, 1.51],
  [-273.31, -1101.05, -1.59012, 9.4, 7.7, 3.32, 1.99],
]
export const barnDoors = pads.map(([x, z, r, , d]) => ({
  x: x + sin(r) * (d * 0.5 + 0.9),
  z: z + cos(r) * (d * 0.5 + 0.9),
  yaw: r,
}))
// Paper calendar pinned above the bench on the rear wall.
export const calendars = pads.map(([x, z, r, , d]) => ({
  x: x + cos(r) * 0.521 + sin(r) * (0.22 - d * 0.5),
  z: z - sin(r) * 0.521 + cos(r) * (0.22 - d * 0.5),
}))
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Set a level working floor just behind the sill. The full collision
// surface is the walking mesh, including the slope down to the street.
export function gradeFarmyards(mask) {
  for (const [x, z, r, w, d] of pads) {
    const c = cos(r),
      s = sin(r)
    reserveGround(x + s * 0.26, z + c * 0.26, r, w + 0.264, d + 0.692, 'stone')
    // A tractor needs an open run from the sliding doors to the lane.
    // On the steeper cross slope, take a deeper cut behind the shed to
    // keep the approach shallow. The road triangles stay untouched.
    const lead = d * 0.5 + 3.61
    reserveGround(x + s * lead, z + c * lead, r, 5.38, 7.22)
    const sill = ground(x + s * d * 0.5, z + c * d * 0.5)
    const lane = ground(x + s * (lead - 0.41), z + c * (lead - 0.41))
    const slope = smooth((abs(sill - lane) - 0.38) / 0.238)
    const base = ground(x + s * d * 0.4, z + c * d * 0.4)
    const y = base + slope * (sill + 0.274 * (lane - sill) - base)
    const reach = 4.25
    for (let i = floor(x) - 12; i <= ceil(x) + 12; i++)
      for (let j = floor(z) - 12; j <= ceil(z) + 12; j++) {
        const u = c * (i - x) - s * (j - z),
          v = s * (i - x) + c * (j - z)
        const outside = hypot(
          max(0, abs(u) - w * 0.5),
          max(0, abs(v) - d * 0.5),
        )
        const k = i + 800 + 1401 * (j + 1400)
        const drive =
          v > d * 0.5
            ? smooth((3.21 - abs(u)) / 0.856) *
              smooth((lead + 3.71 - v) / 1.573)
            : 0
        if (outside >= reach && !drive) continue
        const dry = -roadMargin(i, j)
        const clear = min(dry - 1.47, -riverMargin(i, j) - 3.2)
        const prev = mask[k]
        if (drive && dry > 0.231)
          mask[k] = max(
            prev,
            Math.round(217 * drive * smooth((dry - 0.231) / 0.87)),
          )
        if (clear <= 0) continue
        const apron =
          smooth((reach - outside) / (reach - 1.42)) * smooth(clear / 0.86)
        const influence =
          apron *
          (1 - smooth((prev - 145) / 107) * smooth((outside - 1.32) / 0.79))
        if (!influence) continue
        adjustGround(i, j, (y - ground(i, j)) * influence)
        mask[k] = max(mask[k], Math.round(255 * apron))
      }
  }
}

export function buildFarmyards() {
  for (const [i, [x, z, r, w, d, h, rise]] of pads.entries()) {
    const c = cos(r),
      s = sin(r),
      y = ground(x, z)
    const support = (u, v, width, depth, height, turn = 0) => {
      block(
        x + c * u + s * v,
        z - s * u + c * v,
        width,
        depth,
        false,
        r + turn,
        height,
      )
    }
    const roof = (u, v, width, depth, low, high, turn = 0) => {
      overhang(
        x + c * u + s * v,
        z - s * u + c * v,
        width,
        depth,
        r + turn,
        y + low,
        y + high,
      )
    }
    function layer(distance) {
      const g = group(scene, x, y, z, r)
      g.userData.tile = [x, z, distance]
      return g
    }
    const frame = layer(163),
      close = layer(49)
    const rng = sequence(7863 + i * 919)
    barn(frame, close, support, roof, w, d, h, rise, i, rng)
  }
}

// Keep the grain running along each piece of timber, including the braces.
// The packed mesh keeps the index order of the originals in engine.bake.
let cedar, steel
function woodBatch(g, rnd) {
  const uv = []
  g.traverse((o) => {
    if (!o.isMesh) return
    const { normal, uv: coords } = o.geometry.attributes
    const { x, y, z } = o.scale,
      du = rnd(),
      dv = rnd()
    for (let j = 0; j < normal.count; j++) {
      const w = abs(normal.getX(j)) > 0.5 ? z : x,
        h = abs(normal.getY(j)) > 0.5 ? z : y
      const u = coords.getX(j) * w,
        v = coords.getY(j) * h
      uv.push(du + (w > h ? v : u) / 1.48, dv + (w > h ? u : v) / 2.74)
    }
  })
  const o = bake(g)
  g.clear()
  g.add(o)
  o.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cedar ??= new T.MeshLambertMaterial({
    map: photo('m2').map,
    vertexColors: true,
  })
  o.material = cedar
}
function squared(p, t, a, b, w, h = w) {
  const v = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(v)
  v.addScaledVector(d, 0.5)
  const o = box(p, t, v.x, v.y, v.z, d.length(), h, w)
  o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize())
  return o
}
const steelBlue = 0x57636a,
  iron = 0x46423c,
  curb = 0x777670
const grain = [0xf1e3ce, 0xbcb4a4, 0xd7ccba, 0xdcc8af, 0xe3dcd4]
function sheetMaterial() {
  // Rolling marks, sun-bleached patches, fasteners and the stains that
  // follow gravity from their holes. One image serves all the corrugations.
  const tex = texture(512, 512, (ctx, w, h) => {
    const rand = sequence(8136)
    const pic = ctx.createImageData(w, h)
    for (let x = 0; x < w; x++) {
      const stripe = rand() * 13 - 6
      for (let y = 0; y < h; y++) {
        const k = (x + y * w) * 4
        const dull =
          sin(0.06136 * x + 0.986 * sin(0.02454 * y)) * 0.5 +
          sin(0.01227 * y + 0.02454 * x)
        const n = 215 + stripe + 14 * dull + 34 * (rand() - 0.5)
        pic.data[k] = n - 2
        pic.data[k + 1] = n
        pic.data[k + 2] = n + 2
        pic.data[k + 3] = 255
      }
    }
    ctx.putImageData(pic, 0, 0)
    for (let i = 0; i < 207; i++) {
      const x = rand() * 512,
        y = i < 99 ? 486 + rand() * 26 : rand() * 512
      ctx.fillStyle = rand() < 0.14 ? '#a36339e3' : '#92452d5e'
      for (let j = 0; j < 27; j++)
        ctx.fillRect(
          x + 7 * rand(),
          y + 27 * rand(),
          0.2 + 1.4 * rand(),
          1 + 21 * rand(),
        )
    }
    for (let x = 24; x < 512; x += 64)
      for (let y = 36; y < 512; y += 128) {
        ctx.fillStyle = '#514943'
        ctx.fillRect(x, y, 4.2, 3.8)
        ctx.fillStyle = '#dedad4'
        ctx.fillRect(x + 0.4, y + 0.4, 3, 1.4)
        ctx.fillStyle = '#5125104a'
        ctx.fillRect(x + 0.6, y + 3.8, 2, rand() * 44)
      }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return new T.MeshPhongMaterial({
    map: tex,
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 13,
    specular: 0x1b1814,
  })
}
function sheetRoof(frame, w, d, h, rise, i, rnd) {
  const pitch = rise / (w * 0.5),
    run = w * 0.5 + 0.61,
    high = h + rise + 0.17
  const pos = [],
    uv = [],
    tint = [],
    ids = []
  const length = d + 1.68,
    rows = i === 1 ? 8 : 10
  const roofColor = [0x858c91, 0x88726b, 0x5f7888, 0x869399][i]
  for (const side of [-1, 1]) {
    for (let j = 0; j < rows; j++) {
      const mat = new T.Color(roofColor).multiplyScalar(0.83 + 0.28 * rnd())
      const n = 6 * 7
      for (let k = 0; k <= n; k++) {
        const v = k / n,
          z = ((j + v) * length) / rows - d * 0.5 - 0.66
        const crest = (i === 1 ? 0.036 : 0.022) * cos((k * PI) / 3)
        const at = pos.length / 3
        for (let m = 0; m <= 1; m++) {
          pos.push(side * m * run, high + crest - pitch * run * m, z)
          uv.push((j + v) * 0.5, 1 - m)
          tint.push(mat.r, mat.g, mat.b)
        }
        if (k) {
          if (side > 0) ids.push(at - 2, at, at - 1, at - 1, at, at + 1)
          else ids.push(at - 2, at - 1, at, at - 1, at + 1, at)
        }
      }
    }
    const edge = side * run,
      y = high - pitch * run
    const fascia = side === 1 ? iron : steelBlue
    box(frame, fascia, edge, y - 0.074, 0.18, 0.076, 0.123, length + 0.04)
    for (const v of [-d * 0.5 - 0.62, d * 0.5 + 1]) {
      squared(
        frame,
        0x544a41,
        [0, high - 0.062, v],
        [edge, y - 0.062, v],
        0.104,
        0.184,
      )
    }
    // Galvanised gutters, both downpipes and their wall ties.
    line(
      frame,
      steelBlue,
      [edge, y - 0.151, -d * 0.5 - 0.68],
      [edge, y - 0.151, d * 0.5 + 1],
      0.071,
      10,
    )
    const z = d * 0.5 - 0.215,
      x = side * (w * 0.5 + 0.164)
    line(frame, iron, [edge, y - 0.151, z], [x, y - 0.542, z], 0.054, 10)
    cyl(frame, iron, x, (y - 0.48) / 2, z, 0.053, y - 0.5)
    for (const height of [0.69, 1.72, y - 0.56])
      cyl(frame, 0x94938b, x, height, z, 0.063, 0.043)
  }
  const roof = new T.BufferGeometry()
  roof.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  roof.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  roof.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  roof.setIndex(ids)
  roof.computeVertexNormals()
  steel ??= sheetMaterial()
  mesh(frame, roof, steel, 0, 0, 0)
  box(frame, 0x494d4e, 0, high + 0.014, 0.18, 0.381, 0.132, length + 0.082)
}

function garageFloor(w, d, { tractor, other, planter }, variant) {
  // Scuffs, stepped-on straw and wheel prints are in metres. Paint once,
  // using the same parking transforms and contact patches as the models.
  const worn = texture(512, 512, (a) => {
    const rnd = sequence(8111 + 983 * variant)
    a.fillStyle = '#dedbd1'
    a.fillRect(0, 0, 512, 512)
    a.translate(256, 256)
    a.scale(49, 49)
    function shadow(x, z, width, length, color) {
      a.save()
      a.translate(x, z)
      a.scale(width, length)
      const brush = a.createRadialGradient(0, 0, 0, 0, 0, 1)
      brush.addColorStop(0, color)
      brush.addColorStop(1, '#231d1100')
      a.fillStyle = brush
      a.fillRect(-1, -1, 2, 2)
      a.restore()
    }
    function crack(x, z, dx, dz, n) {
      a.strokeStyle = '#493d3078'
      a.lineWidth = 0.015
      a.beginPath()
      a.moveTo(x, z)
      for (let k = 0; k < n; k++) {
        x += dx + (rnd() - 0.5) * 0.155
        z += dz + (rnd() - 0.5) * 0.155
        a.lineTo(x, z)
      }
      a.stroke()
    }
    for (let k = 0; k < 69; k++)
      shadow(
        9 * rnd() - 4.5,
        8 * rnd() - 4,
        0.18 + rnd(),
        0.26 + 1.41 * rnd(),
        rnd() < 0.47 ? '#87674742' : '#fffaf47e',
      )
    const b = d * 0.5
    for (let k = -2; k <= 2; k++)
      crack(k * 1.72, b + 0.5, 0.014, -0.105, 9 + 17 * rnd())
    for (let k = -1; k <= 1; k++) {
      a.fillStyle = '#5148379e'
      a.fillRect(-5, 2.41 * k, 10, 0.018)
      a.fillStyle = '#f9eee77c'
      a.fillRect(-5, 2.41 * k + 0.022, 10, 0.014)
    }
    for (const side of [-1, 1])
      shadow(side * w * 0.494, 0, 0.47, 8, '#190f0ae5')
    shadow(0, -b + 0.1, 8, 1.016, '#2e2012fc')
    shadow(-0.403, -b + 0.59, 2.07, 0.86, '#292520de')
    shadow(-2.484, -b + 0.619, 0.84, 0.681, '#221c17f5')
    shadow(2.219, -b + 0.619, 1.684, 0.749, '#282216e8')
    for (const [pose, wheels] of [
      [tractor, true],
      [other, false],
    ]) {
      const [x, z, r] = pose
      a.save()
      a.translate(x, z)
      a.rotate(-r)
      shadow(
        0,
        -0.251,
        1.38,
        wheels ? 2.915 : planter ? 2.292 : 1.54,
        '#11100ffa',
      )
      if (wheels) shadow(0, -1.978, 1.447, 0.872, '#231d14cb')
      for (let k = 0; k < 8; k++) {
        const X = (rnd() - 0.5) * 0.957,
          Z = (rnd() - 0.5) * 2.94
        shadow(X, Z, 0.05 + 0.23 * rnd(), 0.06 + 0.22 * rnd(), '#463222bd')
      }
      const tracks = wheels
        ? [
            [0.894, 0.61],
            [-0.773, 0.625],
          ]
        : planter
          ? [
              [0.742, 0.471],
              [-0.411, 0.576],
            ]
          : [[0.171, 0.292]]
      for (const [axle, half] of tracks)
        for (const side of [-1, 1]) {
          const u = half * side,
            radius = wheels ? 0.216 : 0.111
          shadow(u, axle, radius * 2.6, radius * 2.97, '#17130ffc')
          shadow(u, axle, radius, radius * 1.2, '#0b0804fc')
          for (let t = axle; t < 5; t += wheels ? 0.203 : 0.182) {
            const px = u + 0.112 * sin(0.497 * (t - axle))
            if (rnd() < 0.13) continue
            for (const s of [-1, 1]) {
              a.save()
              a.translate(px, t + 0.024 * s)
              a.rotate(s * 0.48)
              a.fillStyle = rnd() < 0.514 ? '#76513b79' : '#54413235'
              a.fillRect(
                s > 0 ? 0 : -radius,
                0,
                radius * (0.67 + 0.35 * rnd()),
                0.044,
              )
              a.restore()
              a.fillStyle = '#6041287d'
              for (let k = 0; k < 6; k++)
                a.fillRect(
                  px + (0.5 - rnd()) * 0.38,
                  t + 0.119 * rnd(),
                  0.008 + 0.028 * rnd(),
                  0.011 + 0.038 * rnd(),
                )
            }
          }
        }
      a.restore()
    }
    for (let k = 0; k < 176; k++) {
      const x = (rnd() - 0.5) * w,
        z = (rnd() - 0.5) * d
      if (Math.abs(x) < 3.1 && rnd() < 0.85) continue
      a.save()
      a.translate(x, z)
      a.rotate(PI * rnd())
      a.fillStyle = rnd() < 0.49 ? '#796841ba' : '#fbdf88bd'
      a.fillRect(0, 0, 0.036 + rnd() * 0.187, 0.007 + 0.012 * rnd())
      a.restore()
    }
  })
  const mat = new T.MeshLambertMaterial({
    map: photo('land0').map,
    vertexColors: true,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.bayWear = { value: worn }
    shader.vertexShader =
      'varying vec2 bayUv;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bayUv=.5+vec2(position.x,-position.z-.265)*(49./512.);`,
      )
    shader.fragmentShader =
      'varying vec2 bayUv;uniform sampler2D bayWear;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      diffuseColor.rgb=(diffuseColor.rgb*.97+vec3(.042,.042,.038))*texture2D(bayWear,bayUv).rgb;`,
      )
  }
  return shadeGround(mat)
}
function slab(frame, w, d, poses, variant) {
  const geo = new T.PlaneGeometry(w + 0.16, d + 0.62, 18, 15)
  const { position, uv } = geo.attributes
  geo.rotateX(-PI * 0.5)
  const color = []
  for (let j = 0; j < position.count; j++) {
    const x = position.getX(j),
      z = position.getZ(j) + 0.265
    const border = min(w * 0.5 - abs(x), d * 0.5 + z)
    const tone =
      0.43 + 0.25 * smooth(border / 0.57) + 0.52 * smooth((z + 0.44 * d) / d)
    uv.setXY(j, x * 0.4, z * 0.41)
    color.push(tone, tone * 0.979, tone * 0.91)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const concrete = garageFloor(w, d, poses, variant)
  mesh(frame, geo, concrete, 0, 0.013, 0.265).castShadow = false
  for (let j = -1; j <= 1; j++)
    box(frame, 0x585851, j * 2.58, 0.013, 0.281, 0.011, 0.003, d + 0.6)
  box(frame, 0x7a756b, 0, 0.001, d * 0.5 + 0.578, w + 0.16, 0.023, 0.04)
}

function barn(frame, close, support, roof, w, d, h, rise, i, rnd) {
  const a = w * 0.5,
    b = d * 0.5,
    span = [5.61, 5.21, 5.05, 5.99][i]
  const wood = group(frame),
    tone = () => grain[floor(rnd() * grain.length)]
  const poses = bayPositions(i)
  slab(frame, w, d, poses, i)
  implementsInBay(frame, support, roof, i, poses)
  stockBarn(close, wood, support, w, d, h, i)
  // Japanese post and beam construction. Tie beams span the full aisle.
  // The exposed king posts, braces and purlins carry the lighter steel skin.
  for (let j = 0; j <= 4; j++) {
    const v = (j * 0.5 - 1) * b
    box(wood, tone(), 0, h - 0.142, v, w + 0.16, 0.252, 0.155)
    const peak = h + rise - 0.054
    box(wood, tone(), 0, h + rise * 0.5, v, 0.141, rise, 0.144)
    for (const side of [-1, 1]) {
      box(wood, tone(), side * (a - 0.074), h * 0.5, v, 0.187, h, 0.177)
      squared(
        wood,
        tone(),
        [side * (a - 0.06), h - 0.92, v],
        [side * (a - 1.032), h - 0.23, v],
        0.115,
        0.114,
      )
      squared(
        wood,
        tone(),
        [side * (a + 0.54), h - (0.54 * rise) / a, v],
        [0, peak + 0.115, v],
        0.131,
        0.173,
      )
      squared(
        wood,
        tone(),
        [0, h - 0.05, v],
        [side * a * 0.57, h + rise * 0.432, v],
        0.113,
        0.12,
      )
    }
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * (a + 0.34) * 0.25
    box(
      wood,
      tone(),
      x,
      h + rise * (1 - abs(x) / a) + 0.077,
      0.18,
      0.109,
      0.118,
      d + 1.64,
    )
  }
  // Overlapping, silvered weatherboards. High open vents on the sides
  // keep daylight and a glimpse of the fields behind the machinery.
  const courses = 16,
    step = (h - 0.209) / courses
  for (const side of [-1, 1]) {
    box(frame, curb, side * a, 0.12, 0, 0.205, 0.24, d)
    support(side * a, 0, 0.239, d, h)
    for (let j = 0; j < courses; j++) {
      const y = 0.206 + (j + 0.5) * step
      const vent = j >= 10 && j <= 13
      for (const u of vent ? [-1, 1] : [0]) {
        const board = box(
          wood,
          tone(),
          side * (a + 0.038),
          y,
          u * d * 0.375,
          0.041,
          step + 0.019,
          vent ? d * 0.25 : d + 0.119,
        )
        board.rotation.z = side * 0.084
      }
    }
    for (let j = -3; j <= 3; j++)
      box(
        wood,
        tone(),
        side * (a + 0.021),
        0.204 + 12 * step,
        (j * d) / 12,
        0.106,
        4 * step,
        0.053,
      )
    for (let j = 0; j <= 3; j++) {
      const y = 0.205 + (10 + j + 0.49) * step
      box(
        wood,
        tone(),
        side * (a + 0.032),
        y,
        0,
        0.11,
        0.084,
        d * 0.5,
      ).rotation.z = side * 0.41
    }
    const leaf = a - span * 0.5,
      u = side * (a - leaf * 0.5)
    support(u, b, leaf, 0.38, h)
    // Two sliding doors resting against the jambs. Show the overhead
    // running rail and steel rollers, including their cast shadows.
    box(wood, tone(), u, h * 0.47, b - 0.036, leaf, h * 0.93, 0.079)
    const gate = group(wood, u, 0, b + 0.116)
    for (let j = 0; j < 10; j++)
      box(
        gate,
        tone(),
        ((j + 0.5) / 10 - 0.5) * leaf,
        h * 0.472,
        0,
        leaf / 10 - 0.006,
        h * 0.89,
        0.076,
      )
    for (const k of [-1, 1])
      box(
        gate,
        tone(),
        k * (leaf * 0.5 - 0.053),
        h * 0.468,
        0.048,
        0.098,
        h * 0.906,
        0.062,
      )
    for (let j = 0; j < 3; j++)
      box(gate, tone(), 0, 0.19 + j * h * 0.416, 0.052, leaf, 0.102, 0.057)
    box(
      frame,
      iron,
      u - side * (leaf * 0.5 - 0.139),
      1.05,
      b + 0.22,
      0.073,
      0.31,
      0.065,
    )
    for (const k of [-1, 1])
      box(
        frame,
        iron,
        u + k * leaf * 0.34,
        h - 0.24,
        b + 0.133,
        0.061,
        0.212,
        0.12,
      )
    box(
      frame,
      0x4a4745,
      side * span * 0.5,
      h * 0.462,
      b,
      0.121,
      h * 0.926,
      0.174,
    )
  }
  box(frame, iron, 0, h - 0.21, b + 0.14, w + 0.18, 0.109, 0.112)
  box(
    frame,
    0x77716c,
    0,
    h - 0.13,
    b + 0.208,
    w + 0.35,
    0.061,
    0.39,
  ).rotation.x = 0.12
  box(frame, curb, 0, 0.115, -b, w, 0.26, 0.177)
  for (let j = 0; j < courses; j++)
    box(
      wood,
      tone(),
      0,
      0.209 + (j + 0.5) * step,
      -b - 0.064,
      w,
      0.014 + step,
      0.047,
    ).rotation.x = 0.086
  for (let j = -2; j <= 2; j++)
    box(wood, tone(), (a * j) / 3, h * 0.5, -b + 0.036, 0.128, h, 0.152)
  support(0, -b, w, 0.226, h)
  // At the end of the shed, short horizontal courses follow the gable.
  for (const v of [b, -b]) {
    const num = ceil(rise / 0.171),
      pitch = rise / num
    for (let j = 0; j < num; j++) {
      const y = h + pitch * (j + 0.315)
      box(
        wood,
        tone(),
        0,
        y,
        v + Math.sign(v) * 0.109,
        w * (1 - j / num) + 0.033,
        pitch + 0.043,
        0.066,
      )
    }
    for (const k of [-1, 0, 1]) {
      const high = rise * (1 - abs(k) * 0.42)
      box(
        wood,
        tone(),
        a * k * 0.42,
        h + high * 0.5,
        v + Math.sign(v) * 0.155,
        0.112,
        high,
        0.089,
      )
    }
  }
  // Screened attic vent beneath the ridge, with a small rain cap.
  const vent = i % 2 ? 1.63 : 1.037
  box(frame, 0x1e1d18, 0, h + 0.583, b + 0.205, vent, 0.524, 0.025)
  for (let j = 0; j < 5; j++)
    box(
      wood,
      tone(),
      0,
      h + 0.372 + 0.102 * j,
      b + 0.242,
      vent,
      0.068,
      0.1,
    ).rotation.x = 0.382
  for (const s of [-1, 1])
    box(wood, tone(), s * vent * 0.5, h + 0.588, b + 0.242, 0.083, 0.595, 0.101)
  box(
    frame,
    steelBlue,
    0,
    h + 0.883,
    b + 0.272,
    vent + 0.179,
    0.036,
    0.264,
  ).rotation.x = 0.135
  roof(0, 0.176, w + 1.16, d + 1.65, h - 0.31, h + rise + 0.22)
  sheetRoof(frame, w, d, h, rise, i, rnd)
  woodBatch(wood, rnd)
  bake(frame)
}
