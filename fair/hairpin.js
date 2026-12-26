import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { enamel } from './hairpinPattern.js'

const { PI, sin, cos } = Math
const tau = 2 * PI
const designs = []
const pinName = 'haru-hairpin'
const axis = new T.Vector3(0.861, 0.503, 0.073).normalize()
const shaft = new T.Quaternion().setFromUnitVectors(
  new T.Vector3(0, 1, 0),
  axis,
)
const along = (s) => axis.clone().multiplyScalar(s)

// At game scale the bead is only a few pixels across. Use a smooth sky and
// two strips of reflected light instead of capturing another environment map.
// The reflection strength follows the actual daylight on Haru's head.
function polished(options) {
  const mat = new T.MeshPhongMaterial(options)
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray = reflect(-geometryViewDir, normal);
      float sky = smoothstep(-.45,.25,ray.y);
      float edge = pow(1.-saturate(dot(geometryViewDir,normal)),3.);
      float strength = saturate(length(reflectedLight.indirectDiffuse) / max(.003,length(diffuseColor.rgb)) * 2.6);
      vec2 light = vec2(dot(ray,vec3(.80,.60,.0)),ray.z-.054);
      float upper = exp(-dot(light*vec2(2.05,6.),light*vec2(2.05,6.)))*sky;
      float strip = exp(-175.*pow(abs(ray.x-.9),2.))*sky*smoothstep(.0,.27,ray.z);
      float panel = 1.-smoothstep(.64,1.,max(abs(light.x)*3.2,abs(light.y)*9.2));
      panel *= smoothstep(.022,.045,abs(light.x+.04))*smoothstep(.18,.4,ray.y);
      float sparkle = smoothstep(.989,1.,dot(ray,normalize(vec3(-.68,.575,.43))));
      #ifdef USE_MAP
        vec3 D = diffuseColor.rgb;
        float gilt = smoothstep(.36,.67,D.r)*smoothstep(.24,.47,D.g)*(1.-smoothstep(.18,.32,D.b));
        vec3 glaze = vec3(.77,.87,1.)*(.007*sky+edge*(.04+.37*sky)+.136*upper+.14*strip+.62*panel+1.82*sparkle);
        outgoingLight *= .77+.23*sky;
        outgoingLight += strength*(glaze+gilt*D*(.36*sky+upper));
      #else
        float face=ray.y+.26*ray.x-.17*ray.z;
        float counter = smoothstep(.99,.9998,dot(ray,normalize(vec3(-.45,-.51,.731))));
        float reflected = .048 + .11 * sky + 1.47 * smoothstep(.19,.85,face)
                       + 1.05 * exp(-13.*pow(abs(face+.81),2.))+.64*counter
                       + 1.43 * exp(-59.*pow(abs(face-.1),2.)) + 2.13 * upper + 1.76*strip+panel;
        outgoingLight = outgoingLight*.153+strength*diffuseColor.rgb*(reflected+edge*.75);
      #endif
      #include <opaque_fragment>
    `,
    )
  }
  return mat
}
const fittings = polished({
  vertexColors: true,
  shininess: 94,
  specular: 0x666666,
})
const silk = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 29,
  specular: 0x393235,
})
function buildPin(id) {
  const g = new T.Group()
  g.name = pinName
  g.userData.hairpin = id
  // Model units are 2.30 mm. The 35 mm bead sits clear of the right side
  // of the bun, with the taper running through the tied hair rather than skin.
  g.position.set(29.5, 76, 53)
  const r = 7.54
  const metal = id === 2 || id >= 4 ? 0xe5b969 : 0xd3d5d9
  const accent = [0x244c93, 0x62c4ad, 0xc52012, 0xac80e0, 0x1e4397, 0xb71422][
    id
  ]
  const map = new T.CanvasTexture(enamel(id))
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  const ball = polished({ map, shininess: 139, specular: 0x373839 })
  const metalParts = [],
    threads = []
  function mesh(geometry, material) {
    const object = new T.Mesh(geometry, material)
    object.castShadow = object.receiveShadow = true
    g.add(object)
  }
  mesh(new T.SphereGeometry(r, 56, 36, -PI / 2), ball)
  function add(shape, color, p, q, group = metalParts) {
    if (q) shape.applyQuaternion(q)
    if (p) shape.translate(p.x, p.y, p.z)
    const n = shape.attributes.position.count
    const rgb = new Float32Array(n * 3)
    const c = new T.Color(color)
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3)
    shape.setAttribute('color', new T.BufferAttribute(rgb, 3))
    group.push(shape)
  }
  function spindle(points, p, q, color = metal, n = 20) {
    add(
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        n,
      ),
      color,
      p,
      q,
    )
  }
  function bead(p, size, color, h = size, d = size, q) {
    add(
      new T.SphereGeometry(1, size > 0.75 ? 16 : 9, size > 0.75 ? 11 : 6).scale(
        size,
        h,
        d,
      ),
      color,
      p,
      q,
    )
  }
  function ring(p, radius, wire, ry = 1, turn = 0) {
    add(
      new T.TorusGeometry(radius, wire, 6, radius > 1 ? 24 : 14)
        .scale(1, ry, 1)
        .rotateY(turn),
      metal,
      p,
    )
  }
  // Turned shaft, engraved neck bands and the two cup-shaped retainers.
  spindle(
    [
      [0, -64],
      [0.16, -63.7],
      [0.43, -55],
      [0.64, -14],
      [0.7, -11.7],
      [1, -11.38],
      [1.03, -11.12],
      [0.8, -10.9],
      [0.8, -9.7],
      [1.21, -9.34],
      [1.28, -8.8],
      [1.82, -8.5],
      [2.16, -7.84],
      [2.72, -7.4],
      [2.76, -6.89],
      [0, -6.55],
    ],
    null,
    shaft,
  )
  spindle(
    [
      [0.82, -10.91],
      [0.92, -10.81],
      [0.92, -9.73],
      [0.81, -9.64],
    ],
    null,
    shaft,
    accent,
  )
  spindle(
    [
      [0, 6.5],
      [2.71, 6.92],
      [2.73, 7.24],
      [2.02, 7.51],
      [1.54, 8.06],
      [1.21, 8.29],
      [0.83, 8.36],
      [0.64, 8.68],
      [0.57, 9.17],
      [0, 9.35],
    ],
    null,
    shaft,
  )
  for (const side of [-1, 1]) {
    const p = along(side * 7.22)
    const n = id >= 4 ? 12 : 10
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      const v = new T.Vector3(cos(a) * 2.46, 0, sin(a) * 2.46).applyQuaternion(
        shaft,
      )
      bead(p.clone().add(v), 0.42, metal, 0.34, 0.42)
    }
  }

  const loop = along(10)
  if (!id) bead(along(9.41), 0.98, accent)
  else {
    ring(loop, 1.04, 0.23)
    const down = (p, dy, dx = 0, dz = 0) =>
      new T.Vector3(p.x + dx, p.y - dy, p.z + dz)
    const chain = (start, n, dx = 0, dz = 0) => {
      for (let i = 0; i < n; i++) {
        ring(
          down(start, i * 1.35 + 0.72, (i + 0.5) * dx, (i + 0.5) * dz),
          0.505,
          0.139,
          1.71,
          i % 2 ? -0.48 : 1.08,
        )
      }
      return down(start, n * 1.35, dx * n, dz * n)
    }
    const end = chain(down(loop, 1), id === 1 ? 7 : id === 5 ? 4 : 5)
    function pendant(p, size, c) {
      bead(down(p, 0.45), 0.48, metal, 0.63)
      spindle(
        [
          [0, -4.01],
          [0.73, -3.86],
          [1.11, -3.54],
          [1.28, -2.9],
          [1.16, -2.29],
          [0.84, -1.7],
          [0.47, -0.6],
          [0, -0.41],
        ].map(([x, y]) => [x * size, y * size]),
        p,
        null,
        c,
      )
    }
    if (id === 1) {
      pendant(end, 1.4, metal)
    }
    if (id === 2) {
      bead(down(end, 1.58), 1.66, accent)
      for (const dy of [0, 3.18]) bead(down(end, dy), 0.81, metal, 0.36)
      pendant(chain(down(end, 3.46), 3), 0.81, 0xf5e7d6)
    }
    if (id === 3 || id === 4) {
      // Domed petals on a central post, followed by two unequal lower strands.
      const mid = down(end, 2.1)
      const count = id === 3 ? 5 : 8
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count
        const p = down(mid, -1.17 * cos(a), -1.17 * sin(a))
        const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a)
        bead(p, id === 3 ? 0.69 : 0.358, metal, 1.17, 0.23, q)
      }
      bead(mid, 0.86, accent)
      const a = chain(down(mid, 1.13, -1.15), 4, -0.18, 0.02)
      const b = chain(down(mid, 1.16, 1.13), 6, 0.156, -0.03)
      pendant(a, 0.74, metal)
      pendant(b, 0.86, id === 4 ? accent : metal)
    }
    if (id === 5) {
      const top = down(end, 3.26)
      bead(down(end, 0.8), 1.17, accent)
      spindle(
        [
          [0, -0.58],
          [1.56, -0.55],
          [1.59, -0.27],
          [1.27, 0],
          [1.19, 0.78],
          [0.85, 1.2],
          [0, 1.43],
        ],
        top,
        null,
        metal,
      )
      for (let i = 0; i < 42; i++) {
        const a = (tau * i) / 42,
          length = 11.6 + 0.6 * sin(a * 19) + 0.53 * cos(a * 7)
        const v = new T.Vector3(cos(a), 0, sin(a))
        const curve = new T.CatmullRomCurve3([
          down(top, 0.44).addScaledVector(v, 1.27),
          down(top, 3.85, 0.34).addScaledVector(v, 1.51 + 0.081 * cos(7 * a)),
          down(top, 9, 1.12).addScaledVector(v, 1.89 + 0.145 * sin(5 * a)),
          down(top, length, 1.34).addScaledVector(v, 2.16 + 0.23 * cos(a * 12)),
        ])
        add(
          new T.TubeGeometry(curve, 6, 0.174, 5),
          [
            0xd11e23, 0x891128, 0xc01d2f, 0x9b151c, 0xe32930, 0xb0120b,
            0xe97538,
          ][i % 7],
          null,
          null,
          threads,
        )
      }
    }
  }
  mesh(mergeGeometries(metalParts), fittings)
  if (threads.length) mesh(mergeGeometries(threads), silk)
  return g
}

// Templates share GPU resources. A preview head may itself be a clone of an
// already decorated head, so identify and replace by child name, not identity.
export function setHairpin(head, id) {
  const old = head.children.find((o) => o.name === pinName)
  if (old && old.userData.hairpin === id) return old
  if (old) head.remove(old)
  if (!Number.isInteger(id) || id < 0 || id > 5) return null
  const pin = (designs[id] ??= buildPin(id)).clone()
  head.add(pin)
  return pin
}
