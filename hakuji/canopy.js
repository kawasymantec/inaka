import * as T from 'three'
import { group } from './modelParts.js'
import { canvas } from './instruments.js'

// Glazed cockpit sill, inset annunciators and the two linked throttles.
// Dimensions are measured from the pilot's eye. All changeable
// status lamps share a single atlas so even the alarm uses one texture.
export function canopy({
  root,
  box,
  rod,
  cylinder,
  panel,
  bolts,
  screen,
  steel,
  ink,
  silver,
  rubber,
  copper,
  brass,
  blue,
  gold,
  Z,
  emit,
}) {
  const { cos, sin, PI } = Math
  const visor = group(root, 0, -0.125, -0.841)
  const tell = canvas(896, 128)
  const draw = tell.image.getContext('2d')
  const status = screen(visor, tell, 0, 0, 0.036, 0.221, 0.023)
  status.rotation.x = -0.286
  panel(visor, ink, 0, 0, -0.052, 0.281, 0.026, 0.119)
  const yoke = group(root, 0, -0.133, -1.012)
  panel(yoke, ink, 0, -0.257, 0, 1.536, 0.525, 0.141, 0.037)
  panel(yoke, steel, 0, -0.019, 0.045, 1.209, 0.041, 0.073, 0.009)
  panel(yoke, rubber, 0, -0.021, 0.078, 1.182, 0.036, 0.031, 0.008)
  panel(yoke, 0xf4f6fc, 0, -0.005, 0.082, 0.926, 0.021, 0.063, 0.006, 3)
  panel(yoke, ink, 0, 0.007, 0.114, 0.447, 0.02, 0.073, 0.007)
  box(yoke, blue, 0, 0.007, 0.151, 0.293, 0.003, 0.002)
  panel(visor, ink, 0, 0, 0.007, 0.269, 0.036, 0.044, 0.009)
  bolts(visor, 0, 0, 0.029, 0.246, 0.02, 0.004)
  // Light from the instrument banks catches only the lower edge and seams
  // of the curved laminate. The entire upper arc stays optically clear.
  const glow = { value: 0 }
  const glass = new T.Mesh(
    new T.CylinderGeometry(
      1.55,
      1.21,
      1.52,
      44,
      1,
      true,
      Math.PI * 0.5,
      Math.PI,
    ),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      uniforms: { glow },
      vertexShader: `
      varying vec2 pane;
      void main(){
        pane=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 pane;
      uniform float glow;
      void main(){
        float h=pane.y;
        float u=abs(pane.x-.5);
        float rim=pow(max(0.,1.-h*5.7),3.);
        float glint=1.-smoothstep(.0,.0015,abs(u-.221-.094*h));
        float a=glow*(1.-smoothstep(.75,.99,h))*(rim*.075+glint*.074+u*u*.066)*(1.-smoothstep(.42,.499,u));
        gl_FragColor=vec4(.44,.87,1.,a);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  glass.position.set(0, 0.613, 0.187)
  root.add(glass)
  // A moulded fairing is cut from a bevelled sheet. The footprint follows
  // the swept window frame while leaving the centreline open above the CRT.
  function cheek(k, plate, tint, points, depth, z) {
    const shape = new T.Shape()
    points.forEach(([x, y], i) =>
      i ? shape.lineTo(k * x, y) : shape.moveTo(k * x, y),
    )
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    })
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, Math.abs(uv.getX(i)) * 0.93, uv.getY(i) + 0.55)
    emit(root, g, tint, 0, 0, z, 1, 1, 1, null, plate)
  }
  const lightTexture = canvas(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.14, '#ffffff95')
    g.addColorStop(0.44, '#ffffff2c')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  function flare(g, x, y, z, w, h, col, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: lightTexture,
        color: col,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(w, h, 1)
    g.add(sprite)
    return sprite.material
  }
  const lights = []
  for (const k of [-1, 1]) {
    // The interrupter racks and flexible umbilicals continue round both
    // sides of the tub, also visible when looking back over a shoulder.
    const rack = group(root, k * 0.859, -0.491, 0.055)
    rack.rotation.y = -k * PI * 0.5
    panel(rack, steel, 0, -0.13, 0, 0.853, 0.942, 0.076, 0.044)
    panel(rack, ink, 0, -0.147, 0.034, 0.833, 0.894, 0.038, 0.033)
    panel(rack, steel, 0, -0.61, 0.16, 0.829, 0.106, 0.227, 0.031)
    panel(rack, ink, 0, -0.61, 0.258, 0.795, 0.092, 0.063)
    for (const x of [-0.467, 0.462]) {
      panel(rack, steel, x, -0.049, 0.045, 0.101, 0.89, 0.16, 0.02)
      panel(rack, rubber, x, -0.052, 0.111, 0.083, 0.832, 0.041)
      bolts(rack, x, -0.04, 0.134, 0.058, 0.788)
    }
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.266
      panel(rack, steel, x, 0.124, 0.05, 0.237, 0.322, 0.044, 0.018)
      panel(rack, rubber, x, 0.124, 0.063, 0.219, 0.295, 0.033, 0.012)
      bolts(rack, x, 0.124, 0.079, 0.197, 0.278, 0.008)
      for (let i = 0; i < 10; i++) {
        const y = 0.233 - i * 0.024
        box(rack, steel, x, y, 0.083, 0.168, 0.014, 0.013, [0.31, 0, 0])
        box(
          rack,
          i === 0 ? gold : i === 1 ? blue : silver,
          x,
          y + 0.004,
          0.092,
          0.141,
          0.0018,
          0.004,
        )
      }
      panel(rack, ink, x, -0.29, 0.073, 0.244, 0.418, 0.056, 0.014)
      panel(rack, steel, x, -0.29, 0.095, 0.213, 0.392, 0.031, 0.011)
      panel(rack, rubber, x, -0.289, 0.107, 0.183, 0.369, 0.017, 0.008)
      bolts(rack, x, -0.29, 0.108, 0.184, 0.356, 0.006)
      for (let i = -1; i <= 1; i++) {
        const u = x + i * 0.048
        box(rack, steel, u, -0.196, 0.121, 0.039, 0.136, 0.02)
        box(rack, rubber, u, -0.19, 0.132, 0.036, 0.118, 0.013)
        box(
          rack,
          i === 0 ? gold : silver,
          u,
          -0.148,
          0.139,
          0.021,
          0.008,
          0.005,
        )
        cylinder(rack, steel, u, -0.204, 0.141, 0.015, 0.037, 0.012, Z, 8)
        cylinder(rack, copper, u, -0.32, 0.124, 0.024, 0.028, 0.021, Z, 12)
        rod(rack, ink, [u, -0.32, 0.129], [u, -0.408, 0.239], 0.016)
        rod(rack, ink, [u, -0.408, 0.239], [u, -0.618, 0.239], 0.016)
      }
    }
    for (const y of [-0.049, 0.331]) {
      rod(rack, copper, [-0.51, y, 0.087], [0.499, y, 0.087], 0.021)
      for (let i = -2; i <= 2; i++)
        rod(
          rack,
          steel,
          [0.198 * i - 0.023, y, 0.087],
          [0.198 * i + 0.023, y, 0.087],
          0.032,
        )
    }
    // The swept corner posts stay in the outer edge of a 16:9 view.
    // There is no crossmember in the sight line when the pilot looks up.
    const A = [k * 0.742, -0.179, -0.576],
      B = [k * 0.849, 0.093, -0.471],
      C = [k * 1.057, 0.617, -0.171]
    rod(root, ink, A, B, 0.061, 0.045, 8)
    rod(root, steel, B, C, 0.043, 0.036, 8)
    // The lateral brace continues up to the crown, above the clear field of view.
    const bend = [k * 1.096, 0.786, 0.031]
    rod(root, steel, [k * 1.051, 0.596, -0.18], bend, 0.046, 0.054, 8)
    rod(root, ink, bend, [k * 0.853, 1.033, 1.051], 0.054, 0.118, 8)
    rod(
      root,
      ink,
      [k * 1.035, 0.572, -0.2],
      [k * 1.067, 0.657, -0.139],
      0.046,
      0.048,
      8,
    )
    rod(
      root,
      brass,
      [k * 1.063, 0.633, -0.154],
      [k * 1.067, 0.646, -0.145],
      0.048,
      0.05,
      8,
    )
    rod(
      root,
      silver,
      [k * 0.827, 0.102, -0.444],
      [k * 1.032, 0.61, -0.145],
      0.012,
      0.007,
    )
    rod(
      root,
      rubber,
      [k * 0.811, 0.097, -0.45],
      [k * 1.015, 0.61, -0.151],
      0.01,
      0.007,
    )
    rod(
      root,
      ink,
      [k * 0.795, -0.06, -0.523],
      [k * 0.866, 0.126, -0.447],
      0.053,
      0.046,
    )
    rod(
      root,
      brass,
      [k * 0.843, 0.067, -0.47],
      [k * 0.85, 0.086, -0.46],
      0.054,
      0.051,
    )
    cheek(
      k,
      0,
      ink,
      [
        [0.185, -0.173],
        [0.247, -0.117],
        [0.491, -0.117],
        [0.691, -0.198],
        [0.694, -0.368],
        [0.192, -0.364],
      ],
      0.081,
      -0.965,
    )
    cheek(
      k,
      3,
      0xe4e6eb,
      [
        [0.219, -0.157],
        [0.257, -0.119],
        [0.482, -0.119],
        [0.537, -0.148],
        [0.483, -0.166],
        [0.252, -0.166],
      ],
      0.064,
      -0.92,
    )
    cheek(
      k,
      3,
      0xe3e5e8,
      [
        [0.499, -0.174],
        [0.557, -0.153],
        [0.691, -0.209],
        [0.691, -0.316],
        [0.632, -0.28],
      ],
      0.051,
      -0.931,
    )
    panel(root, ink, k * 0.346, -0.237, -0.862, 0.246, 0.145, 0.054, 0.017)
    panel(root, steel, k * 0.48, -0.233, -0.868, 0.042, 0.141, 0.068, 0.009)
    for (let j = 0; j < 5; j++)
      box(
        root,
        j === 0 ? gold : j < 4 ? blue : ink,
        k * 0.48,
        -0.188 - j * 0.021,
        -0.832,
        0.018,
        0.008,
        0.006,
      )
    rod(
      root,
      ink,
      [k * 0.508, -0.14, -0.861],
      [k * 0.749, -0.169, -0.562],
      0.043,
    )
    rod(
      root,
      silver,
      [k * 0.512, -0.137, -0.833],
      [k * 0.739, -0.16, -0.545],
      0.019,
    )
    rod(
      root,
      blue,
      [k * 0.511, -0.132, -0.813],
      [k * 0.732, -0.152, -0.533],
      0.003,
    )
    panel(root, ink, k * 0.789, -0.191, -0.037, 0.171, 0.151, 1.132, 0.031)
    panel(root, steel, k * 0.897, -0.179, -0.211, 0.089, 0.176, 1.207, 0.023)
    panel(root, rubber, k * 0.911, -0.139, -0.223, 0.081, 0.169, 1.211, 0.028)
    // Interlocking chevron at the change in angle at the window shoulder.
    cheek(
      k,
      3,
      0xf6f5f3,
      [
        [0.503, -0.143],
        [0.571, -0.136],
        [0.712, -0.181],
        [0.758, -0.23],
        [0.714, -0.255],
        [0.58, -0.204],
      ],
      0.149,
      -0.817,
    )
    cheek(
      k,
      0,
      ink,
      [
        [0.522, -0.157],
        [0.572, -0.148],
        [0.713, -0.2],
        [0.731, -0.223],
        [0.704, -0.231],
        [0.592, -0.18],
      ],
      0.157,
      -0.814,
    )
    rod(
      root,
      blue,
      [k * 0.548, -0.156, -0.653],
      [k * 0.711, -0.213, -0.653],
      0.0028,
    )

    panel(
      root,
      0xeae8e6,
      k * 0.765,
      -0.127,
      -0.269,
      0.182,
      0.035,
      0.724,
      0.011,
      3,
    )
    panel(
      root,
      0xf0f4f6,
      k * 0.698,
      -0.197,
      -0.251,
      0.048,
      0.158,
      0.734,
      0.012,
      3,
    )
    panel(root, rubber, k * 0.673, -0.151, -0.241, 0.009, 0.069, 0.481, 0.005)
    panel(root, steel, k * 0.663, -0.154, -0.269, 0.015, 0.033, 0.331)
    box(root, blue, k * 0.653, -0.153, -0.294, 0.015, 0.007, 0.192)
    const post = group(root, k * 0.761, -0.098, -0.55)
    post.rotation.y = -k * 0.66
    panel(post, rubber, 0, 0, 0, 0.124, 0.094, 0.124, 0.018)
    panel(post, steel, 0, 0, 0.037, 0.122, 0.089, 0.079, 0.017)
    panel(post, 0xfaf8f5, 0, 0.026, 0.072, 0.096, 0.017, 0.024, 0.008, 3)
    box(post, blue, 0, -0.004, 0.079, 0.072, 0.007, 0.004)
    bolts(post, 0, 0, 0.081, 0.091, 0.055, 0.004)
    panel(root, ink, k * 0.674, -0.249, -0.707, 0.169, 0.193, 0.206, 0.025)
    // Electrical feed for the two angled MFDs.
    panel(
      root,
      0xf8f8f8,
      k * 0.542,
      -0.247,
      -0.818,
      0.067,
      0.135,
      0.084,
      0.008,
      3,
    )
    for (let j = 0; j < 5; j++)
      box(
        root,
        rubber,
        k * 0.542,
        -0.207 - j * 0.016,
        -0.774,
        0.049,
        0.007,
        0.006,
        [0, 0, -k * 0.23],
      )
    box(root, blue, k * 0.357, -0.121, -0.852, 0.155, 0.003, 0.005)
    lights.push(
      flare(root, k * 0.365, -0.13, -0.8, 0.371, 0.17, 0x65fff5, 0.211),
    )
    lights.push(
      flare(root, k * 0.744, -0.148, -0.455, 0.271, 0.146, 0x53e5f9, 0.184),
    )
    // Indigo trousers on the articulated seat. Seen looking down.
    panel(
      root,
      0x11141e,
      k * 0.087,
      -0.799,
      0.026,
      0.173,
      0.184,
      0.621,
      0.071,
      'skin',
    )
    panel(
      root,
      0x24263a,
      k * 0.096,
      -0.752,
      -0.043,
      0.165,
      0.162,
      0.481,
      0.078,
      'skin',
    )
    panel(
      root,
      0x191b27,
      k * 0.097,
      -0.827,
      -0.325,
      0.156,
      0.288,
      0.196,
      0.07,
      'skin',
    )
    // Dark paint surrounds, silver reveal, annular grip boot clamps and
    // raised padded elbow bolsters, as on the launch seat.
    const x = k * 0.171
    const base = group(root, x, -0.671, -0.343)
    panel(base, ink, 0, -0.097, 0.072, 0.289, 0.166, 0.527, 0.048)
    panel(base, steel, 0, -0.032, 0.027, 0.261, 0.076, 0.361, 0.022)
    panel(base, copper, 0, -0.001, 0.018, 0.246, 0.024, 0.313, 0.011)
    panel(base, rubber, 0, 0.007, 0.018, 0.235, 0.026, 0.304, 0.008)
    for (let j = 0; j < 3; j++)
      cylinder(
        base,
        [steel, brass, ink][j],
        0,
        0.025 + j * 0.008,
        -0.022,
        0.103 - j * 0.009,
        0.019,
        0.106 - j * 0.009,
        null,
        32,
      )
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      cylinder(
        base,
        silver,
        0.095 * cos(a),
        0.042,
        0.095 * sin(a) - 0.022,
        0.006,
        0.007,
        0.006,
        null,
        6,
      )
    }
    panel(base, steel, k * 0.136, 0.002, 0.063, 0.048, 0.083, 0.353)
    panel(base, ink, k * 0.146, 0.036, 0.079, 0.062, 0.046, 0.294)
    for (let j = 0; j < 6; j++) {
      box(
        base,
        rubber,
        k * 0.148,
        0.058,
        -0.035 + j * 0.023,
        0.045,
        0.016,
        0.018,
      )
      box(
        base,
        j === 0 ? gold : j === 1 ? blue : silver,
        k * 0.146,
        0.066,
        -0.036 + j * 0.023,
        0.032,
        0.005,
        0.009,
      )
    }
    panel(
      base,
      0x171925,
      k * 0.099,
      -0.004,
      0.271,
      0.156,
      0.121,
      0.286,
      0.046,
      'skin',
    )
    for (let i = 0; i < 5; i++)
      box(base, steel, k * 0.118, 0.05, 0.182 + i * 0.037, 0.099, 0.003, 0.004)
  }
  let previous
  const warn = flare(visor, 0, 0.055, 0.089, 0.454, 0.231, 0xff3619, 0)
  function update(stage, t, power = 1) {
    glow.value = power
    status.material.color.setScalar(power)
    const fault = stage === 6
    warn.opacity = fault ? 0.22 + 0.13 * cos(t * 11) : 0
    for (const m of lights) {
      m.color.setHex(fault ? 0xff3419 : 0x47ffe1)
      m.opacity = fault ? 0.26 + 0.16 * cos(11 * t) : 0.18 * power
    }
    if (previous === stage) return
    previous = stage
    draw.fillStyle = '#07131a'
    draw.fillRect(0, 0, 896, 128)
    draw.textAlign = 'center'
    draw.textBaseline = 'middle'
    for (let i = 0; i < 4; i++) {
      const lit = stage > i
      draw.fillStyle = fault ? '#f63d18' : lit ? '#64ecd9' : '#29292d'
      draw.fillRect(3 + 224 * i, 5, 217, 118)
      draw.fillStyle = fault ? '#fff7dd' : lit ? '#042333' : '#9b8c7a'
      draw.font = 'bold 49px "Noto Sans CJK JP",sans-serif'
      draw.fillText(
        (fault
          ? ['主動力', '油圧低下', '回路断', '警報']
          : ['主電源', '接続', '点火', '診断'])[i],
        112 + 224 * i,
        61,
        195,
      )
    }
    tell.needsUpdate = true
  }
  return { flare, update, status }
}
