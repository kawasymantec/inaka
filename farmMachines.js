// Compact Japanese field equipment. The machine's +Z end faces the door.
// Bake the stationary chassis and fittings once, then share between sheds.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { T, group, mesh, box, ball, cyl, line, bake } from './engine.js'

const { PI, sin, cos } = Math,
  tau = 2 * PI
const rubber = 0x201f1e,
  steel = 0x3a403f,
  rim = 0xd8d0b7,
  dust = 0x4b4234
const black = 0x1b1b18,
  nickel = 0x9fa19c,
  umber = 0x794628,
  red = 0xb82317
const orange = 0xd64815,
  blue = 0x23527c,
  honey = 0xe28d24
const shapes = new Map(),
  parts = new Map()
function cached(id, make) {
  if (!shapes.has(id)) shapes.set(id, make())
  return shapes.get(id)
}
// A repeatable, small linear data texture. The three channels describe
// fine dust, dry soil and clusters of scratches in old baked enamel.
function wearMap() {
  let state = 58913
  const rand = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const data = new Uint8Array(256 * 256 * 4)
  const cells = Float32Array.from({ length: 1024 }, rand)
  function v(x, z) {
    return cells[(x & 31) + 32 * (z & 31)]
  }
  for (let z = 0; z < 256; z++)
    for (let x = 0; x < 256; x++) {
      const k = 4 * (x + 256 * z),
        i = x >> 3,
        j = z >> 3,
        u = (x & 7) * 0.125,
        b = (z & 7) * 0.125
      const noise =
        (1 - b) * ((1 - u) * v(i, j) + u * v(i + 1, j)) +
        b * ((1 - u) * v(i, j + 1) + u * v(i + 1, j + 1))
      data[k] = rand() * 255
      data[k + 1] = 255 * (0.74 * noise + 0.26 * rand())
      data[k + 3] = 255
    }
  for (let j = 0; j < 517; j++) {
    const x = rand() * 256,
      z = rand() * 256,
      dx = rand() - 0.5,
      dz = rand() - 0.5
    const distance = 2 + rand() ** 4 * 44
    for (let s = 0; s < distance; s++) {
      const a = (x + dx * s + 0.45 * rand()) & 255,
        b = (z + dz * s + 0.45 * rand()) & 255
      data[4 * (a + 256 * b) + 2] = 112 + 143 * rand()
    }
  }
  const t = new T.DataTexture(data, 256, 256)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
function finish(enamel) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: enamel ? 33 : 18,
    specular: enamel ? 0x38342e : 0x211e1c,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.paintWear = { value: cached('wear', wearMap) }
    shader.uniforms.firedPaint = { value: enamel ? 1 : 0 }
    const shared = 'varying vec3 toolPoint, toolNormal, toolEye;\n'
    shader.vertexShader =
      shared +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      toolPoint=position;
      toolNormal=normal;
      toolEye=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz-position;`,
      )
    shader.fragmentShader =
      shared +
      'uniform sampler2D paintWear; uniform float firedPaint;\n' +
      shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=toolPoint;
      vec2 sampleAt=vec2(p.x-.709*p.z+.11*p.y,p.y+.573*p.z+.244*p.x);
      vec3 grit=texture2D(paintWear,sampleAt*1.29).rgb;
      vec3 dust=texture2D(paintWear,sampleAt.yx*.294).rgb;
      float grime=clamp((.54*grit.g+.45*dust.r+.21*grit.r-.32)*(1.-smoothstep(.08,1.26,p.y)),0.,.71);
      float chip=smoothstep(.27,.83,grit.b)*smoothstep(.23,.66,dust.g);
      float soot=(1.-smoothstep(.018,.119,diffuseColor.g))*(1.-firedPaint);
      diffuseColor.rgb*=.834+.173*grit.r+.135*dust.g-.18*grime;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.138,.088,.041),chip*.84);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.062,.035),grime*(.36+soot*.63));
      diffuseColor.rgb*=.58+.42*smoothstep(.03,.291,p.y);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      // The opening is the main light source under the roof. A broad
      // soft-edged highlight moves over the rounded panels with the eye.
      vec3 nn=normalize(toolNormal),vv=normalize(toolEye);
      vec3 dir=reflect(-vv,nn);
      float door=smoothstep(-.24,.48,dir.z)*(1.-smoothstep(.27,.73,abs(dir.y-.093)));
      float fres=pow(clamp(1.-dot(nn,vv),0.,1.),3.);
      float sky=door*.46+fres*.67+smoothstep(.11,.89,nn.y)*.22;
      float sheen=(.028+.046*firedPaint-.014*soot)*(.82+.34*grit.g)*(1.-grime-.26*chip);
      outgoingLight+=vec3(.83,.946,1.)*sheen*sky;
      #include <opaque_fragment>`,
      )
  }
  return mat
}
const plain = finish(false),
  paint = finish(true)
function roundBox(p, t, x, y, z, w, h, d, r) {
  const shape = cached(
    [w, h, d, r].join('/'),
    () => new RoundedBoxGeometry(w, h, d, 1, r),
  )
  return mesh(p, shape, t, x, y, z)
}
function ring(p, t, x, y, z, r, thick, n = 20) {
  const torus = cached(
    ['o', r, thick, n].join('/'),
    () => new T.TorusGeometry(r, thick, 5, n),
  )
  return mesh(p, torus, t, x, y, z)
}
function spindle(p, t, x, y, z, r, w, n = 12) {
  cyl(p, t, x, y, z, r, w, r, n).rotation.z = PI / 2
}
function tube(p, t, r, points, n = 6) {
  for (let k = 1; k < points.length; k++)
    line(p, t, points[k - 1], points[k], r, n)
}
function wheel(p, x, y, z, r, w, side, rear, style = rim) {
  const g = group(p, x, y, z)
  const tire = cached(
    'tire' + rear,
    () =>
      new T.LatheGeometry(
        [
          [0.48, -0.82],
          [0.54, -0.97],
          [0.708, -1],
          [0.859, -0.899],
          [0.931, -0.702],
          [0.941, 0],
          [0.931, 0.702],
          [0.859, 0.899],
          [0.708, 1],
          [0.54, 0.97],
          [0.48, 0.82],
        ].map(([u, v]) => new T.Vector2(u, v)),
        rear ? 26 : 20,
      ),
  )
  mesh(g, tire, rubber, 0, 0, 0, r, w * 0.5, r).rotation.z = -PI / 2
  // Alternating chevrons clear mud from the middle of a paddy tyre.
  const n = rear ? 19 : 15
  for (let j = 0; j < n; j++)
    for (const k of [-1, 1]) {
      const t = group(g)
      t.rotation.x = (tau * (j + k * 0.087)) / n
      const bar = box(
        t,
        j % 6 === 2 ? 0x3b342c : 0x302d27,
        k * 0.188 * w,
        0.947 * r,
        0,
        w * 0.581,
        0.091 * r,
        0.116 * r,
      )
      bar.rotation.y = k * (0.591 + (rear ? 0.081 : 0))
      const sideLug = box(
        t,
        0x2c2a25,
        k * 0.392 * w,
        0.879 * r,
        -0.037 * r,
        w * 0.16,
        0.147 * r,
        0.108 * r,
      )
      sideLug.rotation.z = -k * 0.34
      sideLug.rotation.x = -0.24
    }
  spindle(g, style, 0, 0, 0, r * 0.517, w * 0.843, 22)
  const face = side * w * 0.449
  for (const ratio of [0.59, 0.716, 0.778]) {
    const lip = ring(
      g,
      0x3b3832,
      side * w * (ratio === 0.716 ? 0.492 : 0.471),
      0,
      0,
      r * ratio,
      r * 0.013,
      23,
    )
    lip.rotation.y = PI / 2
  }
  ring(g, style, face, 0, 0, 0.474 * r, 0.026 * r).rotation.y = PI / 2
  spindle(g, 0x686450, face, 0, 0, 0.411 * r, 0.024, 18)
  spindle(g, style, face + 0.017 * side, 0, 0, 0.353 * r, 0.038, 16)
  spindle(g, steel, face + 0.049 * side, 0, 0, 0.15 * r, 0.12, 12)
  for (let k = 0; k < 6; k++) {
    const b = (k * PI) / 3
    spindle(
      g,
      0x5a554a,
      face + 0.047 * side,
      sin(b) * 0.226 * r,
      cos(b) * 0.226 * r,
      0.028 * r,
      0.029,
      6,
    )
  }
  return g
}
function mudguard(radius, width, angle, thickness) {
  return cached(['guard', radius, width, angle, thickness].join('/'), () => {
    const s = new T.Shape()
    for (let j = 0; j <= 24; j++) {
      const u = angle * (j / 12 - 1)
      const x = sin(u) * radius,
        y = cos(u) * radius
      if (j) s.lineTo(x, y)
      else s.moveTo(x, y)
    }
    for (let j = 24; j >= 0; j--) {
      const u = angle * (j / 12 - 1)
      s.lineTo(sin(u) * (radius - thickness), cos(u) * (radius - thickness))
    }
    s.closePath()
    const plate = new T.ExtrudeGeometry(s, {
      bevelEnabled: false,
      depth: width,
    })
    plate.translate(0, 0, -width * 0.5)
    return plate.rotateY(-PI * 0.5)
  })
}
function fender(g, mount, body, side, center, r, width) {
  const arch = group(g, side * 0.625, r, center)
  arch.rotation.x = -0.052
  mesh(arch, mudguard(r + 0.089, width, 1.065, 0.03), body, 0, 0, 0)
  mesh(
    arch,
    mudguard(r + 0.084, 0.036, 1.058, 0.167),
    body,
    -side * width * 0.452,
    0,
    0,
  )
  mesh(
    arch,
    mudguard(r + 0.086, 0.02, 1.067, 0.063),
    body,
    side * width * 0.494,
    0,
    0,
  )
  for (let j = -1; j <= 1; j++) {
    const s = group(arch)
    s.rotation.x = j * 0.549
    cyl(s, nickel, side * 0.113, r + 0.09, 0, 0.017, 0.019, 0.017, 6)
  }
  box(
    mount,
    black,
    side * 0.63,
    0.658,
    center - 0.563,
    0.31,
    0.36,
    0.03,
  ).rotation.x = -0.167
  box(mount, steel, side * 0.663, 1.185, center - 0.458, 0.274, 0.116, 0.093)
  box(mount, red, side * 0.622, 1.19, center - 0.515, 0.129, 0.079, 0.024)
  box(mount, honey, side * 0.745, 1.19, center - 0.515, 0.102, 0.073, 0.024)
  for (let j = -3; j <= 3; j++)
    box(
      mount,
      0x902b18,
      side * 0.594 + 0.018 * j,
      1.194,
      center - 0.53,
      0.006,
      0.061,
      0.004,
    )
}
function axleTools(frame, panels, body, drive) {
  // Lift arms, top link and the PTO shaft to a shrouded rotary cultivator.
  const z = -1.96
  for (const k of [-1, 1]) {
    const x = k * 0.362
    line(frame, steel, [x, 0.58, -0.99], [x, 0.366, z], 0.044)
    line(frame, nickel, [x, 0.36, z + 0.294], [x, 0.886, -1.018], 0.027)
    line(frame, steel, [x, 0.417, z], [k * 0.128, 0.894, z + 0.145], 0.037)
    line(
      frame,
      umber,
      [k * 0.147, 0.9, z + 0.136],
      [k * 0.147, 0.86, -1.023],
      0.036,
    )
  }
  line(frame, honey, [0, 0.492, -1.035], [0, 0.387, z], 0.086, 9)
  box(frame, steel, 0, 0.472, z, 0.248, 0.478, 0.354)
  const rotor = group(frame, 0, 0.278, z)
  spindle(rotor, umber, 0, 0.001, 0, 0.085, 1.673, 13)
  for (let j = 0; j < 14; j++)
    for (const k of [-1, 1]) {
      const t = group(rotor, (j - 6.5) * 0.115, 0, 0)
      t.rotation.x = (k * PI) / 2 + j * 1.318
      box(t, 0x5a4330, 0, 0.147, -0.033, 0.036, 0.165, 0.046).rotation.x = -0.21
      box(t, dust, k * 0.037, 0.215, -0.069, 0.087, 0.033, 0.089).rotation.x =
        -0.36
    }
  if (drive) drive.rotor = rotor
  const shield = group(panels, 0, 0.289, z)
  mesh(shield, mudguard(0.421, 1.796, 0.983, 0.039), body, 0, 0, 0)
  for (const x of [-0.847, -0.437, 0.437, 0.847])
    mesh(shield, mudguard(0.439, 0.059, 0.979, 0.021), body, x, 0, 0)
  box(panels, 0x956044, 0, 0.342, z - 0.422, 1.795, 0.411, 0.036).rotation.x =
    0.316
  box(frame, 0x4f4333, 0, 0.129, z - 0.494, 1.814, 0.145, 0.025)
  for (const k of [-1, 1]) {
    box(panels, body, k * 0.893, 0.391, z, 0.058, 0.486, 0.573)
    spindle(frame, dust, k * 0.932, 0.279, z, 0.126, 0.022, 12)
    line(
      frame,
      steel,
      [k * 0.517, 0.708, z],
      [k * 0.517, 0.175, z - 0.449],
      0.019,
    )
    line(
      frame,
      nickel,
      [k * 0.517, 0.628, z - 0.041],
      [k * 0.517, 0.454, z - 0.212],
      0.034,
    )
    box(panels, body, k * 0.808, 0.176, z - 0.058, 0.074, 0.042, 0.757)
  }
}
function controls(frame, paintwork, body) {
  // A moulded seat, sprung pedestal, shifter boots and angled steering shaft.
  cyl(frame, steel, 0, 0.851, -0.634, 0.125, 0.398, 0.197)
  roundBox(frame, 0x282727, 0, 1.044, -0.629, 0.509, 0.143, 0.46, 0.041)
  roundBox(
    frame,
    0x222325,
    0,
    1.272,
    -0.886,
    0.509,
    0.454,
    0.122,
    0.057,
  ).rotation.x = -0.149
  for (let n = 0; n < 4; n++)
    box(
      frame,
      0x303030,
      0,
      1.101 + n * 0.092,
      -0.802 - n * 0.015,
      0.398,
      0.026,
      0.036,
    )
  for (const side of [-1, 1]) {
    const x = side * 0.347
    box(frame, steel, x, 0.664, -0.244, 0.286, 0.068, 0.754)
    box(frame, 0x282421, x, 0.701, -0.23, 0.263, 0.026, 0.632)
    line(frame, steel, [x, 0.653, -0.272], [side * 0.561, 0.393, -0.152], 0.032)
    box(frame, 0x4b4c49, side * 0.536, 0.393, -0.091, 0.193, 0.046, 0.423)
    for (let n = -2; n <= 2; n++)
      box(
        frame,
        0x262424,
        side * 0.534,
        0.419,
        -0.09 + n * 0.066,
        0.167,
        0.016,
        0.029,
      )
    cyl(frame, rubber, x, 0.91, -0.492, 0.041, 0.123, 0.069)
    line(frame, nickel, [x, 0.907, -0.492], [x, 1.146, -0.368], 0.013)
    ball(
      frame,
      side < 0 ? honey : 0x232425,
      x,
      1.166,
      -0.358,
      0.041,
      0.066,
      0.042,
    )
    box(paintwork, body, side * 0.4, 0.899, -0.622, 0.077, 0.45, 0.66)
    line(
      frame,
      nickel,
      [side * 0.273, 0.744, -0.056],
      [side * 0.273, 0.876, 0.084],
      0.018,
    )
    box(
      frame,
      rubber,
      side * 0.272,
      0.764,
      -0.082,
      0.094,
      0.034,
      0.075,
    ).rotation.x = -0.32
  }
  line(frame, black, [0, 1.086, 0.198], [0, 1.39, -0.08], 0.047)
  const wheel = group(frame, 0, 1.392, -0.08)
  wheel.rotation.x = 0.83
  ring(wheel, black, 0, 0, 0, 0.203, 0.016)
  for (let n = 0; n < 3; n++)
    line(
      wheel,
      steel,
      [0, 0, 0],
      [0.2 * sin((n * tau) / 3), 0.2 * cos((n * tau) / 3), 0],
      0.013,
    )
  cyl(wheel, black, 0, 0, 0, 0.061, 0.054).rotation.x = PI * 0.5
  return wheel
}
function tractor(frame, panels, body, canopy, drive) {
  const rear = -0.773,
    front = 0.894
  box(frame, 0x393c3b, 0, 0.498, 0.005, 0.518, 0.291, 2.201)
  box(frame, 0x2d3334, 0, 0.792, 0.666, 0.623, 0.338, 1.13)
  for (const [z, y] of [
    [rear, 0.589],
    [front, 0.371],
  ])
    spindle(frame, steel, 0, y, z, 0.109, 1.245)
  for (const side of [-1, 1]) {
    const back = wheel(
      frame,
      side * 0.625,
      0.59,
      rear,
      0.593,
      0.316,
      side,
      true,
    )
    const nose = wheel(
      frame,
      side * 0.61,
      0.371,
      front,
      0.374,
      0.192,
      side,
      false,
    )
    if (drive) drive.wheels.push([back, 0.593, false], [nose, 0.374, true])
    fender(panels, frame, body, side, rear, 0.596, 0.387)
    line(
      frame,
      nickel,
      [side * 0.291, 0.522, front - 0.17],
      [side * 0.593, 0.362, front - 0.19],
      0.028,
    )
  }
  // The bonnet falls towards the paired headlamps. Recessed black grilles
  // and side louvres sit behind narrow pressed metal rims.
  roundBox(
    panels,
    body,
    0,
    1.104,
    0.744,
    0.75,
    0.546,
    1.367,
    0.085,
  ).rotation.x = 0.078
  roundBox(
    panels,
    body,
    0,
    1.078,
    0.109,
    0.743,
    0.689,
    0.263,
    0.065,
  ).rotation.x = -0.11
  box(frame, 0x252d2f, 0, 1.006, 1.423, 0.625, 0.369, 0.046).rotation.x = 0.077
  for (let j = 0; j < 11; j++)
    box(frame, 0x4d5151, 0, 0.873 + j * 0.021, 1.449, 0.568, 0.007, 0.019)
  for (let j = -4; j <= 4; j++)
    box(frame, 0x27292a, j * 0.062, 0.976, 1.455, 0.009, 0.223, 0.011)
  for (const x of [-0.289, 0.289])
    for (const y of [0.855, 1.084])
      cyl(frame, nickel, x, y, 1.462, 0.01, 0.015, 0.01, 6).rotation.x = PI / 2
  for (const k of [-1, 1]) {
    roundBox(
      frame,
      0x59574e,
      k * 0.181,
      1.162,
      1.457,
      0.246,
      0.124,
      0.064,
      0.021,
    )
    roundBox(
      frame,
      0xc1bdad,
      k * 0.181,
      1.162,
      1.486,
      0.207,
      0.09,
      0.031,
      0.014,
    )
    for (let j = -4; j <= 4; j++)
      box(
        frame,
        j % 2 ? 0x9e9c96 : 0xe1decd,
        k * 0.181 + j * 0.021,
        1.161,
        1.503,
        0.008,
        0.067,
        0.006,
      )
    box(frame, 0xf3ebcc, k * 0.181, 1.181, 1.509, 0.183, 0.011, 0.004)
    for (let j = 0; j < 7; j++)
      box(
        frame,
        black,
        k * 0.376,
        1.042,
        0.914 + j * 0.051,
        0.014,
        0.173,
        0.024,
      ).rotation.x = 0.299
    box(
      frame,
      0xf1ddbe,
      k * 0.378,
      1.215,
      0.748,
      0.012,
      0.048,
      1.006,
    ).rotation.x = 0.077
    box(
      frame,
      0x343233,
      k * 0.379,
      1.187,
      0.748,
      0.012,
      0.015,
      1.006,
    ).rotation.x = 0.077
    // Roll-over frame and the posts of the amber hazard lights.
    tube(
      frame,
      steel,
      0.04,
      [
        [k * 0.405, 0.785, rear],
        [k * 0.447, 1.65, -1.042],
        [k * 0.447, 2.174, -1.042],
      ],
      7,
    )
    line(
      frame,
      black,
      [k * 0.691, 1.214, rear],
      [k * 0.728, 1.569, rear],
      0.019,
    )
    cyl(frame, 0xd37019, k * 0.728, 1.584, rear, 0.061, 0.095)
    cyl(frame, 0x602f1b, k * 0.728, 1.534, rear, 0.072, 0.021)
    if (canopy)
      tube(frame, steel, 0.029, [
        [k * 0.441, 1.775, -1.042],
        [k * 0.403, 2.195, -0.43],
        [k * 0.403, 2.195, 0.133],
      ])
  }
  box(frame, steel, 0, 2.155, -1.042, 0.948, 0.081, 0.076)
  if (canopy) {
    roundBox(panels, 0xe0d4b8, 0, 2.241, -0.409, 1.431, 0.115, 1.682, 0.042)
    box(frame, steel, 0, 2.184, -0.407, 1.398, 0.043, 1.64)
  }
  // Dark heat shield, stack and kick-out cap.
  tube(
    frame,
    black,
    0.044,
    [
      [-0.33, 0.733, 0.362],
      [-0.413, 0.957, 0.415],
      [-0.413, 1.896, 0.415],
      [-0.413, 2.005, 0.36],
    ],
    9,
  )
  cyl(frame, 0x575754, -0.413, 1.46, 0.415, 0.071, 0.603)
  for (let j = 0; j < 9; j++)
    cyl(
      frame,
      0x333331,
      -0.413,
      1.232 + j * 0.052,
      0.415,
      0.074,
      0.011,
      0.074,
      9,
    )
  box(frame, steel, 0, 0.546, 1.266, 0.703, 0.181, 0.411)
  for (let j = -3; j <= 3; j++)
    box(frame, 0x474844, j * 0.086, 0.543, 1.388, 0.073, 0.23, 0.264)
  spindle(frame, 0x252522, 0, 0.511, 1.416, 0.042, 0.691)
  for (const side of [-1, 1])
    box(frame, steel, 0, 0.512 + 0.064 * side, 1.542, 0.121, 0.03, 0.199)
  cyl(frame, nickel, 0, 0.515, 1.599, 0.019, 0.188)
  ring(frame, dust, 0, 0.614, 1.597, 0.034, 0.008, 12)
  const wheelHub = controls(frame, panels, body)
  if (drive) {
    drive.steer = wheelHub
    drive.hitch = group(frame, 0, 0.718, -1.015)
    const metal = group(drive.hitch, 0, -0.718, 1.015)
    const enamel = group(drive.hitch, 0, -0.718, 1.015)
    axleTools(metal, enamel, body, drive)
    drive.attachment = enamel
  } else axleTools(frame, panels, body)
}

function cultivator(frame, panels, drive) {
  // A smaller walk-behind rotary tiller, engine ahead of the driven axle.
  for (const k of [-1, 1]) {
    const t = group(frame, k * 0.292, 0.202, 0.171)
    if (drive) drive.wheels.push([t, 0.202, false])
    spindle(t, rubber, 0, 0, 0, 0.183, 0.115, 16)
    spindle(t, rim, 0, 0, 0, 0.117, 0.128)
    spindle(t, dust, 0, 0, 0, 0.047, 0.162)
    for (let j = 0; j < 12; j++) {
      const bar = group(t)
      bar.rotation.x = (j * PI) / 6
      box(bar, rubber, 0, 0.184, 0, 0.133, 0.041, 0.052)
    }
    tube(frame, 0x848684, 0.025, [
      [k * 0.107, 0.382, 0],
      [k * 0.168, 0.828, -0.58],
      [k * 0.289, 1.132, -0.93],
      [k * 0.292, 1.133, -1.008],
    ])
    line(frame, black, [k * 0.292, 1.133, -1], [k * 0.31, 1.105, -1.183], 0.025)
    tube(
      frame,
      black,
      0.009,
      [
        [k * 0.134, 0.431, 0.218],
        [k * 0.261, 0.697, -0.593],
        [k * 0.296, 1.111, -1.057],
      ],
      5,
    )
  }
  box(frame, steel, 0, 0.351, 0.08, 0.36, 0.111, 1.13)
  box(frame, black, 0, 0.51, 0.335, 0.401, 0.233, 0.443)
  for (let j = 0; j < 5; j++)
    box(frame, nickel, 0, 0.45 + j * 0.03, 0.559, 0.32, 0.01, 0.023)
  roundBox(panels, red, 0, 0.689, 0.34, 0.481, 0.166, 0.471, 0.038)
  cyl(frame, black, 0, 0.784, 0.354, 0.065, 0.032)
  box(panels, red, 0, 0.343, -0.401, 0.825, 0.14, 0.48)
  const rotor = group(frame, 0, 0.182, -0.401)
  if (drive) drive.rotor = rotor
  spindle(rotor, umber, 0, 0.006, 0.001, 0.046, 0.746)
  for (let j = 0; j < 9; j++) {
    const blade = group(rotor, (j - 4) * 0.078, 0, 0)
    blade.rotation.x = j
    box(blade, dust, 0, 0, 0, 0.029, 0.338, 0.093)
  }
  line(frame, steel, [-0.241, 0.958, -0.746], [0.241, 0.958, -0.746], 0.023)
}

// Four flats of young rice sit on the back of the sliding feed tray.
// Keep the shoots in one buffer and reuse it on the next trip.
function riceFlats() {
  let seed = 137
  const sample = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pos = [],
    shades = []
  const dark = new T.Color(0x34501d),
    light = new T.Color(0x9bb839)
  for (let i = 0; i < 4; i++) {
    const center = (i - 1.5) * 0.394
    const height = [0.876, 0.904, 0.862, 0.936][i]
    for (let n = 0; n < 750; n++) {
      const x = center + 0.28 * (sample() - 0.5)
      const y = -0.453 + height * sample()
      const z = -0.089
      const width = 0.005 + 0.005 * sample()
      const reach = 0.052 + sample() * 0.079
      pos.push(
        x - width,
        y,
        z,
        x + width,
        y,
        z,
        x + sample() * 0.067 - 0.033,
        y + reach * 0.65,
        z - reach,
      )
      const shade = 0.57 + 0.77 * sample()
      shades.push(
        dark.r,
        dark.g,
        dark.b,
        dark.r,
        dark.g,
        dark.b,
        light.r * shade,
        light.g * shade,
        light.b * shade,
      )
    }
  }
  const grass = new T.BufferGeometry()
  grass.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  grass.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  grass.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const shoots = new T.Mesh(grass, mat)
  shoots.receiveShadow = true
  return shoots
}

function transplanter(frame, panels, drive) {
  // A four-row rice planter. Slender paddle wheels and individual floats
  // let this chassis sit much higher off the bed than the tractor.
  const enamel = 0xd6d6c5,
    track = 0x5b6b60,
    tray = 0x345840
  for (const side of [-1, 1]) {
    for (const back of [false, true]) {
      const r = back ? 0.411 : 0.271,
        z = back ? -0.411 : 0.742,
        x = (back ? 0.576 : 0.471) * side
      const o = group(frame, x, r, z)
      if (drive) drive.wheels.push([o, r, !back])
      ring(o, rubber, 0, 0, 0, r - 0.052, 0.034, 22).rotation.y = PI / 2
      spindle(o, track, 0, 0, 0, 0.079, 0.106, 9)
      spindle(o, nickel, 0, 0, 0, 0.05, 0.118, 9)
      for (let j = 0; j < 16; j++) {
        const a = group(o)
        a.rotation.x = (j * PI) / 8
        box(
          a,
          black,
          0,
          r - 0.031,
          0,
          back ? 0.129 : 0.091,
          0.058,
          0.035,
        ).rotation.y = side * 0.35
        if (!(j % 2)) box(a, track, 0, r * 0.46, 0, 0.026, r * 0.804, 0.028)
      }
      line(frame, steel, [0, 0.586, z], [x, r, z], 0.057, 8)
    }
    box(panels, enamel, side * 0.562, 0.82, -0.383, 0.329, 0.1, 0.725)
    box(frame, black, side * 0.376, 0.667, 0.061, 0.293, 0.076, 0.708)
    tube(frame, steel, 0.021, [
      [side * 0.4, 0.67, 0.13],
      [side * 0.774, 0.83, 0.379],
      [side * 0.774, 1.46, 0.749],
    ])
    // Seedling flat carriers fold up over each front paddle wheel.
    for (let j = 0; j < 3; j++) {
      const flat = group(
        panels,
        side * 0.758,
        1.035 + j * 0.23,
        0.52 + j * 0.141,
      )
      flat.rotation.x = 0.104
      box(flat, enamel, 0, 0, 0, 0.404, 0.032, 0.69)
      for (const edge of [-1, 1])
        box(flat, enamel, edge * 0.19, 0.035, 0, 0.019, 0.066, 0.69)
      if (j === 0) box(flat, tray, 0, 0.032, 0, 0.32, 0.058, 0.61)
    }
    line(
      frame,
      steel,
      [side * 0.611, 0.447, -0.487],
      [side * 0.611, 0.456, -1.21],
      0.037,
    )
    line(
      frame,
      nickel,
      [side * 0.611, 0.457, -1.183],
      [side * 0.624, 0.816, -1.061],
      0.028,
    )
  }
  box(frame, steel, 0, 0.531, 0.026, 0.536, 0.216, 1.75)
  roundBox(
    panels,
    enamel,
    0,
    0.819,
    0.806,
    0.61,
    0.476,
    0.963,
    0.074,
  ).rotation.x = 0.111
  roundBox(
    panels,
    0xc23314,
    0,
    1.038,
    0.822,
    0.63,
    0.133,
    0.98,
    0.055,
  ).rotation.x = 0.112
  box(frame, black, 0, 0.793, 1.284, 0.465, 0.188, 0.044).rotation.x = 0.105
  for (let j = 0; j < 4; j++)
    box(frame, steel, 0, 0.726 + j * 0.043, 1.314, 0.414, 0.013, 0.012)
  box(frame, 0xe1dec3, 0, 0.951, 1.298, 0.431, 0.064, 0.03)
  line(frame, steel, [0, 0.827, 0.414], [0, 1.24, 0.164], 0.041)
  const steer = group(frame, 0, 1.266, 0.141)
  steer.rotation.x = 1.07
  if (drive) drive.steer = steer
  ring(steer, black, 0, 0, 0, 0.177, 0.019)
  for (let j = 0; j < 3; j++)
    line(
      steer,
      steel,
      [0, 0, 0],
      [sin((j * tau) / 3) * 0.17, cos((j * tau) / 3) * 0.17, 0],
      0.015,
    )
  cyl(frame, 0x5f645e, 0, 0.748, -0.333, 0.169, 0.284)
  roundBox(frame, 0x2c2c29, 0, 0.939, -0.334, 0.473, 0.114, 0.409, 0.051)
  roundBox(
    frame,
    black,
    0,
    1.121,
    -0.572,
    0.492,
    0.411,
    0.112,
    0.043,
  ).rotation.x = -0.14
  // Inclined sheet and division rails above the four planting claws.
  if (drive) {
    drive.hitch = group(frame)
    frame = drive.hitch
    panels = drive.attachment = group(frame)
  }
  const rack = group(panels, 0, 1.103, -1.255)
  if (drive) drive.rack = rack
  rack.rotation.x = 0.316
  box(rack, 0x9eaa9c, 0, 0, 0, 1.616, 1.107, 0.117)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.394
    box(rack, tray, x, 0, 0.064, 0.278, 0.871, 0.037)
    if (drive) box(rack, 0x384625, x, -0.01, -0.083, 0.294, 0.895, 0.031)
    for (const side of [-1, 1]) {
      box(rack, 0x627569, x + side * 0.096, 0, -0.061, 0.053, 0.962, 0.027)
      box(rack, enamel, x + side * 0.159, 0.04, 0.099, 0.026, 1.184, 0.113)
    }
    box(panels, enamel, x, 0.152, -1.167, 0.243, 0.103, 0.695)
    box(panels, enamel, x, 0.181, -0.795, 0.244, 0.091, 0.147).rotation.x =
      -0.299
    box(frame, track, x, 0.344, -1.28, 0.163, 0.131, 0.531)
    spindle(frame, 0x71766a, x, 0.352, -1.466, 0.097, 0.218, 9)
    if (drive) {
      const claw = group(frame, x, 0.352, -1.466)
      line(claw, steel, [0, 0.116, 0.087], [0, -0.075, -0.172], 0.024)
      box(claw, umber, 0, -0.148, -0.181, 0.045, 0.214, 0.031)
      for (const side of [-1, 1])
        box(claw, nickel, side * 0.015, -0.237, -0.196, 0.011, 0.094, 0.018)
      drive.claws.push(claw)
    } else {
      line(frame, steel, [x, 0.468, -1.379], [x, 0.277, -1.638], 0.024)
      box(frame, umber, x, 0.238, -1.647, 0.045, 0.16, 0.031)
    }
  }
  box(panels, enamel, 0, 0.578, -1.43, 1.673, 0.116, 0.214)
  spindle(frame, steel, 0, 0.441, -1.243, 0.055, 1.588)
}

// Use the same dimensions, tyre blocks, wear map and linkage as the
// parked model. While driven, each articulated part gets its own pivot.
// Baking the pieces independently keeps moving hardware to one draw per
// axle end, steering wheel, cover, shaft or planting claw.
export function fieldMachine(kind, barn) {
  const g = new T.Group(),
    frame = group(g),
    panels = group(g)
  const drive = { g, wheels: [], claws: [] }
  if (kind === 'planter') transplanter(frame, panels, drive)
  else if (kind === 'cultivator') cultivator(frame, panels, drive)
  else tractor(frame, panels, barn % 2 ? blue : orange, barn % 2 === 0, drive)
  const owned = []
  function merge(part, material = plain) {
    const skin = bake(part)
    if (!skin) return
    skin.material = material
    owned.push(skin.geometry)
    // Empty intermediate groups no longer carry scene geometry.
    part.clear()
    part.add(skin)
  }
  function split(part, parent = g, material = plain) {
    if (!part) return
    parent.attach(part)
    merge(part, material)
  }
  for (const [wheel] of drive.wheels) split(wheel)
  for (const claw of drive.claws) split(claw, drive.hitch)
  split(drive.steer)
  split(drive.rotor, drive.hitch || g)
  split(drive.rack, drive.hitch, paint)
  const separate = drive.hitch
    ? [drive.rotor, drive.rack, ...drive.claws].filter(Boolean)
    : []
  if (drive.hitch) {
    for (const part of separate) part.removeFromParent()
    drive.hitch.removeFromParent()
    const cover = drive.attachment
    merge(cover, paint)
    cover.removeFromParent()
    merge(drive.hitch)
    drive.hitch.add(cover, ...separate)
    g.add(drive.hitch)
  }
  merge(frame)
  merge(panels, paint)
  if (drive.rack) drive.rack.add(cached('riceFlats', riceFlats).clone())
  drive.release = () => {
    for (const geo of owned) geo.dispose()
  }
  return drive
}

function machine(id) {
  if (parts.has(id)) return parts.get(id)
  const g = new T.Group(),
    frame = group(g),
    panels = group(g)
  if (id === 3) transplanter(frame, panels)
  else if (id === 2) cultivator(frame, panels)
  else tractor(frame, panels, id === 0 ? orange : blue, id === 0)
  const shell = bake(panels),
    body = bake(frame)
  shell.material = paint
  body.material = plain
  g.clear()
  g.add(shell, body)
  parts.set(id, g)
  return g
}
export function bayPositions(i) {
  // Leave enough space for the walking route and a turn at the bench.
  const tractor = [
    [-1.564, -1.358, -1.27, -1.358][i],
    [1.15, 0.628, 0.328, 1.04][i],
    i % 2 ? 0.037 : 0.094,
  ]
  const planter = i === 0 || i === 3
  return {
    tractor,
    planter,
    other: [
      i === 0 ? 1.915 : 1.74,
      planter ? 0.885 : 1.738,
      planter ? (i ? 0.103 : -0.113) : -0.251,
    ],
  }
}
// At a distance keep the machines in the open door, but omit the tread
// blocks, linkage, instruments and paint shader. Both share one draw.
function silhouettes(i, [x, z, turn], [u, v, r], planter) {
  const g = new T.Group(),
    t = group(g, x, 0.014, z, turn),
    s = group(g, u, 0.014, v, r)
  const c = i % 2 ? blue : orange
  box(t, steel, 0, 0.522, -0.105, 0.704, 0.384, 2.61)
  box(t, c, 0, 1.069, 0.71, 0.748, 0.59, 1.415)
  box(t, black, 0, 0.993, 1.43, 0.679, 0.411, 0.04)
  box(t, c, 0, 0.46, -1.942, 1.84, 0.396, 0.833)
  if (i % 2 === 0) box(t, rim, 0, 2.241, -0.409, 1.431, 0.115, 1.682)
  for (const k of [-1, 1]) {
    spindle(t, rubber, k * 0.625, 0.59, -0.773, 0.589, 0.316, 10)
    spindle(t, rubber, k * 0.61, 0.371, 0.894, 0.371, 0.192, 9)
    box(t, 0xcccaac, k * 0.183, 1.17, 1.455, 0.222, 0.107, 0.041)
    box(t, c, k * 0.63, 1.194, -0.773, 0.364, 0.112, 0.852)
    box(t, steel, k * 0.449, 1.673, -1.04, 0.082, 0.989, 0.081)
    spindle(
      s,
      rubber,
      k * (planter ? 0.52 : 0.3),
      planter ? 0.355 : 0.19,
      0,
      planter ? 0.356 : 0.189,
      0.123,
      8,
    )
    if (planter) box(s, rim, k * 0.761, 1.255, 0.69, 0.412, 0.051, 0.683)
  }
  if (planter) {
    box(s, rim, 0, 0.697, 0.239, 0.706, 0.543, 2.04)
    box(s, red, 0, 1.012, 0.781, 0.678, 0.131, 0.972)
    box(s, 0x496653, 0, 1.088, -1.242, 1.65, 1.144, 0.128).rotation.x = 0.321
  } else box(s, red, 0, 0.531, 0.303, 0.506, 0.41, 0.545)
  // The reduced model remains a single draw. Its two contiguous ranges
  // let a single machine leave the barn without hiding its neighbour.
  let first = 0
  t.traverse((o) => {
    if (o.isMesh)
      first += o.geometry.index?.count ?? o.geometry.attributes.position.count
  })
  const model = bake(g, false)
  model.userData.first = first
  return model
}
const barns = new Map()
export function hideParkedMachine(kind, i) {
  const bay = barns.get(i)
  if (!bay) return () => {}
  const tractor = kind === 'tractor'
  const { geometry, userData } = bay.far
  const parked = bay.near.children[tractor ? 0 : 1]
  parked.visible = false
  geometry.setDrawRange(
    tractor ? userData.first : 0,
    tractor ? geometry.index.count - userData.first : userData.first,
  )
  return () => {
    parked.visible = true
    geometry.setDrawRange(0, Infinity)
  }
}

export function implementsInBay(
  g,
  support,
  roof,
  i,
  { tractor, planter, other },
) {
  const level = new T.LOD(),
    near = new T.Group()
  level.addLevel(near, 0)
  const far = silhouettes(i, tractor, other, planter)
  level.addLevel(far, 43, 0.116)
  barns.set(i, { near, far })
  g.add(level)
  function add(id, x, z, r) {
    const o = machine(id).clone()
    near.add(o)
    o.position.set(x, 0.014, z)
    o.rotation.y = r
    return o
  }
  const [unit, z, facing] = tractor,
    [second, v, r] = other
  add(i % 2, unit, z, facing)
  support(unit, z, 1.566, 2.456, 1.49, facing)
  support(
    unit + 1.349 * sin(facing),
    z + 1.349 * cos(facing),
    0.885,
    0.536,
    1.24,
    facing,
  )
  support(
    unit - 1.86 * sin(facing),
    z - 1.86 * cos(facing),
    1.863,
    1.357,
    0.922,
    facing,
  )
  if (i % 2 === 0)
    roof(
      unit - 0.409 * sin(facing),
      z - 0.409 * cos(facing),
      1.43,
      1.68,
      2.162,
      2.32,
      facing,
    )
  if (planter) {
    add(3, second, v, r)
    support(second - 0.151 * sin(r), v - 0.151 * cos(r), 1.85, 2.967, 1.62, r)
  } else {
    add(2, second, v, r)
    support(second - 0.24 * sin(r), v - 0.24 * cos(r), 0.844, 1.734, 1.12, r)
  }
}
