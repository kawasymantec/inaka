import { T, renderer } from '../engine.js'
import { setHairpin } from './hairpin.js'

// Reuse the world's WebGL context and uploaded textures. A small offscreen
// target is shared by all visits, and is redrawn only on a change of view.
const size = 512
let studio
const neutral = new WeakMap()
const mounted = new WeakMap()
const startAngle = -0.34

function backdrop() {
  const canvas = document.createElement('canvas')
  if (canvas.width !== size) canvas.width = size
  if (canvas.height !== size) canvas.height = size
  const g = canvas.getContext('2d')
  const dusk = g.createLinearGradient(0, 0, 0, size)
  dusk.addColorStop(0, '#080f2a')
  dusk.addColorStop(0.41, '#283970')
  dusk.addColorStop(0.68, '#4f4565')
  dusk.addColorStop(1, '#11132a')
  g.fillStyle = dusk
  g.fillRect(0, 0, size, size)
  function glow(x, y, r, source, edge) {
    const halo = g.createRadialGradient(x, y, 0, x, y, r)
    halo.addColorStop(0, source)
    halo.addColorStop(1, edge)
    g.fillStyle = halo
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  // Defocused lanterns, with a strip of distant evening lights below.
  g.filter = 'blur(10px)'
  for (const [x, y, r] of [
    [4, 167, 54],
    [504, 93, 63],
    [437, 169, 28],
    [74, 213, 26],
  ]) {
    glow(x, y, 2.32 * r, '#ff65198e', '#ff4b1700')
    g.fillStyle = '#e85726'
    g.beginPath()
    g.ellipse(x, y, r * 0.74, r, 0, 0, Math.PI * 2)
    g.fill()
    glow(x, y, r, '#fff1aa', '#fe8b1600')
    for (let side of [-1, 1]) {
      g.fillStyle = '#190f2a'
      g.fillRect(
        x - r * 0.46,
        y + r * side * 0.99 - r * 0.145,
        r * 0.92,
        r * 0.28,
      )
    }
  }
  g.fillStyle = '#0e1533'
  g.beginPath()
  g.moveTo(-20, 325)
  g.quadraticCurveTo(111, 216, 268, 367)
  g.quadraticCurveTo(430, 246, 538, 290)
  g.lineTo(540, 545)
  g.lineTo(-20, 545)
  g.fill()
  g.filter = 'none'
  for (const [x, y, r] of [
    [34, 284, 10],
    [95, 355, 16],
    [80, 382, 10],
    [130, 316, 8],
    [53, 392, 19],
    [489, 275, 11],
    [467, 303, 7],
    [449, 361, 17],
    [411, 343, 14],
    [495, 394, 22],
  ]) {
    glow(x, y, r * 3, '#ff842284', '#ff750000')
    glow(x, y, r, '#ffdfa4ec', '#ff914880')
  }
  return canvas
}

function setup() {
  const target = new T.WebGLRenderTarget(size, size, {
    samples: Math.min(2, renderer.capabilities.maxSamples),
    colorSpace: T.SRGBColorSpace,
  })
  const pixels = new Uint8Array(size * size * 4)
  const photo = new ImageData(size, size)
  // WebGL reads from the lower left. Keep the row views for every drag.
  const rows = Array.from({ length: size }, (_, y) =>
    pixels.subarray((size - y - 1) * size * 4, (size - y) * size * 4),
  )
  const scene = new T.Scene()
  scene.background = new T.CanvasTexture(backdrop())
  scene.background.colorSpace = T.SRGBColorSpace
  scene.background.generateMipmaps = false
  scene.background.minFilter = T.LinearFilter
  const camera = new T.PerspectiveCamera(24, 1, 0.08, 2)
  camera.position.set(0, 0.146, 0.84)
  camera.lookAt(0, 0.093, 0)
  const key = new T.DirectionalLight(0xffead1, 2.21)
  key.position.set(-0.71, 1.16, 1.22)
  key.castShadow = true
  key.shadow.mapSize.set(512, 512)
  Object.assign(key.shadow.camera, {
    left: -0.28,
    right: 0.28,
    bottom: -0.25,
    top: 0.31,
    near: 0.4,
    far: 2.8,
  })
  key.shadow.normalBias = 0.0014
  key.shadow.bias = -0.00021
  const rim = new T.DirectionalLight(0xffbd7d, 2.1)
  rim.position.set(0.85, 0.65, -0.88)
  scene.add(new T.HemisphereLight(0xf0f6ff, 0xc7b8cc, 1.92), key, rim)
  return { scene, camera, target, pixels, photo, rows }
}

// The live portrait shader holds the actor's eyelid and speech pose. Keep
// both open eyes and a relaxed mouth even if a blink was paused in the game.
function relaxedSkin(source) {
  if (!neutral.has(source)) {
    const mat = source.clone()
    const rest = new T.Vector2()
    mat.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader, renderer)
      if (shader.uniforms.pose) shader.uniforms.pose.value = rest
    }
    mat.customProgramCacheKey = () =>
      'fitting-' + source.customProgramCacheKey()
    neutral.set(source, mat)
  }
  return neutral.get(source)
}

function bust(hero) {
  const root = new T.Group()
  root.scale.setScalar(hero.pivot.scale.y)
  const head = hero.head.clone()
  head.position.set(0, 0, 0)
  head.rotation.set(-0.026, 0, 0)
  head.visible = true
  head.traverseVisible((o) => {
    if (o.name === 'portrait' && o.isLOD)
      for (const { object } of o.levels)
        object.material = relaxedSkin(object.material)
  })
  // Copy only the coat and shoulder caps. This excludes held props, the
  // moving apron, and the dynamically deformed elbow and hand geometry.
  const coat = hero.trunk.clone(false)
  coat.visible = true
  coat.position.copy(hero.head.position).negate()
  coat.rotation.set(0, 0, 0)
  for (const o of hero.trunk.children) {
    if (o.isMesh && o !== hero.apron) coat.add(o.clone(false))
  }
  for (const arm of hero.arms) {
    const sleeve = arm.clone(false)
    const side = Math.sign(arm.position.x)
    sleeve.rotation.set(-0.143, side * 0.099, side * 0.154, 'YZX')
    for (const panel of arm.children)
      if (panel.isMesh) sleeve.add(panel.clone(false))
    coat.add(sleeve)
  }
  root.add(coat, head)
  return { root, head }
}

export function tryOn(canvas, hero, id) {
  mounted.get(canvas)?.()
  const { scene, camera, target, pixels, photo, rows } = (studio ??= setup())
  const { root, head } = bust(hero)
  const ctx = canvas.getContext('2d')
  if (canvas.width !== size) canvas.width = size
  if (canvas.height !== size) canvas.height = size
  const { touchAction, cursor } = canvas.style
  const addLabel = !canvas.hasAttribute('aria-label')
  const addTab = !canvas.hasAttribute('tabindex')
  if (addLabel)
    canvas.setAttribute(
      'aria-label',
      'かんざしの試着。左右にドラッグ、または矢印キーで回転',
    )
  if (addTab) canvas.tabIndex = 0
  canvas.style.touchAction = 'none'
  canvas.style.cursor = 'grab'
  let disposed = false,
    frame = 0,
    drag = null,
    current
  root.rotation.y = startAngle
  function paint() {
    frame = 0
    if (disposed) return
    const old = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace()
    const level = renderer.getActiveMipmapLevel()
    scene.add(root)
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
    } finally {
      renderer.setRenderTarget(old, face, level)
      scene.remove(root)
    }
    for (let y = 0; y < size; y++) photo.data.set(rows[y], y * size * 4)
    ctx.putImageData(photo, 0, 0)
  }
  function show(value) {
    if (disposed || current === value) return
    current = value
    setHairpin(head, value)
    if (frame) cancelAnimationFrame(frame)
    paint()
  }
  function rotate(angle) {
    if (root.rotation.y === angle) return
    root.rotation.y = angle
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function down(e) {
    if (drag || e.button !== 0) return
    const width = canvas.getBoundingClientRect().width
    drag = {
      id: e.pointerId,
      x: e.clientX,
      angle: root.rotation.y,
      gain: (Math.PI * 2) / Math.max(1, width),
    }
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  function move(e) {
    if (drag && e.pointerId === drag.id)
      rotate(drag.angle + (e.clientX - drag.x) * drag.gain)
  }
  function release() {
    if (!drag) return
    const id = drag.id
    drag = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    canvas.style.cursor = 'grab'
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return
    if (e.type === 'pointerup') move(e)
    release()
  }
  function key(e) {
    if (e.key === 'Home') rotate(startAngle)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      rotate(
        root.rotation.y + ((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 12,
      )
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
    keydown: key,
  }
  for (const [name, fn] of Object.entries(events))
    canvas.addEventListener(name, fn)
  mounted.set(canvas, dispose)
  show(id)
  function dispose() {
    if (disposed) return
    disposed = true
    mounted.delete(canvas)
    if (frame) cancelAnimationFrame(frame)
    release()
    for (const [name, fn] of Object.entries(events))
      canvas.removeEventListener(name, fn)
    if (addTab) canvas.removeAttribute('tabindex')
    if (addLabel) canvas.removeAttribute('aria-label')
    Object.assign(canvas.style, { touchAction, cursor })
  }
  return { show, dispose }
}
