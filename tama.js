import {
  T,
  ground,
  place,
  group,
  mesh,
  ball,
  cyl,
  box,
  line,
  shadow,
  pi,
} from './engine.js'
const { sin, cos, atan2, hypot } = Math
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const ease = (from, to, t) => T.MathUtils.smoothstep(t, from, to)
// A small, short-haired family cat. The markings use a common model-space
// coordinate so that the irregular ginger patches continue around the flanks.
const cream = 0xd3c4ae,
  earth = 0x95512c
const coat = new T.MeshLambertMaterial({ color: cream })
coat.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 coatPos;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ncoatPos=position;',
    )
  shader.fragmentShader =
    'varying vec3 coatPos;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    vec3 p=coatPos;
    float m=sin(p.z*3.41+p.y*1.94)+sin(p.x*3.66-p.z*4.76)*.48+.24*sin(p.z*8.+p.y*10.);
    float ink=smoothstep(.31,.37,p.x*.52+p.y*.87-.8*m);
    float tabby=smoothstep(.53,.8,sin(p.z*22.+p.x*3.1-p.y*5.+m*.69));
    float tuft=fract(10111.291*sin(dot(floor(p*vec3(203.,117.,162.)),vec3(19.,7.,3.))));
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.57,.357,.21),vec3(.147,.091,.06),ink),smoothstep(.15,.22,p.y*.7+m));
    diffuseColor.rgb*=(.84+.26*tuft)*(1.-tabby*.165);
  `,
    )
}
const shape = new T.SphereGeometry(1, 22, 14)
const short = (g, c, x, y, z, u, v, w) => mesh(g, shape, c, x, y, z, u, v, w)
const tortoise = new T.MeshPhongMaterial({
  color: 0x737227,
  specular: 0xeae8ce,
  shininess: 48,
})
const nose = 0xae6757
const white = new T.MeshLambertMaterial({ color: 0xe3ded4 })
function makeTail(g) {
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(-0.04, 0.06, 0.064),
    new T.Vector3(-0.075, 0.173, 0.056),
    new T.Vector3(-0.091, 0.273, 0.022),
    new T.Vector3(-0.057, 0.32, -0.012),
    new T.Vector3(-0.013, 0.316, -0.018),
  ])
  for (let i = 0; i < 11; i++) {
    let p = path.getPoint(i / 11),
      q = path.getPoint((i + 1) / 11)
    const r = 0.02 - i * 0.00068,
      c = i === 10 ? cream : i % 3 === 2 ? 0x4d3829 : 0x845233
    line(g, c, [...p], [...q], r, 9)
    short(g, c, q.x, q.y, q.z, r, r, r)
  }
}
export function cat(x, z) {
  const a = place(x, z, -2.24),
    body = group(a)
  const torso = group(body, 0, 0.219, 0)
  const tail = group(body, 0, 0.224, 0.195)
  makeTail(tail)
  short(torso, coat, 0, 0, 0.012, 0.085, 0.099, 0.208)
  short(torso, coat, 0, 0.007, 0.117, 0.088, 0.109, 0.112)
  short(torso, cream, 0, 0.018, -0.135, 0.079, 0.114, 0.088)
  const neck = short(torso, cream, 0, 0.075, -0.173, 0.061, 0.098, 0.075)
  neck.rotation.x = -0.519
  const face = group(torso, 0, 0.13, -0.217)
  short(face, coat, 0, 0.01, 0, 0.088, 0.083, 0.079)
  short(face, cream, 0, -0.02, -0.042, 0.075, 0.049, 0.057)
  short(face, nose, 0, -0.015, -0.102, 0.012, 0.008, 0.008)
  const eyes = [],
    ears = []
  for (let s of [-1, 1]) {
    const ear = group(face, s * 0.054, 0.054, 0.006)
    const outside = cyl(
      ear,
      s < 0 ? 0x453529 : earth,
      0,
      0.024,
      0,
      0.004,
      0.084,
      0.032,
      5,
    )
    outside.scale.z *= 0.64
    const inside = cyl(ear, 0x9b7269, 0, 0.026, -0.014, 0.002, 0.063, 0.022, 4)
    inside.scale.z *= 0.46
    ear.rotation.z = -s * 0.36
    ears.push(ear)
    const eye = group(face, s * 0.037, 0.016, -0.069, -s * 0.45)
    short(eye, 0x26221a, 0, 0, 0, 0.019, 0.014, 0.009)
    short(eye, tortoise, 0, 0, -0.004, 0.016, 0.012, 0.008)
    short(eye, 0x141411, 0, 0, -0.011, 0.004, 0.011, 0.003)
    short(eye, white, 0.004, 0.005, -0.014, 0.0028, 0.0028, 0.0023)
    eyes.push(eye)
    short(face, cream, s * 0.016, -0.027, -0.079, 0.025, 0.021, 0.022)
    for (let i = 0; i < 3; i++)
      line(
        face,
        white,
        [0.023 * s, -0.022 - i * 0.004, -0.092],
        [s * (0.107 - 0.005 * i), -0.011 - i * 0.015, -0.11],
        0.00067,
        4,
      )
    short(body, coat, 0.055 * s, 0.173, 0.123, 0.045, 0.088, 0.064).rotation.x =
      0.38
    for (const k of [-1, 1]) {
      const fore = k < 0
      const leg = group(
        body,
        (fore ? 0.042 : 0.056) * s,
        0,
        fore ? -0.138 : 0.151,
      )
      if (fore) short(leg, coat, 0, 0.184, 0, 0.031, 0.103, 0.038)
      else
        short(leg, cream, 0, 0.131, 0.004, 0.031, 0.052, 0.057).rotation.x =
          0.46
      cyl(leg, cream, 0, 0.078, 0.006, 0.024, 0.132, 0.016)
      short(leg, cream, 0, 0.02, -0.012, 0.024, 0.02, 0.041)
    }
  }
  const collar = cyl(torso, 0x8d2518, 0, 0.072, -0.177, 0.066, 0.018, 0.066, 24)
  collar.rotation.x = -0.536
  ball(torso, 0xcc9e4a, 0, 0.034, -0.24, 0.011)
  // The yellow wish is visible until Haru recovers it in the park.
  const mouth = group(face, 0, -0.047, -0.099)
  const paper = group(mouth)
  box(paper, 0xefbd49, 0, -0.044, 0, 0.034, 0.093, 0.0016)
  for (let i = 1; i < 6; i++)
    box(paper, 0x493924, 0, -0.012 * i, -0.0014, 0.007, 0.002, 0.001)
  const shade = shadow(body, 0.45, 0.85)
  shade.position.y = 0.017
  const snack = group(a)
  const silver = new T.MeshPhongMaterial({
    color: 0xc9c8ab,
    specular: 0xffffff,
    shininess: 34,
  })
  short(snack, silver, 0, 0, 0, 0.009, 0.013, 0.049)
  short(snack, 0x777f7a, 0, 0.008, 0, 0.006, 0.006, 0.046)
  short(snack, 0xe0d4a3, 0, 0, -0.039, 0.011, 0.015, 0.014)
  for (const s of [-1, 1]) {
    short(snack, 0x242521, 0.009 * s, 0.003, -0.041, 0.002, 0.004, 0.004)
    short(snack, 0xb09c6f, 0, 0.006 * s, 0.05, 0.004, 0.006, 0.014).rotation.x =
      -s * 0.58
  }
  snack.visible = false
  const fishFrom = new T.Vector3(),
    fishTo = new T.Vector3(),
    paperFrom = new T.Vector3()
  const tmp = new T.Vector3(),
    paperTo = new T.Vector3()
  let turn = 0,
    elapsed = 10,
    flight = 0,
    hand
  function feed(motion) {
    hand = motion
    elapsed = 0
    flight = 0
    snack.scale.setScalar(1)
    mouth.add(paper)
    paper.position.set(0, 0, 0)
    paper.rotation.set(0, 0, 0)
  }
  function atFeet(out, u, v) {
    out.set(u, 0, v)
    body.localToWorld(out)
    out.y = ground(out.x, out.z) + 0.021
    a.worldToLocal(out)
  }
  function exchange() {
    // In the park Haru can be a step below or above the cat. Release the
    // anchovy from her fingers, then solve for a landing by the front paws.
    if (!flight) {
      fishFrom.copy(a.worldToLocal(hand.stoneOrigin()))
      snack.position.copy(fishFrom)
      snack.rotation.set(0.87, 0.2, 0.05)
      if (elapsed >= 0.708) {
        atFeet(fishTo, 0.004, -0.342)
        const rise = Math.max(0.14, fishTo.y - fishFrom.y + 0.09)
        flight =
          Math.sqrt((2 * rise) / 9.81) +
          Math.sqrt((2 * (fishFrom.y + rise - fishTo.y)) / 9.81)
      }
    }
    if (flight) {
      const u = clamp((elapsed - 0.708) / flight, 0, 1)
      snack.position.lerpVectors(fishFrom, fishTo, u)
      snack.position.y += 4.905 * flight * flight * u * (1 - u)
      snack.rotation.set(0.87 * (1 - u), 0.2 + 1.16 * u, 0.05 + 1.4 * u)
      snack.scale.setScalar(1 - ease(1.52, 2.38, elapsed))
    }
    snack.visible = elapsed > 0.126 && elapsed < 2.38
    if (elapsed < 0.53) return
    if (paper.parent === mouth) {
      a.attach(paper)
      paperFrom.copy(paper.position)
      atFeet(paperTo, 0.098, -0.453)
    }
    // A paper strip is much lighter. It drifts down, then follows her hand
    // back as she straightens up.
    const drop = ease(0.53, 1.093, elapsed),
      lift = ease(1.18, 1.68, elapsed)
    paper.position.lerpVectors(paperFrom, paperTo, drop)
    paper.position.x += 0.056 * sin(drop * 3 * pi)
    paper.rotation.set(
      -0.45 - 1.09 * drop + 0.38 * sin(drop * 4 * pi),
      drop * 0.5,
      0.17 * sin(drop * 3 * pi),
    )
    if (lift > 0) {
      tmp.copy(a.worldToLocal(hand.stoneOrigin()))
      paper.position.lerp(tmp, lift)
      paper.rotation.x += 1.28 * lift
    }
    paper.visible = elapsed < 1.69
  }
  function update(t, dt, player, recovered) {
    const d = hypot(player.x - x, player.z - z)
    a.visible = d < 69
    if (!a.visible) return
    const h = a.rotation.y
    const front = ground(x - sin(h) * 0.17, z - cos(h) * 0.17)
    const side = ground(x + cos(h) * 0.17, z - sin(h) * 0.17)
    body.rotation.x = clamp(atan2(front - a.position.y, 0.17), -0.35, 0.35)
    body.rotation.z = clamp(atan2(side - a.position.y, 0.17), -0.35, 0.35)
    const wanted = atan2(x - player.x, z - player.z) - h
    const tilt = atan2(sin(wanted), cos(wanted))
    turn += (clamp(tilt, -1.03, 1.03) - turn) * (1 - Math.exp(-dt * 5.6))
    elapsed += dt
    const dip = ease(0.76, 1.36, elapsed) * (1 - ease(2.44, 3.21, elapsed))
    const nibble = sin(elapsed * 17) * dip
    torso.position.y = 0.219 - 0.029 * dip + 0.003 * nibble
    torso.rotation.x = -0.373 * dip
    face.position.set(
      0,
      0.13 - 0.097 * dip + 0.005 * nibble,
      -0.217 - 0.053 * dip,
    )
    neck.position.set(0, 0.075 - 0.046 * dip, -0.173 - 0.018 * dip)
    neck.rotation.x = -0.519 - 0.87 * dip
    collar.position.y = 0.072 - 0.043 * dip
    collar.rotation.x = -0.536 - 0.87 * dip
    face.rotation.y = (d < 5 ? turn : sin(t * 0.63) * 0.27) * (1 - dip)
    face.rotation.x =
      ((d < 3 ? 0.22 : 0) + sin(t * 1.46) * 0.062 - body.rotation.x * 0.51) *
        (1 - dip) -
      0.476 * dip +
      0.043 * nibble
    eyes.forEach(
      (eye) =>
        (eye.scale.y =
          1 - 0.948 * Math.max(0, 1 - Math.abs((t % 4.3) - 2.1) / 0.115)),
    )
    tail.rotation.z = 0.4 * sin(t * 2.74) + 0.51
    tail.rotation.x = 0.31 * sin(t * 1.7) + 0.49
    ears[0].rotation.x = 0.112 + 0.206 * Math.max(0, sin(t * 3.4)) ** 11
    torso.scale.y = 1 + 0.012 * sin(t * 3.2)
    paper.visible = !recovered || elapsed < 1.69
    if (paper.parent === mouth) paper.rotation.x = -0.45 + 0.154 * sin(t * 3)
    if (hand) {
      if (elapsed < 3.25) exchange()
      else {
        snack.visible = false
        hand = null
      }
    }
  }
  return {
    a,
    update,
    feed,
    get eating() {
      return elapsed < 3.25
    },
  }
}
