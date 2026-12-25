// Interior finishes shared across the kiln galleries. All wall panels,
// merchandise and fittings are in the room with the player.
import { T, pi, texture, mesh, box, cyl, group, cladding } from './engine.js'
import { pottery } from './ceramics.js'
import { woodwork } from './architecture.js'
const panel = new T.PlaneGeometry()
function local(m, range = 16) {
  m.userData.fine = range
  return m
}
function face(parent, m, x, y, z, w, h) {
  const o = mesh(parent, panel, m, x, y, z, w, h)
  o.castShadow = false
  return o
}
const dark = local(
  new T.MeshPhongMaterial({
    color: 0x4b3020,
    shininess: 12,
    specular: 0x544138,
  }),
)
const pale = local(
  new T.MeshPhongMaterial({
    color: 0xb69972,
    specular: 0x554031,
    shininess: 17,
  }),
)
const bronze = local(
  new T.MeshPhongMaterial({
    color: 0xa18557,
    specular: 0xa58763,
    shininess: 36,
  }),
)
const timber = local(woodwork(1.27, 2.51))
timber.color.setRGB(1.95, 1.73, 1.65)
const trim = local(woodwork(1.72, 2.69))
trim.color.setRGB(1.21, 1.13, 1.07)
const paper = local(new T.MeshBasicMaterial({ color: 0xd3bd8d }))
const lampLight = local(new T.MeshBasicMaterial({ color: 0xffe2ac }))
const cloths = [0x27364a, 0xbba280, 0x5b3127].map((color) =>
  local(
    new T.MeshLambertMaterial({
      map: texture(128, 128, (a, w, h) => {
        a.fillStyle = '#e5e1d4'
        a.fillRect(0, 0, w, h)
        for (let x = 1; x < w; x += 2) {
          a.fillStyle = x % 4 === 1 ? '#a39d9166' : '#44352a47'
          a.fillRect(x, 0, 1, h)
        }
        for (let y = 0; y < h; y += 3) {
          a.fillStyle = '#eeecdf5a'
          a.fillRect(0, y, w, 1)
        }
        for (let x of [5, 8, 119, 122]) {
          a.fillStyle = '#fcfff8'
          a.fillRect(x, 0, 2, h)
        }
      }),
      color,
    }),
  ),
)
function randFactory(state) {
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Whitewash with a soft cone of light from a concealed overhead rail.
const wash = texture(384, 384, (a, w, h) => {
  const rng = randFactory(299)
  a.fillStyle = '#877464'
  a.fillRect(0, 0, w, h)
  a.save()
  a.translate(w * 0.5, h * 0.125)
  a.scale(1, 1.45)
  const grad = a.createRadialGradient(0, 0, 0, 0, 0, 218)
  grad.addColorStop(0, '#ffedbe')
  grad.addColorStop(0.41, '#f0d5a8')
  grad.addColorStop(0.83, '#d5c6a9')
  grad.addColorStop(1, '#ad9a82')
  a.fillStyle = grad
  a.fillRect(-w, -h, w * 2, h * 2)
  a.restore()
  for (let i = 0; i < 73000; i++) {
    a.fillStyle = i % 2 ? '#fffdf421' : '#49281713'
    a.fillRect(w * rng(), h * rng(), 1, 1.3)
  }
  const shade = a.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, '#26170adc')
  shade.addColorStop(0.09, '#38241500')
  shade.addColorStop(0.66, '#331f0f00')
  shade.addColorStop(1, '#271e1391')
  a.fillStyle = shade
  a.fillRect(0, 0, w, h)
})
const washWall = local(
  new T.MeshLambertMaterial({
    map: wash,
    emissive: 0x8f704b,
    emissiveMap: wash,
  }),
)
const scroll = local(
  new T.MeshLambertMaterial({
    map: texture(288, 592, (a, w, h) => {
      const rng = randFactory(517)
      a.fillStyle = '#5b6355'
      a.fillRect(0, 0, w, h)
      a.fillStyle = '#b5a577'
      a.fillRect(11, 35, 266, 519)
      a.fillStyle = '#e0d6b6'
      a.fillRect(16, 42, 256, 506)
      // Layered ink ridges and pines on a narrow hanging scroll.
      a.save()
      a.beginPath()
      a.rect(16, 42, 256, 506)
      a.clip()
      for (let i = 0; i < 4; i++) {
        const x0 = i % 2 === 0 ? 294 : -5,
          y0 = 113 + i * 89,
          s = i % 2 === 0 ? -1 : 1
        for (let j = 0; j < 4; j++) {
          const fade = a.createLinearGradient(0, y0, 0, y0 + 143)
          fade.addColorStop(0, 'rgba(29,50,51,' + (0.19 + 0.055 * i) + ')')
          fade.addColorStop(1, 'rgba(94,95,83,0)')
          a.fillStyle = fade
          a.beginPath()
          a.moveTo(x0, y0 + 175)
          let dy = 0
          for (let x = 0; x < 320; x += 2) {
            dy += rng() * 7 - 3.5
            const y =
              y0 +
              dy +
              Math.cos(x * 0.044) * 20 +
              Math.sin(0.112 * x) * 6 +
              Math.max(0, x - 100) * 0.75
            a.lineTo(x0 + x * s, y)
          }
          a.lineTo(x0 + 320 * s, y0 + 180)
          a.closePath()
          a.fill()
        }
      }
      function pine(x, y, h) {
        a.strokeStyle = '#152c2fcc'
        a.lineWidth = h * 0.021
        a.beginPath()
        a.moveTo(x, y)
        a.bezierCurveTo(x + 7, y - h * 0.33, x - 12, y - h * 0.68, x, y - h)
        a.stroke()
        for (let i = 0; i < 17; i++) {
          const side = i % 2 ? 1 : -1,
            b = y - h + h * 0.043 * i,
            m = x + side * h * (0.055 + i * 0.008)
          a.strokeStyle = '#182e2d'
          a.lineWidth = h * 0.012
          a.beginPath()
          a.moveTo(x, b + 1)
          a.quadraticCurveTo((x + m) * 0.5, b + 12, m, b + 6)
          a.stroke()
          a.fillStyle = '#274139bf'
          for (let j = 0; j < 24; j++) {
            a.beginPath()
            a.ellipse(
              m + (rng() - 0.5) * h * 0.31,
              b + 4 + (rng() - 0.5) * h * 0.084,
              h * 0.052,
              h * 0.011,
              rng() * 0.5,
              0,
              pi * 2,
            )
            a.fill()
          }
        }
      }
      pine(53, 505, 156)
      pine(84, 512, 93)
      pine(196, 466, 39)
      pine(173, 482, 51)
      a.restore()
      a.fillStyle = '#973a26'
      a.fillRect(228, 485, 18, 23)
      for (let i = 0; i < 17000; i++) {
        a.fillStyle = i % 2 ? '#fffef225' : '#35291c18'
        a.fillRect(w * rng(), h * rng(), 0.76, 2)
      }
    }),
    emissive: 0x221607,
  }),
)
const shade = local(
  new T.MeshBasicMaterial({
    map: texture(128, 128, (a, w, h) => {
      const grad = a.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, '#24140ae8')
      grad.addColorStop(0.57, '#2a1b1296')
      grad.addColorStop(1, '#23170a00')
      a.fillStyle = grad
      a.fillRect(0, 0, w, h)
    }),
    depthWrite: false,
    transparent: true,
  }),
)
const runner = local(
  new T.MeshLambertMaterial({
    map: texture(384, 192, (a, w, h) => {
      const rng = randFactory(983)
      a.fillStyle = '#37322f'
      a.fillRect(0, 0, w, h)
      a.fillStyle = '#857362'
      a.fillRect(10, 10, w - 20, h - 20)
      for (let i = 0; i < 36000; i++) {
        a.fillStyle = i % 2 ? '#261f1944' : '#d7bea54a'
        a.fillRect(rng() * w, rng() * h, 1.4, 2.6)
      }
    }),
    color: 0xe8dfcf,
  }),
)
function carpet(g, mat, x, y, z, w, d) {
  const o = face(g, mat, x, y, z, w, d)
  o.rotation.x = -pi / 2
  return o
}
// Fourteen boards across 2.1 m of floor. A metre here has the same
// texture density in the smallest workshop and the widest gallery.
const floorWood = cladding('boards', 2.1, 2.38)
floorWood.color.setRGB(0.78, 0.85, 0.93)
const scaleFloor = floorWood.onBeforeCompile
floorWood.onBeforeCompile = (shader) => {
  scaleFloor(shader)
  shader.vertexShader =
    'varying vec4 floorPlan; varying vec3 reflectedView;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      // Work in the room's frame. Distance from the front wall is positive
      // towards the rear shelves. The camera can be outside the door.
      #ifdef USE_INSTANCING
        mat4 roomMatrix = modelMatrix * instanceMatrix;
      #else
        mat4 roomMatrix = modelMatrix;
      #endif
      vec3 floorPoint=(roomMatrix*vec4(position,1.)).xyz;
      vec3 towardEye=cameraPosition-floorPoint;
      vec3 axis=normalize(roomMatrix[0].xyz);
      vec3 front=normalize(roomMatrix[2].xyz);
      reflectedView=vec3(-dot(towardEye,axis),towardEye.y,-dot(towardEye,front));
      floorPlan=vec4(position.x*stretch.x,(.5-position.z)*stretch.z,stretch.x*.5,stretch.z);
      // Vary the cut length across adjacent rows of boards.
      vMapUv.y+=.451*floor(vMapUv.x)+fract(dot(roomMatrix[3].xz,vec2(.73,.89)));
    `,
    )
  shader.fragmentShader =
    'varying vec4 floorPlan; varying vec3 reflectedView;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      // Contact shade along the plaster, rear cabinet, door jambs and apron.
      float side=abs(floorPlan.x);
      float depthIn=floorPlan.y;
      float rear=floorPlan.w-depthIn-.56;
      float walls=min(floorPlan.z-side,rear);
      float sill=floorPlan.z<3.7?.86:.955;
      float jamb=length(vec2(max(sill-side,0.),max(depthIn-.81,0.)));
      float contact=.48+.52*smoothstep(.01,.54,min(jamb,walls));
      float skyLight=(1.-smoothstep(.02,3.6,depthIn))*
                     (1.-smoothstep(sill-.27,sill+.82+.31*depthIn,side));
      // A blurred reflection of the actual opening in the worn finish.
      // It moves with the eye and vanishes when viewed towards the back.
      vec2 hit=vec2(floorPlan.x,0.)+reflectedView.xy*depthIn/max(.01,reflectedView.z);
      float glint=smoothstep(.02,.46,reflectedView.z)*
        (1.-smoothstep(sill-.49,sill+.48,abs(hit.x)))*
        (1.-smoothstep(1.85,3.12,hit.y));
      float sheen=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      outgoingLight*=contact*(.77+.584*skyLight);
      outgoingLight+=reflectedLight.indirectDiffuse*glint*contact*
           (.19+1.06*sheen*sheen)*vec3(.9,1.17,1.38);
      #include <opaque_fragment>
    `,
    )
}
function framedScreen(g, x, y, z, w, h) {
  face(g, washWall, x, y, z, w, h)
  for (let i = 0; i <= 6; i++)
    box(g, dark, x + (i / 6 - 0.5) * w, y, z + 0.031, 0.029, h, 0.055)
  for (let i = 0; i <= 5; i++)
    box(g, dark, x, y + (i / 5 - 0.5) * h, z + 0.029, w, 0.028, 0.049)
}
// A recessed display with a hanging scroll or a large platter above a low
// sliding cupboard. Its depth is inside the back-wall collision volume.
function alcove(g, x, z, w, kind, style, deep) {
  const d = deep ? 0.424 : 0.047
  face(g, washWall, x, 1.506, z, w, 2.59)
  for (let i of [-1, 1])
    box(g, trim, x + i * w * 0.49, 1.508, z + 0.047, 0.107, 2.627, 0.072)
  const top = 0.808
  box(g, timber, x, 0.496, z + 0.5 * d, w - 0.055, 0.619, d)
  box(g, trim, x, top - 0.04, z + 0.515 * d, w - 0.022, 0.089, d + 0.093)
  const p = Math.max(2, Math.round(w / 0.87))
  for (let j = 0; j < p; j++) {
    const u = x + w * ((j + 0.5) / p - 0.5)
    box(g, trim, u, 0.468, z + d + 0.011, w / p - 0.023, 0.494, 0.016)
    box(
      g,
      bronze,
      u + ((j % 2 ? 1 : -1) * 0.26 * w) / p,
      0.562,
      z + d + 0.032,
      0.076,
      0.033,
      0.014,
    )
  }
  if (kind === 0 || w < 1.65) {
    const width = Math.min(0.793, w * 0.7)
    face(g, scroll, x, 1.716, z + 0.021, width, 1.47)
    for (let j of [-1, 1])
      box(g, dark, x, 1.715 + j * 0.737, z + 0.028, width + 0.096, 0.032, 0.042)
  } else if (kind === 1) {
    const size = Math.min(0.742, 0.38 * w)
    box(g, dark, x, 1.721, z + 0.056, size * 1.36, size * 1.34, 0.109)
    face(g, paper, x, 1.722, z + 0.12, size * 1.254, size * 1.235)
    pottery(g, x, 1.73 - size * 0.5, z + 0.145, 'medallion', size, style)
  } else {
    framedScreen(g, x, 1.773, z + 0.013, w - 0.204, 1.602)
  }
  if (deep) {
    if (kind === 2) {
      for (let j = 0; j < 5; j++)
        box(
          g,
          j % 2 ? paper : pale,
          x - 0.246 + j * 0.009,
          top + 0.014 + 0.021 * j,
          z + 0.237,
          0.33,
          0.019,
          0.23,
        ).rotation.y = -0.13 + j * 0.043
      box(g, dark, x + 0.31, top + 0.088, z + 0.17, 0.235, 0.169, 0.122)
    } else {
      pottery(g, x - 0.26 * w, top + 0.006, z + d * 0.49, 'vase', 0.356, style)
      pottery(
        g,
        x + 0.27 * w,
        top + 0.006,
        z + d * 0.61,
        'bowl',
        0.115,
        style + 2,
      )
    }
  }
  box(g, trim, x, 2.644, z + 0.084, w - 0.05, 0.111, 0.177)
  box(g, lampLight, x, 2.582, z + 0.105, w * 0.5, 0.016, 0.062)
}
export function finishRoom(g, w, d, rear, id, modern, recess) {
  // The first shop by the bridge keeps its mixed collection and table layout.
  const show =
    id === 1219538113 ? null : exhibit(group(g, 0, 0, -d + 0.041), rear, id)
  box(g, floorWood, 0, 0.147, -d * 0.5, w, 0.097, d)
  // Leave the sliding door track clear. The shallowest room has a
  // low display cabinet less than a metre behind the track.
  const rugDepth = Math.min(0.755, d - recess - 0.88)
  carpet(g, runner, 0, 0.204, -recess - 0.061 - rugDepth / 2, 1.37, rugDepth)
  for (let s of [-1, 1]) {
    const side = (w - rear) * 0.5
    if (side > 0.94) {
      const count = Math.max(1, Math.round(side / 2.49))
      for (let i = 0; i < count; i++) {
        const u = s * (rear * 0.5 + (side * (i + 0.5)) / count)
        alcove(
          g,
          u,
          -d + 0.072,
          side / count,
          1 + ((id + i + (s > 0 ? 1 : 0)) % 2),
          id + i,
          true,
        )
      }
    } else if (show && side > 0.365) {
      framedScreen(
        g,
        s * (w + rear) * 0.25,
        1.52,
        -d + 0.098,
        side - 0.083,
        2.42,
      )
    }
    // Keep the shallow end walls within their original collision thickness.
    const edge = group(g, s * (w * 0.5 - 0.134), 0, -d * 0.5, -s * pi * 0.5)
    const span = d - 0.148
    if (span > 2.21) {
      alcove(
        edge,
        0,
        0,
        span,
        show?.kind === 'plates' ? 1 : (id % 2 === 0 && s > 0) || modern ? 2 : 0,
        id,
        false,
      )
    } else framedScreen(edge, 0, 1.548, 0.029, span, 2.21)
  }
  const n = Math.max(2, Math.round(w / 1.72))
  for (let i = 0; i < n; i++) {
    const u = w * ((i + 0.5) / n - 0.5)
    box(g, trim, u, 2.659, -d + 0.096, w / n - 0.024, 0.157, 0.158)
    box(g, trim, u, 2.746, -0.03, 0.095, 0.151, 0.33)
  }
  for (let s of [-1, 1]) {
    const corner = Math.min(w * 0.5 - 1.09, 2.16) * s
    carpet(g, shade, corner, 0.2, -d + 0.247, w * 0.72, 1.021)
  }
  return show
}
export function insideBay(g, w) {
  const n = Math.max(2, Math.round(w / 1.064))
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    if (i % 2 === 0) framedScreen(g, x, 1.745, 0.704, w / n - 0.042, 1.612)
    else {
      box(g, timber, x, 1.719, 0.699, w / n - 0.046, 1.708, 0.029)
      box(g, bronze, x - (0.26 * w) / n, 1.33, 0.729, 0.036, 0.184, 0.032)
    }
  }
  for (let y of [0.798, 2.618]) box(g, trim, 0, y, 0.742, w, 0.095, 0.117)
}
export function displayTable(g, x, z, style, show) {
  const packing = show?.kind === 'packing'
  if (packing) {
    box(g, trim, x, 0.896, z, 1.599, 0.041, 0.862)
    carpet(g, reed, x, 0.919, z, 1.597, 0.86)
  } else {
    const m = cloths[style % 3]
    box(g, m, x, 0.877, z, 0.73, 0.011, 0.882)
    box(g, m, x, 0.768, z + 0.446, 0.731, 0.232, 0.011)
    box(g, m, x, 0.768, z - 0.446, 0.731, 0.232, 0.011)
  }
  carpet(g, shade, x, 0.202, z, 2.31, 1.291)
  for (let s of [-1, 1]) carpet(g, shade, x + 0.69 * s, 0.203, z, 0.445, 1.201)
  if (!show) return
  const primary = Math.sign(x) === show.side
  const table = group(g, x, packing ? 0.92 : 0.883, z, -Math.sign(x) * pi * 0.5)
  const glaze = primary ? show.style : show.style + 1
  if (packing) wrapTable(table, glaze, primary)
  else if (show.kind === 'tea') serving(table, glaze, primary)
  else if (show.kind === 'plates') plateTable(table, glaze, primary)
  else flowerTable(table, glaze, primary)
}

// Summer displays use the same small set of fittings and porcelain meshes
// throughout the village. Coordinates below are in metres from the table top.
const reed = local(
  new T.MeshLambertMaterial({
    map: texture(512, 256, (a, w, h) => {
      const rnd = randFactory(335)
      a.fillStyle = '#c1b481'
      a.fillRect(0, 0, w, h)
      for (let i = 0; i < w; i += 2) {
        a.fillStyle = i % 4 ? '#756637ae' : '#fff6c369'
        a.fillRect(i, 0, 1, h)
      }
      for (let j = 0; j < h; j += 5) {
        a.fillStyle = '#6b5c333e'
        a.fillRect(0, j, w, 1)
        for (let i = 0; i < w; i += 4) {
          a.fillStyle = rnd() < 0.53 ? '#564d2729' : '#fffcb745'
          a.fillRect(i + ((j / 5) % 2) * 2, j, 1.4, 4.8)
        }
      }
      for (const y of [0, h - 15]) {
        a.fillStyle = '#263d44'
        a.fillRect(0, y, w, 15)
        a.strokeStyle = '#b0b18d'
        for (let i = 0; i < w; i += 13) {
          a.beginPath()
          a.moveTo(i, y + 8)
          a.lineTo(i + 6, y + 2)
          a.lineTo(i + 13, y + 8)
          a.lineTo(i + 6, y + 13)
          a.closePath()
          a.stroke()
        }
      }
    }),
  }),
)
const washi = local(new T.MeshLambertMaterial({ color: 0xe9ddc0 }), 12)
const cord = local(new T.MeshLambertMaterial({ color: 0x933923 }), 12)
const knot = new T.TorusGeometry(1, 0.112, 4, 11)
const kiri = local(
  new T.MeshLambertMaterial({
    map: texture(256, 128, (a, w, h) => {
      const rng = randFactory(285)
      a.fillStyle = '#d4b58d'
      a.fillRect(0, 0, w, h)
      for (let i = 0; i < 301; i++) {
        const y = rng() * h
        a.beginPath()
        a.moveTo(0, y)
        a.bezierCurveTo(77, y + rng() * 1.8, 169, y - rng() * 1.9, w, y)
        a.strokeStyle = i % 2 ? '#8b5b3236' : '#ffedc638'
        a.lineWidth = 0.3 + rng() * 0.95
        a.stroke()
      }
      const g = a.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#79491c27')
      g.addColorStop(0.14, '#87582700')
      g.addColorStop(0.76, '#71431900')
      g.addColorStop(1, '#4d270b67')
      a.fillStyle = g
      a.fillRect(0, 0, w, h)
    }),
  }),
  14,
)
const seal = local(
  new T.MeshLambertMaterial({
    map: texture(196, 64, (a, w, h) => {
      a.fillStyle = '#f7ecd5'
      a.fillRect(0, 0, w, h)
      a.strokeStyle = a.fillStyle = '#ad3d1c'
      a.lineWidth = 3
      a.strokeRect(5, 5, w - 10, h - 10)
      a.textAlign = 'center'
      a.textBaseline = 'middle'
      a.font = '700 42px "Noto Serif CJK JP", serif'
      a.fillText('われもの', w / 2, h / 2)
    }),
  }),
  10,
)
const ledger = local(
  new T.MeshLambertMaterial({
    map: texture(256, 336, (a, w, h) => {
      const rnd = randFactory(37)
      a.fillStyle = '#ece3c7'
      a.fillRect(0, 0, w, h)
      a.fillStyle = '#513621'
      a.font = '700 21px "Noto Serif CJK JP",serif'
      a.fillText('納 品 控', 20, 32)
      for (let i = 0; i < 15; i++) {
        a.fillStyle = '#8fa4a9'
        a.fillRect(17, 49 + i * 19, w - 34, 1)
        if (i >= 9) continue
        for (let k = 0; k < 24; k++) {
          a.fillStyle = k % 3 ? '#363329' : '#565549'
          a.fillRect(
            22 + 6 * k + Math.floor(k / 8) * 23,
            52 + i * 19 + 5 * rnd(),
            2 + 4 * rnd(),
            2 + 6 * rnd(),
          )
        }
      }
      for (let x of [14, 84, 157, 235]) a.fillRect(x, 49, 1, 267)
      a.fillStyle = '#bc351c'
      a.fillRect(189, 21, 21, 21)
    }),
  }),
  9,
)
function parcel(g, x, y, z, decorated = false) {
  const w = 0.323,
    d = 0.248,
    h = 0.181
  carpet(g, shade, x, y + 0.002, z, 0.621, 0.49)
  box(g, kiri, x, y + h / 2, z, w, h, d)
  box(g, timber, x, y + h - 0.023, z, w + 0.004, 0.01, d + 0.004)
  box(g, kiri, x, y + h + 0.004, z, w + 0.009, 0.019, d + 0.009)
  if (!decorated) return
  box(g, washi, x - 0.048, y + 0.1, z, 0.083, 0.194, d + 0.017)
  box(g, cord, x, y + 0.102, z, 0.333, 0.196, 0.007)
  box(g, cord, x + 0.049, y + 0.102, z, 0.006, 0.198, d + 0.019)
  face(g, seal, x - 0.053, y + 0.092, z + d * 0.5 + 0.011, 0.141, 0.046)
  carpet(g, seal, x - 0.03, y + 0.204, z, 0.14, 0.046)
  for (const s of [-1, 1]) {
    const loop = mesh(
      g,
      knot,
      cord,
      x + 0.049 + s * 0.019,
      y + 0.207,
      z + s * 0.012,
      0.025,
      0.01,
      0.019,
    )
    loop.rotation.set(-pi * 0.5, 0.012, -0.57)
  }
}
function pairBox(g, z, style) {
  // An open kiri box with its separate lid folded back against the other goods.
  carpet(g, shade, 0, 0.003, z, 0.74, 0.53)
  box(g, kiri, 0, 0.016, z, 0.462, 0.032, 0.285)
  for (const s of [-1, 1]) {
    box(g, kiri, s * 0.226, 0.06, z, 0.014, 0.116, 0.284)
    box(g, kiri, 0, 0.06, z + s * 0.138, 0.437, 0.116, 0.011)
    box(g, washi, s * 0.11, 0.047, z, 0.205, 0.032, 0.24)
    pottery(g, 0.112 * s, 0.065, z, 'cup', 0.112, style)
  }
  box(g, kiri, 0, 0.069, z, 0.012, 0.133, 0.252)
  const lid = group(g, 0, 0.129, z - 0.214)
  lid.rotation.x = -0.496
  box(lid, kiri, 0, 0, 0, 0.468, 0.286, 0.024)
  for (const s of [-1, 1])
    box(lid, pale, 0, s * 0.135, 0.014, 0.461, 0.011, 0.012)
  face(lid, seal, 0.114, 0.087, 0.014, 0.156, 0.051)
}
function wrapTable(g, style, busy) {
  if (busy) {
    parcel(g, -0.187, 0, -0.581, true)
    parcel(g, -0.187, 0.201, -0.581, true)
    parcel(g, 0.175, 0, -0.574, true)
    pairBox(g, -0.062, style)
    carpet(g, shade, -0.097, 0.002, 0.453, 0.576, 0.61)
    box(g, washi, -0.097, 0.017, 0.453, 0.308, 0.033, 0.414)
    carpet(g, ledger, -0.097, 0.036, 0.453, 0.304, 0.408)
    box(g, dark, 0.104, 0.012, 0.454, 0.015, 0.016, 0.197).rotation.y = -0.102
    box(g, bronze, 0.092, 0.013, 0.556, 0.014, 0.017, 0.025)
    spool(g, 0.23, 0.429)
  } else {
    pairBox(g, -0.318, style)
    box(g, cloths[0], 0, 0.015, 0.282, 0.621, 0.028, 0.478)
    pottery(g, -0.136, 0.03, 0.273, 'jar', 0.217, style)
    pottery(g, 0.128, 0.03, 0.184, 'cup', 0.104, style)
    pottery(g, 0.142, 0.03, 0.385, 'cup', 0.104, style)
    parcel(g, 0, 0, 0.658, true)
  }
}
function spool(g, x, z) {
  carpet(g, shade, x, 0.002, z, 0.255, 0.232)
  cyl(g, cord, x, 0.064, z, 0.063, 0.109)
  for (let i = 0; i < 8; i++)
    cyl(g, cord, x, 0.028 + i * 0.011, z, 0.065, 0.006)
  for (let y of [0.012, 0.121]) cyl(g, dark, x, y, z, 0.069, 0.014)
  cyl(g, paper, x, 0.134, z, 0.026, 0.013)
  cyl(g, dark, x, 0.141, z, 0.012, 0.004)
}
function tray(g, x, y, z, w, d) {
  box(g, dark, x, y + 0.017, z, w, 0.033, d)
  for (const s of [-1, 1]) {
    box(g, dark, x + s * (w - 0.015) * 0.5, y + 0.038, z, 0.015, 0.035, d)
    box(
      g,
      dark,
      x,
      y + 0.038,
      z + s * (d - 0.015) * 0.5,
      w - 0.03,
      0.035,
      0.015,
    )
  }
  return group(g, x, y + 0.034, z)
}
function teacup(g, x, z, style) {
  cyl(g, dark, x, 0.007, z, 0.091, 0.014)
  cyl(g, bronze, x, 0.012, z, 0.087, 0.004)
  pottery(g, x, 0.015, z, 'cup', 0.083, style)
}
function serving(g, style, forTwo) {
  const t = tray(g, 0, 0, 0.081, 0.631, 0.754)
  box(t, cloths[1], 0, 0.002, 0, 0.547, 0.004, 0.668)
  pottery(t, 0, 0.005, -0.15, 'kyusu', 0.171, style)
  if (forTwo) {
    teacup(t, -0.135, 0.176, style)
    teacup(t, 0.135, 0.176, style)
    pottery(g, 0.081, 0, -0.552, 'jar', 0.241, style)
    pottery(g, -0.191, 0, -0.536, 'cup', 0.1, style)
    pottery(g, 0, 0, 0.624, 'dish', 0.21, style)
  } else {
    teacup(t, -0.137, 0.173, style)
    pottery(t, 0.131, 0.005, 0.17, 'dish', 0.211, style)
    for (const s of [-1, 1]) {
      pottery(g, s * 0.146, 0, -0.53, 'bowl', 0.086, style)
      pottery(g, s * 0.146, 0, 0.622, 'cup', 0.107, style)
    }
  }
}
function plateStand(g, x, y, z, size, style, summer) {
  const s = group(g, x, y, z)
  for (const k of [-1, 1]) {
    box(
      s,
      dark,
      k * size * 0.177,
      size * 0.071,
      size * 0.101,
      0.022,
      size * 0.148,
      0.021,
    ).rotation.x = 0.207
    box(
      s,
      dark,
      k * size * 0.177,
      size * 0.336,
      -size * 0.082,
      0.021,
      size * 0.652,
      0.024,
    ).rotation.x = -0.21
  }
  pottery(s, 0, 0, 0, 'plate', size, style, summer)
}
function plateTable(g, style, large) {
  const size = large ? 0.611 : 0.478
  box(g, trim, 0, 0.033, -0.204, 0.664, 0.065, 0.485)
  plateStand(g, 0, 0.066, -0.224, size, style, large)
  if (large) {
    for (let i of [-1, 1])
      pottery(g, 0.159 * i, 0, 0.348, 'dish', 0.274, style, true)
  } else {
    for (let i = 0; i < 3; i++)
      pottery(g, 0, i * 0.021, 0.284, 'dish', 0.364, style)
    pottery(g, -0.182, 0, 0.612, 'bowl', 0.084, style)
    pottery(g, 0.182, 0, 0.612, 'bowl', 0.084, style)
  }
}

// A small arrangement of summer bellflowers. The joint at the mouth sits
// inside the vase. All stems and paired leaves share one static geometry.
const stems = local(
  new T.MeshLambertMaterial({ color: 0x516433, side: T.DoubleSide }),
  13,
)
const petals = local(
  new T.MeshLambertMaterial({ color: 0x7778b6, side: T.DoubleSide }),
  12,
)
const sprays = [
  [-0.117, 0.484, 0.034],
  [0.018, 0.372, 0.091],
  [0.171, 0.258, -0.021],
  [-0.134, 0.267, -0.044],
  [0.066, 0.494, -0.057],
]
function floweringBranch() {
  const pos = [],
    indices = []
  function strips(n, write) {
    for (let i = 0; i <= n; i++) {
      const k = pos.length / 3
      write(i / n)
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  for (const [x, y, z] of sprays) {
    const at = (t) => [x * t * t, y * t, z * t]
    for (const s of [-1, 1]) {
      strips(7, (t) => {
        const [a, b, c] = at(t * 1.092 - 0.092)
        pos.push(a - 0.002, b, c - 0.002 * s, a + 0.002, b, c + 0.002 * s)
      })
    }
    for (let i = 0; i < 6; i++) {
      const t = 0.18 + i * 0.117
      const [a, b, c] = at(t),
        theta = i * 2.369 + y * 50
      const r = 0.09 + y * 0.041 - 0.003 * i
      const dx = Math.cos(theta),
        dz = Math.sin(theta)
      strips(5, (u) => {
        for (let s of [-1, 1]) {
          const m = s * 0.019 * Math.sin(u * pi)
          pos.push(
            a + u * r * dx + m * dz,
            b + r * (0.32 * Math.sin(pi * u) + 0.31 * u),
            c + u * r * dz - m * dx,
          )
        }
      })
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const branch = floweringBranch()
const bell = new T.CircleGeometry(1, 30)
const bellPos = bell.attributes.position
for (let i = 1; i < bellPos.count; i++) {
  const r = 0.79 + 0.21 * Math.cos(((i - 1) * pi) / 3)
  bellPos.setXYZ(i, bellPos.getX(i) * r, bellPos.getY(i) * r, 0.29 + 0.441 * r)
}
bell.computeVertexNormals()
function flowers(g, x, y, z, h, style) {
  pottery(g, x, y, z, 'vase', h, style)
  const o = group(g, x, y + h - 0.008, z, ((style % 5) - 2) * 0.167)
  o.scale.setScalar(0.79 + h * 0.54)
  mesh(o, branch, stems, 0, 0, 0)
  for (const [a, b, c] of sprays) {
    const flower = group(o, a, b, c, a * 7.26)
    flower.rotation.x = -0.52 - b * 0.214
    mesh(flower, bell, petals, 0, 0, 0, 0.05, 0.05, 0.05)
    mesh(flower, bell, paper, 0, 0, 0.011, 0.012, 0.012, 0.017)
  }
}
function flowerTable(g, style, large) {
  if (large) {
    box(g, dark, 0, 0.033, -0.09, 0.52, 0.066, 0.557)
    flowers(g, 0, 0.067, -0.09, 0.416, style)
    pottery(g, 0, 0, 0.506, 'bowl', 0.106, style)
  } else {
    for (let i = 0; i < 3; i++) {
      const h = [0.317, 0.424, 0.236][i]
      pottery(
        g,
        i === 1 ? 0.135 : -0.109,
        0,
        (i - 1) * 0.398,
        'vase',
        h,
        style + i,
      )
    }
  }
}

// The rear wall sits wholly inside the existing 75 cm collision volume. A
// broad central bay and two unequal wings replace the uniform shelf grid.
const raised = 0.757
const disc = new T.CircleGeometry(1, 48)
const moonPaper = local(
  new T.MeshBasicMaterial({
    map: texture(384, 384, (a, w, h) => {
      const rng = randFactory(730)
      const backlight = a.createRadialGradient(161, 117, 20, 192, 192, 193)
      backlight.addColorStop(0, '#ffefd0')
      backlight.addColorStop(0.72, '#e5d4b0')
      backlight.addColorStop(0.93, '#d1b88f')
      backlight.addColorStop(1, '#aa9070')
      a.fillStyle = backlight
      a.fillRect(0, 0, w, h)
      // A soft shadow beyond the washi. No transparent window or light pass.
      a.save()
      a.filter = 'blur(4px)'
      a.fillStyle = '#46492f65'
      a.strokeStyle = '#313f233f'
      for (let j = 0; j < 5; j++) {
        const x = 36 * j - 86,
          y = 28 + 28 * j
        a.lineWidth = 6 - j * 0.68
        a.beginPath()
        a.moveTo(0, y)
        a.quadraticCurveTo(69, y + 8, x + 88, 0)
        a.stroke()
        for (let i = 0; i < 17; i++) {
          const dx = rng() * (x + 88)
          const dy = y * (1 - dx / (x + 88))
          a.beginPath()
          a.ellipse(
            dx + 19,
            dy + 18,
            5 + rng() * 4,
            20 + rng() * 27,
            -0.31 - rng() * 0.89,
            0,
            2 * pi,
          )
          a.fill()
        }
      }
      a.restore()
      for (let j = 0; j < 32000; j++) {
        a.fillStyle = j % 2 ? '#68402018' : '#fffdf026'
        a.fillRect(rng() * w, rng() * h, 1.1, 0.56 + rng() * 2)
      }
    }),
  }),
)
function moonWindow(g, size) {
  mesh(g, disc, dark, 0, 1.749, 0.083, size + 0.044, size + 0.044, 1)
  mesh(g, disc, moonPaper, 0, 1.749, 0.101, size, size, 1)
  for (const s of [-1, 1]) {
    for (const n of [0.21, 0.663]) {
      const span = 2 * size * Math.sqrt(1 - n * n)
      box(g, trim, 0, 1.749 + s * size * n, 0.119, span, 0.019, 0.026)
      box(g, trim, s * size * n, 1.749, 0.119, 0.019, span, 0.026)
    }
  }
}
function rail(g, x, y, w) {
  box(g, trim, x, y, 0.257, w, 0.061, 0.49)
  box(g, lampLight, x, y - 0.036, 0.401, w - 0.08, 0.009, 0.018)
  box(g, dark, x, y - 0.012, 0.507, w, 0.064, 0.028)
}
function hanging(g) {
  face(g, scroll, 0, 1.827, 0.062, 0.611, 1.229)
  for (const k of [-1, 1])
    box(g, dark, 0, 1.827 + k * 0.615, 0.078, 0.713, 0.023, 0.026)
}
function focal(g, w, show) {
  const { kind, style, side } = show
  if (kind === 'packing') {
    framedScreen(g, 0, 1.61, 0.059, w - 0.162, 1.126)
    rail(g, 0, 2.242, w)
    for (let j = -2; j <= 2; j++) {
      const x = j * w * 0.181
      if (j === side) pottery(g, x, 2.274, 0.283, 'jar', 0.238, style)
      else parcel(g, x, 2.274, 0.281, j === 0)
    }
    parcel(g, -w * 0.328, raised, 0.297, true)
    parcel(g, -w * 0.328, raised + 0.203, 0.297, true)
    parcel(g, w * 0.343, raised, 0.297, true)
    const packed = group(g, 0, raised, 0.026)
    pairBox(packed, 0.358, style)
    spool(packed, 0.36, 0.263)
    pottery(g, -0.398, raised, 0.297, 'jar', 0.202, style)
  } else if (kind === 'tea') {
    hanging(g)
    flowers(g, -side * w * 0.325, raised, 0.265, 0.362, style)
    pottery(g, side * w * 0.327, raised, 0.325, 'jar', 0.243, style)
    const t = tray(g, 0, raised, 0.279, 0.891, 0.434)
    pottery(t, 0, 0, -0.042, 'kyusu', 0.203, style)
    for (const s of [-1, 1]) teacup(t, s * 0.295, 0.016, style)
  } else if (kind === 'plates') {
    const size = style === 0 ? 0.887 : 0.98
    box(g, timber, 0, 1.791, 0.062, 1.25, 1.26, 0.071)
    face(g, cloths[style === 1 ? 2 : 0], 0, 1.791, 0.106, 1.197, 1.202)
    pottery(g, 0, 1.791 - size * 0.5, 0.131, 'medallion', size, style, true)
    for (const s of [-1, 1]) {
      const x = w * 0.323 * s
      plateStand(g, x, raised, 0.287, 0.433, side === s ? 0 : 1, false)
      pottery(g, 0.369 * s, raised, 0.352, 'bowl', 0.104, style)
    }
  } else {
    for (let j = -5; j <= 5; j++) {
      box(g, trim, w * j * 0.081, 1.646, 0.057, 0.036, 1.836, 0.031)
    }
    moonWindow(g, 0.644)
    box(g, dark, -side * 0.163, raised + 0.065, 0.272, 0.666, 0.13, 0.44)
    flowers(g, -side * 0.163, raised + 0.131, 0.272, 0.443, style)
    pottery(g, side * w * 0.27, raised, 0.314, 'vase', 0.362, style + 1)
    pottery(g, -side * w * 0.325, raised, 0.317, 'bowl', 0.091, style)
  }
}
function stock(g, w, show) {
  const n = Math.max(3, Math.floor((w - 0.05) / 0.405)),
    dx = w / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n * 0.5) * dx
    if (i) box(g, trim, x - dx * 0.5, 1.644, 0.262, 0.032, 1.784, 0.465)
    for (let j = 0; j < 3; j++) {
      const y = raised + j * 0.586
      if (j) rail(g, x, y - 0.032, dx - 0.023)
      if ((i + j + show.style) % 4 === 0) {
        pottery(g, x, y, 0.28, j === 1 ? 'vase' : 'jar', 0.308, show.style)
      } else {
        parcel(g, x, y, 0.302, j === 1)
        if ((i + j) % 2) parcel(g, x, y + 0.202, 0.303, j === 0)
      }
    }
  }
}
function plateWing(g, w, s, style) {
  rail(g, 0, 1.634, w)
  for (let i = 0; i < 2; i++) {
    const y = i ? 1.666 : raised
    if ((i === 0) === (s === 1)) {
      for (const k of [-1, 1]) {
        plateStand(
          g,
          0.231 * w * k,
          y,
          0.255,
          0.589,
          k === s ? 0 : 1,
          k === s && style === 3,
        )
      }
    } else {
      plateStand(g, 0, y, 0.237, 0.678, style, style === 0)
      for (const k of [-1, 1])
        pottery(g, 0.34 * w * k, y, 0.335, 'bowl', 0.114, style)
    }
  }
}
function stepWing(g, w, s, show) {
  const { style, kind } = show
  box(g, trim, 0, 1.647, 0.255, 0.045, 1.79, 0.489)
  for (const k of [-1, 1]) {
    const x = 0.25 * w * k
    const y = k === s ? 1.469 : 1.862
    rail(g, x, y, w * 0.5 - 0.022)
    for (const at of [raised, y + 0.031]) {
      const low = at === raised
      if (kind === 'tea') {
        if ((k === s) === low) {
          pottery(g, x - 0.134, at, 0.282, 'kyusu', 0.178, style)
          pottery(g, x + 0.206, at, 0.329, 'cup', 0.104, style)
        } else {
          pottery(g, x - 0.169, at, 0.233, 'jar', 0.261, style)
          pottery(g, x + 0.151, at, 0.329, 'bowl', 0.09, style)
        }
      } else if (kind === 'flower') {
        if (!low && s === k) flowers(g, x, at, 0.288, 0.341, style + 1)
        else {
          pottery(
            g,
            x,
            at,
            0.268,
            k === 1 ? 'vase' : 'jar',
            low ? 0.414 : 0.323,
            style + (low ? 0 : 1),
          )
        }
      } else if (low && k === s) {
        plateStand(g, x, at, 0.252, 0.476, style, true)
      } else {
        pottery(g, x - 0.18, at, 0.292, 'jar', 0.241, style)
        pottery(g, x + 0.128, at, 0.334, 'cup', 0.132, style)
      }
    }
  }
}
function exhibit(g, w, id) {
  const kind = ['packing', 'flower', 'plates', 'tea'][(id ^ (id >>> 3)) & 3]
  const style = [0, 1, 3, 4][(id >>> 2) % 4],
    side = id % 2 ? -1 : 1
  const show = { kind, style, side }
  const middle =
    w * (kind === 'plates' ? 0.437 : kind === 'packing' ? 0.367 : 0.354)
  const shift = side * w * ((id >>> 4) % 3) * 0.016
  const left = (w - middle) * 0.5 + shift,
    right = w - middle - left
  box(g, trim, 0, raised - 0.026, 0.261, w, 0.052, 0.563)
  for (const x of [
    -w * 0.5,
    shift - middle * 0.5,
    shift + middle * 0.5,
    w * 0.5,
  ]) {
    box(g, timber, x, 1.653, 0.244, 0.073, 1.87, 0.486)
  }
  for (const [x, span, s] of [
    [-w * 0.5 + left * 0.5, left, -1],
    [shift, middle, 0],
    [w * 0.5 - right * 0.5, right, 1],
  ]) {
    const bay = group(g, x, 0, 0),
      width = span - 0.076
    face(bay, washWall, 0, 1.633, 0.041, span, 1.921)
    rail(bay, 0, 2.598, span)
    const n = Math.max(2, Math.round(span / 0.757))
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5 - n * 0.5) * span) / n
      box(bay, trim, u, 0.45, 0.548, span / n - 0.021, 0.463, 0.032)
      box(bay, bronze, u, 0.538, 0.574, 0.092, 0.023, 0.021)
    }
    if (s === 0) focal(bay, width, show)
    else if (kind === 'packing' && s === side) stock(bay, width, show)
    else if (kind === 'plates') plateWing(bay, width, s, style)
    else stepWing(bay, width, s * side, show)
  }
  return show
}
