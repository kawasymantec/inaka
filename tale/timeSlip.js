import { T, renderer } from '../engine.js'
import { prepareCostume } from '../finish.js'
import { economical } from '../quality.js'
import { collides, overlaps, vehicleBody } from '../collision.js'
import { express, openMouth, studentPortrait } from '../heads.js'
import { schoolUniform, summerTone } from '../schoolUniform.js'
import { setSchoolDays } from '../schoolDays.js'
import './timeSlip.css'

const { sin, cos, min, max } = Math
const { lerp, smoothstep } = T.MathUtils
const end = 8.49
const span = (t, a, b, c, d) => smoothstep(t, a, b) * (1 - smoothstep(t, c, d))
const vec = (...v) => new T.Vector3(...v)

// Both wardrobes share the same articulated skeleton. Reveal the new one
// by the radius of a ripple on a camera-facing plane through the hand.
// Using the same projection for both outfits keeps their different
// silhouettes connected at the moving boundary, including along the jaw.
function crossing(hero) {
  const { g } = hero
  const was = !!hero.young
  hero.school ??= schoolUniform(hero)
  hero.school.show(false)
  const before = new Map()
  g.traverse((o) => before.set(o, o.visible))
  hero.school.show(true)
  const changes = [],
    parts = []
  g.traverse((o) => {
    if (before.get(o) === o.visible) return
    changes.push(o)
    const entering = o.visible
    o.traverse((p) => {
      if (p.isMesh) parts.push({ p, entering, material: p.material })
    })
  })
  // The hands and the forearms are not replaced meshes. Draw their
  // continuous elbow-to-wrist geometry once and vary only its skin.
  const skin = [...hero.elbows, ...hero.hands].map((joint) =>
    joint.children.find((o) => o.isMesh),
  )
  const student = skin[0].material
  hero.school.show(false)
  const bare = skin[0].material
  if (was) hero.school.show(true)
  const center = { value: vec() },
    radius = { value: 0 },
    complexion = { value: Number(was) },
    direction = { value: 1 }
  const old = new Map(),
    school = new Map()
  function hands() {
    const flesh = bare.clone()
    flesh.customProgramCacheKey = () => 'summer-ripple-hands'
    flesh.onBeforeCompile = (s) => {
      s.uniforms.complexion = complexion
      s.fragmentShader =
        'uniform float complexion;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, ${summerTone}, .68*complexion);`,
        )
    }
    return flesh
  }
  function veil(mat, entering) {
    const replacement = entering ? school : old
    if (replacement.has(mat)) return replacement.get(mat)
    const m = mat.clone()
    m.customProgramCacheKey = () =>
      'summer-ripple-' + mat.customProgramCacheKey()
    m.onBeforeCompile = (s, r) => {
      mat.onBeforeCompile(s, r)
      s.uniforms.wakeCenter = center
      s.uniforms.wakeRadius = radius
      s.uniforms.wakeDirection = direction
      s.uniforms.wardrobe = { value: entering ? 1 : -1 }
      s.vertexShader =
        'varying vec3 ripplePoint; uniform vec3 wakeCenter;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        vec3 centre = (viewMatrix*vec4(wakeCenter,1.)).xyz;
        ripplePoint=vec3(mvPosition.z*centre.xy-centre.z*mvPosition.xy,-mvPosition.z);`,
        )
      s.fragmentShader =
        'varying vec3 ripplePoint; uniform float wakeRadius, wakeDirection, wardrobe;\n' +
        s.fragmentShader
          .replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
        vec2 q=ripplePoint.xy/ripplePoint.z;
        float wave=length(q)+.009*sin(31.*q.x-21.*q.y)
                     +.006*cos(q.y*55.+q.x*28.)-wakeRadius;
        if((wave >= 0.) == (wakeDirection * wardrobe > 0.)) discard;`,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        float w=abs(wave);
        outgoingLight+=vec3(.87,.92,.84)*.79*exp(-w*128.)+
          mix(vec3(.75,.44,.14), vec3(.19,.64,.74), step(0.,wardrobe))*.74*exp(-w*28.);
        #include <opaque_fragment>`,
          )
    }
    replacement.set(mat, m)
    return m
  }
  // Keep both directions in a single set of programs. Preparation uses
  // detached meshes so the player's current outfit never changes on screen.
  const flesh = hands()
  for (const part of parts) part.veil = veil(part.material, part.entering)
  let applied = false
  return {
    preview(group) {
      for (const { p, veil } of parts) {
        const preview = new T.Mesh(p.geometry, veil)
        preview.castShadow = p.castShadow
        preview.receiveShadow = p.receiveShadow
        group.add(preview)
      }
      for (const { p, material } of parts)
        group.add(new T.Mesh(p.geometry, material))
      for (const mat of [flesh, bare, student])
        group.add(new T.Mesh(skin[0].geometry, mat))
    },
    update(distance, point, young) {
      if (!applied) {
        for (const { p, veil } of parts) p.material = veil
        applied = true
      }
      for (const p of changes) p.visible = true
      for (const p of skin) p.material = flesh
      direction.value = young ? 1 : -1
      const blend = smoothstep(distance, 0.049, 0.211)
      complexion.value = young ? blend : 1 - blend
      center.value.copy(point)
      radius.value = distance
    },
    close() {
      if (!applied) return
      for (const { p, material } of parts) p.material = material
      hero.school.show(hero.young)
      applied = false
    },
  }
}

// Tiny floating grains of glaze collect out of the air, rise once in two
// interlaced eddies and settle. The luminous ring follows the moving boundary.
function glints(hero, quiet) {
  const root = new T.Group()
  root.visible = false
  const pointCount = quiet ? 43 : 138
  const seeds = new Float32Array(3 * pointCount)
  let n = 1966
  for (let i = 0; i < seeds.length; i++)
    seeds[i] = (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const time = { value: 0 },
    fade = { value: 0 },
    phase = { value: 0 }
  const base = {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: time, fade, phase },
  }
  const mist = new T.Points(
    geom,
    new T.ShaderMaterial({
      ...base,
      vertexShader: `
    uniform float clock,fade,phase;
    varying vec4 shade;
    void main() {
      float side=step(.5,position.x);
      float drift=clock*mix(-.62,.69,side);
      float a=drift+position.x*40.;
      float reach=.044+.076*position.z+phase*(.17+.85*position.z);
      float y=reach*sin(a+position.x*2.);
      vec3 p=vec3(reach*cos(a),y,reach*sin(a)*.63);
      p.y+=reach*(position.y-.53)+.029*sin(2.*a);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp((2.+10.*pow(position.y,6.))/(-view.z),1.,32.);
      shade=vec4(mix(vec3(1.,.77,.39),vec3(.53,.96,1.),side),fade*(.47+.43*sin(4.*clock+position.z*48.)));
    }`,
      fragmentShader: `
    varying vec4 shade;
    void main() {
      float f=dot(gl_PointCoord-.5,gl_PointCoord-.5);
      gl_FragColor=vec4(shade.rgb,shade.a*(exp(-46.*f)+.23*exp(-13.*f)));
      #include <colorspace_fragment>
    }`,
    }),
  )
  mist.frustumCulled = false
  const pulse = { value: 0 }
  const ring = new T.Mesh(
    new T.PlaneGeometry(2.68, 2.68),
    new T.ShaderMaterial({
      ...base,
      uniforms: { pulse },
      vertexShader: `
    varying vec2 q;
    void main(){
      vec4 view=modelViewMatrix*vec4(0.,0.,0.,1.);
      view.xy+=position.xy*length(modelMatrix[0].xyz);
      q=position.xy;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `
    varying vec2 q;
    uniform float pulse;
    void main(){
      float f=length(q)-1.;
      vec3 color=mix(vec3(1.,.68,.19),vec3(.23,.76,1.),smoothstep(-.017,.017,f));
      float rim=.47*exp(-abs(f)*101.)+.19*exp(-abs(f)*12.)+.23*exp(-abs(f+.109)*97.);
      rim+=.13*exp(-abs(f-.117)*170.)+.053*exp(-abs(f+.179)*67.);
      gl_FragColor=vec4(color,pulse*rim);
      #include <colorspace_fragment>
    }`,
    }),
  )
  ring.frustumCulled = false
  for (const o of [mist, ring]) {
    root.add(o)
    o.renderOrder = 4
    o.layers.set(1)
  }
  return {
    root,
    update(t, point, r, young) {
      root.position.copy(point)
      hero.g.worldToLocal(root.position)
      time.value = t * (young ? 1 : -1) * (quiet ? 0.26 : 1)
      fade.value = span(t, 1.32, 2.47, 4.25, 5.66)
      phase.value = 1 - span(t, 1.45, 2.62, 2.91, 4.97)
      pulse.value = span(t, 1.95, 2.55, 3.45, 4.33) * (quiet ? 0.44 : 1)
      ring.visible = pulse.value > 0
      ring.scale.setScalar(max(0.002, r))
      root.visible = fade.value > 0
    },
    close() {
      root.removeFromParent()
      root.visible = false
    },
  }
}

function captions(young, skip) {
  const layer = document.createElement('div')
  layer.className = 'time-slip'
  layer.innerHTML = `<div class="afterglow"></div>
    <div class="summer" role="status" aria-live="polite"></div>
    <button type="button">スキップ<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1v12l9-6ZM11 1h2v12h-2z"/></svg></button>`
  const [glow, text, button] = layer.children
  button.addEventListener('click', skip)
  document.body.append(layer)
  let label
  return {
    update(t) {
      const after = t > 3.3
      const date = after ? young : !young
      if (label !== date) {
        text.innerHTML = date
          ? '<i>1966</i><small>昭和四十一年　丙午の夏</small><span>ハル　十七歳　高校二年生</span>'
          : '<i>2026</i><small>令和八年　丙午の夏</small><span>ハル　七十七歳</span>'
        label = date
      }
      const alpha = after
        ? span(t, 4.96, 5.71, 7.75, 8.43)
        : span(t, 0.09, 0.56, 1.96, 2.68)
      glow.style.opacity = span(t, 0, 0.67, 7.82, end)
      text.style.opacity = alpha
      text.style.transform = `translateY(${(1 - alpha) * 5}px)`
    },
    close() {
      layer.remove()
    },
  }
}

// Select one side of the actor for the entire travelling shot. Do this once
// to avoid abrupt changes of camera angle near a post or a parked truck.
function viewpoint(actor, car) {
  const parked =
    car?.visible && vehicleBody(car.position.x, car.position.z, car.rotation.y)
  const p = actor.position
  let best
  // Facing a nearby truck, shorten the orbit towards a profile instead
  // of putting the lens inside the cab.
  for (const edge of [0.18, 0.71, 1.12, 1.47]) {
    for (const s of [1, -1]) {
      let distance = 2.28
      for (let f = 0; f <= 1; f += 0.125) {
        const a =
          actor.rotation.y - s * (edge + 0.83 * (1 - 0.6 * (edge - 0.18)) * f)
        for (let d = 0.19; d < distance; d += 0.097) {
          const x = p.x - d * sin(a),
            z = p.z - d * cos(a)
          if (
            (parked && overlaps(x, z, parked, 0.225)) ||
            collides(x, z, 0.15, true, p.y + 1.24)
          ) {
            distance = d - 0.08
            break
          }
        }
      }
      const score = distance - 0.67 * edge
      if (!best || score > best.score) best = { s, distance, edge, score }
      if (distance === 2.28) return best
    }
  }
  return best
}

function gesture(hero, t, s, after, blend) {
  const i = s > 0 ? 1 : 0
  const lift = span(t, 0.85, 2.34, 5.31, 6.93)
  const gaze = span(t, 0.66, 2.11, 5.08, 6.29)
  const surprise = span(t, 3.95, 4.38, 4.68, 5.73)
  const breathe = sin(t * 2.71)
  const wonder = span(t, 5.6, 6.47, 6.83, 7.79)
  const before = lerp(0.175, 0.051, blend)
  const { trunk, head, hands, arms, elbows } = hero
  trunk.rotation.y += s * (0.107 * lift - 0.024 * sin(t * 2.14))
  trunk.rotation.x +=
    (hero.young ? 0.029 : 0.137) -
    lerp(0.137, 0.029, blend) +
    0.018 * surprise -
    0.021 * lift
  head.rotation.set(
    -0.7 * trunk.rotation.x -
      before +
      0.043 +
      0.016 * breathe -
      0.354 * gaze +
      0.081 * surprise +
      0.118 * (1 - blend) * span(t, 5.75, 6.82, 7.41, end) +
      blend * (0.064 * wonder - 0.073 * smoothstep(t, 6.45, 7.44)),
    -s *
      (0.21 * gaze -
        0.091 * after +
        0.043 * sin(2.3 * t) +
        0.18 * blend * smoothstep(t, 5.3, 7.36)) -
      0.5 * trunk.rotation.y,
    0.031 * sin(2.35 * t) - s * 0.105 * lift,
    'YXZ',
  )
  express(head, t)
  openMouth(head, 0.112 * surprise)
  const shoulder = arms[i],
    elbow = elbows[i],
    hand = hands[i]
  if (lift > 0) {
    const a = shoulder.quaternion.clone(),
      b = elbow.quaternion.clone()
    const examine = span(t, 3.72, 4.79, 5.04, 6.43)
    hero.motion.guideHand(
      vec(
        s * (53 + 5 * breathe - 10 * examine),
        133 + 11 * examine,
        -152 + 14 * examine,
      ),
      1,
      i,
      true,
    )
    // The palmar face points back towards the eyes while the fingertips
    // rise. Blend the wrist in its solved forearm frame.
    const wrist = shoulder.quaternion.clone().multiply(elbow.quaternion)
    const palm = new T.Quaternion().setFromEuler(
      new T.Euler(
        2.4 + 0.31 * examine,
        s * (0.42 + 0.61 * examine),
        s * (-0.18 + 0.13 * examine),
        'YXZ',
      ),
    )
    hand.quaternion.slerp(wrist.invert().multiply(palm), lift)
    shoulder.quaternion.slerp(a, 1 - lift)
    elbow.quaternion.slerp(b, 1 - lift)
  }
  arms[1 - i].rotation.x += 0.18 * lift
  elbows[1 - i].rotation.x += 0.12 * lift
  if (hero.young || (t >= 2.63 && t < 4.74)) hero.school.drape(0, t)
  return hand.localToWorld(vec(-14 * s, -28, -3))
}

function shot(camera, g, mark, t, quiet) {
  const { s, distance, edge } = mark
  const close = span(t, 0.08, 2.47, 4.89, 7.39)
  const eyes = span(t, 3.74, 4.51, 4.94, 5.83)
  const full = smoothstep(t, 5, 7.62)
  const orbit = quiet ? 0.34 : 0.83 * (1 - smoothstep(t, 0, 5.35)) + 0.26 * full
  const turn = edge + orbit * (1 - 0.6 * (edge - 0.18))
  const focal = 1 / camera.projectionMatrix.elements[5]
  const frame = 1.23 - 0.516 * close + 0.766 * full - 0.053 * eyes
  const size = max(frame, (0.518 + 0.092 * full) / camera.aspect)
  const d = min(size / (2 * focal), max(0.735, distance - 0.18))
  const angle = g.rotation.y - s * turn
  const pivot = g.localToWorld(
    vec(
      -s * 0.013 * close,
      1.164 + 0.047 * close + 0.039 * eyes - 0.377 * full,
      -0.086 - 0.107 * close + 0.064 * full,
    ),
  )
  camera.position.set(
    pivot.x - d * sin(angle),
    pivot.y + 0.17 - 0.031 * close + 0.208 * full,
    pivot.z - d * cos(angle),
  )
  camera.lookAt(pivot)
  camera.updateMatrixWorld()
}

export function createTimeSlip({ hero, car, sound, finish }) {
  let active = false,
    young,
    last,
    mark,
    visible,
    quiet,
    glaze,
    glow,
    text,
    cam,
    point
  const g = hero.g
  let ready, preparedDirect
  function setup() {
    if (glaze) return
    quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
    glaze = crossing(hero)
    glow = glints(hero, quiet)
  }
  // Start at route selection (or resume), while reading the introductory
  // dialogue. Never delay the movie, even on a slow or offline connection.
  function prepare() {
    const direct = economical(renderer)
    if (ready && preparedDirect === direct) return ready
    preparedDirect = direct
    const portrait = studentPortrait().then(async (map) => {
      if (!map) return
      await map.image.decode?.()
      renderer.initTexture(map)
    })
    const programs = new Promise((resolve) => setTimeout(resolve, 0)).then(
      () => {
        setup()
        const preview = new T.Group()
        glaze.preview(preview)
        // Use copies of the effect nodes: the actual ones may already be
        // travelling with the hand when the offscreen pass runs.
        const effects = glow.root.clone()
        effects.visible = true
        preview.add(effects)
        return prepareCostume(preview, portrait, direct, () => active)
      },
    )
    ready = Promise.all([portrait, programs]).catch((error) => {
      console.warn('Time slip preparation', error)
    })
    return ready
  }
  function start(target) {
    if (active) return false
    setup()
    young = !!target
    mark = viewpoint(g, car)
    visible = g.visible
    g.visible = true
    hero.motion.reset(false)
    g.add(glow.root)
    text = captions(young, skip)
    text.update(0)
    last = -1
    active = true
    return true
  }
  function skip() {
    if (!active) return
    active = false
    glaze.close()
    glow.close()
    text.close()
    if (hero.young !== young) setSchoolDays(hero, car, young)
    hero.motion.reset()
    hero.motion.update(1 / 60, 0)
    openMouth(hero.head, 0)
    g.visible = visible
    if (cam) {
      cam.camera.position.copy(cam.position)
      cam.camera.quaternion.copy(cam.quaternion)
      cam.camera.updateMatrixWorld()
    }
    cam = point = text = null
    finish(young)
  }
  function frame(camera, elapsed) {
    if (!active) return
    const t = max(0, elapsed)
    if (t >= end) {
      skip()
      return
    }
    if (!cam)
      cam = {
        camera,
        position: camera.position.clone(),
        quaternion: camera.quaternion.clone(),
      }
    if (t >= 3.19 && hero.young !== young) setSchoolDays(hero, car, young)
    const dt = last < 0 ? 1 / 60 : max(1 / 240, min(t - last, 0.083))
    // Apply the changing proportions before solving both feet on the
    // paving. Repositioning the knees afterwards would slide the soles.
    const after = smoothstep(t, 3.04, 4.16)
    const blend = young ? after : 1 - after
    hero.school.posture(blend)
    hero.motion.update(dt, 0, null, false)
    const palm = gesture(hero, t, mark.s, after, blend)
    const r =
      0.026 +
      0.023 * smoothstep(t, 1.42, 2.71) +
      0.93 * smoothstep(t, 2.72, 4.67)
    if (t < 2.88 || !point) point = palm
    if (t >= 2.63 && t < 4.74) glaze.update(r, point, young)
    else if (t >= 4.74) glaze.close()
    glow.update(t, point, r, young)
    shot(camera, g, mark, t, quiet)
    text.update(t)
    if (sound?.chime && !sound.muted) {
      if (last < 0.43 && t >= 0.43) sound.chime(0.409, -0.27 * mark.s)
      if (last < 2.71 && t >= 2.71) sound.chime(0.78, 0.15 * mark.s)
      if (last < 3.17 && t >= 3.17) sound.chime(0.4, -0.21 * mark.s)
      if (last < 6.25 && t >= 6.25) sound.chime(0.26, 0.32 * mark.s)
    }
    last = t
  }
  return {
    prepare,
    start,
    frame,
    skip,
    get active() {
      return active
    },
  }
}
