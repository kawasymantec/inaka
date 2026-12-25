// A string, porcelain body, clapper and flexible washi strip form a single
// instance. The upper attachment stays still while the paper catches gusts.
import { T, texture, pi } from './engine.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { solar } from './vista.js'

const colors = [
  '#ecdcbf',
  '#e28750',
  '#f0cb76',
  '#6893a9',
  '#b24536',
  '#335880',
]
const glaze = texture(1024, 768, (a, w, h) => {
  a.fillStyle = '#e4dbc9'
  a.fillRect(0, 0, w, h)
  // Cobalt chrysanthemum, iron red petals, blue waves and a fine gold rim.
  for (let i = 0; i < 4; i++) {
    a.save()
    a.translate((i % 2) * 512, Math.floor(i / 2) * 192)
    a.fillStyle = i === 3 ? '#1b4672' : '#f4f3e9'
    a.fillRect(0, 0, 512, 192)
    const ink = ['#174580', '#9f3221', '#1a4875', '#f5ecda'][i]
    a.fillStyle = a.strokeStyle = ink
    a.fillRect(0, 132, 512, 6)
    a.fillRect(0, 141, 512, 2)
    a.fillRect(0, 43, 512, 2)
    if (i === 2) {
      a.lineWidth = 2
      for (let j = 0; j < 3; j++)
        for (let k = -1; k < 9; k++)
          for (let r = 7; r <= 27; r += 5) {
            a.beginPath()
            a.arc(64 * k + (j % 2) * 32, 81 + 24 * j, r, pi, 2 * pi)
            a.stroke()
          }
    } else
      for (let k = 0; k < 6; k++) {
        a.save()
        a.translate(((k + 0.5) * 512) / 6, 91 + 7 * Math.cos(k * pi))
        a.fillStyle = ink
        for (let j = 0; j < 8; j++) {
          a.rotate(pi / 4)
          a.beginPath()
          a.ellipse(0, 16, 5.8, 13, 0, 0, pi * 2)
          a.fill()
        }
        a.fillStyle = '#c69343'
        a.beginPath()
        a.arc(0, 0, 6, 0, pi * 2)
        a.fill()
        a.restore()
      }
    a.fillStyle = '#bc8b44'
    a.fillRect(0, 165, 512, 5)
    a.restore()
  }
  a.textAlign = 'center'
  a.textBaseline = 'middle'
  for (let i = 0; i < 8; i++) {
    a.save()
    a.translate(128 * i, 384)
    a.fillStyle = colors[i % 6]
    a.fillRect(0, 0, 128, 384)
    const ink = i % 6 < 3 ? '#3a3230' : '#f9ebcf'
    a.strokeStyle = ink
    a.lineWidth = 1.3
    a.strokeRect(17, 16, 94, 351)
    a.fillStyle = '#363134'
    a.beginPath()
    a.arc(64, 29, 6, 0, pi * 2)
    a.fill()
    a.font = '51px "Yu Mincho",serif'
    a.fillStyle = ink
    const caption = ['伊万里焼', '風鈴まつり', '大川内山', '涼風'][i % 4]
    for (let n = 0; n < caption.length; n++)
      a.fillText(
        caption[n],
        64,
        183 + 56 * (n - caption.length * 0.5 + 0.5),
        54,
      )
    a.fillStyle = i % 6 < 3 ? '#a6391f' : '#e6b556'
    a.fillRect(52, 322, 24, 24)
    a.fillStyle = ink
    a.font = '17px serif'
    a.fillText('窯', 64, 334)
    for (let j = 0; j < 2870; j++) {
      a.fillStyle = j % 2 ? '#fff3db2d' : '#3822041c'
      a.fillRect(
        (j * 47.732) % 127,
        384 * (0.5 + 0.493 * Math.sin(7.1415 * j)),
        0.74,
        2,
      )
    }
    a.restore()
  }
})
function parts(detail) {
  const pieces = []
  function add(g, kind) {
    const geo = g.index ? g.toNonIndexed() : g
    const count = geo.attributes.position.count
    geo.setAttribute(
      'part',
      new T.Float32BufferAttribute(new Float32Array(count).fill(kind), 1),
    )
    pieces.push(geo)
  }
  const rim = detail
    ? [
        [0, -0.012],
        [0.051, -0.028],
        [0.054, -0.049],
        [0.057, -0.058],
        [0.063, -0.057],
        [0.061, -0.036],
        [0.06, 0.012],
        [0.055, 0.032],
        [0.043, 0.051],
        [0.026, 0.062],
        [0.008, 0.065],
        [0, 0.065],
      ]
    : [
        [0, -0.047],
        [0.061, -0.057],
        [0.059, 0.022],
        [0.041, 0.052],
        [0, 0.066],
      ]
  add(
    new T.LatheGeometry(
      rim.map(([r, y]) => new T.Vector2(r, y)),
      detail ? 14 : 8,
    ),
    0,
  )
  add(
    new T.CylinderGeometry(0.00285, 0.00285, 0.247, 5, 1, true).translate(
      0,
      0.1875,
      0,
    ),
    1,
  )
  add(
    new T.CylinderGeometry(0.0027, 0.0027, 0.286, 5, 1, true).translate(
      0,
      -0.14,
      0,
    ),
    2,
  )
  add(
    new T.DodecahedronGeometry(0.013, 0)
      .scale(0.93, 1.75, 0.93)
      .translate(0, -0.072, 0),
    3,
  )
  add(
    new T.PlaneGeometry(0.059, 0.215, 1, detail ? 7 : 3).translate(
      0,
      -0.383,
      0,
    ),
    4,
  )
  return mergeGeometries(pieces)
}
const near = parts(true),
  far = parts(false)
const porcelain = new T.MeshPhongMaterial({
  map: glaze,
  shininess: 81,
  specular: 0xbfc4ca,
  side: T.DoubleSide,
})
porcelain.onBeforeCompile = (shader) => {
  shader.uniforms.drift = solar.drift
  shader.vertexShader =
    'attribute float part; uniform float drift; varying float bodyPart;\n' +
    shader.vertexShader
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
    #include <uv_vertex>
    bodyPart=part;
    if(part<.5){
      float style=instanceColor.g;
      vec2 stamp=vec2(mod(style,2.),floor(style*.5));
      vMapUv=(stamp+vec2(.006+.988*uv.x,.04+.91*clamp((.066-position.y)*8.,0.,1.)))*vec2(.5,.25);
    }else{
      vMapUv=vec2((.04+.92*uv.x+instanceColor.r)*.125,.5+.5*(1.-uv.y));
    }
    vMapUv.y=1.-vMapUv.y;`,
  )
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `
    #include <begin_vertex>
    float seconds=drift*250.;
    float phase=instanceColor.b*6.283;
    float gap=-instanceMatrix[3].y;
    float gust=sin(seconds*1.48+modelMatrix[3].x*.42+instanceMatrix[3].x*.65);
    float wave=.57*gust+.32*sin(seconds*2.98+phase)+.29*sin(seconds*5.3-phase);
    if(part>.5&&part<1.5) transformed.y=mix(.064,gap,uv.y);
    float tip=clamp((-.275-position.y)/.215,0.,1.);
    if(part>3.5){
      float twist=phase+1.073*wave+tip*.52*sin(seconds*3.2+phase);
      transformed.xz=vec2(cos(twist),sin(twist))*position.x;
      transformed.z+=tip*tip*.049*sin(seconds*4.69+phase);
    }
    if(part>1.5) {
      float lift=.33*wave+.109*sin(seconds*3.14+phase);
      float swing=.49*(.24+wave)+.04*tip;
      float y=transformed.y;
      transformed.y=y*cos(lift)*cos(swing);
      transformed.x+=-y*sin(lift);
      transformed.z+=-y*sin(swing);
    }
    float swing=.049+.087*wave;
    transformed.z+=(gap-transformed.y)*sin(swing);
    transformed.y=gap+(transformed.y-gap)*cos(swing);
  `,
  )
  shader.fragmentShader = 'varying float bodyPart;\n' + shader.fragmentShader
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `
    if(bodyPart>.5&&bodyPart<3.5)
      diffuseColor.rgb=bodyPart<2.5?vec3(.55,.431,.286):vec3(.016,.047,.135);
  `,
    )
    .replace(
      '#include <opaque_fragment>',
      `
    if(bodyPart>3.5)outgoingLight=diffuseColor.rgb*.33+.68*outgoingLight;
    else if(bodyPart>.5&&bodyPart<2.5)outgoingLight+=diffuseColor.rgb*.19;
    #include <opaque_fragment>
  `,
    )
}
export function bellRow(parent, xs) {
  const lod = new T.LOD()
  const frame = new T.Matrix4(),
    value = new T.Color()
  for (const [shape, distance] of [
    [near, 0],
    [far, 13],
  ]) {
    const row = new T.InstancedMesh(shape, porcelain, xs.length)
    xs.forEach(([x, y, tag, phase], i) => {
      row.setMatrixAt(i, frame.makeTranslation(x, y, 0))
      row.setColorAt(i, value.setRGB(tag, (tag + i) % 4, phase))
    })
    row.receiveShadow = true
    row.layers.set(1)
    lod.addLevel(row, distance, 0.07)
  }
  parent.add(lod)
}
