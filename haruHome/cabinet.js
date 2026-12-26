// Match the exhibition models and paint without introducing a second
// renderer. Only one atlas and one piece need to be resident on the shelf.
import { T, group, box, line, shadow, bake, texture } from '../engine.js'
import { forms, vessel, width, row } from '../shops/porcelainStudio.js'
import { decorate } from '../shops/porcelainPatterns.js'
import { dishForm, plateGeometry } from '../shops/nabeshima/dishes.js'
import { paintPlate } from '../shops/nabeshima/painter.js'
import { series } from './finish.js'

function cloth(parent) {
  const cloth = texture(768, 512, (c, w, h) => {
    const rand = series(108)
    const pixels = c.createImageData(w, h)
    const warp = Array.from({ length: w }, () => rand() * 0.16)
    for (let y = 0; y < h; y++) {
      const line = 0.799 + rand() * 0.19
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4
        const grain = 0.798 + rand() * 0.26 + 0.089 * ((x + y) % 2)
        const thread = (line + warp[x]) * grain
        pixels.data[i] = thread * 44
        pixels.data[i + 1] = thread * 68
        pixels.data[i + 2] = thread * 94
        pixels.data[i + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
    for (const edge of [23, h - 23]) {
      c.strokeStyle = '#d9dcc467'
      c.lineWidth = 1.2
      for (let x = 8; x < w; x += 11) {
        c.beginPath()
        c.moveTo(x, edge)
        c.lineTo(x + 7, edge + 0.6 * rand())
        c.stroke()
      }
    }
    c.strokeStyle = '#d9e7d943'
    for (let j = 0; j < 3; j++) {
      const side = j % 2 === 1 ? 19 : 0
      for (let x = side; x < w; x += 38) {
        for (let k = 1; k < 5; k++) {
          c.beginPath()
          c.arc(x, 457 + 12 * j, k * 4.62, Math.PI, 2 * Math.PI)
          c.stroke()
        }
      }
    }
  })
  const mat = new T.MeshLambertMaterial({ map: cloth })
  const rug = new T.Mesh(new T.PlaneGeometry(0.571, 0.437), mat)
  rug.rotation.x = -Math.PI / 2
  rug.position.y = 0.00166
  rug.receiveShadow = true
  parent.add(rug)
}

function easel(parent) {
  const g = group(parent)
  const wood = 0x51342a
  for (const k of [-1, 1]) {
    const x = 0.376 * k
    box(g, wood, x, 0.052, 0, 0.109, 0.099, 1.246)
    box(g, 0x875937, x, 0.111, 0.481, 0.114, 0.19, 0.081)
    box(g, 0xcca771, x, 0.183, 0.481, 0.094, 0.017, 0.078)
    line(g, wood, [x, 0.098, -0.328], [x, 0.937, -0.442], 0.048)
    line(g, 0x70442e, [x, 0.069, -0.58], [x, 0.68, -0.411], 0.034)
  }
  box(g, 0x553527, 0, 0.687, -0.426, 0.81, 0.062, 0.048)
  bake(g)
  return g
}
export function cabinet(parent) {
  cloth(parent)
  const map = texture(width * 0.75, row * 1.5, () => {})
  const c = map.image.getContext('2d')
  const finish = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    shininess: 105,
    specular: 0x515359,
    emissiveMap: map,
    emissive: 0x79756d,
  })
  finish.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float pane=(1.-smoothstep(.136,.18,abs(ray.x-.53)))*(1.-smoothstep(.27,.43,abs(ray.y-.27)));
      vec2 bars=abs(fract(ray.xy*vec2(6.2,6.8))-.5);
      float gap=smoothstep(.025,.152,min(bars.x,bars.y));
      float shine=pane*(.29+.71*gap)*smoothstep(-.08,.39,ray.z);
      outgoingLight+=vec3(.139,.165,.194)*shine;
      #include <opaque_fragment>
    `,
    )
  }
  const stand = easel(parent)
  const shade = shadow(parent, 0.2, 0.2)
  shade.position.y = 0.0027
  const size = new T.Vector3()
  let previous, model
  const focus = new T.Vector3()
  let radius, angle
  function show(piece) {
    if (previous === piece.id) return
    const plate = piece.dish
    const form = plate ? dishForm(piece) : forms[piece.form]
    const geo = plate ? plateGeometry(form) : vessel(piece.form)
    if (plate) geo.rotateX(1.342)
    geo.scale(0.01, 0.01, 0.01)
    geo.computeBoundingBox()
    const bounds = geo.boundingBox
    bounds.getSize(size)
    const r = form.radius * 0.01
    let y = 0.002
    if (plate) {
      stand.scale.setScalar(r)
      stand.position.set(0, 0.002, 0.004)
      y += r * 0.104
    }
    stand.visible = !!plate
    shade.scale.set(0.051 + 2.94 * r, 0.027 + 2.13 * r, 1)
    geo.translate(0, y - bounds.min.y, 0)
    c.save()
    if (plate) paintPlate(c, piece)
    else {
      c.scale(0.75, 0.75)
      decorate(c, piece)
    }
    c.restore()
    map.needsUpdate = true
    if (model) {
      model.geometry.dispose()
      model.geometry = geo
    } else {
      model = new T.Mesh(geo, finish)
      model.castShadow = model.receiveShadow = true
      parent.add(model)
    }
    focus.set(0, y + 0.5 * size.y, 0.007)
    radius = Math.max(size.x, size.y, 0.117) * 0.5
    angle = plate ? 0.184 : piece.form === 0 ? 0.68 : 0.371
    previous = piece.id
  }

  function frame(camera, span) {
    const distance = T.MathUtils.clamp((radius * 2.352) / span, 0.228, 1.722)
    const eye = new T.Vector3(
      distance * 0.082,
      distance * Math.sin(angle),
      distance * Math.cos(angle),
    )
    parent.localToWorld(eye.add(focus))
    camera.position.copy(eye)
    camera.lookAt(parent.localToWorld(focus.clone()))
  }
  return { show, frame }
}
