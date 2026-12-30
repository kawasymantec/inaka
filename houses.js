// Domestic street elevations. The OSM lot supplies the orientation, width
// and depth. Openings are fitted in metres even when a lot is very long.
import {
  T,
  pi,
  box,
  cyl,
  group,
  mesh,
  cladding,
  texture,
  ground,
} from './engine.js'
import { shadeGround } from './groundShade.js'
import { windowFrame } from './windowFrame.js'
import { glaze, glassFront, darkGlass } from './reflections.js'
import {
  plaster,
  woodwork,
  tiledBox,
  dressedBase,
  drainRun,
  streak,
  meterBay,
  condenser,
} from './architecture.js'
import { block, overhang, roadMargin } from './collision.js'

const plane = new T.PlaneGeometry()
const cedar = woodwork(1.17, 2.64, 0xcdbda7)
const lightCedar = woodwork(1.3, 2.65)
lightCedar.color.setRGB(1.54, 1.62, 1.61)
const shutter = woodwork(1.31, 2.51, 0xd3c3ad)
const slate = tiledBox(1.64, 1.11, 0x959699)
const sandstone = cladding('m0', 1.71, 1.72, 0xaba69d)
// Draw the thin stone cap with the visible entrance details. The plinth
// below still casts with the house even when the cap is outside the frame.
const doorstep = shadeGround(cladding('m0', 1.21, 1.71, 0xb0aca7))
doorstep.userData.fine = 90
function trim(color, range) {
  const m = new T.MeshPhongMaterial({ color, specular: 0x28231e, shininess: 9 })
  m.userData.fine = range
  return m
}
const rails = trim(0x645a51, 29),
  lattice = trim(0x503b2c, 29),
  metal = trim(0xc1bcaa, 26),
  posts = trim(0x69513f, 42)
const dark = 0x412f24,
  iron = 0x504b47

// Baked light fall-off below the exposed roof and around the foot of a wall.
// Position in the unscaled box survives batching into instanced geometry.
function finish(mat) {
  const compile = mat.onBeforeCompile
  mat.customProgramCacheKey = () =>
    mat.userData.cedar ? 'cedar-wall' : 'lime-wall'
  mat.onBeforeCompile = (shader) => {
    compile(shader)
    shader.vertexShader =
      'varying vec2 wallUV;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
    wallUV=uv;`,
      )
    shader.fragmentShader =
      'varying vec2 wallUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float shade=1.-.32*smoothstep(.78,1.,wallUV.y)-.21*(1.-smoothstep(.00,.12,wallUV.y));
    diffuseColor.rgb*=shade;
   `,
      )
  }
  return mat
}
const siding = finish(lightCedar)
function render(color) {
  const m = cladding('m2', 1, 1, color)
  m.map = plaster.map
  return finish(m)
}
const lime = render(0xfdfcf5),
  clay = render(0xd2bfa3),
  sand = render(0xf3e5cb),
  grey = render(0xc2c3bf)

// Curtain folds, translucent shoji and a half-open room. Window bars and
// shutters are real geometry in front, with the view reflection on the pane.
function screen(kind) {
  const map = texture(384, 320, (a, w, h) => {
    const grad = a.createLinearGradient(0, 0, 0, h)
    const colors = [
      ['#403f38', '#938979', '#74736c'],
      ['#584939', '#c7b193', '#a39988'],
      ['#231f1c', '#484339', '#35342c'],
      ['#545150', '#a4a097', '#827a6d'],
    ][kind]
    grad.addColorStop(0, colors[0])
    grad.addColorStop(0.26, colors[1])
    grad.addColorStop(1, colors[2])
    a.fillStyle = grad
    a.fillRect(0, 0, w, h)
    if (kind === 1 || kind === 2) {
      a.lineWidth = 4
      a.strokeStyle = '#35291e8b'
      for (let i = 0; i < 9; i++) a.strokeRect((i * w) / 9, 0, w / 9, h)
      for (let i = 0; i < 7; i++) a.strokeRect(0, (i * h) / 7, w, h / 7)
      if (kind === 2) {
        a.fillStyle = '#151614bf'
        a.fillRect(0, 0, w * 0.43, h)
      }
    } else
      for (let i = 0; i < w; i++) {
        const f =
          0.5 +
          0.41 * Math.cos(i * 0.212 + Math.cos(0.058 * i)) +
          0.09 * Math.sin(3.05 * i)
        a.fillStyle = 'rgba(39,35,27,' + f * 0.5 + ')'
        a.fillRect(i, 0, 1, h)
      }
    const edge = a.createLinearGradient(0, 0, w, 0)
    edge.addColorStop(0, '#181610a6')
    edge.addColorStop(0.086, '#16181500')
    edge.addColorStop(0.85, '#16181500')
    edge.addColorStop(1, '#1816108d')
    a.fillStyle = edge
    a.fillRect(0, 0, w, h)
  })
  return glaze(new T.MeshLambertMaterial({ map }), 'smoked')
}
const curtains = [0, 1, 2, 3].map(screen)
// A deep shutter casts a contact shadow on the right leaf. Its edge can
// cross the bright part of a distant sash in a single pixel. Project the
// front corner onto the glass so the penumbra follows the actual overlap
// at oblique angles too. Keep the timber and its silhouette in 3D.
const shutterWidth = 0.294
const shutterX = 0.368
const shutterDepth = 0.105
const shutterZ = 0.204
const paneZ = 0.134
function shutterGlass() {
  const mat = glaze(
    new T.MeshLambertMaterial({ map: curtains[1].map }),
    'smoked',
  )
  const compile = mat.onBeforeCompile
  mat.customProgramCacheKey = () => 'imari-shutter'
  mat.onBeforeCompile = (shader) => {
    compile(shader)
    shader.vertexShader =
      'varying float shutterEdge;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef USE_INSTANCING
          mat4 opening=modelMatrix*instanceMatrix;
        #else
          mat4 opening=modelMatrix;
        #endif
        vec3 across=opening[0].xyz;
        vec3 look=cameraPosition-opening[3].xyz;
        float slope=dot(look,across)/(max(.1,dot(look,opening[2].xyz))*dot(across,across));
        float reach=slope>0.? ${shutterZ + shutterDepth / 2 - paneZ} : ${shutterZ - shutterDepth / 2 - paneZ};
        shutterEdge=${0.5 + shutterX - shutterWidth / 2}-clamp(slope*reach,-.1,.48);`,
      )
    shader.fragmentShader =
      'varying float shutterEdge;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float footprint=fwidth(vMapUv.x);
        float distant=smoothstep(.021,.064,footprint);
        float width=clamp(2.5*footprint,.025,.28);
        float cover=smoothstep(shutterEdge-width,shutterEdge+.04*width,vMapUv.x);
        // When the whole sash fits in a few pixels, include the
        // shadow of the central stile in the coverage of the right leaf.
        float small=smoothstep(.047,.17,footprint);
        float stile=smoothstep(.28,.59,vMapUv.x);
        cover=mix(cover,max(cover,stile*.92),small);
        outgoingLight*=mix(1.-.25*small,.19,cover*distant);
        #include <opaque_fragment>`,
      )
  }
  return mat
}
const covered = shutterGlass()
const shoji = new T.MeshLambertMaterial({
  map: curtains[1].map,
  color: 0xf2f2e7,
  emissive: 0x3c3324,
  emissiveMap: curtains[1].map,
})
const blinds = (() => {
  const map = texture(256, 256, (a, w, h) => {
    a.fillStyle = '#a6a5a1'
    a.fillRect(0, 0, w, h)
    for (let i = 0; i < h; i += 16) {
      a.fillStyle = '#747168'
      a.fillRect(0, i, w, 4)
      a.fillStyle = '#c6c5bc'
      a.fillRect(0, i + 4, w, 2)
    }
    for (let i = 0; i < 300; i++) {
      a.fillStyle = 'rgba(82,71,49,' + ((i * i * 37) % 97) / 980 + ')'
      a.fillRect((i * 17) % w, (i * 33) % h, 1, 30)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1, 1.04)
  const m = cladding('m2', 1, 1)
  m.map = map
  return finish(m)
})()

function elevation(g, mat, x, y, z, w, h) {
  const m = mesh(g, plane, mat, x, y, z, w, h)
  m.castShadow = false
  return m
}
function windowBay(
  g,
  x,
  y,
  w,
  h,
  seed,
  traditional,
  up,
  rich = true,
  screen = curtains[seed % 4],
) {
  const frame = traditional ? dark : iron
  const boxShutter = rich && traditional && seed % 4 === 1
  if (boxShutter) screen = covered
  windowFrame(g, frame, x, y, 0.067, w, h, 0.059, 0.054, 0.128)
  elevation(g, screen, x, y, paneZ, w, h)
  box(g, frame, x, y, 0.159, 0.046, h, 0.051)
  box(
    g,
    traditional ? cedar : rails,
    x,
    y - h * 0.5 - 0.049,
    0.129,
    w + 0.184,
    0.069,
    0.251,
  )
  if (!rich) return
  if (traditional) {
    const bars = seed % 3 === 0 ? Math.ceil(w / 0.126) : 4
    for (let i = 1; i < bars; i++)
      if (i * 2 !== bars)
        box(g, lattice, x + w * (i / bars - 0.5), y, 0.171, 0.027, h, 0.054)
    for (let j of [-1, 1])
      box(g, lattice, x, y + h * 0.251 * j, 0.166, w, 0.029, 0.046)
    if (boxShutter) {
      // Deep shutter box at the end of a long timber sash.
      const dx = x + w * shutterX
      box(g, shutter, dx, y, shutterZ, w * shutterWidth, h + 0.04, shutterDepth)
      for (let dy of [-1, 1])
        box(g, dark, dx, y + dy * h * 0.439, 0.266, w * 0.298, 0.045, 0.051)
    }
  }
  if (up && seed % 3 !== 1) {
    // Balcony rail supported clear of the glass, with brackets at both ends.
    const lower = y - h * 0.5 - 0.077,
      rail = traditional ? lattice : rails
    for (let i = 0, n = Math.ceil(w / 0.157); i <= n; i++)
      box(
        g,
        rail,
        x + w * (i / n - 0.5),
        lower + 0.27,
        0.318,
        0.028,
        0.511,
        0.037,
      )
    for (let dy of [0, 0.53]) {
      box(g, rail, x, lower + dy, 0.322, w + 0.135, 0.047, 0.066)
      for (let s of [-1, 1])
        box(g, rail, x + s * w * 0.486, lower + dy, 0.212, 0.038, 0.044, 0.24)
    }
  }
}

function treatment(id, type) {
  if (type === 'storehouse') return 0
  if (type === 'cedar' || type === 'timber') return 1
  if (type === 'gallery') return 2
  return [1, 2, 3, 0, 4, 1, 2, 0, 3, 4, 5][id % 11]
}
function shell(g, width, h, id, style) {
  const traditional = style <= 2
  const color = [lime, siding, sand, clay, grey, lime][style]
  box(g, color, 0, h * 0.5 + 0.043, 0, width, h - 0.116, 0.104)
  const sill = traditional ? (h > 4 ? 0.65 : 0.78) : 0.345
  box(
    g,
    traditional ? cedar : sandstone,
    0,
    sill * 0.5 + 0.132,
    0.046,
    width,
    sill,
    0.064,
  )
  for (let y of [sill + 0.133, h - 0.172])
    box(g, traditional ? cedar : posts, 0, y, 0.076, width, 0.118, 0.102)
  if (traditional && h > 4) {
    box(g, cedar, 0, 2.735, 0.045, width, 0.162, 0.157)
    if (style === 1 || id % 4 === 3) {
      box(
        g,
        style === 1 ? lime : siding,
        0,
        (2.82 + h) * 0.5,
        0.062,
        width,
        h - 2.82,
        0.035,
      )
    }
  }
  for (let k of [-1, 1])
    box(
      g,
      traditional ? cedar : rails,
      k * (width * 0.5 - 0.055),
      h * 0.5,
      0.071,
      0.122,
      h,
      0.13,
    )
}
function door(g, x, w, style, id) {
  const traditional = style <= 2
  box(g, traditional ? cedar : iron, x, 1.281, 0.091, w + 0.19, 2.296, 0.145)
  // The tall door light also needs an actual opening through its shutter.
  const leaf = traditional ? shutter : blinds
  box(g, leaf, x, 0.452, 0.179, w, 0.594, 0.051)
  box(g, leaf, x, 2.118, 0.179, w, 0.082, 0.051)
  for (const s of [-1, 1])
    box(g, leaf, x + s * (w - 0.045) * 0.5, 1.413, 0.179, 0.045, 1.328, 0.051)
  elevation(g, darkGlass, x, 1.413, 0.212, w - 0.09, 1.328)
  if (traditional) {
    const n = Math.ceil(w / 0.092)
    for (let i = 1; i < n; i++)
      box(g, lattice, x + w * (i / n - 0.5), 1.407, 0.236, 0.03, 1.4, 0.064)
    for (let k of [-1, 0, 1])
      box(g, dark, x + k * w * 0.5, 1.195, 0.218, 0.066, 2.056, 0.071)
    for (let y of [0.725, 2.116])
      box(g, dark, x, y, 0.239, w + 0.075, 0.077, 0.071)
  } else {
    box(g, iron, x, 1.412, 0.226, w * 0.5, 1.414, 0.051)
    box(g, iron, x, 1.413, 0.232, 0.058, 1.236, 0.05)
  }
  box(g, metal, x + w * 0.353, 1.095, 0.282, 0.036, 0.346, 0.047)
  const foot = Math.min(
    -0.389,
    levelAt(g.parent, x - w * 0.5 - 0.21, g.position.z + 0.474) - 0.12,
    levelAt(g.parent, x + w * 0.5 + 0.21, g.position.z + 0.474) - 0.12,
  )
  box(
    g,
    0x80776b,
    x,
    (0.149 + foot) * 0.5,
    0.215,
    w + 0.42,
    0.149 - foot,
    0.492,
  )
  box(g, doorstep, x, 0.153, 0.211, w + 0.42, 0.054, 0.543)
  if (id % 3 !== 0) {
    const s = id % 2 === 1 ? 1 : -1
    box(
      g,
      traditional ? lattice : rails,
      x + s * (w * 0.5 + 0.28),
      1.25,
      0.177,
      0.285,
      0.3,
      0.143,
    )
    box(
      g,
      traditional ? rails : metal,
      x + s * (w * 0.5 + 0.28),
      1.326,
      0.258,
      0.237,
      0.046,
      0.065,
    )
    box(g, metal, x + s * (w * 0.5 + 0.28), 1.53, 0.107, 0.102, 0.151, 0.069)
  }
}
// In the narrow gaps beside an uphill road there is no room for a full
// cutting. Step the plinth by whole courses and place glazing above it.
function highPlinth(g, x, w, h) {
  const s = Math.sin(g.rotation.y),
    c = Math.cos(g.rotation.y)
  const u = g.position.x + 0.18 * s,
    v = g.position.z + 0.18 * c
  const sample = (t) => levelAt(g.parent, u + t * c, v - t * s)
  const grade = Math.max(sample(x - w * 0.49), sample(x), sample(x + w * 0.49))
  if (grade < 0.32) return 0
  const cap = Math.min(h - 0.23, Math.ceil((grade + 0.095) / 0.24) * 0.24)
  box(g, sandstone, x, cap * 0.5, 0.091, w - 0.009, cap, 0.217)
  box(g, 0x827c6e, x, cap, 0.13, w - 0.006, 0.077, 0.209)
  return cap
}
export function residence(g, { id, w, h, r, f, sx, sz, floor, type, dist }) {
  const style = treatment(id, type),
    traditional = style < 3,
    rich = dist < 23
  if (rich)
    glassFront(
      sx + Math.sin(r) * 0.17,
      floor + 1.43,
      sz + Math.cos(r) * 0.17,
      r,
      w,
    )
  const face = group(g, 0, 0, f + 0.04)
  shell(face, w, h, id, style)
  const n = Math.max(1, Math.round((w - 0.2) / 2.92)),
    span = (w - 0.2) / n
  let entry = n > 2 ? (id % (n - 1)) + 1 : id % n
  if (id === 1219537974 && n === 2) entry = 1 // Keep the original middle bay after trimming the end.
  const rise = (i) => Math.abs(levelAt(g, span * (i - (n - 1) * 0.5), f + 0.45))
  if (rise(entry) > 0.33)
    for (let i = 0; i < n; i++) if (rise(i) < rise(entry)) entry = i
  let doorX = 0
  for (let i = 0; i < n; i++) {
    const x = span * (i - (n - 1) * 0.5),
      seed = id + i * 5
    const winW = Math.min(2.08, span * 0.735)
    if (traditional && i > 0)
      box(face, cedar, x - span * 0.5, h * 0.5, 0.075, 0.119, h - 0.103, 0.161)
    const plinth = i === entry ? 0 : highPlinth(face, x, span, h)
    if (i === entry) {
      doorX = x
      door(
        face,
        x,
        Math.min(span * 0.716, traditional ? 1.686 : 1.315),
        style,
        id,
      )
    } else if (plinth) {
      if (plinth < 1.53)
        windowBay(face, x, 1.945, winW, 0.478, seed, traditional, false, rich)
    } else if (!traditional && seed % 6 === 0 && span > 2.2) {
      box(face, iron, x, 1.285, 0.092, span * 0.93, 2.36, 0.135)
      box(face, blinds, x, 1.194, 0.166, span * 0.872, 2.256, 0.109)
      box(face, rails, x, 2.469, 0.186, span * 0.97, 0.219, 0.34)
      box(face, rails, x, 0.351, 0.234, 0.229, 0.044, 0.052)
    } else if ((seed % 5 !== 1 || n < 4) && span > 1.07) {
      const tall = traditional && seed % 3 === 1
      windowBay(
        face,
        x,
        tall ? 1.27 : 1.495,
        winW,
        tall ? 1.694 : 1.226,
        seed,
        traditional,
        false,
        rich,
      )
    }
    if (plinth < 2.78 && h > 4.1 && span > 1.07 && (seed % 4 || n < 4)) {
      const ih = Math.min(1.33, h - 3.431)
      windowBay(
        face,
        x,
        (h + 2.64) * 0.5,
        winW * (seed % 3 ? 0.938 : 0.761),
        ih,
        seed + 3,
        traditional,
        true,
        rich,
      )
    }
  }
  if (dist < 24) {
    const half = id % 3 === 0 && w > 4.1
    const len = half ? Math.min(w, 3.1) : w + 0.27
    const x = half
      ? Math.max(-w * 0.5 + len * 0.5, Math.min(w * 0.5 - len * 0.5, doorX))
      : 0
    box(
      face,
      traditional ? cedar : iron,
      x,
      2.664,
      0.35,
      len,
      0.163,
      1.153,
    ).rotation.x = 0.19
    box(face, slate, x, 2.782, 0.35, len + 0.04, 0.076, 1.203).rotation.x = 0.19
    box(face, iron, x, 2.58, 0.957, len + 0.063, 0.081, 0.092)
    for (let i = 0, n = Math.ceil(len / 0.87); i <= n; i++)
      box(
        face,
        posts,
        x + len * (i / n - 0.5),
        2.481,
        0.395,
        0.087,
        0.095,
        0.886,
      ).rotation.x = 0.19
  }
}

// Low wooden service bay where the stone lane curves towards the river.
// The high side of the sheet roof abuts the rear wall.
export function riversideWing(parent, width, depth, wing) {
  const { x, z, w, d } = wing
  const r = parent.rotation.y
  const y = ground(x, z) - 0.05
  const g = group(
    parent,
    (width + w) * 0.5,
    y - parent.position.y,
    (d - depth) * 0.5,
  )
  block(x, z, w, d, true, r, 2.87)
  overhang(x, z, w + 0.45, d + 0.61, r, y + 2.456, y + 3.05)
  box(g, sandstone, 0, -1.302, 0, w + 0.036, 3.29, d + 0.089)
  box(g, siding, 0, 1.481, 0, w, 2.28, d)
  const front = group(g, 0, 0, d * 0.5)
  for (let j = 0; j < 4; j++) {
    const u = w * (j / 3 - 0.5)
    box(front, posts, u, 1.48, 0.038, 0.09, 2.305, 0.098)
    if (j < 3)
      windowBay(front, u + w / 6, 1.628, w * 0.222, 0.817, 6 + j, true, false)
  }
  box(front, dark, 0, 0.438, 0.051, w + 0.121, 0.123, 0.121)
  box(front, iron, 0, 2.445, 0.295, w + 0.381, 0.105, 0.101)
  cyl(front, iron, w * 0.5 - 0.09, 1.19, 0.28, 0.041, 2.54, 0.041, 8)
  const cap = group(g, 0, 2.799, 0)
  cap.rotation.x = 0.188
  box(cap, slate, 0, 0, 0, w + 0.43, 0.124, d + 0.624)
  for (let j = 0; j <= 16; j++)
    box(
      cap,
      rails,
      (w + 0.37) * (j / 16 - 0.5),
      0.069,
      0,
      0.025,
      0.042,
      d + 0.61,
    )
  box(g, cedar, 0, 2.794, -d * 0.5 + 0.032, w, 0.403, 0.07)
  for (let i = 0; i < 5; i++) {
    const u = (i / 5 - 0.4) * d
    box(
      g,
      cedar,
      w * 0.5 - 0.043,
      2.635 - u * 0.096,
      u,
      0.098,
      Math.max(0.029, 0.254 - u * 0.192),
      d * 0.2,
    )
  }
}

// Model the street-side walls of houses and potteries in three dimensions.
// Unseen service sides retain the survey-style siding maps as a distant LOD.
export function domesticSide(g, length, h, id, type, side, shop, dist) {
  const style = treatment(id, type),
    traditional = style <= 2
  const priority =
    id === 1219538119 ||
    id === 1219538037 ||
    id === 1219538167 ||
    id === 1219538105
  const close = shop || priority || dist < 17.5 || h < 4.1
  if (!close) return false
  shell(g, length, h, id, style)
  const detailed = priority || shop || (dist < 13 && g.parent.position.z > -250)
  if (detailed) {
    dressedBase(g, length, false)
    if (side === 2 || (side === -1 && id % 2))
      drainRun(g, length, h, side, side === -1 ? -1 : 1)
  }
  const n = Math.max(1, Math.round((length - 0.26) / 3.34))
  for (let i = 0; i < n; i++) {
    const seed = id + Math.abs(side + 2) * 5 + i * 3
    const x = (length - 0.265) * ((i + 0.5) / n - 0.5),
      width = (length - 0.26) / n
    const ww = Math.min(width * 0.675, 1.96)
    if (i && traditional)
      box(g, cedar, x - width * 0.5, h * 0.5, 0.065, 0.122, h - 0.094, 0.115)
    if (id === 1219538113 && side === 1 && i === 0) {
      // Broad sash above weathered wooden skirting at the start of the lane.
      windowBay(g, x, 1.768, width - 0.244, 1.604, 10, true, false, true, shoji)
      for (let k of [-1, 0, 1])
        box(
          g,
          cedar,
          x + (width - 0.244) * 0.497 * k,
          1.899,
          0.205,
          0.081,
          1.339,
          0.115,
        )
      for (let y of [1.233, 2.559])
        box(g, cedar, x, y, 0.208, width - 0.084, 0.097, 0.214)
      box(g, slate, x, 2.651, 0.217, width - 0.022, 0.045, 0.382).rotation.x =
        0.19
      const n = Math.ceil(width / 0.137)
      for (let k = 0; k < n; k++) {
        const u = x + width * ((k + 0.5) / n - 0.5)
        box(
          g,
          k % 4 ? siding : shutter,
          u,
          0.709,
          0.231,
          width / n - 0.018,
          1.094 + 0.035 * Math.sin(k * 14.6),
          0.071,
        )
      }
      for (let dy of [-0.471, 0.471])
        box(g, cedar, x, 0.709 + dy, 0.176, width, 0.092, 0.112)
      windowBay(
        g,
        x,
        (2.65 + h) * 0.5,
        ww * 0.93,
        Math.min(h - 3.52, 1.231),
        seed + 1,
        traditional,
        true,
        true,
      )
      continue
    }
    if (ww > 0.525) {
      // Step the gap independently from the three-step window seed. Every
      // long house should have at least two windows on the river side.
      const blank =
        (n >= 3 && (seed + i - 1) % 3 === 0) || (shop && i === 0 && side === 1)
      const plinth = shop ? 0 : highPlinth(g, x, width, h)
      if (plinth) {
        if (!blank && plinth < 1.53)
          windowBay(g, x, 1.945, ww, 0.478, seed, traditional, false, priority)
      } else if (!blank) {
        windowBay(
          g,
          x,
          1.549,
          ww,
          seed % 2 ? 1.12 : 0.853,
          seed,
          traditional,
          false,
          shop || priority,
        )
        if (detailed) {
          const winH = seed % 2 ? 1.12 : 0.853
          const top = 1.549 + winH * 0.5 + 0.105
          box(
            g,
            traditional ? cedar : rails,
            x,
            top,
            0.147,
            ww + 0.264,
            0.103,
            0.302,
          ).rotation.x = 0.14
          box(
            g,
            traditional ? lattice : rails,
            x,
            top - 0.023,
            0.306,
            ww + 0.296,
            0.079,
            0.051,
          )
          streak(g, x, 1.549 - winH * 0.5 - 0.093, 0.055, ww + 0.21, 0.38)
          if (priority || id % 3 === 1)
            for (let k of [-1, 1])
              box(
                g,
                traditional ? lattice : rails,
                x + k * (ww * 0.5 + 0.072),
                1.549,
                0.143,
                0.072,
                winH + 0.192,
                0.132,
              )
        }
      } else if (detailed && width > 1.43 && (priority || seed % 2))
        meterBay(g, x, h)
      if (plinth < 2.78 && h > 4.14 && seed % 5 !== 1)
        windowBay(
          g,
          x,
          (2.65 + h) * 0.5,
          ww * 0.93,
          Math.min(h - 3.52, 1.231),
          seed + 1,
          traditional,
          true,
          shop || priority,
        )
      else if (
        detailed &&
        plinth < 2.78 &&
        h > 4.54 &&
        width > 1.65 &&
        (priority || (shop && seed % 3 === 0))
      )
        condenser(g, x, Math.min(3.789, h - 1.214))
    }
  }
  if (h > 4 && traditional && side !== 2) {
    box(g, slate, 0, 2.826, 0.206, length + 0.244, 0.115, 0.716).rotation.x =
      0.211
    box(g, dark, 0, 2.743, 0.575, length + 0.213, 0.089, 0.072)
  }
  return true
}

const firedClay = cladding('m3', 0.727, 0.66, 0xd7b395)
const planterColors = [0x9c5e40, 0x4f5d56, 0x704737, 0xb37e54]
export function levelAt(g, u, v) {
  const a = g.rotation.y,
    c = Math.cos(a),
    s = Math.sin(a)
  return (
    ground(g.position.x + c * u + s * v, g.position.z - s * u + c * v) -
    g.position.y
  )
}
// Bed and planters are attached to the road, not the centre elevation of a
// long facade. The difference between those two can exceed a metre.
export function frontGarden(g, w, f, id, garden) {
  function planter(x, z, width, depth, height) {
    const r = g.rotation.y
    block(
      g.position.x + Math.cos(r) * x + Math.sin(r) * z,
      g.position.z - Math.sin(r) * x + Math.cos(r) * z,
      width,
      depth,
      false,
      r,
      height,
    )
  }
  let u = w * 0.5 - Math.min(1.11, w * 0.121)
  const v = f + 0.527
  const side = id % 4
  if (side === 0 || side === 1) {
    const width = Math.min(w * 0.24, 1.913)
    // At angled junctions the far corner of a long bed can protrude into
    // another street. Slide it along the wall without crowding the entrance.
    const c = Math.cos(g.rotation.y),
      s = Math.sin(g.rotation.y)
    function clearance(u) {
      let margin = -Infinity
      for (const a of [u - width / 2, u + width / 2])
        for (const b of [v - 0.28, v + 0.28])
          margin = Math.max(
            margin,
            roadMargin(
              g.position.x + c * a + s * b,
              g.position.z - s * a + c * b,
            ),
          )
      return margin
    }
    for (let a = u - 0.2; a > 2 + width / 2 && clearance(u) > -0.1; a -= 0.2)
      if (clearance(a) < clearance(u)) u = a
    const high = Math.max(
      levelAt(g, u, v),
      levelAt(g, u - width * 0.5, v),
      levelAt(g, u + width * 0.5, v),
    )
    const bed = group(g, u, high + 0.258, v)
    planter(u, v, width, 0.558, 0.37)
    box(bed, side ? firedClay : sandstone, 0, -0.443, 0, width, 0.91, 0.553)
    box(bed, 0x3a2d22, 0, 0.032, 0, width - 0.064, 0.068, 0.475)
    for (let k of [-1, 1])
      box(
        bed,
        side ? firedClay : sandstone,
        0,
        0.049,
        k * 0.252,
        width + 0.043,
        0.121,
        0.081,
      )
    for (let k of [-1, 1]) {
      const plant = group(bed, width * 0.249 * k, 0.056, 0)
      garden(plant, 0, 0, width * (k === 1 ? 0.691 : 0.574), id % 2)
    }
  } else {
    const n = w > 8.5 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const x = u + (i - (n - 1) * 0.5) * 0.544
      const y = levelAt(g, x, v)
      const pot = group(g, x, y, v)
      const h = i === 1 ? 0.373 : 0.274,
        r = i === 1 ? 0.248 : 0.204
      const tone = planterColors[(i + id) % 4]
      planter(x, v, r * 1.8, r * 1.8, h)
      cyl(pot, tone, 0, h * 0.45, 0, r, h * 1.12, r * 0.686, 12)
      cyl(pot, tone, 0, h - 0.025, 0, r + 0.011, 0.072, r + 0.012, 12)
      cyl(pot, 0x362b1f, 0, h + 0.013, 0, r - 0.016, 0.016, r - 0.016, 12)
      garden(
        group(pot, 0, h + 0.025, 0),
        0,
        0,
        i === 1 ? 0.967 : 0.675,
        (id + i) % 2,
      )
    }
  }
}
