import * as T from 'three'
import { paintCrest } from './kilnCrest.js'
import { tau, sequence } from './kilnStudio.js'

// Upload the little pieces of hand lettering as pixels; do not leave any
// canvas backing stores alive while the rest of the village is resident.
function ink(w, h, draw) {
  const paper = document.createElement('canvas')
  paper.width = w
  paper.height = h
  const a = paper.getContext('2d', { willReadFrequently: true })
  draw(a, w, h, sequence(w * h + 741))
  const sheet = new T.Texture(a.getImageData(0, 0, w, h))
  paper.width = paper.height = 0
  sheet.colorSpace = T.SRGBColorSpace
  sheet.anisotropy = 2
  sheet.needsUpdate = true
  return sheet
}

function weather(a, w, h, r, coefficient) {
  for (let i = 0; i < w * h * 0.018; i++) {
    a.fillStyle = i % 2 ? '#ede2b3' : '#381b0f'
    a.globalAlpha = r() * coefficient
    const x = r() * w,
      y = r() * h
    a.fillRect(x, y, 0.2 + r() * 2, 0.7 + r() ** 6 * 10)
  }
  a.globalAlpha = 1
  const vignette = a.createRadialGradient(
    w * 0.48,
    h * 0.42,
    0,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.63,
  )
  vignette.addColorStop(0.25, '#31090900')
  vignette.addColorStop(0.92, '#1f120860')
  vignette.addColorStop(1, '#0c0603aa')
  a.fillStyle = vignette
  a.fillRect(0, 0, w, h)
}
function patina(a, w, h, r) {
  a.fillStyle = '#c7c6bc'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 114; i++) {
    const x = w * r(),
      y = h * r(),
      d = 2 + 15 * r()
    const g = a.createRadialGradient(x, y, 0.04, x, y, d)
    g.addColorStop(0, '#47392583')
    g.addColorStop(0.87, '#563b1711')
    g.addColorStop(1, '#59421c00')
    a.fillStyle = g
    a.fillRect(x - d, y - d, 2 * d, 2 * d)
  }
  for (let i = 0; i < 340; i++) {
    a.fillStyle = i % 2 ? '#42240180' : '#e3dd9213'
    a.beginPath()
    a.ellipse(w * r(), h * r(), 0.3 + r(), 0.45 + r() * 2, r() * tau, 0, tau)
    a.fill()
  }
  weather(a, w, h, r, 0.82)
}

function cloth(a, w, h, r) {
  a.fillStyle = '#46515f'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 6) {
    a.fillStyle = i % 18 ? '#253039' : '#777869'
    a.fillRect(i, 0, i % 18 ? 2 : 1, h)
  }
  for (let j = 0; j < h; j += 3) {
    a.fillStyle = r() > 0.7 ? '#1e141a45' : '#d5dddc14'
    a.fillRect(0, j, w, 1)
  }
  weather(a, w, h, r, 0.34)
}

function porcelain(a, w, h, r) {
  a.fillStyle = '#cecebb'
  a.fillRect(0, 0, w, h)
  a.fillStyle = '#234271'
  for (const y of [0, 5, 11, 26, 37, 203, 209, 220, 240, 254])
    a.fillRect(0, y, w, y === 11 ? 5 : 2)
  for (let i = 0; i < 8; i++) {
    a.save()
    a.translate(i * 64 + 30, 123)
    a.beginPath()
    a.moveTo(-14, 80)
    a.bezierCurveTo(37, 22, -48, -62, 20, -84)
    a.strokeStyle = '#263f6e'
    a.lineWidth = 2
    a.stroke()
    for (let k = 0; k < 9; k++) {
      const x = (k % 2 ? -13 : 13) - 3,
        y = 61 - k * 15
      a.fillStyle = k % 3 !== 0 ? '#183868' : '#455e87'
      a.beginPath()
      a.ellipse(x, y, 4 + 2 * r(), 10 + r() * 5, k % 2 ? -0.78 : 0.67, 0, tau)
      a.fill()
    }
    for (let j = 0; j < 6; j++) {
      a.rotate(tau / 6)
      a.fillStyle = i % 3 ? '#314a71' : '#a7472f'
      a.beginPath()
      a.ellipse(0, -12, 6, 12, 0, 0, tau)
      a.fill()
    }
    a.fillStyle = '#a38445'
    a.beginPath()
    a.arc(0, 0, 5, 0, tau)
    a.fill()
    a.restore()
  }
  a.lineWidth = 0.8
  a.strokeStyle = '#452c1780'
  for (let i = 0; i < 15; i++) {
    const from = i % 2 ? h : 0
    a.beginPath()
    let x = w * r()
    a.moveTo(x, from)
    for (let j = 0; j < 4 + r() * 9; j++)
      a.lineTo((x += r() * 26 - 13), from + (from ? -1 : 1) * j * 14)
    a.stroke()
  }
  weather(a, w, h, r, 0.18)
}

function vert(a, txt, x, y, size, r, opacity = 0.92) {
  a.font =
    'bold ' +
    size +
    'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  for (const letter of txt) {
    a.save()
    a.translate(x + size * (r() - 0.5) * 0.085, y)
    a.rotate((r() - 0.5) * 0.113)
    a.globalAlpha = opacity * (0.79 + r() * 0.21)
    a.transform(1, 0, -0.055, 1, 0, 0)
    a.fillText(letter, 0, 0)
    a.restore()
    y += size * (0.93 + 0.14 * r())
  }
}

function paper(a, w, h, r) {
  a.fillStyle = '#cba96e'
  a.fillRect(0, 0, w, h)
  for (let i = 0; i < 120; i++) {
    const x = w * r(),
      y = h * r()
    const size = 4 + 46 * r() ** 2
    const v = a.createRadialGradient(x, y, 0, x, y, size)
    v.addColorStop(0, '#50220a2c')
    v.addColorStop(0.69, '#42280423')
    v.addColorStop(0.84, '#44200130')
    v.addColorStop(1, '#34110000')
    a.fillStyle = v
    a.fillRect(x - size, y - size, 2 * size, 2 * size)
  }
  for (let i = 0; i < 2; i++) {
    a.fillStyle = '#24140c'
    a.fillRect(12 + i * 8, 0, 1, h)
    a.fillRect(w - 12 - i * 8, 0, 1, h)
  }
}
function tablet(a, w, h, r) {
  a.fillStyle = '#bcaf94'
  a.fillRect(0, 0, w, h)
  a.strokeStyle = '#624c3a'
  a.lineWidth = 3
  a.strokeRect(12, 12, w - 24, h - 24)
  a.fillStyle = '#352117'
  for (let i = 0; i < 9; i++) {
    a.fillStyle = '#82462672'
    a.fillRect(55 + i * 80, 30, 1, h - 59)
  }
  a.fillStyle = '#120e0a'
  vert(a, '七日目', 656, 81, 61, r)
  vert(a, '十七人', 570, 112, 65, r)
  vert(a, '三ツ打てば', 451, 98, 55, r)
  vert(a, '二ツ返せ', 371, 128, 60, r)
  vert(a, 'お千代へ', 218, 123, 49, r)
  vert(a, '父はここに居る', 116, 112, 47, r)
  for (let i = 0; i < 17; i++) {
    a.beginPath()
    a.strokeStyle = i < 13 ? '#4a301b97' : '#422c1d'
    a.lineWidth = 1.3 + r() * 2.1
    const x = w - 34 - 14 * i
    a.moveTo(x, h - 138)
    a.lineTo(x - 6, h - 106)
    a.lineTo(x - 10 - r() * 8, h - 87)
    a.lineTo(x - 27, h - 42 - 7 * r())
    a.stroke()
  }
  const soot = a.createRadialGradient(
    w * 0.45,
    h * 0.42,
    102,
    w * 0.53,
    h * 0.46,
    w * 0.6,
  )
  soot.addColorStop(0, '#10080700')
  soot.addColorStop(0.63, '#1008070c')
  soot.addColorStop(0.89, '#120a0599')
  soot.addColorStop(1, '#0d0604d2')
  a.fillStyle = soot
  a.fillRect(0, 0, w, h)
  weather(a, w, h, r, 0.53)
}
function order(a, w, h, r) {
  paper(a, w, h, r)
  a.fillStyle = '#291913'
  vert(a, '此處より先', 172, 57, 61, r)
  vert(a, '立入無用', 80, 189, 57, r)
  a.strokeStyle = '#7f1906'
  a.lineWidth = 3
  a.strokeRect(123, 360, 55, 65)
  a.fillStyle = '#8b1406'
  vert(a, '封', 150, 396, 38, r)
  weather(a, w, h, r, 0.36)
}
function plaque(a, w, h, r) {
  a.fillStyle = '#d5cdb3'
  a.fillRect(0, 0, w, h)
  paintCrest(a, w * 0.5, h * 0.5, w * 0.455)
  weather(a, w, h, r, 0.35)
  a.strokeStyle = '#2a1713'
  a.lineWidth = 2.7
  for (let i = 0; i < 7; i++) {
    a.save()
    a.translate(w * 0.5, h * 0.5)
    a.rotate((tau * (i + 0.64 * r())) / 7)
    a.beginPath()
    a.moveTo(0, 290)
    let x = 0,
      y = 261
    for (let j = 0; j < 4 + r() * 7; j++) {
      const a0 = x,
        b0 = y
      x += (r() - 0.5) * 53
      y -= r() * 23 + 8
      a.lineTo(x, y)
      if (j === 2 || j === 4) {
        a.lineTo(a0 + (r() - 0.5) * 74, b0 - 44)
        a.moveTo(x, y)
      }
    }
    a.stroke()
    a.restore()
  }
}

function marks(a, w, h, r) {
  for (let i = 0; i < 13; i++) {
    const u = (0.16 + r() * 0.68) * w,
      v = (0.19 + r() * 0.6) * h
    const lean = -0.4 + r() * 0.9
    const size = 24 + 63 * r()
    a.save()
    a.translate(u, v)
    a.rotate(lean)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * size * 0.245
      const y = r() * 8 - size * 0.5
      a.beginPath()
      a.moveTo(x, y)
      a.lineTo(x + 4, y + size * 0.43)
      a.lineTo(x + 3, y + size * 0.77)
      a.lineTo(x - 4, y + size)
      a.lineTo(x - 1, y + size * 0.47)
      a.lineTo(x - 2, y + size * 0.15)
      a.closePath()
      a.fillStyle = '#0f0906'
      a.fill()
      a.beginPath()
      a.moveTo(x, y)
      a.lineTo(x + 4, y + size * 0.43)
      a.lineTo(x + 3, y + size * 0.77)
      a.lineTo(x - 4, y + size)
      a.strokeStyle = '#d3c3a5'
      a.lineWidth = 1.5
      a.stroke()
    }
    a.restore()
  }
}

// One diffuse lookup does double duty as the height gradient, with distance
// attenuation to prevent sparkling at the back of the tunnel. Each batch
// carries static spill without adding more lights to the actors' shaders.
function shade(mat, relief) {
  mat.customProgramCacheKey = () => 'kiln-relief-v2-' + relief
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 kilnLight; varying vec3 chamber;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n chamber=kilnLight;',
      )
    shader.fragmentShader =
      'varying vec3 chamber;\n' +
      shader.fragmentShader
        .replace(
          '#include <lights_phong_fragment>',
          (relief
            ? `
      vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
      float value=dot(sampledDiffuseColor.rgb,vec3(.36,.52,.12));
      vec3 sideX=cross(dy,normal), sideY=cross(normal,dx);
      float area=dot(dx,sideX);
      float fade=1.-smoothstep(3.,19.,vViewPosition.z);
      vec3 slope=dFdx(value)*sideX+dFdy(value)*sideY;
      normal=normalize(normal-clamp(slope*(${relief.toFixed(3)}*fade*sign(area)/max(abs(area),.000001)),vec3(-.47),vec3(.47)));
      specularStrength*=.32+smoothstep(.015,.21,value);
      `
            : '') + '\n#include <lights_phong_fragment>',
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight+=chamber*diffuseColor.rgb; outgoingLight/=1.+.51*max(0.,max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b)-.58);\n#include <opaque_fragment>',
        )
  }
}

export function kilnSurfaces(cachedPhoto) {
  const pending = []
  const textures = new Set(),
    borrowed = new Set(),
    loader = new T.TextureLoader()
  function photo(name) {
    // Read-only village photographs share the same Texture and GPU upload.
    // The standalone room can still load the three local files on its own.
    const cached = cachedPhoto?.(name)
    if (cached?.image) {
      borrowed.add(cached)
      return cached
    }
    let map
    const job = new Promise((resolve) => {
      map = loader.load(
        './' + name + '.webp',
        () => resolve(true),
        undefined,
        () => {
          // A missing cosmetic texture must not hide the path or stone seal.
          const pixel = new Uint8ClampedArray(
            name === 'm2' ? [106, 74, 51, 255] : [101, 94, 90, 255],
          )
          map.image = new ImageData(pixel, 1, 1)
          map.needsUpdate = true
          resolve(false)
        },
      )
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 2
      map.wrapS = map.wrapT = T.RepeatWrapping
      textures.add(map)
    })
    pending.push(job)
    return map
  }
  const andesite = photo('andesite'),
    timber = photo('m2'),
    brick = photo('m3')
  function phong(
    map = null,
    meters = null,
    specular = 0x26231d,
    textureRelief = 0,
    cast = true,
    shininess = 23,
  ) {
    const m = new T.MeshPhongMaterial({
      vertexColors: true,
      map,
      specular,
      shininess,
    })
    m.userData.meters = meters
    m.userData.cast = cast
    shade(m, textureRelief)
    if (map && !borrowed.has(map)) textures.add(map)
    return m
  }
  const materials = {
    stone: phong(andesite, 2.39, 0x3e4043, 0.037, false),
    wet: phong(andesite, 2.2, 0x575459, 0.045, true),
    dust: phong(andesite, 2.12, 0x151618, 0.023, true),
    wood: phong(timber, 2.35, 0x2d2523, 0.021),
    clay: phong(brick, 1.86, 0x292323, 0.012),
    plain: phong(),
    metal: phong(null, null, 0x63594d, 0, true, 47),
    ware: phong(ink(512, 256, porcelain), null, 0x83878e, 0, true, 71),
    book: phong(ink(720, 512, tablet), null, 0x131215),
    relic: phong(ink(128, 128, patina), null, 0x191811, 0, false),
    cloth: phong(ink(192, 192, cloth), null, 0x171713, 0, false),
    order: phong(ink(232, 478, order)),
    seal: phong(ink(512, 512, plaque), null, 0x28252b, 0, true, 26),
    marks: phong(ink(512, 512, marks), null, 0x111111, 0, false),
    hot: new T.MeshBasicMaterial({ vertexColors: true }),
  }
  materials.relic.map.wrapS = materials.relic.map.wrapT = T.RepeatWrapping
  materials.marks.alphaTest = 0.22
  materials.marks.polygonOffset = true
  materials.marks.polygonOffsetFactor = -0.5
  materials.marks.polygonOffsetUnits = -1
  materials.book.side = materials.cloth.side = T.DoubleSide
  const ready = Promise.all(pending)
  function dispose() {
    for (const m of Object.values(materials)) m.dispose()
    for (const t of textures) t.dispose()
    textures.clear()
    borrowed.clear()
  }
  return { materials, ready, dispose }
}
