import * as T from 'three'
import { combatMotion, bellow } from './combatBeast.js'
import { takedown } from './battleRules.js'
import { group, rig, random, clamp, V, PI, tau } from './modelParts.js'

const night = 0x101424,
  obsidian = 0x232639,
  shale = 0x343542,
  slate = 0x454456
const claw = 0x99877a,
  ivory = 0xd8cec4
const yAxis = new V(0, 1, 0)

// Faceted, asymmetric, double-tapered mineral. Used at different scales as
// overlapping armour, serrations and the larger prismatic dorsal blades.
function shard(ridges, tip, spike) {
  const positions = [],
    ring = spike
      ? [
          [0, 0.61],
          [0.18, 1],
          [0.68, 0.64],
          [0.84, 0.41],
          [1, 0.011],
        ]
      : [
          [0, 0.55],
          [0.18, 0.935],
          [0.42, 1],
          [0.74, 0.71],
          [1, 0.041],
        ]
  for (let i = 0; i < ridges; i++) {
    const point = (slot, j) => {
      const [y, r] = ring[j],
        a = (tau * slot) / ridges
      return [Math.cos(a) * r, y, Math.sin(a) * r + tip * y * y]
    }
    for (let j = 1; j < ring.length; j++) {
      const a = point(i, j - 1),
        b = point(i + 1, j - 1),
        c = point(i, j),
        d = point(i + 1, j)
      positions.push(...a, ...c, ...d, ...a, ...d, ...b)
    }
    positions.push(0, 0, 0, ...point(i, 0), ...point(i + 1, 0))
  }
  const geo = new T.BufferGeometry()
  // Keep a dark root under the overlapping plates.
  const glint = positions
    .filter((_, i) => i % 3 === 1)
    .map((h, j) => {
      const f = Math.floor(j / 3)
      return spike
        ? (0.36 + 0.63 * h) * (0.93 + 0.13 * Math.sin(f * 21.3))
        : (0.6 + 0.29 * h) * (0.95 + 0.1 * Math.sin(f * 1.91))
    })
  geo.setAttribute('glint', new T.Float32BufferAttribute(glint, 1))
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  // Round the ridges under the water film, keeping a trace of each plane.
  // Do not blend normals across the flat underside of each scale.
  const normals = geo.attributes.normal
  const stride = 6 * (ring.length - 1) + 3
  const shared = new Map()
  const normal = new V()
  const corners = []
  for (let i = 0; i < normals.count; i++) {
    if (i % stride >= stride - 3) continue
    const key = positions
      .slice(i * 3, i * 3 + 3)
      .map((v) => Math.round(10000 * v))
      .join()
    if (!shared.has(key)) shared.set(key, new V())
    corners[i] = shared.get(key).add(normal.fromBufferAttribute(normals, i))
  }
  corners.forEach((average, i) => {
    normal
      .fromBufferAttribute(normals, i)
      .lerp(average.normalize(), 0.8)
      .normalize()
    normals.setXYZ(i, normal.x, normal.y, normal.z)
  })
  return geo
}
// Each polished blade has six long optical faces separated by a narrow
// bevel. Adjacent faces share the bevel normals, never a drawn white line.
function createDorsalGlass(rand) {
  const groups = Array.from({ length: 3 }, () => ({
    pos: [],
    normals: [],
    prism: [],
    indices: [],
  }))
  function grow(section, a, b, w, d) {
    const { pos, normals, prism, indices } = groups[section]
    const u = new V(...a),
      v = new V(...b)
    const dir = v.clone().sub(u).normalize()
    const x = new V().crossVectors(dir, yAxis).normalize(),
      y = new V().crossVectors(dir, x).normalize()
    const seed = rand(),
      angle = 0.14 + 0.36 * seed
    // Preserve the rest of the creature's seeded layout. The previous
    // cut drew 24 corner offsets, 48 triangle tints and 24 line choices.
    for (let i = 1; i < 96; i++) rand()
    const corners = Array.from({ length: 6 }, (_, i) => {
      const t = angle + (i * tau) / 6
      return x
        .clone()
        .multiplyScalar(w * Math.cos(t))
        .addScaledVector(y, d * Math.sin(t))
    })
    const rows = [
      [0, 0.47],
      [0.24, 1],
      [0.69, 0.82],
      [0.852, 0.55],
      [1, 0.006],
    ]
    const start = pos.length / 3
    const centres = rows.map(([h]) =>
      u
        .clone()
        .lerp(v, h)
        .addScaledVector(yAxis, 0.206 * Math.sin(PI * h)),
    )
    for (let j = 0; j < rows.length; j++) {
      const [h, r] = rows[j]
      const prev = Math.max(j - 1, 0),
        next = Math.min(j + 1, rows.length - 1)
      const axis = centres[next].clone().sub(centres[prev])
      for (let i = 0; i < 6; i++) {
        const left = corners[i],
          right = corners[(i + 1) % 6]
        const along = axis
          .clone()
          .addScaledVector(
            left.clone().add(right),
            0.5 * (rows[next][1] - rows[prev][1]),
          )
        const normal = right.clone().sub(left).cross(along).normalize()
        // A hint of crown carries a narrow reflection across the face
        // when the viewer moves past it.
        for (const fraction of [0.055, 0.945]) {
          const delta = left.clone().lerp(right, fraction)
          pos.push(...centres[j].clone().addScaledVector(delta, r).toArray())
          normals.push(
            ...normal
              .clone()
              .addScaledVector(delta, 0.18)
              .normalize()
              .toArray(),
          )
          prism.push(h, fraction, seed)
        }
      }
      if (j === 0) continue
      for (let i = 0; i < 12; i++) {
        const row = start + (j - 1) * 12
        const p = row + i,
          q = row + ((i + 1) % 12)
        indices.push(p, q, p + 12, q, q + 12, p + 12)
      }
    }
  }
  function mount(crowns) {
    const glass = new T.MeshPhongMaterial({
      specular: 0xadccef,
      shininess: 121,
    })
    const charge = { value: 0 },
      ash = { value: 0 }
    glass.onBeforeCompile = (shader) => {
      shader.uniforms.yoiCharge = charge
      shader.uniforms.yoiAsh = ash
      shader.vertexShader =
        'attribute vec3 prism; varying vec3 vPrism;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvPrism=prism;',
        )
      // Analytic reflection of the cloud cover, horizon and sun. Resolve
      // the far wall through blue absorption instead of sampling the screen.
      // Opaque depth keeps overlapping blades stable and accepts fracture().
      shader.fragmentShader =
        'uniform float yoiCharge,yoiAsh; varying vec3 vPrism;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float facing=clamp(dot(normal,eye),0.,1.);
          float fresnel=.045+.89*pow(1.-facing,4.);
          float h=vPrism.x;
          float across=vPrism.y;
          float path=(1.-h*.84)*(.4+2.45*across*(1.-across))/(.68+.32*facing);
          vec3 absorb=exp(-vec3(6.8,3.72,1.58)*path);
          float back=abs(across-.5+.18*ray.x-.13*ray.z);
          float rim=smoothstep(.26,.56,back);
          float inside=.26+.54*rim+.21*vPrism.z+.09*ray.y;
          vec3 body=absorb*vec3(.49,.84,1.24)*inside;
          vec3 sky=mix(vec3(.009,.014,.044),vec3(.43,.64,.93),smoothstep(-.09,.07,ray.y));
          sky+=vec3(.37,.46,.53)*exp(-abs(ray.y-.08-ray.z*.09)*19.);
          float sun=pow(max(0.,dot(ray,normalize(vec3(-.207,.214,-.97)))),105.);
          float strip=exp(-abs(ray.y+.29*ray.x-.48)*56.);
          vec3 shine=sky*fresnel+vec3(.76,.96,1.)*strip*.69+vec3(1.,.85,.62)*sun*1.7;
          vec3 ice=body+shine+outgoingLight*.069;
          ice+=vec3(.084,.56,1.)*yoiCharge*(.25+h*.34+.58*rim);
          outgoingLight=mix(ice,ice*vec3(.28,.27,.42),yoiAsh);
          #include <opaque_fragment>`,
        )
    }
    for (let j = 0; j < 3; j++) {
      const g = new T.BufferGeometry()
      const { pos, normals, prism, indices } = groups[j]
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      g.setAttribute('prism', new T.Float32BufferAttribute(prism, 3))
      g.setIndex(indices)
      const mesh = new T.Mesh(g, glass)
      mesh.castShadow = true
      crowns[j].add(mesh)
    }
    return function update(phase, count, blast, thrown) {
      const open =
        thrown === undefined
          ? 1
          : T.MathUtils.smoothstep(thrown, takedown.impact, takedown.brace)
      charge.value = phase === 2 ? 0.412 * open + 0.562 * blast : blast * 0.243
      ash.value = phase > 2 ? 0.62 : 0
      for (let j = 0; j < crowns.length; j++) {
        const scale =
          phase === 1
            ? 0.914
            : phase === 2 && j < count
              ? 0.914 + 0.224 * open
              : 0.61
        // Recede about each cluster's socket, keeping the broken base visible.
        const originY = 4 - j * 1.28,
          originZ = 2.62 - j * 1.74
        crowns[j].scale.set(1, scale, scale)
        crowns[j].position.set(0, originY * (1 - scale), originZ * (1 - scale))
      }
    }
  }
  return { grow, mount }
}
// Rough streaks and chips move in the local frame of each limb. One tile
// shared by all the stone batches, mipmapped for small silhouettes on phones.
function finishRock(mat) {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    randomSample = random(199)
  const noise = (k) => Float32Array.from({ length: k * k }, randomSample)
  const fields = [noise(8), noise(32), noise(64)]
  function sample(f, x, y) {
    const k = Math.sqrt(f.length),
      i = (x * k) / n,
      j = (y * k) / n,
      s = Math.floor(i),
      t = Math.floor(j)
    const mix = (u) =>
      f[s + u * k] * (1 + s - i) + f[((s + 1) % k) + u * k] * (i - s)
    return mix(t) * (1 + t - j) + mix((t + 1) % k) * (j - t)
  }
  // Store slopes, mineral grain and beads in one mipmapped tile. Everything
  // is fixed to the limb, including the small runnels below larger droplets.
  const heights = new Float32Array(n * n)
  const wrap = (x, y) => ((y + n) % n) * n + ((x + n) % n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const p = j * n + i
      const cloud =
        sample(fields[0], i, j) * 0.41 +
        sample(fields[1], i, j) * 0.36 +
        sample(fields[2], i, j) * 0.23
      const groove = Math.max(0, 1 - Math.abs(0.451 - cloud) * 30)
      heights[p] = cloud + randomSample() * 0.027 - groove * 0.074
      data[p * 4 + 2] =
        255 * (0.82 * cloud + 0.18 * randomSample()) * (1 - 0.34 * groove)
    }
  for (let k = 0; k < 204; k++) {
    const x = Math.floor(randomSample() * n),
      y = Math.floor(randomSample() * n)
    const radius = 1.1 + randomSample() ** 3 * 2.1
    const length = radius * (1 + randomSample() ** 4 * 2.3)
    for (let j = -Math.ceil(length); j <= length; j++)
      for (let i = -Math.ceil(radius); i <= radius; i++) {
        const height = Math.sqrt(
          Math.max(0, 1 - (i / radius) ** 2 - (j / length) ** 2),
        )
        const p = wrap(x + i, y + j)
        heights[p] += height * 0.42
        data[p * 4 + 3] = Math.max(data[p * 4 + 3], 255 * height)
      }
  }
  const encode = (delta) => 255 * clamp(0.5 + delta * 1.55)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const p = (j * n + i) * 4
      data[p] = encode(heights[wrap(i - 1, j)] - heights[wrap(i + 1, j)])
      data[p + 1] = encode(heights[wrap(i, j - 1)] - heights[wrap(i, j + 1)])
    }
  const texture = new T.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  mat.map = texture
  mat.specular.setHex(0x52596a)
  mat.shininess = 107
  mat.onBeforeCompile = (shader) => {
    const surface = 'varying vec2 strata; varying vec3 coatU,coatV;\n'
    shader.vertexShader =
      surface +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 u=vec3(.78,0.,1.), v=vec3(-.466,1.,.32);
      strata=vec2(dot(position,u),dot(position,v))*.49;
      coatU=normalize(normalMatrix*u);
      coatV=normalize(normalMatrix*v);`,
      )
    shader.fragmentShader =
      surface +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec4 coat=texture2D(map,strata);
        vec4 grain=texture2D(map,strata*2.71+vec2(.53,.19));
        float gloss=.53+.52*coat.b+.43*coat.a;
        diffuseColor.rgb*=.39+.68*coat.b+.23*grain.b;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec2 slope=(coat.rg-.5)*.50+(grain.rg-.5)*.16;
        vec3 tilt=coatU*slope.x+coatV*slope.y;
        normal=normalize(normal+tilt-normal*dot(tilt,normal));`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        // Reflect a world-aligned storm sky off the thin water film. Direct
        // highlights above already use the scene lights and the perturbed normal.
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float edge=1.-clamp(dot(eye,normal),0.,1.);
        float fresnel=.048+.74*pow(edge,4.);
        float horizon=ray.y-.105+.09*ray.z;
        vec3 sky=mix(vec3(.018,.023,.041),vec3(.29,.41,.61),smoothstep(-.13,.045,horizon));
        sky+=vec3(.58,.72,.92)*exp(-abs(horizon-.06)*21.);
        float band=exp(-abs(ray.y+.29*ray.x-.48)*42.);
        float sun=pow(max(0.,dot(ray,normalize(vec3(-.207,.214,-.97)))),74.);
        vec3 gleam=vec3(1.,.71,.44)*sun*1.57+vec3(.57,.76,1.)*band*.18;
        outgoingLight+=gloss*(sky*fresnel+gleam*(.71+edge+.52*coat.a));
        #include <opaque_fragment>`,
        )
  }
}
function curvedFang(a, b, c, r) {
  const pos = [],
    idx = [],
    glint = [],
    u = new V(...a),
    v = new V(...b),
    w = new V(...c)
  const count = r > 0.17 ? 8 : 4,
    axis = new V().crossVectors(v.clone().sub(u), w.clone().sub(v)).normalize()
  const n = 8
  for (let j = 0; j <= count; j++) {
    const t = j / count,
      first = u.clone().lerp(v, t),
      second = v.clone().lerp(w, t)
    const dir = second.clone().sub(first).normalize()
    const cross = new V().crossVectors(dir, axis).normalize()
    const origin = first.lerp(second, t)
    const radius = r * (1 - 0.31 * t - 0.68 * t * t)
    for (let i = 0; i < n; i++) {
      const p = origin
        .clone()
        .addScaledVector(axis, radius * Math.cos((i * tau) / n))
        .addScaledVector(cross, radius * Math.sin((i * tau) / n))
      pos.push(...p.toArray())
      glint.push(0.26 + 0.78 * t)
      if (!j) continue
      const k = n * j + i,
        q = n * j + ((i + 1) % n)
      idx.push(k - n, q - n, k, k, q - n, q)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('glint', new T.Float32BufferAttribute(glint, 1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
function createCore(root) {
  // A concave luminous throat remains visible through the rows of teeth
  // from the front and both profile angles. Spiralling bands point inwards.
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, charge: { value: 0 } },
    vertexShader:
      'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: [
      'varying vec3 p; uniform float time,charge;',
      'void main(){',
      'float r=length(p.xy);float a=atan(p.y,p.x)+time+2.6*r;',
      'float spiral=pow(.5+.5*sin(13.*a+2.3*sin(a*6.)+r*4.),4.);',
      'float ring=pow(.5+.5*cos(53.*r-time*10.),7.);',
      'vec3 blue=mix(vec3(.003,.051,.55),vec3(.01,.47,1.),1.-r);',
      'vec3 hot=vec3(.76,1.,1.)*pow(max(0.,1.-r),3.)*3.;',
      'vec3 arc=vec3(.04,.47,.96)*(spiral*.57+ring*.57);',
      'gl_FragColor=vec4((hot+arc+blue)*(.65+charge*.65+sin(time*10.)*.11),1.);',
      '#include <colorspace_fragment>',
      '}',
    ].join('\n'),
  })
  const orb = new T.Mesh(new T.SphereGeometry(1, 32, 20), material)
  orb.scale.set(0.695, 0.692, 0.668)
  root.add(orb)
  const sprites = new T.Mesh(
    new T.SphereGeometry(0.985, 32, 16),
    new T.MeshBasicMaterial({
      color: 0x144deb,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.26,
    }),
  )
  root.add(sprites)
  const light = new T.PointLight(0x166dff, 10.6, 4.5)
  light.position.set(0, 0, 0.73)
  root.add(light)
  return (time, blast, roar) => {
    material.uniforms.time.value = time
    material.uniforms.charge.value = blast
    light.intensity = 9 + blast * 17 + roar * 4 + 1.7 * Math.sin(time * 9)
    sprites.material.opacity = 0.208 + 0.081 * Math.sin(time * 7.82)
    root.scale.setScalar(
      0.933 + 0.137 * blast + 0.06 * roar + 0.03 * Math.sin(8.2 * time),
    )
  }
}
// A ruled shell in local Z. A succession of asymmetric sections lets the
// upper and lower beaks bend into the mouth without clipping the teeth.
function beak(sections) {
  const pos = [],
    idx = [],
    glint = []
  const n = 14
  for (let j = 0; j < sections.length; j++) {
    const [z, y, w, h] = sections[j]
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      pos.push(w * Math.cos(a), y + h * Math.sin(a), z)
      glint.push(0.79 + 0.22 * Math.sin(a))
      if (!j) continue
      const p = n * j + i,
        q = n * j + ((i + 1) % n)
      idx.push(p - n, q - n, p, p, q - n, q)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('glint', new T.Float32BufferAttribute(glint, 1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export function createBeast() {
  const { root, ball, rod, emit, bright, done } = rig(null, '彗星獣ヨイバミ')
  const rand = random(202608),
    rock = shard(7, 0.32, false),
    crystal = shard(6, -0.27, true)
  const paint = [
    0x242237, 0x313041, 0x373645, 0x53505d, 0x48495a, 0x323038, 0x2e2d3a,
  ]
  const chip = random(81)
  const tone = () => paint[Math.floor(rand() * paint.length)]
  function plate(g, c, a, b, width, depth = width * 0.53, spike = false) {
    const jitter = () => chip() - 0.5
    const scale = spike ? 0 : Math.min(0.93, width)
    const dir = new V(...b)
      .sub(new V(...a))
      .addScaledVector(new V(jitter(), jitter(), jitter()), scale * 1.12)
    const l = dir.length() * (1 + scale * 0.53 * jitter())
    width *= 1 + scale * 0.55 * jitter()
    depth *= 1 + scale * 0.62 * jitter()
    const q = new T.Quaternion().setFromUnitVectors(yAxis, dir.normalize())
    emit(g, spike ? crystal : rock, c, ...a, width, l, depth, q, 0)
  }
  // A curved talon with a continuous polished cutting edge.
  function talon(g, a, b, c, r) {
    emit(g, curvedFang(a, b, c, r), r > 0.17 ? claw : ivory, 0, 0, 0)
  }
  // Low pelvis, forward-thrown pectoral girdle and a long continuous sweep
  // from the nape to the haunches. +Z is the direction of the charge.
  const body = group(root, 0, 3.89, -3.15),
    torso = group(body)
  const neck = group(torso, 0, 2.88, 2.72)
  const skull = group(neck, 0, -0.04, 1.587),
    jaw = group(skull, 0, -0.36, 0.02)
  const throat = group(skull, 0, -0.33, 0.64)
  const anchors = {
    core: group(torso, 0, 2.3, 3.14),
    weak: group(torso, 0, 4.48, 0.36),
    head: skull,
    jaw: group(skull, 0, -0.31, 1.39),
  }
  anchors.gun = anchors.jaw
  ball(body, night, 0, 0, 0, 1.92, 1.53, 1.72)
  ball(torso, obsidian, 0, 1.46, 1.33, 1.986, 2.995, 1.85, [0.79, 0, 0])
  ball(torso, night, 0, 2.57, 2.23, 2.19, 1.74, 1.75, [0.8, 0, 0])
  ball(neck, obsidian, 0, 0.12, 0.288, 1.39, 1.27, 1.945, [0.12, 0, 0])
  for (let row = 0; row < 7; row++) {
    const u = row / 6,
      y = 0.4 + u * 2.77,
      z = 1.72 + u * 2.28
    plate(
      torso,
      shale,
      [0, y + 0.04, z + 0.18],
      [0, y - 0.65, z - 0.29],
      0.9,
      0.32,
    )
    for (let s of [-1, 1]) {
      plate(
        torso,
        tone(),
        [s * 0.17, y + 0.12, z + 0.174],
        [s * 1.64, y - 0.58, z - 0.91],
        0.41,
        0.346,
      )
      plate(
        torso,
        tone(),
        [s * 0.87, y + 0.4, z - 0.4],
        [s * 1.95, y - 0.25, z - 1.18],
        0.56,
        0.31,
      )
      plate(
        torso,
        tone(),
        [s * 1.58, y + 0.46, z - 1.18],
        [s * 1.71, y - 0.35, z - 2.52],
        0.61,
        0.49,
      )
      plate(
        torso,
        tone(),
        [s * 1.64, y + 0.89, z - 1.43],
        [s * 2.17, y + 0.22, z - 3.1],
        0.53,
        0.56,
      )
      plate(
        torso,
        tone(),
        [s * 1.51, y + 1.19, z - 1.94],
        [s * 2.21, y + 0.77, z - 3.36],
        0.56,
        0.61,
      )
    }
  }
  // Overlapping volcanic plates track the bend of the spine, rather than
  // climbing a vertical stack. The clear blades grow out of these sockets.
  const crowns = [group(torso), group(torso), group(torso)]
  const shards = createDorsalGlass(rand)
  for (let j = 0; j < 9; j++) {
    const u = j / 8,
      z = 3.31 - u * 4.87,
      y = 4.05 - 0.57 * u - 2.19 * u * u
    plate(
      torso,
      shale,
      [0, y - 0.41, z + 0.43],
      [0, y + 0.36, z - 1.79],
      0.68,
      0.51,
    )
    for (const s of [-1, 1]) {
      const x = 1.03 + 0.38 * Math.sin(PI * u)
      plate(
        torso,
        tone(),
        [s * 0.18, y - 0.515, z + 0.75],
        [s * 1.62, y + 0.18, z - 1.41],
        0.689,
        0.54,
      )
      plate(
        torso,
        tone(),
        [s * 0.45, y - 0.523, z + 0.35],
        [s * (x + 0.31), y + 0.14, z - 1.66],
        0.472,
        0.53,
      )
      plate(
        torso,
        tone(),
        [s * x, y - 0.81, z + 0.48],
        [s * 1.98, y - 0.28, z - 1.51],
        0.615,
        0.532,
      )
      plate(
        torso,
        tone(),
        [s * x, y - 1.43, z + 0.38],
        [s * 2.15, y - 0.84, z - 1.45],
        0.53,
        0.481,
      )
    }
    if (j === 8) continue
    const h = [2, 2.64, 2.96, 2.79, 2.46, 2.18, 1.86, 1.39][j]
    const reach = 1.55 + 2.82 * Math.sin(0.213 + u * 2.49)
    const section = Math.floor((j * 3) / 8)
    const rise = h + 0.12 * rand()
    const base = [0, y - 0.14, z + 0.12],
      tip = [0.06 * (rand() - 0.5), y + rise, z - reach]
    shards.grow(section, base, tip, 0.52, 0.581)
    for (const s of [-1, 1]) {
      const x = 0.64 + 0.248 * Math.sin(u * PI)
      shards.grow(
        section,
        [x * s, y - 0.45, z + 0.15],
        [
          s * (1.38 + rand() * 0.85),
          y + rise * (0.902 + 0.071 * Math.sin(j * 4.31)) - 0.18,
          z - reach * 0.887 - 0.29 + 0.37 * Math.cos(j * 1.84),
        ],
        0.42,
        0.513,
      )
      if (j % 2 === 0 || j === 3)
        shards.grow(
          section,
          [s * 1.16, y - 0.97, z + 0.14],
          [s * (2.82 + rand() * 1.1), y + rise * 0.68 - 0.13, z - reach * 0.85],
          0.36,
          0.49,
        )
    }
  }
  const crest = shards.mount(crowns)
  // Deep, forward-open mouth. The sharply curved upper bill projects past
  // the lower jaw; the blue throat sits behind two receding rows of fangs.
  ball(skull, night, 0, -0.033, -0.16, 1.263, 1.253, 1.068)
  emit(
    skull,
    beak([
      [-1.2, 0.51, 0.63, 0.61],
      [-0.35, 0.607, 1.28, 0.71],
      [0.28, 0.744, 1.285, 0.59],
      [1.13, 0.79, 1.09, 0.527],
      [1.79, 0.684, 0.85, 0.446],
      [2.35, 0.497, 0.56, 0.384],
      [2.64, 0.184, 0.28, 0.289],
      [2.83, -0.17, 0.101, 0.138],
      [2.87, -0.397, 0.021, 0.012],
    ]),
    0x3e3b44,
    0,
    0,
    0,
  )
  emit(
    jaw,
    beak([
      [-0.41, -0.12, 0.85, 0.37],
      [0.28, -0.287, 1.09, 0.382],
      [1.01, -0.313, 0.91, 0.253],
      [1.94, -0.232, 0.58, 0.2],
      [2.37, -0.172, 0.04, 0.133],
    ]),
    0x302f3c,
    0,
    0,
    0,
  )
  ball(jaw, 0x10122c, 0, -0.195, 1, 0.91, 0.134, 1.12)
  ball(skull, 0x081036, 0, 0.248, 1.18, 1, 0.145, 1.17)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const u = j / 9,
        x = s * (0.121 + 0.87 * Math.sin(u * 1.42)),
        z = 2.43 - u * u * 1.19 - u * 0.492
      const y = 0.283 - 0.186 * (1 - u) ** 3
      const l = 0.297 + rand() * 0.198 + (j === 2 ? 0.198 : 0)
      talon(
        skull,
        [x, y, z],
        [x * 1.044, y - 0.28, z - 0.038],
        [x * 0.922, y - l, z - 0.216],
        0.072 + rand() * 0.051,
      )
      talon(
        jaw,
        [x * 0.873, -0.183, z * 0.86],
        [x * 0.879, 0.082, z * 0.89],
        [x * 0.76, 0.21 + rand() * 0.16, z * 0.79],
        0.072 + rand() * 0.036,
      )
      if (j % 2 === 0)
        talon(
          skull,
          [x * 0.74, y, z - 0.188],
          [x * 0.78, y - 0.136, z - 0.273],
          [x * 0.67, y - 0.29, z - 0.364],
          0.082,
        )
    }
    for (let j = 0; j < 6; j++) {
      const a = j * 0.354
      plate(
        skull,
        tone(),
        [
          s * (0.25 + 0.38 * Math.min(1, a)),
          0.591 + 0.26 * Math.min(1, a),
          2.27 - a,
        ],
        [s * (0.84 + 0.36 * a), 1.08 + 0.27 * a, 1.17 - 1.55 * a],
        0.467,
        0.264,
      )
      plate(
        skull,
        tone(),
        [s * 0.099, 0.587 + 0.328 * Math.min(1, a), 2.46 - a],
        [s * (0.43 + 0.18 * a), 1.16 + 0.274 * a, 1.29 - a * 1.53],
        0.427,
        0.279,
      )
      plate(
        jaw,
        tone(),
        [s * (0.225 + 0.32 * a), -0.234, 2.152 - a],
        [
          s * (0.859 + 0.24 * a),
          -0.61 + Math.min(0.39, 0.32 * a),
          1.28 - a * 1.05,
        ],
        0.25,
        0.201,
      )
    }
    // Narrow eyes recessed under sharply back-swept eyebrows.
    ball(skull, night, 0.951 * s, 0.628, 1.64, 0.225, 0.181, 0.509, [
      0.153,
      -0.265 * s,
      -0.3 * s,
    ])
    ball(skull, -0xffc061, 1.109 * s, 0.624, 1.64, 0.112, 0.041, 0.24, [
      0.199,
      -0.342 * s,
      0,
    ])
    ball(skull, -0xfff4ad, 1.158 * s, 0.629, 1.74, 0.048, 0.023, 0.098, [
      0.193,
      -0.372 * s,
      0,
    ])
    plate(
      skull,
      shale,
      [s * 0.711, 0.749, 2.286],
      [s * 1.614, 1.146, 0.61],
      0.281,
      0.235,
    )
    plate(
      skull,
      slate,
      [s * 0.56, 0.36, 2.147],
      [s * 1.293, 0.659, 0.92],
      0.147,
      0.119,
    )
    for (let j = 0; j < 5; j++) {
      const y = 0.632 - j * 0.29
      plate(
        skull,
        tone(),
        [s * 0.927, y, 0.79],
        [s * 1.454, y + 0.439 + 0.17 * j, -1.23],
        0.374,
        0.391,
      )
      plate(
        neck,
        tone(),
        [s * 0.91, y + 0.303, 0.772],
        [s * 1.74, y + 1.135, -1.58],
        0.423,
        0.441,
      )
      plate(
        skull,
        tone(),
        [s * 0.939, y, 0.48],
        [s * 1.418, y + 0.081 + 0.153 * j, -1.211],
        0.29,
        0.286,
      )
    }
    plate(
      skull,
      shale,
      [s * 0.497, 0.222, 2.322],
      [s * 1.392, 0.475, 0.44],
      0.201,
      0.149,
    )
    plate(
      skull,
      slate,
      [s * 0.272, 0.42, 2.374],
      [s * 1.008, 0.49, 1.68],
      0.172,
      0.132,
    )
    plate(
      skull,
      slate,
      [s * 0.299, 0.94, 1.36],
      [s * 0.712, 1.894, -1.51],
      0.458,
      0.346,
    )
    plate(
      skull,
      shale,
      [s * 0.673, 0.112, 0.498],
      [s * 1.97, 1.062, -1.91],
      0.286,
      0.381,
    )
    plate(
      jaw,
      slate,
      [s * 0.63, -0.384, 1.746],
      [s * 1.223, -0.386, -0.62],
      0.243,
      0.219,
    )
    for (let j = 0; j < 5; j++) {
      const a = j * 0.349
      const x = 1.086 * Math.cos(a),
        y = 0.88 * Math.sin(a)
      talon(
        skull,
        [s * x, -0.28 + y, 0.86],
        [s * x * 0.88, -0.28 + y * 0.82, 1.233],
        [s * x * 0.69, -0.28 + y * 0.685, 1.09],
        0.1,
      )
      talon(
        skull,
        [s * x, -0.26 - y, 0.86],
        [s * x * 0.88, -0.26 - y * 0.82, 1.233],
        [s * x * 0.69, -0.26 - y * 0.685, 1.09],
        0.087,
      )
    }
  }
  for (let j = 0; j < 5; j++) {
    const z = 1.61 - 0.42 * j
    plate(
      skull,
      slate,
      [0, 0.85 + j * 0.055, z],
      [0, 1.544 + j * 0.147, z - 0.91],
      0.305,
      0.267,
    )
    for (let s of [-1, 1])
      plate(
        skull,
        tone(),
        [s * 0.55, 0.833 + j * 0.09, z],
        [s * 0.9, 1.459 + j * 0.096, z - 0.861],
        0.284,
        0.172,
      )
  }
  plate(skull, shale, [0, 0.58, 2.287], [0, 1.65, -0.869], 0.351, 0.361)
  const core = createCore(throat)
  const limbs = []
  for (let s of [-1, 1]) {
    // Long slung arms carry most of the load. The outside radius of each
    // gauntlet carries overlapping leaves of stone and smaller clear spurs.
    const arm = group(torso, s * 1.781, 2.642, 2.43)
    const fore = group(arm, s * 0.689, -2.351, 0.816)
    const wrist = group(fore, s * 0.261, -2.499, 1.624)
    ball(
      arm,
      obsidian,
      0.071 * s,
      -0.03,
      -0.326,
      1.223,
      1.289,
      1.502,
      [0.26, 0, 0],
    )
    rod(arm, night, [0, 0, 0], [s * 0.689, -2.351, 0.816], 1.051, 0.75)
    ball(arm, obsidian, s * 0.373, -1.05, 0.384, 0.881, 1.441, 0.913, [
      -0.23,
      0,
      s * 0.266,
    ])
    for (let j = 0; j < 6; j++) {
      const y = 0.87 - j * 0.504 + 0.073 * Math.sin(j * 1.63),
        z = -0.31 + j * 0.212 + 0.147 * Math.sin(j * 2.74)
      plate(
        arm,
        tone(),
        [s * 0.72, y + 0.14, z + 0.467],
        [s * (1.49 + 0.05 * j), y - 0.568, z - 1.039],
        0.586,
        0.473,
      )
      plate(
        arm,
        tone(),
        [s * 0.077, y + 0.15, z + 0.94],
        [s * (1.026 + 0.071 * j), y - 0.579, z + 0.047],
        0.569,
        0.573,
      )
      plate(
        arm,
        tone(),
        [s * 0.773, y + 0.41, z - 0.59],
        [s * 1.22, y - 0.218, z - 1.831],
        0.538,
        0.375,
      )
      plate(
        arm,
        tone(),
        [s * 0.551, y + 0.04, z + 0.91],
        [s * (0.792 + 0.075 * j), y - 0.901, z + 0.18],
        0.414,
        0.473,
      )
    }
    plate(
      arm,
      slate,
      [s * 0.23, 0.41, 1.014],
      [s * 1.388, 1.298, -1.221],
      0.713,
      0.323,
    )
    plate(
      arm,
      shale,
      [s * 0.545, 0.078, 1.082],
      [s * 1.316, 0.739, -1.164],
      0.51,
      0.345,
    )
    ball(fore, night, 0, 0, 0, 0.812)
    rod(fore, obsidian, [0, 0, 0], [s * 0.261, -2.499, 1.624], 0.828, 0.574)
    for (let j = 0; j < 6; j++) {
      const y = -0.426 * j + 0.062 * Math.cos(j * 2.37),
        z = 0.295 * j + 0.135 * Math.cos(j * 2.13)
      plate(
        fore,
        tone(),
        [s * 0.37, y + 0.11, z + 0.556],
        [s * 0.867, y - 0.553, z - 1.111],
        0.53,
        0.431,
      )
      plate(
        fore,
        tone(),
        [0, y - 0.135, z + 0.671],
        [s * 0.49, y + 0.899, z - 0.426],
        0.557,
        0.381,
      )
      plate(
        fore,
        tone(),
        [-s * 0.178, y + 0.21, z + 0.549],
        [-s * 0.847, y - 0.321, z - 0.572],
        0.51,
        0.397,
      )
      plate(
        fore,
        tone(),
        [s * 0.169, y + 0.53, z - 0.511],
        [s * 0.493, y - 0.691, z - 0.65],
        0.576,
        0.354,
      )
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (0.21 + j * 0.286)
      plate(
        fore,
        -0x7a89b2,
        [x, -1.26 + j * 0.28, 0.691],
        [x * 1.5, -0.51 + j * 0.49, -0.99],
        0.216,
        0.218,
        true,
      )
      plate(
        fore,
        -0xd4edff,
        [x, -1.26 + j * 0.28, 0.791],
        [x * 1.5, -0.51 + j * 0.49, -0.99],
        0.094,
        0.114,
        true,
      )
    }
    ball(wrist, night, 0, -0.131, 0.219, 0.973, 0.51, 0.745)
    // The palm stays rigid. Each talon folds around its own knuckle so
    // the hand can open, hook over the device and carry it in one grip.
    const digits = []
    for (let j = 0; j < 4; j++) {
      const x = s * (j - 1.5) * 0.485,
        v = 1.22 - Math.abs(j - 1.5) * 0.214
      const knuckle = group(wrist, x * 1.224, -0.26, v)
      digits.push(knuckle)
      rod(
        wrist,
        obsidian,
        [x * 0.668, 0, 0.1],
        knuckle.position.toArray(),
        0.357,
        0.278,
      )
      ball(wrist, shale, ...knuckle.position, 0.316, 0.328, 0.343)
      plate(
        wrist,
        tone(),
        [x * 1.23, -0.25, v + 0.16],
        [x * 0.782, 0.21, 0.034],
        0.271,
        0.212,
      )
      talon(
        knuckle,
        [0, 0, 0],
        [x * 0.56, 0.146, 0.953],
        [x * 0.222, -1.145, 0.856],
        0.286,
      )
    }
    const thumb = group(wrist, -s * 0.748, -0.234, 0.379)
    talon(
      thumb,
      [0, 0, 0],
      [-s * 0.697, -0.162, 0.497],
      [-s * 0.246, -0.909, 0.634],
      0.271,
    )
    anchors[s > 0 ? 'leftHand' : 'rightHand'] = group(wrist, 0, -0.452, 0.76)
    const hip = group(body, s * 1.391, -0.072, -0.167)
    const calf = group(hip, s * 0.235, -1.424, 0.842)
    const ankle = group(calf, 0, -1.63, -0.718)
    anchors[s > 0 ? 'leftFoot' : 'rightFoot'] = ankle
    ball(hip, obsidian, 0, -0.464, 0.302, 1.171, 1.451, 1.199, [
      -0.547,
      0,
      s * 0.149,
    ])
    rod(hip, night, [0, 0, 0], [s * 0.22, -1.45, 0.83], 1.124, 0.733)
    for (let j = 0; j < 5; j++) {
      plate(
        hip,
        tone(),
        [s * 0.65, 0.462 - j * 0.425, 0.526 + j * 0.161],
        [s * 1.24, 0.248 - 0.46 * j, -1.133 + j * 0.227],
        0.51,
        0.508,
      )
      plate(
        hip,
        tone(),
        [s * 0.207, 0.391 - j * 0.41, 1.266 + j * 0.091],
        [s * 0.954, -0.321 - 0.436 * j, 0.438 + j * 0.079],
        0.506,
        0.408,
      )
    }
    ball(calf, obsidian, 0, -0.063, 0, 0.813)
    rod(calf, obsidian, [0, 0, 0], [0, -1.66, -0.718], 0.732, 0.546)
    for (let i = 0; i < 4; i++) {
      const y = -0.436 * i,
        z = -i * 0.178
      plate(
        calf,
        tone(),
        [0, y, z + 0.527],
        [0, y + 0.488, z + 0.783],
        0.574,
        0.343,
      )
      plate(
        calf,
        tone(),
        [s * 0.534, y, z + 0.081],
        [s * 0.783, y - 0.516, z - 1.111],
        0.44,
        0.259,
      )
    }
    ball(ankle, night, 0, -0.287, 0.249, 0.871, 0.472, 1.065)
    for (let j = 0; j < 4; j++) {
      plate(
        ankle,
        tone(),
        [s * 0.66, -0.582 + j * 0.139, 0.693],
        [s * 0.914, -0.473 + j * 0.169, -0.642],
        0.17,
        0.33,
      )
      plate(
        ankle,
        tone(),
        [-s * 0.669, -0.535 + j * 0.127, 0.663],
        [-s * 0.885, -0.491 + j * 0.18, -0.516],
        0.17,
        0.329,
      )
      const x = (j - 1.5) * 0.491
      ball(ankle, shale, x, -0.436, 0.952, 0.311, 0.293, 0.54)
      talon(
        ankle,
        [x, -0.433, 1.259],
        [x * 1.228, -0.341, 1.728],
        [x * 1.273, -0.706, 1.913 - 0.12 * Math.abs(x)],
        0.263,
      )
    }
    limbs.push({ s, arm, fore, wrist, digits, thumb, hip, calf, ankle })
  }
  // A segmented counterweight, with thinner scutes and spurs towards the tip.
  const tail = []
  for (let i = 0; i < 9; i++) {
    const r = 1 - 0.093 * i
    const bone = i
      ? group(tail.at(-1), 0, 0, -0.949)
      : group(body, 0, 0.076, -1.06)
    tail.push(bone)
    rod(bone, obsidian, [0, 0, 0.21], [0, 0, -1.16], r, r * 0.883, 12)
    ball(bone, shale, 0, 0, -0.126, r, r, r * 0.66)
    plate(
      bone,
      tone(),
      [0, 0.67 * r, -0.23],
      [0, 1.68 * r, -1.571],
      r * 0.41,
      r * 0.343,
      true,
    )
    for (const s of [-1, 1]) {
      plate(
        bone,
        tone(),
        [s * 0.427 * r, r * 0.75, -0.18],
        [s * 0.692 * r, r * 0.684, -1.72],
        0.451 * r,
        0.353 * r,
      )
      plate(
        bone,
        tone(),
        [s * 0.774 * r, r * 0.138, -0.11],
        [s * 1.37 * r, r * 0.2, -1.759],
        0.461 * r,
        0.354 * r,
      )
    }
  }
  done()
  const stone = body.children.find((o) => o.isMesh).material
  finishRock(stone)
  let time = 0,
    gait = 0,
    fight
  function update(dt, pose = {}) {
    const {
      action = 'idle',
      progress = 0,
      side = -1,
      phase = 1,
      weak = phase >= 2,
      power = 1,
    } = pose
    const move = clamp(Math.abs(pose.speed || 0))
    time += dt
    const sprint = pose.combat && action === 'rush' && move > 0.7
    gait += dt * (2.824 + move * 2.75 + (sprint ? 5.8 : 0))
    anchors.stride = Math.floor(gait / Math.PI + 0.5)
    const t = clamp(progress),
      hit = Math.sin(t * PI),
      osc = Math.sin(gait) * move
    const value = (name) => (action === name ? hit : 0)
    const slam = value('punch') + value('throw'),
      boot = value('kick'),
      hurt = value('hit')
    const fall = action === 'fall' ? t : 0
    const rage = pose.thrown === undefined ? 0 : bellow(pose.thrown)
    const blast =
      action === 'beam' || action === 'shoot'
        ? 1
        : action === 'charge'
          ? t
          : 0.69 * rage
    const roar = pose.thrown === undefined ? value('roar') : rage,
      stun = action === 'stun' ? 1 : 0
    const sway = Math.sin(time * 2.12)
    core(time, blast, roar)
    bright.color.setScalar(0.625 + 0.33 * power + 0.1 * blast)
    crest(
      phase === 2 && !weak ? 1 : phase,
      pose.crystals ?? 3,
      blast,
      pose.thrown,
    )
    if (pose.combat || pose.thrown !== undefined) {
      fight ??= combatMotion({ body, torso, neck, skull, jaw, tail, limbs })
      fight.frame(pose, time, gait, dt)
      return
    }
    fight?.reset()
    body.position.y =
      3.89 +
      0.031 * sway -
      0.117 * move -
      0.65 * stun -
      1.888 * fall -
      0.339 * fall * fall +
      0.062 * Math.sin(PI * fall * 2)
    torso.rotation.set(
      0.012 * sway +
        0.097 * move +
        0.046 * slam -
        0.35 * hurt -
        0.232 * roar +
        0.141 * stun +
        0.45 * fall,
      0.18 * osc - 0.283 * side * slam,
      0.147 * side * hurt + 0.01 * fall,
    )
    neck.rotation.set(
      -0.121 * move - 0.132 * roar - 0.084 * blast + 0.11 * hurt,
      -0.093 * osc + 0.064 * sway,
      0.101 * stun * Math.sin(time * 6),
    )
    skull.rotation.set(
      0.053 * sway - 0.234 * roar + 0.052 * blast + 0.123 * stun + 0.088 * slam,
      0.08 * Math.sin(time * 1.57) - 0.277 * side * slam,
      0.028 * sway,
    )
    jaw.rotation.x =
      0.492 +
      0.028 * sway +
      0.235 * blast +
      0.232 * roar +
      0.112 * slam -
      0.244 * stun
    for (const { s, arm, fore, wrist, hip, calf, ankle } of limbs) {
      const swat = s === side ? slam : 0,
        kick = s === side ? boot : 0,
        step = Math.max(0, s * Math.cos(gait)) * move
      arm.rotation.set(
        -0.018 -
          0.183 * s * osc -
          1.35 * swat -
          0.461 * roar -
          0.433 * hurt -
          0.236 * stun +
          0.373 * fall,
        s * (0.27 * swat + 0.064),
        s *
          (0.083 +
            0.51 * roar +
            0.127 * hurt +
            0.036 * sway -
            0.08 * swat +
            1.413 * fall +
            0.165 * stun),
      )
      fore.rotation.set(
        -0.044 + 0.029 * sway + 0.723 * swat + 0.18 * move + 0.093 * stun,
        0.055 * s,
        0.029 * s,
      )
      wrist.rotation.set(
        0.008 + 0.101 * swat + 0.076 * sway - 0.129 * stun,
        0,
        s * 0.077,
      )
      hip.rotation.set(
        s * 0.347 * osc -
          0.283 * step -
          1.06 * kick -
          0.315 * stun -
          0.811 * fall,
        s * 0.081,
        s * 0.111,
      )
      calf.rotation.x =
        0.656 * step + 0.756 * stun + 1.973 * fall + 0.087 * kick
      ankle.rotation.set(
        -hip.rotation.x - calf.rotation.x - 0.899 * kick,
        s * 0.15,
        -s * 0.035,
      )
    }
    for (let i = 0; i < tail.length; i++)
      tail[i].rotation.set(
        (i === 0 ? -0.57 : 0.074) +
          0.021 * Math.sin(time * 3.15 - i * 0.41) +
          (i === 0 ? 0.315 * fall : 0),
        0.148 * Math.sin(time * 1.668 - i * 0.43) - 0.05 * osc,
        0,
      )
  }
  update(0)
  return {
    root,
    update,
    anchors,
    rig: { body, torso, neck, skull, jaw, tail, limbs },
  }
}
