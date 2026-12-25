// Rough, mossy revetments along the village reach. Outside the village the
// same stones occur in loose groups under grass rather than in courses.
import { T, scene, pi, ground } from './engine.js'
import { osm } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { riverGroves } from './bamboo.js'

function boulder() {
  // Compress a dodecahedron toward a broken block; perturb by position so
  // coincident corners of neighbouring triangles still meet exactly.
  const shape = new T.DodecahedronGeometry(1, 0)
  const p = shape.attributes.position,
    n = shape.attributes.normal
  const round = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.67)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const worn =
      1 +
      0.079 * Math.sin(11 * x + 17 * y + 13 * z) +
      0.038 * Math.sin(17 * y - 7 * x)
    p.setXYZ(
      i,
      round(x) * worn,
      round(y) * worn + 0.117 * x,
      round(z) * worn - 0.097 * y,
    )
  }
  shape.computeVertexNormals()
  const a = new T.Vector3(),
    b = new T.Vector3()
  for (let i = 0; i < n.count; i++) {
    a.fromBufferAttribute(n, i)
    b.fromBufferAttribute(p, i)
    n.setXYZ(i, ...a.lerp(b, 0.39).normalize())
  }
  return shape
}
function riverStone(grit, moss) {
  const m = new T.MeshLambertMaterial({ map: grit })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.lichen = { value: moss }
    shader.vertexShader =
      'varying vec3 stone,local;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stone=(instanceMatrix*vec4(position,1.)).xyz;
      local=position;
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D lichen; varying vec3 stone,local;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 q=stone.xz+stone.y*vec2(.66,-.79);
      vec3 grain=texture2D(map,1.18*q).rgb;
      vec3 l=texture2D(lichen,q*.83).rgb;
      float damp=smoothstep(-.45,.93,local.y);
      float growth=smoothstep(.005,.055,l.g-l.r)*smoothstep(-.85,.6,local.y);
      vec3 granite=grain*vec3(1.76,1.83,1.88);
      vec3 moss=mix(granite,l*vec3(.78,1.,.61),growth*.89);
      diffuseColor.rgb *= moss*(.51+.54*damp);
    `,
      )
  }
  return m
}
export function riverbanks(grit, moss, leaves) {
  const rock = boulder(),
    mat = riverStone(grit, moss)
  const gritColors = [
    0xbdbbb4, 0xd0d1c9, 0xf0f0db, 0xaaa89f, 0xd6c9b4, 0xc8c2bc, 0xe6e1d1,
  ]
  const bank = new Map(),
    greenery = new Map()
  const o = new T.Object3D(),
    color = new T.Color()
  let seed = 577395
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cell = 24
  function add(list, x, y, z, ax, ay, az, w, h, d, v) {
    const k = Math.floor(x / cell) * 1000 + Math.floor(z / cell)
    if (!list.has(k)) list.set(k, [])
    list.get(k).push([x, y, z, ax, ay, az, w, h, d, v])
  }
  function stone(x, y, z, w, h, d, angle) {
    add(
      bank,
      x,
      y,
      z,
      (rand() - 0.5) * 0.4,
      angle,
      (rand() - 0.5) * 0.38,
      w,
      h,
      d,
      gritColors[Math.floor(rand() * gritColors.length)],
    )
  }
  const edge = {}
  for (const [, path, width] of osm.water) {
    if (width < 2) continue
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i],
        length = Math.hypot(X - x, Z - z)
      if (length < 0.14) continue
      const ux = (X - x) / length,
        uz = (Z - z) / length,
        a = Math.atan2(ux, uz)
      for (const side of [-1, 1]) {
        const nx = uz * side,
          nz = -ux * side
        for (let t = rand() * 0.47; t < length;) {
          const s = x + t * ux,
            r = z + t * uz
          const village = s > -117 && s < 162 && r > -53 && r < 340
          const size = 0.35 + 0.241 * rand()
          t += size * 1.71 + (!village && rand() < 0.42 ? rand() * 3.73 : 0)
          const u = s + nx * width * 0.5,
            v = r + nz * width * 0.5
          if (u < -793 || u > 594 || v < -1394 || v > 594) continue
          // The water wheel, trestles and mill have their own masonry.
          if (u > 50.3 && u < 56.8 && v > 182.4 && v < 192.6) continue
          if (
            roadMargin(u, v) > -0.41 ||
            Math.abs(riverMargin(u, v, edge)) > 0.19
          )
            continue
          const rim = ground(u, v)
          const wet = Math.min(edge.level, rim - 0.26)
          const height = rim - wet
          const n = Math.min(4, Math.max(1, Math.round(height / 0.544)))
          const h = height / n
          const loose = rand()
          if (village || loose < 0.72)
            for (let k = 0; k < n; k++) {
              // Stagger the exposed faces and break the skyline of the
              // upper course without widening the wall into the channel.
              const handLaid = village && r > 17 && r < 207 && s < 74
              const chip = handLaid
                ? Math.sin(u * 8.13 + v * 5.61 + 1.9 * k)
                : 0
              const fit = handLaid ? Math.cos(u * 4.48 - v * 6.23 + 2.9 * k) : 0
              const inset =
                (1 - (k + 0.33) / n) * 0.674 + 0.137 * rand() + 0.081 * chip
              const seam = 0.178 * (k % 2) + 0.089 * fit
              const x = u - nx * inset + ux * seam,
                z = v - nz * inset + uz * seam
              stone(
                x,
                wet + h * (k + 0.388 + 0.112 * chip),
                z,
                0.39 + rand() * 0.181 + 0.063 * fit,
                h * (0.616 + 0.147 * rand() + 0.104 * fit),
                size * (1.04 + rand() * 0.16 - 0.095 * chip),
                a + rand() * 0.34 + 0.228 * fit,
              )
            }
          if (loose > 0.53) {
            const count = 1 + Math.floor(rand() * 4)
            for (let j = 0; j < count; j++) {
              const reach =
                width < 4
                  ? 0.52 + rand() * 0.55
                  : 0.85 + rand() * (0.33 + loose * loose * 1.37)
              const d = 0.075 + rand() ** 2 * 0.33
              const offset = (rand() - 0.5) * 0.91
              const b = u - nx * reach + ux * offset,
                c = v - nz * reach + uz * offset
              if (b > 50.3 && b < 56.8 && c > 182.4 && c < 192.6) continue
              if (riverMargin(b, c, edge) < 0.39 || roadMargin(b, c) > -0.1)
                continue
              stone(
                b,
                Math.min(edge.level, ground(b, c) - 0.15) - 0.065,
                c,
                d,
                0.105 + d * 0.51,
                d * 1.27,
                rand() * pi,
              )
            }
          }
          if (rand() > 0.54) continue
          const w = 0.34 + rand() * 0.84
          for (let j = 0; j < 2; j++)
            add(
              greenery,
              u,
              rim + 0.174 * w,
              v,
              -0.08,
              a + j * 1.62 + rand() * 0.54,
              0.025,
              w,
              w * 0.583,
              1,
              rand() < 0.5 ? 0xc2c482 : 0xabb379,
            )
        }
      }
    }
  }
  function upload(list, shape, material, radius) {
    for (const points of list.values()) {
      const batch = new T.InstancedMesh(shape, material, points.length)
      let i = 0
      for (const [x, y, z, ax, ay, az, w, h, d, tint] of points) {
        o.position.set(x, y, z)
        o.rotation.set(ax, ay, az, 'YXZ')
        o.scale.set(w, h, d)
        o.updateMatrix()
        batch.setMatrixAt(i, o.matrix)
        batch.setColorAt(i++, color.setHex(tint))
      }
      batch.computeBoundingSphere()
      const c = batch.boundingSphere.center
      batch.userData.tile = [c.x, c.z, radius + batch.boundingSphere.radius]
      batch.receiveShadow = true
      scene.add(batch)
    }
  }
  upload(bank, rock, mat, 54)
  upload(greenery, new T.PlaneGeometry(), leaves, 62)
  riverGroves()
}
