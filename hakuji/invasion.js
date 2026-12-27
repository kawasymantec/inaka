import * as T from 'three'
import { group, rig, random } from './modelParts.js'
import { novaGate, mesh } from './fieldGate.js'
import { lightBloom } from './fieldFX.js'
import { gateSeconds } from './battleRules.js'
import { chimePattern, chimeCup } from '../prologue/chime.js'
import coasts from './coasts.json'

const { sin, cos, PI, exp } = Math
const { smoothstep, clamp, lerp } = T.MathUtils

function stage() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.04, 230)
  scene.background = new T.Color(0x02070c)
  function lens(fov, eye, target, roll = 0) {
    camera.position.set(...eye)
    camera.lookAt(...target)
    camera.fov =
      (2 *
        Math.atan(
          Math.tan((fov * PI) / 360) * clamp(0.89 / camera.aspect, 1, 1.76),
        ) *
        180) /
      PI
    camera.rotateZ(roll)
    camera.updateProjectionMatrix()
  }
  return { scene, camera, lens }
}

export function chamber() {
  const { scene, camera, lens } = stage()
  scene.fog = new T.FogExp2(0x070d1b, 0.016)
  const { root, box, cylinder, rod, done } = rig(null, '白磁一号／保管庫')
  scene.add(root)
  const gate = novaGate(scene)
  gate.root.visible = true
  const lamp = new T.PointLight(0x76cbff, 0, 60, 1.59)
  const fill = new T.DirectionalLight(0xffc793, 0.84)
  fill.position.set(4, 8, 12)
  scene.add(lamp, fill, new T.HemisphereLight(0x8d92a7, 0x263158, 0.66))
  const steel = 0x46536b,
    dark = 0x191e2d
  box(root, dark, 0, -14.7, 6, 41, 0.7, 72)
  box(root, dark, 0, 0, -6, 41, 40, 0.51)
  const jaws = []
  for (let i = 0; i < 8; i++) {
    const side = group(root)
    side.rotation.z = (i * PI) / 4
    box(side, 0x272d39, 0, 17.3, 17, 14, 0.53, 47)
    for (let j = 0; j < 7; j++) {
      const z = j * 5.24 - 3
      box(side, steel, 0, 16.82, z, 14, 0.87, 0.37)
      box(side, dark, 0, 16.35, z, 14, 0.14, 0.56)
      for (const k of [-1, 1]) {
        box(side, dark, k * 5.56, 16.03, z + 0.22, 1.81, 0.56, 1.34)
        box(side, -0xff8135, k * 5.56, 15.73, z + 0.25, 1.7, 0.041, 0.124)
        rod(
          side,
          0x8d6845,
          [k * 4.14, 16.14, z],
          [k * 4.14, 16.14, z + 5.26],
          0.098,
        )
      }
    }
    const jaw = group(side)
    jaws.push(jaw)
    box(jaw, steel, 0, 13.44, 0, 4.83, 2.18, 2.17)
    box(jaw, dark, 0, 13.87, 1.12, 4.94, 0.82, 0.216)
    for (let j = -3; j <= 3; j++) {
      box(
        jaw,
        0xebaa4a,
        j * 0.656,
        13.87,
        1.26,
        0.29,
        0.71,
        0.071,
        [0, 0, 0.42],
      )
      box(jaw, -0x62efff, j * 0.48, 12.78, 1.15, 0.29, 0.12, 0.042)
    }
    for (const k of [-1, 1]) {
      rod(side, steel, [k * 2.96, 16.56, 0], [k * 2.3, 14.13, 0], 0.44)
      cylinder(side, 0x866645, k * 1.61, 15.06, 0, 0.24, 3.62)
      for (let j = 0; j < 5; j++)
        box(side, steel, k * 4.4, 13.2 + j * 0.41, 0, 2.8, 0.19, 1.69)
    }
  }
  for (const k of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      box(root, dark, k * 5.11, -13.93, j * 2.5, 2, 0.51, 2.56)
      box(root, -0x84daff, k * 5.94, -13.64, j * 2.5, 0.11, 0.03, 1.96)
      box(root, steel, k * 4.34, -12.91, j * 2.5, 0.082, 1.86, 0.083)
    }
    for (const y of [-12.08, -12.64])
      rod(root, 0xecd597, [k * 4.34, y, 0], [k * 4.34, y, 34], 0.067)
  }
  done()
  return {
    scene,
    camera,
    frame(n, t, d) {
      const u = t / d
      const surge = smoothstep(t, 0.3, 3.96)
      jaws.forEach((jaw, i) => {
        jaw.position.y = 1.96 * smoothstep(t, 1.16 + i * 0.18, 2.17 + i * 0.18)
      })
      gate.animate({
        time: t,
        mode: 'gate',
        gate: gateSeconds * (1 - surge),
        elapsed: 1.52 + 1.4 * surge,
      })
      gate.root.rotation.z = PI * 0.25 * (1 - surge)
      lamp.position.set(4 * sin(t * 1.64), -2 + 5 * cos(t * 1.34), 5)
      lamp.intensity = 42 + surge * (475 + 113 * sin(9 * t))
      lens(
        59 - u * 9,
        [3.11 - 3 * u, -11.93 + 11.41 * u, 30.46 - 10.95 * u],
        [0, -2.34 + 3.01 * u, 0],
        0.121 * (1 - u),
      )
    },
  }
}

// Simplified land outlines in tenths of a degree from Natural Earth (public
// domain, QGIS world_map.gpkg). Wrap the projection around the night side.
function nightMap() {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 768
  const ctx = c.getContext('2d')
  ctx.setTransform(1536 / 3600, 0, 0, -768 / 1800, 768, 384)
  ctx.fillStyle = '#0b2042'
  ctx.fillRect(-1800, -900, 3600, 1800)
  ctx.strokeStyle = ctx.fillStyle = '#335875'
  ctx.lineWidth = 1.5
  for (const polygon of coasts) {
    ctx.beginPath()
    for (let j = 0; j < polygon.length; j += 2)
      ctx.lineTo(polygon[j], polygon[j + 1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  const rng = random(62)
  for (const [a, b] of cities) {
    for (let i = 0; i < 270; i++) {
      ctx.fillStyle = i % 3 ? '#ffa156' : '#fff8c6'
      const r = 88 * rng() ** 3,
        f = 2 * PI * rng()
      ctx.fillRect(10 * a + r * cos(f), 10 * b + 0.38 * r * sin(f), 2.5, 2.5)
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
const cities = [
  [130, 33],
  [139, 36],
  [121, 31],
  [116, 40],
  [127, 37],
  [114, 22],
  [105, 13],
  [139, -36],
  [100, 14],
  [79, 25],
  [85, 23],
  [72, 19],
  [122, 15],
  [103, 1],
  [110, -7],
  [37, 55],
  [30, 31],
  [55, 25],
  [152, -34],
  [2, 49],
  [21, 43],
  [-119, 35],
  [-99, 20],
]
export function lostWorld() {
  const { scene, camera, lens } = stage()
  const planet = group(scene)
  const globe = new T.Mesh(
    new T.SphereGeometry(5, 112, 80),
    new T.MeshPhongMaterial({
      map: nightMap(),
      specular: 0x298cdf,
      shininess: 17,
    }),
  )
  planet.add(globe)
  planet.rotation.x = 0.49
  const sun = new T.DirectionalLight(0xbfedff, 3.8)
  sun.position.set(-3.6, 3.2, -4.8)
  scene.add(sun, new T.AmbientLight(0xb3c9fa, 0.42))
  const air = new T.Mesh(
    new T.SphereGeometry(5.07, 94, 62),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float glow;void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      glow=pow(1.-max(dot(normalMatrix*normal,-normalize(p.xyz)),0.),3.4);
      gl_Position=projectionMatrix*p;
    }`,
      fragmentShader: `varying float glow;void main(){gl_FragColor=vec4(.085,.43,.99,glow);}`,
    }),
  )
  planet.add(air)
  const rng = random(1986)
  const stars = new Float32Array(5400)
  for (let i = 0; i < stars.length; i += 3) {
    stars[i] = 150 * rng() - 75
    stars[i + 1] = 150 * rng() - 75
    stars[i + 2] = -40 - 96 * rng()
  }
  const sky = new T.Points(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(stars, 3),
    ),
    new T.PointsMaterial({
      size: 0.16,
      color: 0xabccee,
      transparent: true,
      opacity: 0.78,
    }),
  )
  scene.add(sky)
  const shock = cities.map(([lon, lat]) => {
    const g = group(planet),
      x = (lon * PI) / 180,
      y = (lat * PI) / 180
    g.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(cos(x) * cos(y), sin(y), -sin(x) * cos(y)),
    )
    const wave = mesh(g, new T.RingGeometry(0.913, 1, 8), 0x5dcfff, 0.85)
    const core = mesh(g, new T.CircleGeometry(0.099, 12), 0xe4ffff, 0.83)
    core.position.z = 5.1
    return { wave, core }
  })
  const streak = lightBloom(scene)
  const comet = mesh(scene, new T.ConeGeometry(0.094, 2, 18), 0xffdaa6, 0.81)
  comet.rotation.z = 0.93
  return {
    scene,
    camera,
    frame(n, t, d) {
      const u = t / d
      const out = 1 - (1 - u) ** 1.8
      planet.rotation.y = 3.9 - 0.73 * out
      sky.rotation.z = 0.05 * u
      shock.forEach(({ wave, core }, i) => {
        const v = (t - i * 0.078) / 1.43
        core.visible = v >= 0
        wave.visible = v >= 0
        if (v < 0) return
        const arc = 0.016 + 0.42 * (v % 1)
        wave.scale.setScalar(5.09 * sin(arc))
        wave.position.z = 5.09 * cos(arc)
        wave.material.opacity = 0.99 - 0.78 * (v % 1)
      })
      comet.position.set(5.21 - 4.16 * u, 3.38 + 3.97 * u, 1)
      comet.scale.setScalar(1 - 0.92 * u)
      streak(comet.position, 2.86 - 2.53 * u, 0xffac53, 0, 1.41)
      lens(
        44,
        [0.3 - 0.3 * u, 1.06 - 0.64 * u, 8.41 + 13.1 * out],
        [0, 0.22 + 0.92 * u, 0],
        -0.241 + 0.19 * u,
      )
    },
  }
}

export function lastChime() {
  const { scene, camera, lens } = stage()
  const randomFloat = random(83)
  const parts = []
  const pattern = chimePattern(),
    bell = chimeCup()
  const mat = new T.MeshPhongMaterial({
    map: pattern,
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 73,
    specular: 0xa4b2c5,
  })
  // Reuse the exact victory chime, fracture it along meridians through
  // the rim, then settle each independent shard against the paving stones.
  let angle = 0
  for (const width of [21, 13, 38, 12, 24, 20]) {
    const geo = bell.clone()
    const step = bell.index.count / 128
    geo.setIndex(
      new T.BufferAttribute(
        bell.index.array.slice(angle * step, (angle + width) * step),
        1,
      ),
    )
    const midpoint = ((angle + width / 2) * PI) / 64
    geo.rotateY(-midpoint)
    geo.rotateX(PI * 0.5)
    geo.translate(0, 5.71, -3.5)
    const piece = new T.Mesh(geo, mat)
    piece.castShadow = true
    scene.add(piece)
    const x = sin(midpoint) * (5 + randomFloat() * 9)
    const z = cos(midpoint) * (5 + randomFloat() * 8.3)
    parts.push({ piece, x, z, midpoint })
    angle += width
  }
  bell.dispose()
  const { root, box, cylinder, done } = rig(null, '風鈴の鳴らない夏')
  scene.add(root)
  for (let i = -7; i <= 7; i++)
    for (let j = -6; j <= 6; j++) {
      const mixed = new T.Color(0x504c4c).multiplyScalar(
        0.72 + 0.41 * randomFloat(),
      )
      box(
        root,
        mixed.getHex(),
        i * 19 + (j % 2) * 7,
        -1.225,
        -j * 11,
        18.72,
        2.41,
        10.78,
      )
    }
  for (let i = 0; i < 246; i++) {
    const x = 110 * randomFloat() - 55,
      z = 74 * randomFloat() - 42
    box(
      root,
      i % 2 ? 0x7b726b : 0x302c31,
      x,
      0.02,
      z,
      0.16 + randomFloat() * 0.49,
      0.089,
      randomFloat() * 0.64,
      [0, i, 0],
    )
  }
  cylinder(root, 0x805547, 0, 0.75, 0, 0.64, 4, 0.7, [0, 0, PI / 2])
  box(root, 0xefe5d8, 3, 0.067, 8, 4.56, 0.11, 16, [0, 0.36, 0])
  for (let i = 0; i < 4; i++)
    box(
      root,
      0x213c73,
      2.75 - i * 1.12,
      0.129,
      6.14 - i * 2.54,
      1.16,
      0.012,
      1.6,
      [0, 0.36, 0],
    )
  done()
  root.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true
  })
  const light = new T.DirectionalLight(0x90b6e9, 2.46)
  light.castShadow = true
  light.position.set(17, 28, 15)
  Object.assign(light.shadow.camera, {
    near: 0.1,
    far: 80,
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
  })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.0005
  const ember = new T.PointLight(0xff510c, 470, 48)
  const fill = new T.AmbientLight(0x8798cf, 0.66)
  scene.add(light, ember, fill)
  const glow = lightBloom(scene)
  const sparks = Array.from({ length: 42 }, () =>
    mesh(
      scene,
      new T.OctahedronGeometry(0.08 + randomFloat() * 0.151),
      0xff8b3a,
    ),
  )
  return {
    scene,
    camera,
    frame(n, t, d) {
      const dim = 1 - smoothstep(t, 1.51, d)
      parts.forEach(({ piece, x, z, midpoint }, j) => {
        const dt = t - (0.59 + 0.042 * j)
        const bounce = dt < 0 ? 1 : exp(-dt * 6.39) * Math.abs(cos(dt * 17))
        piece.position.set(x, 0.052 + 3.12 * bounce, z + 2.44 * bounce)
        piece.rotation.y = -midpoint + 0.29 * bounce
      })
      sparks.forEach((q, i) => {
        const f = (i * 0.441 + t * 0.6) % 1
        q.position.set(
          -6 + 2 * sin(i * 1.6) + f * 8,
          1 + f * 16,
          -5 + 2 * cos(i),
        )
        q.scale.setScalar((1 - f) * dim)
      })
      const fire = (1 - smoothstep(t, 0.71, 1.63)) * (1 + 0.19 * sin(t * 29))
      ember.position.set(-6.4, 4, -6)
      ember.intensity = 524 * fire
      glow(ember.position, 24 * fire, 0xff873d)
      light.intensity = 2.46 * dim
      fill.intensity = 0.66 * dim
      lens(42, [19 - 7 * t, 23 - 6 * t, 34 - 6 * t], [0, 1.53, 1.1])
    },
  }
}
