import {
  T,
  group,
  scene,
  ground,
  mesh,
  box,
  line,
  cyl,
  ball,
  bake,
  sign,
  texture,
  cladding,
} from '../engine.js'
import { block } from '../collision.js'
import { tracks, huntSite, deck } from './site.js'

function frame(site) {
  const { x, z, yaw } = site,
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  return (u, v) => ({ x: x + c * u + s * v, z: z - s * u + c * v })
}
const soilBank = { ...tracks[1], ...frame(tracks[1])(-0.84, -0.18) }
const tree = frame(tracks[2])(1.18, 0)
const steps = frame({ ...deck, yaw: huntSite.yaw })(0, 1.13)
const level = (p) => ground(p.x, p.z)

// Drape each muddy print across the actual triangles of the mountain path.
// The paired hoof and dewclaw impressions are painted into a single stain.
function mud(p, site, rnd, rooted) {
  const w = rooted ? 1.24 : 1.07,
    d = rooted ? 1.5 : 2.04
  const map = texture(320, 512, (c, W, H) => {
    c.scale(W / w, H / d)
    const spot = (x, y, rx, ry, color, a = 0) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, a, 0, 2 * Math.PI)
      c.fill()
    }
    for (let i = 0; i < 9800; i++) {
      const x = rnd(),
        y = rnd(),
        edge = Math.hypot((x - 0.5) * 2, (y - 0.5) * 2)
      if (edge > 0.74 + 0.25 * rnd() + 0.12 * Math.sin(y * 23)) continue
      const size = 0.004 + rnd() ** 3 * 0.045
      spot(
        x * w,
        y * d,
        size,
        size * (0.52 + 0.49 * rnd()),
        ['#38272053', '#4d392964', '#67462e79', '#93694536', '#513c314b'][
          i % 5
        ],
      )
    }
    if (rooted) {
      for (let i = 0; i < 300; i++) {
        const a = rnd() * Math.PI * 2,
          r = rnd() * 0.41
        spot(
          w * 0.52 + r * Math.cos(a),
          d * 0.46 + r * Math.sin(a),
          0.074,
          0.048,
          '#35231e23',
          a,
        )
      }
      grain(c, W, H, rnd, 51)
      return
    }
    for (let i = 0; i < 7; i++) {
      c.save()
      const x = w * 0.5 + (i % 2 ? -0.126 : 0.126) + 0.06 * Math.sin(i),
        y = 0.29 + i * 0.24
      c.translate(x, y)
      c.rotate(i % 2 ? -0.25 + rnd() * 0.28 : 0.34 - rnd() * 0.34)
      c.scale(0.88 + rnd() * 0.18, 0.83 + rnd() * 0.21)
      c.translate(-x, -y)
      for (const s of [-1, 1]) {
        for (const [h, tint] of [
          [0.008, '#a57e54b8'],
          [0, '#583c2d'],
          [-0.004, '#241c18'],
        ]) {
          spot(x + s * 0.029, y + h, 0.026, 0.064, tint, -s * 0.15)
          spot(x + s * 0.058, y + 0.077 + h, 0.013, 0.019, tint, s * 0.22)
        }
        spot(x + s * 0.029, y + 0.012, 0.019, 0.039, '#3b2d25', -s * 0.15)
        spot(x + s * 0.029, y + 0.022, 0.02, 0.018, '#665241', -s * 0.15)
        for (let j = 0; j < 73; j++) {
          const a = rnd() * Math.PI * 2,
            r = 0.79 + rnd() * 0.41
          spot(
            x + s * (0.029 + 0.026 * r * Math.cos(a) + 0.008 * Math.sin(a)),
            y + 0.064 * r * Math.sin(a),
            0.002 + rnd() * 0.004,
            0.002 + rnd() * 0.004,
            j % 3 ? '#674a36b6' : '#301e19a4',
          )
        }
      }
      c.restore()
    }
    grain(c, W, H, rnd, 56)
  })
  const mat = new T.MeshLambertMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const geo = new T.PlaneGeometry(w, d, 14, 26).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position,
    toWorld = frame(site)
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, level(toWorld(pos.getX(i), pos.getZ(i))) - p.position.y + 0.012)
  geo.computeVertexNormals()
  mesh(p, geo, mat, 0, 0, 0).castShadow = false
}

function grain(c, w, h, rnd, power) {
  const image = c.getImageData(0, 0, w, h)
  for (let j = 0; j < image.data.length; j += 4) {
    const value = (rnd() + rnd() - 1) * power
    for (let k = 0; k < 3; k++) image.data[j + k] += value
  }
  c.putImageData(image, 0, 0)
}

// Weathered bark, damp earth rubbed onto its downhill side, and a few
// wiry guard hairs caught in one of the crevices.
function wornTree(stump, rnd) {
  const map = texture(384, 768, (c, w, h) => {
    c.fillStyle = '#665442'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1850; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        d = rnd() ** 2
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(
        x - 2,
        y + 42 * d,
        x + 8 * rnd() - 4,
        y - 96 * d,
        x - 8 * rnd() + 4,
        y - 193 * d,
      )
      c.lineWidth = 0.6 + 4 * rnd() ** 4
      c.strokeStyle = ['#34271ecf', '#a78e6c73', '#291f187a', '#8479647b'][
        i % 4
      ]
      c.stroke()
    }
    for (let i = 0; i < 8100; i++) {
      const u = rnd() + rnd() - 1,
        v = rnd() + rnd() - 1
      if (Math.hypot(u, v) > 0.98) continue
      const x = 0.816 * w + 92 * u,
        y = 0.687 * h + 70 * v - 13 * u + 5 * Math.sin(26 * u)
      c.fillStyle = ['#563f2eb5', '#422f2372', '#89624778', '#876b4b6c'][i % 4]
      c.beginPath()
      c.ellipse(
        x,
        y,
        1 + rnd() * rnd() * 9,
        0.6 + rnd() * 2.9,
        -0.26,
        0,
        2 * Math.PI,
      )
      c.fill()
    }
    grain(c, w, h, rnd, 67)
  })
  const bark = new T.MeshLambertMaterial({ map })
  const geo = new T.CylinderGeometry(0.145, 0.214, 2.55, 64, 21)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      a = Math.atan2(pos.getX(i), pos.getZ(i))
    const r =
      1 +
      0.025 * Math.sin(a * 16 + y) +
      0.023 * Math.sin(a * 27 - 1.2 * y) +
      0.016 * Math.sin(a * 4 + 3 * y)
    pos.setXYZ(
      i,
      pos.getX(i) * r,
      y + (y > 1.26 ? 0.042 * Math.cos(11 * a) + 0.048 * Math.cos(7 * a) : 0),
      pos.getZ(i) * r,
    )
  }
  geo.computeVertexNormals()
  mesh(stump, geo, bark, 0, 1.04, 0)
  for (let j = 0; j < 35; j++) {
    const a = -1.11 + 0.13 * rnd(),
      u = Math.sin(a),
      v = Math.cos(a)
    const y = 0.475 + rnd() * 0.025,
      h = 0.034 + 0.095 * rnd(),
      t = (rnd() - 0.34) * 0.04
    const tint = [0x25190e, 0x2b231c, 0x513e2e, 0xbe996c][j % 4]
    const A = [0.188 * u, y, 0.188 * v],
      B = [0.211 * u + 0.4 * t, y + h * 0.56, 0.211 * v + t * 0.4],
      C = [0.223 * u + t, y + h, 0.223 * v + t]
    line(stump, tint, A, B, 0.00123, 4)
    line(stump, tint, B, C, 0.00072, 4)
  }
}

function trailSigns(rnd, flags) {
  const signs = group(scene)
  const fines = texture(96, 96, (c, w, h) => {
    c.fillStyle = '#daccaf'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 400; j++) {
      c.fillStyle = j % 3 ? '#5d3e1b3b' : '#e9dfc89f'
      c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 4)
    }
    grain(c, w, h, rnd, 129)
  })
  const grit = new T.MeshLambertMaterial({ map: fines, vertexColors: true })
  const tones = [0x372822, 0x583d29, 0x654735, 0x82624a, 0x76533c]
  for (const [i, marker] of tracks.entries()) {
    const site = i === 1 ? soilBank : marker
    const p = group(signs, site.x, level(site), site.z, site.yaw),
      world = frame(site)
    const soil = (u, v) => level(world(u, v)) - p.position.y
    if (i < 2) mud(p, site, rnd, i === 1)
    const clods = group(p)
    for (let j = 0; j < (i === 1 ? 228 : 48); j++) {
      const a = rnd() * 6.28,
        k = i === 1 ? 0.18 + 0.91 * rnd() : 0.65 + 0.44 * rnd()
      const x = Math.cos(a) * 0.46 * k,
        z = Math.sin(a) * k * (i === 1 ? 0.59 : 0.8)
      const r = (0.008 + 0.079 * rnd() ** 3) * (i === 1 ? 1 : 0.21)
      ball(
        clods,
        tones[j % 5],
        x,
        soil(x, z) + 0.26 * r,
        z,
        r,
        0.61 * r,
        0.8 * r,
        i === 1 && j % 5 === 1,
      ).rotation.set(rnd(), a, rnd())
    }
    bake(clods).material = grit
    if (i === 1) {
      for (let j = 0; j < 13; j++) {
        const x = rnd() - 0.5,
          z = rnd() - 0.5,
          y = soil(x, z)
        const twig = [x, y + 0.035 + 0.055 * rnd(), z]
        const dx = rnd() * 0.31 - 0.155,
          dz = rnd() * 0.35 - 0.175
        line(
          p,
          0x936637,
          twig,
          [x + dx, soil(x + dx, z + dz) + 0.01, z + dz],
          0.009,
        )
        line(
          p,
          0xb19263,
          twig,
          [x - dx * 0.5, soil(x - dx * 0.5, z - dz * 0.5), z - dz * 0.5],
          0.006,
        )
        ball(
          p,
          0x77722c,
          x - 0.041,
          y + 0.06,
          z,
          0.05,
          0.013,
          0.022,
        ).rotation.y = j * 2.7
      }
    }
    // Splintered stump with a rubbed, mud-darkened band at shoulder height.
    if (i === 2) {
      const stump = group(p, 1.18, soil(1.18, 0), 0)
      wornTree(stump, rnd)
      cyl(stump, 0x836045, 0, 2.33, 0, 0.1, 0.31, 0.144, 16)
      for (let j = 0; j < 42; j++) {
        const a = j * 2.4,
          c = Math.cos(a),
          s = Math.sin(a),
          h = 2.27 + rnd() * 0.34
        line(
          stump,
          tones[j % 5],
          [0.14 * c, 2, 0.14 * s],
          [0.127 * c, h, 0.127 * s],
          0.011,
        )
        if (j % 4 === 0)
          line(
            stump,
            0x463628,
            [0.11 * c, 0.58, 0.11 * s],
            [0.39 * c, -0.06, 0.39 * s],
            0.059,
          )
      }
      line(stump, 0x5b4b38, [0, 1.56, 0], [0.49, 2.12, -0.2], 0.083)
      line(stump, 0x594732, [0.44, 2.06, -0.2], [0.53, 2.45, -0.16], 0.048)
    }
    const offset = i === 1 ? 0.38 : 0.94
    const tag = group(p, offset, soil(offset, 0.36), 0.36)
    cyl(tag, 0x694734, 0, 0.31, 0, 0.019, 0.7)
    cyl(tag, 0xe36f2e, 0, 0.59, 0, 0.022, 0.074)
    flags.push(group(tag, 0, 0.61, 0))
  }
  bake(signs)
  for (const flag of flags) {
    box(flag, 0xc65124, 0.097, -0.026, 0, 0.2, 0.05, 0.005)
    box(flag, 0xeba344, 0.117, -0.072, 0, 0.219, 0.027, 0.004).rotation.z =
      -0.22
    bake(flag)
  }
  return signs
}

function platform() {
  const p = group(scene, deck.x, level(huntSite), deck.z, huntSite.yaw)
  const cedar = cladding('boards', 1.2, 1.48, 0xb59066)
  const rails = cladding('boards', 1.94, 0.49, 0xa58d6c)
  const dark = 0x523827,
    timber = 0x795d45,
    iron = 0x464347
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 1.015 * s,
        z = 0.704 * t
      box(p, cedar, x, 0.38, z, 0.137, 3.1, 0.137)
      box(p, dark, x, 1.954, z, 0.15, 0.06, 0.15)
      box(p, iron, x, 0.78, z, 0.15, 0.15, 0.15)
      for (const y of [0.74, 0.84, 1.43])
        cyl(p, iron, x, y, z + 0.077 * t, 0.018, 0.026, 0.018, 7).rotation.x =
          1.57
    }
    box(p, timber, 0, 0.774, 0.69 * s, 2.28, 0.159, 0.128)
    line(p, dark, [-0.96, -0.22, 0.7 * s], [0.96, 0.766, 0.7 * s], 0.06)
    for (const y of [1.41, 1.89]) {
      box(p, rails, 0, y, -0.745, 2.23, 0.093, 0.085)
      box(p, dark, 1.03 * s, y, 0, 0.097, 0.091, 1.49)
      box(p, rails, 0.77 * s, y, 0.714, 0.59, 0.103, 0.092)
    }
    line(p, timber, [0.445 * s, 0.85, 0.734], [0.445 * s, -0.027, 1.38], 0.056)
    line(p, dark, [0.445 * s, 1.9, 0.734], [0.445 * s, 1.02, 1.38], 0.046)
    line(p, timber, [0.445 * s, -0.44, 1.38], [0.445 * s, 1.04, 1.38], 0.048)
  }
  box(p, cedar, 0, 0.907, 0, 2.065, 0.106, 1.49)
  for (let i = 0; i < 4; i++)
    box(p, cedar, 0, 0.76 - i * 0.203, 0.854 + i * 0.142, 0.98, 0.067, 0.194)
  box(p, dark, 0.744, 1.63, 0.804, 0.61, 0.253, 0.057)
  sign(
    p,
    '西の見晴台',
    0.744,
    1.631,
    0.834,
    0.573,
    0.221,
    '#2d473e',
    '#ffeac1',
    false,
  )
  bake(p)
  return p
}

export function createTrail() {
  block(tree.x, tree.z, 0.41, 0.41, false, 0, 2.59)
  block(deck.x, deck.z, 2.18, 1.54, false, huntSite.yaw, 2.3)
  block(steps.x, steps.z, 0.94, 0.64, false, huntSite.yaw, 1.8)
  const flags = []
  let trail,
    stand,
    seed = 37193
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const details = [
    [tracks[0], 0.92, 1.83, 2.77, 0.016],
    [soilBank, -0.64, 1.14, 1.65, 0.04],
    [{ ...tracks[2], ...tree }, -0.81, 0.45, 0.839, 0.525],
  ]
  return {
    inspect(i, camera, hero, draw) {
      const [p, u, v, h, focus] = details[i]
      const origin = frame(p)(u, v)
      const before = camera.clone(false),
        present = hero.visible
      try {
        const w = innerWidth,
          hg = innerHeight,
          wide = w > hg
        hero.visible = false
        camera.fov = 54
        camera.zoom = 1
        camera.position.set(origin.x, level(p) + h, origin.z)
        camera.lookAt(p.x, level(p) + focus, p.z)
        // The text sits below the photograph on a phone and to its right
        // on wider screens. Never put the detail under the reading panel.
        camera.setViewOffset(
          w,
          hg,
          wide ? w * 0.211 : 0,
          wide ? 0 : hg * 0.17,
          w,
          hg,
        )
        camera.updateMatrixWorld()
        draw()
      } finally {
        hero.visible = present
        camera.copy(before, false)
        camera.updateMatrixWorld()
      }
    },
    update(player, stage, time) {
      const d = Math.hypot(player.x - huntSite.x, player.z - huntSite.z)
      if (d < 105) stand ??= platform()
      if (d < 78) trail ??= trailSigns(rnd, flags)
      if (stand) stand.visible = d < 105
      if (!trail) return
      trail.visible = d < 78
      if (trail.visible)
        for (const [i, flag] of flags.entries()) {
          flag.rotation.y =
            0.27 * Math.sin(time * 3.2 + i) + 0.16 * Math.sin(time * 8)
          flag.rotation.z =
            (i === stage ? -0.25 : -0.46) + 0.12 * Math.cos(time * 5 + i)
        }
    },
  }
}
