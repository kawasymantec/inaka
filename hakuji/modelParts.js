// Batch all armour plates, fasteners and trim that move with one bone into
// one indexed draw. Separate emissive batches let the control room dim the suit.
import * as T from 'three'
import { retainTexture } from './releaseSet.js'
import { finish } from './finishes.js'
export const PI = Math.PI,
  tau = 2 * PI,
  V = T.Vector3
export const clamp = (x) => Math.max(0, Math.min(1, x))
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function rig(map, name) {
  const root = new T.Group()
  root.name = name
  const flat = new T.MeshPhongMaterial({
    vertexColors: true,
    map: map ?? null,
    specular: 0x747586,
    shininess: 52,
  })
  const metal = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x737387,
    shininess: 31,
  })
  if (name.startsWith('白磁一号')) {
    const cockpit = name.includes('操縦席')
    finish(flat, true, cockpit ? 2.61 : 0.64)
    finish(metal, false, cockpit ? 3.45 : 0.83)
    metal.specular.setHex(0x9694a0)
    metal.shininess = 73
    flat.specular.setHex(0xc7cad2)
    flat.shininess = 116
  }
  const bright = new T.MeshBasicMaterial({ vertexColors: true })
  let skin
  const batches = new Map(),
    transform = new T.Matrix4(),
    rot = new T.Quaternion(),
    normal = new T.Matrix3()
  const cube = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 16, 10)
  const vec = new V(),
    up = new V(0, 1, 0),
    tones = new Map()
  function emit(
    parent,
    geo,
    tint,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    angles = null,
    atlas = 0,
  ) {
    const lit = tint < 0
    if (atlas === 'skin')
      skin ??= new T.MeshPhongMaterial({
        vertexColors: true,
        specular: 0x191416,
        shininess: 16,
      })
    const mat = lit ? bright : atlas === 'skin' ? skin : atlas ? flat : metal
    if (!batches.has(parent)) batches.set(parent, new Map())
    const draws = batches.get(parent)
    if (!draws.has(mat))
      draws.set(mat, {
        indices: [],
        channels: { position: [], normal: [], color: [], uv: [] },
      })
    const { indices, channels: b } = draws.get(mat)
    const { position: p, normal: n, uv } = geo.attributes
    const first = b.position.length / 3
    if (!tones.has(tint)) tones.set(tint, new T.Color(Math.abs(tint)))
    const c = tones.get(tint),
      facet = geo.attributes.glint
    if (angles?.isQuaternion) rot.copy(angles)
    else if (angles) rot.setFromEuler(new T.Euler(...angles))
    else rot.identity()
    transform.compose(new V(x, y, z), rot, new V(w, h, d))
    normal.getNormalMatrix(transform)
    for (let i = 0; i < p.count; i++) {
      vec.fromBufferAttribute(p, i).applyMatrix4(transform)
      b.position.push(vec.x, vec.y, vec.z)
      vec.fromBufferAttribute(n, i).applyNormalMatrix(normal)
      b.normal.push(vec.x, vec.y, vec.z)
      // Ambient occlusion for down-facing plates, including inside the hangar.
      const ao = (lit ? 1 : 0.92 + 0.08 * vec.y) * (facet ? facet.getX(i) : 1)
      b.color.push(c.r * ao, c.g * ao, c.b * ao)
      if (atlas && atlas !== 'skin')
        b.uv.push(uv.getX(i), (atlas - 1 + 0.004 + uv.getY(i) * 0.992) / 3)
    }
    if (geo.index)
      for (let i = 0; i < geo.index.count; i++)
        indices.push(first + geo.index.getX(i))
    else for (let i = 0; i < p.count; i++) indices.push(first + i)
  }
  function box(g, c, x, y, z, w, h, d, r) {
    emit(g, cube, c, x, y, z, w, h, d, r)
  }
  function ball(g, c, x, y, z, w, h = w, d = w, r) {
    emit(g, sphere, c, x, y, z, w, h, d, r)
  }
  function cylinder(g, c, x, y, z, r, h, b = r, rot, n = 12) {
    emit(g, new T.CylinderGeometry(r, b, h, n), c, x, y, z, 1, 1, 1, rot)
  }
  function rod(g, c, a, b, r, s = r, n = 8) {
    const src = new V(...a),
      dest = new V(...b),
      mid = src.clone().lerp(dest, 0.5),
      dir = dest.sub(src)
    cylinder(
      g,
      c,
      ...mid,
      s,
      dir.length(),
      r,
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
      n,
    )
  }
  // Ruled elliptical surfaces along Y, from the bottom up. Ring normals are
  // independent across seams so each ceramic tile catches its own highlight.
  function shell(
    g,
    c,
    x,
    y,
    z,
    rings,
    atlas = 1,
    start = -PI,
    span = tau,
    n = 22,
  ) {
    const geo = new T.BufferGeometry(),
      pos = [],
      uv = [],
      idx = []
    rings.forEach(([v, w, d = w, off = 0], j) => {
      for (let i = 0; i <= n; i++) {
        const a = start + (span * i) / n
        pos.push(w * Math.sin(a), v, d * Math.cos(a) + off)
        uv.push(i / n, (v - rings[0][0]) / (rings.at(-1)[0] - rings[0][0]))
        if (i && j) {
          const k = j * (n + 1) + i
          idx.push(k - n - 2, k - n - 1, k - 1, k - 1, k - n - 1, k)
        }
      }
    })
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    emit(g, geo, c, x, y, z, 1, 1, 1, null, atlas)
  }
  function done() {
    for (const [g, draws] of batches)
      for (const [mat, { indices, channels }] of draws) {
        const geo = new T.BufferGeometry()
        for (const [attr, data] of Object.entries(channels))
          if (data.length)
            geo.setAttribute(
              attr,
              new T.Float32BufferAttribute(data, attr === 'uv' ? 2 : 3),
            )
        geo.setIndex(indices)
        const mesh = new T.Mesh(geo, mat)
        mesh.castShadow = mesh.receiveShadow = mat !== bright
        g.add(mesh)
      }
    batches.clear()
  }
  return { root, box, cylinder, ball, shell, rod, done, emit, bright, flat }
}

// All of the suits use the same UVs and sampler, even in the close-ups.
let glazeAtlas
export function prepareGlaze() {
  const atlas = retainTexture(porcelain())
  glazeAtlas = atlas
  return () => {
    if (glazeAtlas === atlas) glazeAtlas = null
    atlas.dispose()
  }
}

// Three swatches in a common glaze atlas. Pine-blue contour, small iron
// flecks, fine crazing, and an asymmetric five-petal plum, painted once.
export function porcelain() {
  if (glazeAtlas) return glazeAtlas
  if (typeof document === 'undefined') return null
  const el = document.createElement('canvas')
  el.width = 1024
  el.height = 1536
  const p = el.getContext('2d'),
    rand = random(7009)
  p.fillStyle = '#f9f5ed'
  p.fillRect(0, 0, 1024, 1536)
  p.lineCap = p.lineJoin = 'round'
  const stroke = (col, w) => {
    p.lineWidth = w
    p.strokeStyle = col
    p.stroke()
  }
  const circle = (x, y, r, col) => {
    p.beginPath()
    p.arc(x, y, r, 0, tau)
    p.fillStyle = col
    p.fill()
  }
  const blue = '#12499b',
    deep = '#14306c',
    milk = '#f8f4ed'
  for (let j = 0; j < 2; j++) {
    for (let i = -1; i < 6; i++) {
      const x = (i + 0.5 * (j % 2)) * 204.8,
        y = 239 + 106 * j
      p.beginPath()
      p.arc(x, y, 151, PI, tau)
      p.lineTo(x + 151, y + 2)
      p.lineTo(x - 151, y + 2)
      p.fillStyle = milk
      p.fill()
      for (const r of [137, 98, 59, 19]) {
        p.beginPath()
        p.arc(x, y, r, PI, tau)
        stroke(r === 137 ? deep : blue, 28)
      }
    }
  }
  p.save()
  p.translate(0, 512)
  {
    p.save()
    p.translate(-22, 443)
    p.scale(1.91, 1.48)
    const twig = ([x, y], [X, Y], [a, b], w) => {
      p.beginPath()
      p.moveTo(x, y)
      p.quadraticCurveTo(X, Y, a, b)
      stroke(deep, w)
      stroke(blue, w * 0.62)
    }
    twig([-4, 3], [168, -62], [320, -166], 16)
    twig([86, -36], [74, -140], [151, -203], 10)
    twig([121, -166], [126, -225], [98, -248], 8)
    twig([178, -80], [206, -54], [283, -85], 7)
    twig([255, -147], [277, -221], [411, -215], 8)
    twig([314, -167], [422, -133], [507, -241], 9)
    twig([400, -171], [462, -132], [483, -110], 6)
    for (const [x, y, s] of [
      [70, -36, 36],
      [114, -223, 29],
      [162, -198, 21],
      [200, -111, 35],
      [232, -68, 22],
      [299, -192, 31],
      [330, -159, 24],
      [445, -144, 31],
      [421, -229, 24],
      [473, -215, 34],
    ]) {
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5 + x
        circle(
          x + Math.cos(a) * s * 0.63,
          y + Math.sin(a) * s * 0.63,
          s * (0.48 + 0.09 * rand()),
          rand() > 0.4 ? blue : deep,
        )
      }
      circle(x, y, s * 0.5, blue)
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8
        p.beginPath()
        p.moveTo(x, y)
        p.lineTo(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5)
        stroke(milk, 1)
        circle(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, 1.65, milk)
      }
    }
    for (const [x, y] of [
      [98, -256],
      [283, -85],
      [413, -217],
      [485, -112],
      [172, -186],
    ])
      circle(x, y, 9, blue)
    p.restore()
  }
  p.restore()
  // Glaze pools in the margins. Narrow slip-painted lines divide fitted panels.
  for (let row = 0; row < 3; row++) {
    for (const edge of [0, 1]) {
      const y = (row + edge) * 512,
        dir = edge ? -1 : 1
      const grad = p.createLinearGradient(0, y, 0, y + dir * 30)
      grad.addColorStop(0, '#383332a0')
      grad.addColorStop(1, '#87673600')
      p.fillStyle = grad
      p.fillRect(0, y, 1024, dir * 30)
    }
    const slots =
      row === 1
        ? [0.004, 0.996]
        : row === 2
          ? [0.22, 0.78]
          : [0.125, 0.375, 0.625, 0.875]
    for (const u of slots) {
      const x = u * 1024
      p.fillStyle = '#1e182577'
      p.fillRect(x, row * 512, row === 1 ? 1.4 : 2.3, 512)
      for (const v of [34, 477]) {
        circle(x + 9, row * 512 + v, 2.3, '#4b3e37bb')
        circle(x - 8, row * 512 + v, 2.3, '#4b3e37bb')
      }
    }
  }
  // Kiln mottling and an irregular network of cracks under the gloss.
  // All outlines and the brushwork live in UV space, so they turn with the plates.
  for (let i = 0; i < 350; i++) {
    const x = rand() * 1024,
      y = rand() * 1536,
      r = rand() * 95 + 20
    const g = p.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, i % 2 ? '#82442113' : '#e3f5ff1a')
    g.addColorStop(1, '#ac8d4700')
    p.fillStyle = g
    p.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const centers = Array.from({ length: 28 }, (_, j) =>
    Array.from({ length: 19 }, (_, i) => [
      i * 64 - 64 + rand() * 47,
      j * 64 - 64 + rand() * 47,
    ]),
  )
  for (let j = 0; j < centers.length - 1; j++)
    for (let i = 0; i < 18; i++) {
      const [x, y] = centers[j][i]
      for (const [u, v] of [centers[j + 1][i], centers[j][i + 1]]) {
        if (rand() < 0.13) continue
        p.beginPath()
        p.moveTo(x, y)
        p.lineTo(
          (x + u) * 0.5 + rand() * 13 - 6,
          (y + v) * 0.5 + rand() * 15 - 8,
        )
        p.lineTo(u, v)
        stroke('rgba(143,94,54,.105)', 3.1)
        stroke('rgba(106,75,47,.30)', 1.16)
      }
    }
  for (let i = 0; i < 490; i++) {
    const x = rand() * 1024,
      y = rand() * 1536,
      r = 0.5 + rand() ** 5 * 4
    circle(x, y, r * 1.49, '#ac783723')
    circle(x, y, r, '#6a41276d')
  }
  const glaze = p.getImageData(0, 0, 1024, 1536)
  for (let i = 0; i < glaze.data.length; i += 4) {
    const f = (rand() - 0.49) * 15 + Math.sin(i * 0.031) * 1.5
    for (let n = 0; n < 3; n++) glaze.data[i + n] += f
  }
  p.putImageData(glaze, 0, 0)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
