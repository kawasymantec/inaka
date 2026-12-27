// A summer morning on the veranda. The camera, lens and chime here are
// independent of the playable world. Coordinates are in centimetres.
import * as T from 'three'
import { peak } from '../engine.js'
import {
  sheet,
  random,
  grain,
  oval,
  path,
  line,
  linear,
  halo,
  tau,
} from '../fair/bellsInk.js'

const { sin, cos, exp, PI, min, max } = Math
const { smoothstep } = T.MathUtils

function canvasMap(c) {
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function chimePattern() {
  // Three panels of small bellflowers in underglaze blue. The angular
  // seam in the lathe passes through a gap between the climbing branches.
  const c = sheet(1080, 360),
    rand = random(317)
  const cobalt = '#153879',
    indigo = '#123368'
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    360,
    [0, '#cfdee3'],
    [0.18, '#f9faf6'],
    [0.64, '#f4f7f7'],
    [0.94, '#e5f0f2'],
    [1, '#cadde3'],
  )
  c.fillRect(0, 0, 1080, 360)
  function stamp(x, y, r, k, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(r)
    c.scale(k, k)
    draw()
    c.restore()
  }
  function leaf() {
    const wash = linear(
      c,
      -14,
      -8,
      13,
      -58,
      [0, '#153669'],
      [0.42, '#315e98'],
      [1, '#8da9c7'],
    )
    path(
      c,
      'M0 0 Q-21-21 -11-39 Q-3-55 0-62 C6-44 20-37 12-19 Q9-8 0 0Z',
      wash,
      indigo,
      1.28,
    )
    line(
      c,
      'M0 0 Q-4-29 0-55 M-1-17 L-11-29 M-1-9 Q8-18 12-29 M-1-26 L8-39 M-2-33 L-8-42',
      '#e8f1f3',
      1.54,
    )
    line(c, 'M2-1 Q18-24 8-39', cobalt, 1.15)
  }
  function bloom() {
    for (let i = 0; i < 5; i++)
      stamp(
        0,
        0,
        (tau * i) / 5 + 0.036 * rand(),
        0.923 + 0.129 * rand(),
        () => {
          const fill = linear(
            c,
            0,
            0,
            3,
            -43,
            [0, '#edf2f5'],
            [0.25, '#92bad9'],
            [0.7, '#466eaa'],
            [1, '#133771'],
          )
          path(
            c,
            'M0-4 C-11-9 -29-23 -14-35 Q-6-42 0-36 Q5-43 14-36 C28-25 9-10 0-4Z',
            fill,
            indigo,
            1.61,
          )
          line(
            c,
            'M-13-32 Q-19-21 -4-12 M0-12 L0-27 M4-17 L9-27 M-4-16 L-8-23',
            '#d6e2ed',
            1.2,
          )
          for (let j = 0; j < 36; j++)
            oval(
              c,
              (rand() - 0.5) * 18,
              -16 - rand() * 19,
              0.19 + rand() * 0.77,
              0.67,
              '#123e7347',
            )
        },
      )
    oval(c, 0, 0, 7.6, 7.6, '#f6f8f6')
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11
      line(c, 'M0 0 L' + sin(a) * 12 + ' ' + cos(a) * 12, indigo, 0.94)
      oval(c, sin(a) * 12, cos(a) * 12, 1.8, 1.8, cobalt)
    }
    oval(c, 0, 0, 4.5, 4.3, cobalt)
    oval(c, 1, -1, 1.84, 1.3, '#e9f2f7')
  }
  // Haru signed just one panel. Keep the brushwork in the same
  // cobalt as the stems, arranged in two vertical columns, right to left.
  function signature() {
    function brush(d, w = 2.06) {
      line(c, d, indigo, w)
    }
    // 丙
    stamp(0, 0, -0.044, 1, () => {
      brush(
        'M.8 2 Q9 2.3 22 .9 M2 7 Q2.7 14 2 21 M2 7 Q12 6 20 6 Q20.8 12.5 20 21 L16.4 19.7',
      )
      brush('M11.3 2 C11 7 11.6 12 5.5 16.9', 2.15)
      brush('M11 10.2 Q15 13 16.7 16.7', 1.85)
    })
    // 午
    stamp(0.36, 25.1, 0.03, 0.989, () => {
      brush(
        'M6.3 0 Q5.7 3.2 1.9 7.6 M5.7 3.7 Q12 3.8 18.7 3 M.4 11.4 Q11 10.7 22.3 10.6',
      )
      brush('M11.6 4.1 Q11.1 13.8 11.7 21.6', 2.31)
    })
    // ハ
    stamp(-27.4, 4.1, 0.016, 0.956, () => {
      brush('M7 4.4 Q6.6 10 1.4 16.6 M14 3.3 Q19.8 8 21.4 16.4', 2.42)
      brush('M14.3 3.6 Q19 9.7 21 16.4', 1.09)
    })
    // ル
    stamp(-27.2, 27.3, -0.024, 0.95, () => {
      brush(
        'M6.7 3.6 Q7.2 14 .6 18.3 M12.3 1.1 Q11.6 11.5 11.8 18.2 Q16.3 16.1 21.3 10.9',
        2.35,
      )
    })
  }
  for (let i = 0; i < 3; i++)
    stamp(i * 360 + 180, 168, 0, 1, () => {
      path(
        c,
        'M-151 135 Q-76 115 -21 60 Q10 25 59-32 Q23 16 -17 64 Q-94 139 -151 135Z',
        indigo,
      )
      line(
        c,
        'M-80 104 Q-134 21 -49-32 M-29 73 Q40 90 103 41 Q142 11 135-39 M-120 128 Q-83 134 -41 140 M-74 42 Q-72-15 -96-47 M12 25 Q-5-21 -45-29 M1 75 Q47 42 92 66',
        cobalt,
        2.5,
      )
      for (const [x, y, a, k] of [
        [-94, 67, -1.02, 0.91],
        [-91, 49, -0.64, 0.8],
        [-55, 89, 0.19, 0.74],
        [-68, 3, -0.48, 0.93],
        [-92, 1, -1.32, 0.73],
        [-37, 71, 1.23, 0.86],
        [6, 76, 1.97, i === 0 ? 0.39 : 0.7],
        [24, 10, -0.1, 0.89],
        [82, 57, 1.78, 1.23],
        [111, 35, -0.19, 0.68],
        [132, 9, 0.7, 0.81],
        [74, 61, i === 0 ? 2.5 : 2.87, 0.87],
        [-85, 132, 1.47, 0.91],
        [-80, 131, 1.94, 0.57],
      ])
        stamp(x, y, a, k, leaf)
      for (const [x, y, a, k] of [
        [55, -25, 0.13, 1.06],
        [-34, 9, -0.29, 1.26],
        [71, 36, 0.54, 0.728],
        [-113, -22, -0.54, 0.63],
      ])
        stamp(x, y, a + 0.09 * rand(), k, bloom)
      for (const [x, y, a] of [
        [134, -42, 0.12],
        [-89, -48, -0.7],
        [-38, 138, 1.86],
      ]) {
        stamp(x, y, a, 0.72, () => {
          path(c, 'M0 5 C-22-13 -8-34 0-22 Q18-25 0 5Z', '#6d91bb', cobalt, 1.7)
          line(c, 'M0 3 L-7-7 M0 3 L6-7 M0 4 L-2-16', indigo, 2.43)
        })
      }
    })
  stamp(231, 256, -0.018, 1.134, signature)
  for (const [y, w, ink] of [
    [52, 1.7, cobalt],
    [58, 4.8, indigo],
    [65, 1.3, cobalt],
    [317, 1.7, cobalt],
    [324, 4.7, indigo],
    [333, 1.9, cobalt],
    [345, 8, indigo],
  ]) {
    c.lineWidth = w
    c.strokeStyle = ink
    c.beginPath()
    for (let x = 0; x <= 1080; x += 3)
      c.lineTo(x, y + 0.53 * sin((x * PI) / 180) + 0.269 * rand())
    c.stroke()
  }
  grain(c, 11)
  const map = canvasMap(c)
  map.wrapS = T.RepeatWrapping
  return map
}

function washi() {
  const c = sheet(176, 606, 1),
    rand = random(186)
  c.fillStyle = linear(
    c,
    0,
    0,
    0,
    606,
    [0, '#dce4da'],
    [0.16, '#fffdf1'],
    [0.63, '#f9faf3'],
    [0.97, '#cddeea'],
    [1, '#acc7dd'],
  )
  c.fillRect(0, 0, 176, 606)
  for (let i = 0; i < 9400; i++) {
    const x = rand() * 176,
      y = rand() * 606
    c.lineWidth = 0.4 + 0.81 * rand()
    c.strokeStyle = rand() < 0.51 ? '#fffef6c1' : '#7d6b421e'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (rand() - 0.5) * 9, y + (rand() - 0.5) * 14)
    c.stroke()
  }
  grain(c, 24)
  c.globalCompositeOperation = 'destination-out'
  oval(c, 88, 35, 9.4, 9.4, '#fff')
  return canvasMap(c)
}

// A shallow depth of field is confined to the distant landscape and
// details by the window. The glazed ceramic and the fine cords stay sharp.
function eaves(aspect) {
  const c = sheet(1280, 768, 1),
    rand = random(71)
  c.fillStyle = '#35251c'
  c.fillRect(0, 0, 1280, 63)
  c.fillStyle = '#56402c'
  c.fillRect(0, 59, 1280, 16)
  c.save()
  c.rotate(-0.062)
  for (let i = 0; i < 57; i++) {
    const y = 41 + i * 12
    c.fillStyle = linear(
      c,
      0,
      y,
      0,
      y + 9,
      [0, '#6e492e'],
      [0.32, rand() < 0.5 ? '#d9a870' : '#bb925d'],
      [0.72, '#b88651'],
      [1, '#57371e'],
    )
    c.fillRect(-64, y, 341 + rand() * 9, 8 + rand() * 2.1)
    c.fillStyle = '#291f17'
    for (const x of [64, 175, 246]) {
      c.fillRect(x, y, 4, 13)
      c.fillRect(x + 9, y, 2, 13)
    }
  }
  c.fillStyle = '#71492b'
  c.fillRect(-54, 720, 337, 17)
  c.restore()
  // Sunlit maple twigs just beyond the focus plane.
  const leaves = [
    '#142917',
    '#294421',
    '#355b29',
    '#627828',
    '#92a040',
    '#b5bd54',
  ]
  function branch(x, y, a, r, n) {
    const X = x + cos(a) * r,
      Y = y + sin(a) * r
    c.strokeStyle = n > 1 ? '#251f19' : '#736637'
    c.lineWidth = 1.72 * n * n
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo((x + X) / 2, (y + Y) / 2 + 9, X, Y)
    c.stroke()
    if (n > 1) {
      for (const k of [-1, 0, 1])
        branch(
          X,
          Y,
          a + (rand() - 0.5) * 0.69 + k * 0.64,
          r * (0.49 + 0.21 * rand()),
          n - 1,
        )
    } else {
      for (let j = 0; j < 19; j++) {
        const u = X + (rand() - 0.5) * 187,
          v = Y + (rand() - 0.5) * 128
        const b = rand() * tau
        const hue = leaves[Math.floor(rand() * leaves.length)]
        c.save()
        c.translate(u, v)
        c.rotate(b)
        const k = 0.48 + rand() * 0.81
        c.scale(k, k)
        path(
          c,
          'M0 0 L-27-3 L-9-8 L-22-26 L-5-16 L0-39 L6-17 L22-27 L10-8 L29-1 L6 2 L14 13 L0 3 L-13 14 L-8 1Z',
          hue,
        )
        c.restore()
      }
    }
  }
  // Maintain each cluster's aspect on tall phones. Foreshortening the
  // entire foreground to the screen width makes edge foliage look spindly.
  const spread = max(1, 1.667 / aspect)
  function cluster(x, y, a, r, n, center) {
    c.save()
    c.translate(center, 0)
    c.scale(spread, 1)
    c.translate(-center, 0)
    branch(x, y, a, r / spread ** 0.14, n)
    c.restore()
  }
  cluster(1348, 15, 2.18, 173, 4, 1074)
  cluster(1350, 581, 3.71, 167, 4, 1066)
  cluster(23, 792, -0.73, 126, 3, 106)
  for (let i = 0; i < 94; i++) {
    const x = rand() ** 2 * 430,
      y = rand() * 767,
      r = rand() * 11 + 3
    const u = rand() < 0.19 ? x : 1280 - x
    const hue = rand() < 0.57 ? '#ffffde6a' : '#f8f7b23e'
    c.save()
    c.translate(u, y)
    c.scale(spread, 1)
    oval(c, 0, 0, r, r, hue)
    if (rand() > 0.64) halo(c, 0, 0, 2.1 * r, hue)
    c.restore()
  }
  return canvasMap(c)
}

function vista(scene, peak) {
  let foreground,
    canvasAspect = 0
  const uniforms = {
    crest: { value: peak },
    garden: { value: null },
    aspect: { value: 1 },
    at: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,.998,1.);}
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D crest,garden;
      uniform float aspect,at;
      vec4 lens(sampler2D tex,vec2 p,vec2 radius){
        vec4 light=vec4(0.);
        vec2 d=vec2(1.,0.);
        for(int i=0;i<9;i++){
          d=mat2(-.737369,.67549,-.67549,-.737369)*d;
          light+=texture2D(tex,p+d*radius*sqrt((float(i)+.5)/9.),1.91);
        }
        return light/9.;
      }
      void main(){
        vec2 uv=vUv-.5;
        float drift=sin(.463*at-.96);
        vec2 field=uv*vec2(min(2.94,aspect)/3.,1.)*.874;
        float shift=min(.053*aspect,.483-.437*min(2.94,aspect)/3.);
        vec2 focus=field+vec2(.5+shift+.009*drift,.542-.01*drift);
        vec3 far=lens(crest,focus,vec2(.00491,.01473)).rgb;
        far=mix(far*vec3(1.11,1.171,.986),vec3(.815,.902,.941),.082);
        vec2 edge=uv*vec2(.967,.99)+.5+vec2(.018,.012)*drift;
        edge.y+=.038*uv.x+.013;
        float leaves=smoothstep(.56,.79,edge.x);
        edge.x+=.009*leaves*sin(2.1*at+7.6*edge.y);
        edge.y+=.006*leaves*cos(2.7*at+5.1*edge.x);
        vec4 near=lens(garden,edge,vec2(.0059*max(1.,1.4/aspect),.00984));
        vec3 color=mix(far,near.rgb,near.a);
        vec2 flare=(uv-vec2(.291,.291))*vec2(aspect,1.);
        color+=vec3(1.,.838,.486)*.216*exp(-6.5*dot(flare,flare));
        color*=1.-.29*dot(uv,uv)-.54*smoothstep(.19,.53,-uv.y);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  plane.frustumCulled = false
  plane.renderOrder = -100
  scene.add(plane)
  function update(t, aspect) {
    const next = aspect < 0.88 ? 0.52 : aspect < 1.32 ? 1.14 : 1.78
    if (canvasAspect !== next) {
      foreground?.dispose()
      foreground = eaves(next)
      uniforms.garden.value = foreground
      canvasAspect = next
    }
    uniforms.at.value = t
    uniforms.aspect.value = aspect
  }
  return {
    plane,
    update,
    dispose() {
      foreground?.dispose()
    },
  }
}

// The interior and lip are part of the same throw. The short foot around
// the cord hole catches the last white highlight across the shoulder.
export function chimeCup() {
  const profile = [
    [0.144, 8.84],
    [0.697, 8.63],
    [1.59, 8.414],
    [2.47, 7.993],
    [3.58, 7.361],
    [4.34, 6.462],
    [4.866, 5.305],
    [5.013, 4.47],
    [5.071, 3.654],
    [5.149, 1.119],
    [5.274, 0.449],
    [5.322, 0.138],
    [5.406, 0.024],
    [5.57, 0.007],
    [5.675, 0.112],
    [5.712, 0.286],
    [5.638, 0.683],
    [5.561, 1.088],
    [5.459, 2.73],
    [5.419, 3.899],
    [5.35, 4.682],
    [5.166, 5.592],
    [4.83, 6.409],
    [4.376, 7.129],
    [3.747, 7.786],
    [3.02, 8.275],
    [2.321, 8.604],
    [1.306, 8.964],
    [0.939, 9.042],
    [0.822, 9.114],
    [0.795, 9.29],
    [0.714, 9.37],
    [0.33, 9.37],
    [0.188, 9.26],
    [0.144, 8.84],
  ]
  const geo = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    128,
  )
  const { position, uv } = geo.attributes
  const light = []
  for (let i = 0; i < position.count; i++) {
    const j = i % profile.length
    const interior = j < 12
    uv.setY(i, interior ? 0.976 : (position.getY(i) + 0.096) / 9.49)
    const b = interior ? 0.288 + 0.461 * smoothstep(j, 4, 12) : 1
    light.push(0.96 * b, 0.986 * b, b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(light, 3))
  return geo
}

function glaze(map, crest) {
  const mat = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    shininess: 152,
    specular: 0x7c8081,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mountain = { value: crest }
    shader.vertexShader =
      'varying vec3 shellPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      shellPoint=(modelMatrix*vec4(position,1.)).xyz;
      `,
      )
    shader.fragmentShader =
      'varying vec3 shellPoint; uniform sampler2D mountain;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 V=normalize(vViewPosition);
      vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float fresnel=pow(1.-max(0.,dot(V,normal)),3.);
      float slash=dot(shellPoint,vec3(.326,.731,.185));
      float blinds=smoothstep(-.13,.675,sin(5.83*slash));
      float stripe=smoothstep(-.38,4.15,shellPoint.y-1.17*shellPoint.x);
      outgoingLight*=mix(vec3(1.),vec3(.68,.745,.805),stripe*blinds);
      // A band of cool reflected hillside through the open veranda,
      // including the bright transom and the dark wooden mullions.
      float edge=1.-smoothstep(.46,.514,abs(R.y-.048));
      float posts=smoothstep(.005,.034,abs(sin(R.x*9.2+.21)));
      vec2 ridgeUv=vec2(.5+.357*R.x,.52+.53*R.y);
      vec3 ridge=texture2D(mountain,clamp(ridgeUv,.001,.999),3.2).rgb;
      float porch=edge*mix(.29,1.,posts)*smoothstep(-.32,.09,R.z);
      float sheen=.039+.28*fresnel;
      outgoingLight+=mix(vec3(.035,.049,.06),ridge*1.8+.146,porch)*sheen;
      outgoingLight+=diffuseColor.rgb*vec3(.052,.076,.081);
      float panes=1.-smoothstep(.323,.352,abs(R.y-.11));
      float glint=1.-smoothstep(.006,.037,abs(R.x-.497));
      float flare=1.-smoothstep(.024,.069,abs(R.x+.812));
      outgoingLight+=panes*vec3(.95,.986,1.)*(.25*glint+.161*flare)*smoothstep(.032,.404,R.z);
      outgoingLight+=vec3(.713,.844,.956)*.174*fresnel;
      #include <opaque_fragment>
      `,
      )
  }
  return mat
}

function slip(pivot) {
  const w = 3.057,
    h = 11.68,
    rows = 34,
    cols = 8
  const geo = new T.PlaneGeometry(w, h, cols, rows)
  const mat = new T.MeshLambertMaterial({
    map: washi(),
    color: 0xf1f6fa,
    side: T.DoubleSide,
    alphaTest: 0.48,
    emissive: 0x706c5f,
  })
  const paper = new T.Mesh(geo, mat)
  pivot.add(paper)
  const p = geo.attributes.position
  p.setUsage(T.DynamicDrawUsage)
  function wave(t, winds) {
    // Feed the disturbance down the strip. Integrate the tangent so the
    // paper flutters with a delay, keeping its length and top hole fixed.
    let x = 0,
      y = 0.677,
      z = 0.018
    for (let j = 0; j <= rows; j++) {
      const f = j / rows
      const bend = 0.048 + 0.167 * sin(4.71 * t - 3.91 * f) + 0.243 * winds * f
      const tilt = 0.113 * sin(5.06 * t - 6.72 * f + 0.7) + 0.14 * winds
      const twist =
        0.272 + 0.372 * sin(3.917 * t - f * 3.113) + 0.517 * winds * f
      for (let k = 0; k <= cols; k++) {
        const i = (cols + 1) * j + k
        const u = (k / cols - 0.5) * w
        const edge = 0.048 * u * u + 0.017 * sin(4.837 * u + 21 * f)
        p.setXYZ(
          i,
          x + u * cos(twist) * cos(bend),
          y + u * sin(bend) + 0.006 * sin(f * 28 + k),
          z + u * sin(twist) + edge,
        )
      }
      x += (sin(bend) * h) / rows
      z += (sin(tilt) * h) / rows
      y -= (cos(bend) * cos(tilt) * h) / rows
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  }
  return wave
}

export function chimeShot({ scene, camera }) {
  const background = vista(scene, peak)
  const { plane } = background
  const root = new T.Group()
  scene.add(root)
  const hemi = new T.HemisphereLight(0xd9ecff, 0xffe1bd, 1.61)
  const sun = new T.DirectionalLight(0xfff2cf, 3.23)
  const bounce = new T.DirectionalLight(0xd7eeff, 0.758)
  sun.position.set(7.35, 5.41, 0.926)
  bounce.position.set(-4, 2.41, 1.01)
  root.add(hemi, sun, bounce)
  const cord = new T.MeshLambertMaterial({ color: 0x884b39 })
  const loop = new T.MeshPhongMaterial({ color: 0x566a72, shininess: 46 })
  const wood = new T.MeshPhongMaterial({ color: 0x9f642e, shininess: 19 })
  const knot = new T.MeshLambertMaterial({ color: 0x653321 })
  function add(parent, geo, mat, y) {
    const obj = new T.Mesh(geo, mat)
    parent.add(obj)
    obj.position.y = y
    return obj
  }
  function cylinder(g, mat, a, b, r, rBase = r) {
    return add(
      g,
      new T.CylinderGeometry(r, rBase, a - b, 14),
      mat,
      (a + b) * 0.5,
    )
  }
  const hanger = new T.Group()
  hanger.position.y = 22
  root.add(hanger)
  const body = new T.Group()
  body.position.y = -22
  hanger.add(body)
  const cup = add(body, chimeCup(), glaze(chimePattern(), peak), 0)
  cup.rotation.y = -PI / 3
  cup.scale.set(1.022, 1, 1.022)
  cylinder(body, cord, 58, 9, 0.059)
  for (let i = 0; i < 6; i++)
    cylinder(
      body,
      i % 2 ? cord : knot,
      9.53 + i * 0.109,
      9.389 + i * 0.109,
      0.169 + i * 0.006,
      0.187,
    )
  const clapper = new T.Group()
  clapper.position.y = 8.619
  body.add(clapper)
  cylinder(clapper, cord, 0.38, -12.93, 0.052)
  cylinder(clapper, wood, -7.94, -8.746, 0.418, 0.653)
  cylinder(clapper, wood, -8.681, -9.296, 0.713, 1.114)
  cylinder(clapper, knot, -9.267, -9.37, 1.103, 1.086)
  cylinder(clapper, wood, -9.37, -9.619, 1.089, 0.91)
  cylinder(clapper, knot, -9.62, -9.864, 0.253, 0.131)
  cylinder(clapper, cord, -12.576, -12.911, 0.144)
  add(
    clapper,
    new T.TorusGeometry(0.227, 0.047, 8, 28),
    loop,
    -13.018,
  ).rotation.y = PI * 0.44
  const pivot = new T.Group()
  pivot.position.y = -13.192
  clapper.add(pivot)
  const wave = slip(pivot)
  // Damped torsional swing. The tongue meets alternating sides of the
  // rounded rim at the two sound cues supplied by the story controller.
  function gust(t) {
    return t < 0 ? smoothstep(t, -0.418, 0) : exp(-1.84 * t) * cos(9.73 * t)
  }
  const target = new T.Vector3()
  function frame(seconds, width, height) {
    const t = max(0, seconds)
    const k = smoothstep(t, 0, 5.16)
    const aspect = max(0.18, width / max(1, height))
    const wind = gust(t - 0.9) - 0.967 * gust(t - 3.7)
    const drift = 0.022 * sin(3.66 * t - 0.79) + 0.012 * sin(2.19 * t)
    background.update(t, aspect)
    hanger.rotation.z = drift + 0.012 * wind
    body.rotation.z = -0.59 * drift + 0.026 * sin(t * 4.88)
    body.rotation.y = 0.123 * sin(0.998 * t) + 0.103 * sin(0.746 * t - 0.92)
    clapper.rotation.z =
      0.482 * wind + 0.024 * sin(3.76 * t) * (1 - min(1, Math.abs(wind)))
    clapper.rotation.x = -0.069 * sin(3.57 * t)
    pivot.rotation.z = -0.322 * wind
    wave(t, wind)
    camera.zoom = 1
    camera.aspect = aspect
    camera.fov = 26
    camera.near = 1.4
    camera.far = 364
    const dist = (99.2 - 4.86 * k) * max(1, 0.531 / aspect)
    const offset = 6.2 * (0.5 - k)
    camera.position.set(offset, -7.31 - 1.44 * k, dist)
    target.set(0.94 - 1.9 * k, -5.536 + 0.162 * k, 0)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
  }
  function dispose() {
    background.dispose()
    const resources = new Set([plane.geometry, plane.material])
    root.traverse((o) => {
      if (!o.isMesh) return
      resources.add(o.geometry)
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    })
    for (const resource of resources) resource.dispose()
    root.removeFromParent()
    plane.removeFromParent()
  }
  return { frame, dispose }
}
