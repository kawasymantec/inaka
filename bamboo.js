// Small bamboo stands on the outside of the river bends. Coordinates and
// plant sizes are in metres. The shoots and ferns are scenic planting,
// located relative to the mapped banks rather than surveyed individual trees.
import { leafLight } from './leafLight.js'
import { mobileGPU } from './quality.js'
import { T, pi, scene, ground, texture } from './engine.js'
import { osm } from './terrain.js'
import { block, collides, roadMargin, riverMargin } from './collision.js'
import { plantRoom } from './planting.js'
import { solar } from './vista.js'

const { cos, sin, min, max, sqrt, hypot } = Math
const sides = [-1, 1]
function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

function culmMaterial() {
  // Fine longitudinal fibres interrupted by raised, chalky nodes.
  const rand = sequence(61372)
  const map = texture(96, 1024, (a, w, h) => {
    const light = a.createLinearGradient(0, 0, w, 0)
    for (const [t, c] of [
      [0, '#939f5e'],
      [0.16, '#9ea771'],
      [0.49, '#757c40'],
      [0.67, '#717e47'],
      [0.81, '#828f53'],
      [1, '#939f5e'],
    ])
      light.addColorStop(t, c)
    a.fillStyle = light
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < 1260; i++) {
      a.fillStyle = rand() > 0.52 ? '#ebedb923' : '#232c0b24'
      a.fillRect(rand() * w, rand() * h, 0.29 + rand(), rand() ** 2 * 147)
    }
    for (let j = 0; j < 21; j++) {
      const y = 17 + 47 * j + (rand() - 0.5) * 4
      const band = a.createLinearGradient(0, y - 3, 0, y + 8)
      for (const [t, c] of [
        [0, '#37441200'],
        [0.22, '#42481f'],
        [0.33, '#cbca91'],
        [0.49, '#667033'],
        [0.69, '#d6d9b266'],
        [1, '#d6d9b200'],
      ])
        band.addColorStop(t, c)
      a.fillStyle = band
      a.fillRect(0, y - 3, w, 11)
    }
  })
  return new T.MeshLambertMaterial({ map })
}

function sprays() {
  const rand = sequence(57130)
  // Six transparent cells on one small atlas. Each has a real junction
  // at the base so the twigs remain attached as the branch bends in wind.
  const scale = mobileGPU ? 0.5625 : 0.75
  const map = texture(1536 * scale, 1024 * scale, (a) => {
    a.scale(scale, scale)
    function twig(x, y, X, Y, size, tint) {
      a.beginPath()
      a.moveTo(x, y)
      a.lineTo(X, Y)
      a.lineWidth = size
      a.strokeStyle = tint
      a.stroke()
    }
    function blade(x, y, angle, len, r, hue, lum) {
      const bend = (rand() - 0.52) * r * 2.81
      a.save()
      a.translate(x, y)
      a.rotate(angle)
      const g = a.createLinearGradient(0, -r, 0, r)
      const tone = (d) => 'hsl(' + hue + ' 48% ' + (lum + d) + '%)'
      g.addColorStop(0, tone(2))
      g.addColorStop(0.48, tone(7))
      g.addColorStop(0.55, tone(-3))
      g.addColorStop(1, tone(-6))
      a.fillStyle = g
      a.beginPath()
      a.moveTo(0, 0)
      a.bezierCurveTo(0.32 * len, -1.37 * r, 0.47 * len, -0.93 * r, len, bend)
      a.bezierCurveTo(0.74 * len, 0.64 * r, 0.26 * len, 1.76 * r, 0, 0)
      a.fill()
      a.restore()
    }
    function bamboo(dense) {
      let x = 256,
        y = 512
      const bow = (dense ? 1 : -1) * 26
      for (let row = 0; row < 17; row++) {
        const t = row / 16
        const X = 256 + bow * sin(t * 1.9)
        const Y = 486 - 399 * t
        twig(x, y, X, Y, 7 - 5 * t, '#6a6738')
        x = X
        y = Y
        if (row < 2) continue
        for (const s of sides) {
          if (!dense && rand() < 0.37) continue
          let u = x,
            v = y
          const n = 4 + Math.floor(rand() * 4)
          const span = (s * (136 + 49 * rand()) * (1 - 0.66 * t * t)) / n
          for (let k = 1; k <= n; k++) {
            const U = u + span,
              V = v + (21 * (k / n) - 17) * (1.52 - t)
            twig(u, v, U, V, 3.6 - (1.9 * k) / n, '#616336')
            u = U
            v = V
            for (let j = 0; j < (k === n ? 5 : 2); j++) {
              const theta = rand() * 1.41 - 0.87 + (0.647 * k) / n
              const l = min(52 + rand() * 43, s > 0 ? 499 - u : u - 13)
              const h = 70 + rand() * 25
              const light = 22 + 14 * t + rand() * 21 + (s < 0 ? 3 : 0)
              blade(
                u,
                v,
                s < 0 ? pi - theta : theta,
                l,
                l * (0.049 + 0.056 * rand()),
                h,
                light,
              )
            }
          }
        }
      }
      for (let i = 0; i < 8; i++)
        blade(
          x,
          y,
          -pi * 0.5 + (rand() - 0.5) * 2.11,
          68,
          5,
          74 + 18 * rand(),
          47 + 14 * rand(),
        )
    }
    function fern() {
      let x = 256,
        y = 512
      for (let j = 0; j < 20; j++) {
        const t = j / 19,
          X = 256 + 13 * sin(t * 4),
          Y = 481 - 435 * t
        twig(x, y, X, Y, 6.9 - 4 * t, '#71873e')
        x = X
        y = Y
        if (j < 2) continue
        for (const s of sides) {
          const w = (0.65 + 0.3 * sin(4 * t)) * (1.18 - t ** 2)
          const count = Math.ceil(12 * w)
          let u = x,
            v = y
          for (let k = 1; k <= count; k++) {
            const U = u + s * 14.4,
              V = v - 8.3 + sin((k / count) * 2.4) * 3.3
            twig(u, v, U, V, 2.57, '#728439')
            for (const sign of sides) {
              const l = 27 * (1.38 - (0.75 * k) / count)
              const angle = 0.619 * sign - 0.33
              blade(
                u,
                v,
                s < 0 ? pi - angle : angle,
                l,
                l * 0.221,
                81 + rand() * 25,
                21 + rand() * 17 + 12 * t,
              )
            }
            u = U
            v = V
          }
        }
      }
      blade(x, y, -pi / 2, 39, 7, 77, 50)
    }
    function sedge() {
      for (let j = 0; j < 96; j++) {
        const s = j % 2 ? 1 : -1
        const x = 256 + s * rand() * 72
        const y = 502 + rand() * 28
        const u = x + s * (10 + rand() * 143)
        const height = (0.27 + rand() * 0.646) * (477 - 0.65 * Math.abs(u - x))
        const mid = height * (1.26 + rand() * 0.27)
        const r = 3 + rand() * 10
        const g = a.createLinearGradient(x, y, u, y - height)
        const hue = 68 + 35 * rand()
        g.addColorStop(0, '#192506')
        g.addColorStop(0.34, 'hsl(' + hue + ' 36% ' + (12 + rand() * 21) + '%)')
        g.addColorStop(1, 'hsl(' + hue + ' 48% ' + (39 + rand() * 22) + '%)')
        a.fillStyle = g
        a.beginPath()
        a.moveTo(x - r, y)
        a.quadraticCurveTo(x - r * 0.42, y - mid, u, y - height)
        a.quadraticCurveTo(x + r * 1.36, y - mid + r * 2, x + r, y)
        a.fill()
      }
    }
    function broadLeaves(trailing) {
      // Bud, opposite leaves, then a loose tangle of shorter offshoots.
      const count = trailing ? 6 : 17
      for (let j = 0; j < count; j++) {
        const span = (j / (count - 1) - 0.5) * 313
        let x = 256,
          y = 512
        const dy =
          (trailing ? 20 + rand() * 25 : 37 + 8 * rand()) *
          (1 - (0.36 * Math.abs(span)) / 160)
        const phase = 2 * pi * rand()
        for (let k = 0; k < 10; k++) {
          const X = x + span * 0.1 + sin(phase + k * 1.27) * 14
          const Y = y - dy
          twig(x, y, X, Y, 4 - k * 0.26, '#61503a')
          x = X
          y = Y
          const length = trailing ? 35 : 58
          for (const side of sides) {
            const theta = 0.72 * rand() - 0.624
            const width = length * (0.546 + 0.547 * rand())
            const hue = 73 + rand() * 34
            blade(
              x,
              y,
              side < 0 ? pi - theta : theta,
              width,
              width * (0.22 + rand() * 0.112),
              hue,
              15 + (12 * k) / 10 + 21 * rand(),
            )
          }
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      a.save()
      a.translate((i % 3) * 512, Math.floor(i / 3) * 512)
      a.beginPath()
      a.rect(3, 3, 506, 506)
      a.clip()
      if (i < 2) bamboo(i === 0)
      else if (i === 2) fern()
      else if (i === 3) sedge()
      else broadLeaves(i === 5)
      a.restore()
    }
  })
  map.anisotropy = 2
  return map
}

function leafMaterials() {
  const map = sprays()
  const leaves = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.335,
    alphaToCoverage: true,
  })
  const shadow = new T.MeshDepthMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.371,
    depthPacking: T.RGBADepthPacking,
  })
  // Bend only the free tips. Shadows and water reflections use the same
  // clipped silhouette and the same phase as the camera pass.
  function wind(shader) {
    shader.uniforms.drift = solar.drift
    shader.uniforms.showers = solar.showers
    shader.vertexShader =
      'attribute vec3 spray; uniform float drift,showers;\n' +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
        #include <uv_vertex>
        vec2 bladeUV=vec2(spray.z<0.?1.-uv.x:uv.x,uv.y);
        vMapUv=spray.xy+(bladeUV*.978+.011)*vec2(.333333,.5);
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float wave=dot(instanceMatrix[3].xz,vec2(.277,.436))+drift*489.;
        float pulse=.61*sin(wave)+.31*sin(wave*1.723+uv.x);
        float swing=abs(spray.z)*(.037+.054*showers)*pulse*uv.y*uv.y;
        transformed.x+=swing;
        transformed.z+=uv.y*(.215*uv.y+.382*abs(position.x))+.36*swing;
      `,
        )
  }
  shadow.onBeforeCompile = wind
  leaves.onBeforeCompile = (shader) => {
    wind(shader)
    leafLight(shader)
    // A flattened canopy normal transmits soft light through the thin blades.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.553*normal);
    `,
    )
  }
  return { leaves, shadow }
}

// Each patch is batched by reach, with a short view distance for the small
// ferns. Only the tall crowns and canes enter reflection and shadow passes.
function nursery() {
  const stem = new T.CylinderGeometry(0.177, 1, 1, 7, 1, true)
  const culm = culmMaterial(),
    { leaves, shadow } = leafMaterials()
  const tiles = new Map()
  function add(kind, x, y, z, w, h, yaw, pitch, roll, tint, cell = 0) {
    // Wind and curling tips can reach beyond the collision cylinder. Scale
    // the foliage about its attachment, keeping all solid canes in place.
    if (kind) {
      const fit = min(1, (plantRoom(x, z) - 0.14) / hypot(0.59 * w, 1.1 * h))
      if (fit < 0.22) return
      w *= fit
      h *= fit
    }
    const key = kind + Math.floor(z / 46) * 3
    if (!tiles.has(key)) tiles.set(key, { kind, items: [] })
    tiles.get(key).items.push({ x, y, z, w, h, yaw, pitch, roll, tint, cell })
  }
  function finish() {
    const o = new T.Object3D(),
      color = new T.Color()
    for (const { kind, items } of tiles.values()) {
      const stalk = kind === 0,
        cover = kind === 2
      const shape = stalk
        ? stem
        : new T.PlaneGeometry(1, 1, 2, 2).translate(0, 0.5, 0)
      const batch = new T.InstancedMesh(
        shape,
        stalk ? culm : leaves,
        items.length,
      )
      const attr = stalk
        ? null
        : new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3)
      for (let i = 0; i < items.length; i++) {
        const { x, y, z, w, h, yaw, pitch, roll, tint, cell } = items[i]
        o.position.set(x, y, z)
        o.scale.set(w, h, stalk ? w : h)
        o.rotation.set(pitch, yaw, roll, 'YXZ')
        if (kind === 1) o.rotateY(1.02 * sin(i * 9.813) + 0.22 * cos(x + z))
        if (stalk) o.rotateY(i * 4.181)
        o.updateMatrix()
        batch.setMatrixAt(i, o.matrix)
        batch.setColorAt(i, color.setHex(tint))
        if (attr)
          attr.setXYZ(
            i,
            (cell % 3) / 3,
            cell < 3 ? 0.5 : 0,
            (i % 2 ? -1 : 1) * (cover ? 0.47 : 1),
          )
      }
      if (attr) {
        shape.setAttribute('spray', attr)
        batch.customDepthMaterial = shadow
      }
      batch.receiveShadow = true
      batch.castShadow = !cover
      if (cover) batch.layers.set(1)
      batch.computeBoundingSphere()
      const b = batch.boundingSphere
      b.radius += 0.46
      batch.userData.tile = [
        b.center.x,
        b.center.z,
        (cover ? 36 : 106) + b.radius,
      ]
      scene.add(batch)
    }
  }
  return { add, finish }
}

// Summer litter is pale and narrow under bamboo. Fit scattered leaves and
// a soft patch of dark humus to the DEM, stopping short of the waterline.
function litter(patches) {
  const rand = sequence(86437)
  const map = texture(320, 320, (a, w, h) => {
    a.fillStyle = '#49381994'
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < 323; i++) {
      a.save()
      a.translate(rand() * w, rand() * h)
      a.rotate(pi * rand())
      a.fillStyle = [
        '#8a7333cc',
        '#9c8b52cc',
        '#d0b96ba0',
        '#4e4415e0',
        '#9e905bd9',
      ][i % 5]
      const d = 4 + rand() * 6
      a.beginPath()
      a.moveTo(-d, 0)
      a.quadraticCurveTo(-d * 0.4, -2 - rand(), d, 0)
      a.quadraticCurveTo(d * 0.43, 0.613 + rand(), -d, 0)
      a.fill()
      a.restore()
    }
  })
  const mat = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  for (const area of [0, 1, 2]) {
    const xyz = [],
      colors = [],
      uv = [],
      tri = []
    for (const [x, z, rx, rz] of patches) {
      if (Math.floor(z / 74) !== area) continue
      for (let i = 0; i <= 10; i++)
        for (let j = 0; j <= 10; j++) {
          const dx = (j - 5) * 0.2,
            dz = (i - 5) * 0.2
          const u = x + dx * (rx + 1.27),
            v = z + dz * (rz + 1.26)
          const n = xyz.length / 3
          xyz.push(u, ground(u, v) + 0.029, v)
          uv.push(u / 3.21, v / 3.21)
          const falloff = max(0, 1 - dx * dx - dz * dz)
          const edge = min(1, max(0, -riverMargin(u, v) - 0.43))
          colors.push(
            1,
            1,
            1,
            edge * falloff * min(1, max(0, plantRoom(u, v) - 0.28)),
          )
          if (i && j) tri.push(n - 12, n - 1, n, n - 12, n, n - 11)
        }
    }
    if (!tri.length) continue
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(tri)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const batch = new T.Mesh(geo, mat)
    batch.receiveShadow = true
    batch.layers.set(1)
    const b = geo.boundingSphere
    batch.userData.tile = [b.center.x, b.center.z, b.radius + 32]
    scene.add(batch)
  }
}
export function riverGroves(surface = ground, joint = surface) {
  const { add, finish } = nursery()
  const rand = sequence(517127)
  const nearMill = (x, z) => x > 43 && x < 56.4 && z > 182 && z < 193.2
  function cover(x, z, extent, fern) {
    const y = surface(x, z) - 0.047
    const angle = rand() * 2 * pi,
      n = fern ? 5 : 3
    const tint = rand() < 0.29 ? 0xc4cf9a : 0xf2efc7
    for (let i = 0; i < n; i++) {
      const r = angle + (2 * pi * i) / n
      const h = extent * (0.683 + 0.428 * rand())
      add(
        2,
        x,
        y,
        z,
        h * (fern ? 0.72 : 1.124),
        h,
        r,
        (fern ? 0.58 : 0.073) + rand() * 0.615,
        rand() * 0.255 - 0.113,
        tint,
        fern ? 2 : 3,
      )
    }
  }
  const shoots = []
  function stand(x, z, rx, rz, count, height) {
    const edge = {}
    for (let j = 0, placed = 0; j < count * 4 && placed < count; j++) {
      const angle = rand() * 2 * pi,
        t = sqrt(rand())
      const u = x + rx * t * cos(angle),
        v = z + rz * t * sin(angle)
      if (
        riverMargin(u, v, edge) > -0.64 ||
        roadMargin(u, v) > -1.69 ||
        collides(u, v, 0.92, true) ||
        shoots.some(([a, b]) => hypot(a - u, b - v) < 0.392)
      )
        continue
      placed++
      shoots.push([u, v])
      const yaw =
        Math.atan2(edge.x - u, edge.z - v) +
        1.29 * (rand() - 0.5) +
        0.47 * sin(11 * j)
      const pitch =
        rand() < 0.31 ? -0.122 * rand() : 0.014 + 0.213 * rand() ** 1.6
      const foot = ground(u, v) - 0.163
      const h = height * (0.777 + 0.296 * rand()) * (1 - 0.091 * t)
      const r = 0.043 + 0.031 * rand()
      const tint =
        rand() < 0.42 ? 0xc6d386 : rand() < 0.68 ? 0xe7d4b2 : 0xfffede
      const dx = sin(yaw) * sin(pitch),
        dy = cos(pitch),
        dz = cos(yaw) * sin(pitch)
      const point = (d) => [u + d * dx, foot + d * dy, v + d * dz]
      add(0, ...point(h * 0.5), r, h, yaw, pitch, 0, tint)
      // Narrow canes stop a walker but never pull the camera into a leaf.
      block(u, v, r * 2, r * 2)
      const n = 10 + Math.floor(rand() * 4)
      for (let k = 0; k < n; k++) {
        const f = (k + rand() * 0.52) / n
        const length = (1.28 + 0.837 * rand()) * (1 - 0.34 * f)
        const azimuth = yaw + 2.4 * k + rand() * 0.619
        const incline = 1.197 - 0.627 * f + (rand() - 0.5) * 1.119
        const shade = f < 0.26 ? 0xadb694 : rand() < 0.29 ? 0xf5f2ab : 0xedf7dc
        add(
          1,
          ...point(h * (0.419 + 0.568 * f)),
          length * (0.869 + 0.39 * rand()),
          length,
          azimuth,
          incline,
          rand() * 0.94 - 0.47,
          shade,
          rand() < 0.62 ? 0 : 1,
        )
      }
      if (sin(angle * 8) < -0.56)
        add(
          1,
          ...point(1.937 + 0.428 * cos(angle)),
          0.781,
          0.926,
          yaw + 0.5,
          0.914,
          0.276,
          0xe2d9b3,
          1,
        )
      add(
        1,
        ...point(h * 0.928),
        1.114,
        1.46,
        yaw,
        pitch + 0.214,
        0.26,
        0xfff5b2,
        1,
      )
      if (rand() < 0.78) cover(u, v, 0.55 + rand() * 0.511, rand() < 0.44)
    }
  }
  const patches = [
    // The bridge looks down an open channel, framed on the south bank.
    [61.36, 34.17, 4.16, 1.497, 15, 7.42],
    [47.63, 38.83, 2.45, 1.39, 7, 6.34],
    [24.64, 67.65, 1.58, 4.7, 10, 8.59],
    [41.27, 90.36, 2.61, 2.43, 8, 6.88],
    [59, 111.96, 1.56, 3.34, 7, 7.02],
    [55.18, 154.51, 1.27, 3.94, 10, 7.76],
    [67.21, 169.34, 1.38, 2.46, 6, 6.54],
    // Across from the mill, leave the footbridge and the wheel race bare.
    [64.43, 185.56, 1.97, 3.52, 13, 8.38],
    [67.91, 187.59, 1.67, 2.21, 8, 7.45],
    [63.48, 190.34, 2.02, 1.54, 7, 5.63],
    [67.27, 191.08, 2.64, 1.28, 5, 4.926],
  ]
  for (const patch of patches) stand(...patch)
  litter(patches)

  // Low, broad-leaved bushes soften the transition into workshop yards.
  const bush = sequence(86764)
  for (const [x, z] of shoots) {
    for (let i = 0; i < 2; i++) {
      const u = x + (bush() - 0.5) * 4.6,
        v = z + (bush() - 0.5) * 4.6
      if (
        roadMargin(u, v) > -1.58 ||
        collides(u, v, 0.91, true) ||
        riverMargin(u, v) > -0.34
      )
        continue
      const size = 0.38 + 0.653 * bush(),
        turn = 2 * pi * bush()
      const tone = bush() < 0.56 ? 0xd1d597 : 0xa6b59d
      for (let k = 0; k < 4; k++) {
        const h = size * (0.81 + 0.348 * bush())
        add(
          2,
          u,
          surface(u, v) - 0.082,
          v,
          h * 1.17,
          h,
          turn + k * 1.61,
          0.245 + bush() * 0.622,
          bush() * 0.49 - 0.18,
          tone,
          4,
        )
      }
    }
  }

  // Pin a few fronds into joints at the top of the revetment, while taller
  // sedges root in the dry bank behind it. Clusters break off at bridges.
  for (const [, path, w] of osm.water) {
    if (w < 5) continue
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      if (min(z, Z) > 206 || max(z, Z) < 17) continue
      const len = hypot(X - x, Z - z),
        dx = (X - x) / len,
        dz = (Z - z) / len
      for (const side of sides) {
        const nx = side * dz,
          nz = -side * dx
        for (let d = 0.231; d < len; d += 0.383 + 0.705 * rand()) {
          const u = x + dx * d + nx * w * 0.5,
            v = z + dz * d + nz * w * 0.5
          if (
            u < 18 ||
            u > 73 ||
            v < 17 ||
            v > 206 ||
            nearMill(u, v) ||
            Math.abs(riverMargin(u, v)) > 0.183
          )
            continue
          if (roadMargin(u, v) > -0.92 || collides(u, v, 0.31, true)) continue
          const richness =
            0.49 +
            0.245 * sin(v * 0.941 + u * 0.42) +
            0.28 * cos(u * 1.19 - v * 0.379)
          if (rand() > richness) continue
          const b = 0.31 + rand() * 0.8
          const a = u + nx * b,
            c = v + nz * b
          if (
            roadMargin(a, c) < -0.94 &&
            !nearMill(a, c) &&
            riverMargin(a, c) < -0.18 &&
            !collides(a, c, 0.593, true)
          )
            cover(a, c, 0.37 + rand() * 0.49, rand() < 0.574)
          if (rand() < 0.686) {
            const rootX = u - nx * 0.254,
              rootZ = v - nz * 0.254
            const y = joint(rootX, rootZ) - 0.036
            const angle = Math.atan2(-nx, -nz)
            for (let k = 0; k < 3; k++) {
              const h = 0.376 + rand() * 0.479
              add(
                2,
                rootX,
                y,
                rootZ,
                h * (k === 0 ? 0.637 : 0.92),
                h,
                angle + 0.71 * (k - 1),
                1.21 + 0.73 * rand(),
                rand() * 0.59 - 0.312,
                k === 0 ? 0x97a481 : 0xc1cc9a,
                k === 0 ? 2 : 5,
              )
            }
          }
        }
      }
    }
  }
  finish()
}
