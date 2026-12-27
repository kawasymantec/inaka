import * as T from 'three'
import { group, PI, tau } from './modelParts.js'
import { canvas, gauge } from './instruments.js'

// Glass retains the curved reflection of the lighting rigs, even before
// ignition. A second layer underneath is the honeycomb of the bulb's diffuser.
export function pilotLens() {
  const lamp = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { lamp },
    vertexShader: `varying vec3 n,at;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;at=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `uniform float lamp;
   varying vec3 n,at;
   float line(float d,float w){return 1.-smoothstep(w*.58,w,abs(d));}
   void main(){
    vec3 N=normalize(n), V=normalize(at);
    vec3 R=reflect(-V,N);
    float e=max(0.,dot(N,V));
    vec2 uv=vec2(dot(N,vec3(1.,0.,0.)),dot(N,vec3(0.,1.,0.)));
    vec3 base=mix(vec3(.10,.008,.003),vec3(.67,.12,.005),pow(e,3.));
    float internal=1.-smoothstep(.18,.75,length(uv-vec2(.05,-.23)));
    vec2 cell=fract(uv*32.)-.5;
    float mesh=1.-smoothstep(.27,.52,length(cell));
    base+=lamp*(vec3(.84,.27,.002)+internal*vec3(.6,.49,.09))*(.83+.17*mesh);
    base+=vec3(1.,.36,.055)*(.43+lamp)*line(e-.36,.049);
    base+=vec3(.77,.18,.026)*line(e-.45,.023);
    float f=1.-smoothstep(.16,.76,abs(R.x+.15));
    float glint=line(R.y-.75,.065)*f*step(.1,R.z)+line(R.y-.85,.018)*f;
    float side=line(abs(R.x)-.826,.035)*line(R.y-.18,.34);
    base+=vec3(1.,.92,.83)*glint+side*vec3(.6,.7,.94);
    base+=vec3(.29,.24,.21)*smoothstep(.55,.97,R.y);
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
   }`,
  })
  return { material, lamp }
}

export function glassPower(a, w, h) {
  const gradient = a.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, '#9effff')
  gradient.addColorStop(0.08, '#046889')
  gradient.addColorStop(0.24, '#003456')
  gradient.addColorStop(0.85, '#0291ac')
  gradient.addColorStop(1, '#b7ffff')
  a.fillStyle = gradient
  a.fillRect(0, 0, w, h)
  a.fillStyle = '#00c9ff35'
  for (let j = 6; j < w - 6; j += 5)
    for (let k = 6; k < h - 6; k += 5) a.fillRect(j, k, 3, 3)
  a.lineCap = 'round'
  a.lineJoin = 'round'
  for (let j = 0; j < 4; j++) {
    a.strokeStyle = ['#001420', '#09c3da', '#7bffff', '#00f9ff'][j]
    a.shadowColor = '#00ffff'
    a.shadowBlur = j > 0 ? 18 : 0
    a.lineWidth = [7, 4, 3, 2][j]
    a.beginPath()
    a.roundRect(6 + 6 * j, 6 + 6 * j, w - 12 - 12 * j, h - 12 - 12 * j, 10)
    a.stroke()
  }
  a.save()
  a.translate(50, -1)
  a.rotate(0.27)
  a.fillStyle = '#ffffff2c'
  a.fillRect(0, 0, 44, 152)
  a.fillRect(54, 0, 8, 153)
  a.restore()
  a.strokeStyle = '#f0ffff'
  a.lineWidth = 13
  a.shadowBlur = 28
  a.shadowColor = '#59ffff'
  a.beginPath()
  a.arc(128, 140, 61, -1, 4.14)
  a.stroke()
  a.beginPath()
  a.moveTo(128, 48)
  a.lineTo(128, 128)
  a.stroke()
}

export function auxiliary({
  root,
  box,
  ball,
  rod,
  panel,
  cylinder,
  screen,
  ring,
  bolts,
  mesh,
  emit,
  ink,
  rubber,
  brass,
  silver,
  steel,
  gold,
  blue,
  Z,
  X,
}) {
  const wire = 0x663025
  for (const k of [-1, 1]) {
    const panelGroup = group(root, k * 0.636, -0.018, -0.814)
    panelGroup.rotation.y = -k * 0.61
    const p = group(panelGroup, 0, 0.107, 0.097)
    panel(p, ink, 0, 0, 0, 0.197, 0.183, 0.039, 0.013)
    panel(p, steel, 0, 0, 0.017, 0.175, 0.164, 0.028, 0.013)
    panel(p, rubber, 0, 0, 0.028, 0.164, 0.145, 0.019, 0.012)
    const face = canvas(320, 256, (a, w, h) => {
      const g = a.createRadialGradient(150, 207, 6, 154, 154, 214)
      g.addColorStop(0, '#197a84')
      g.addColorStop(1, '#051427')
      a.fillStyle = g
      a.fillRect(0, 0, w, h)
      a.strokeStyle = '#4dd9df33'
      a.lineWidth = 1.15
      a.beginPath()
      for (let j = 0; j < 320; j += 16) {
        a.moveTo(j, 0)
        a.lineTo(j, h)
        a.moveTo(0, j)
        a.lineTo(w, j)
      }
      a.stroke()
      a.shadowBlur = 6
      a.shadowColor = '#21d8ff'
      a.fillStyle = '#5adff7'
      a.font = 'bold 19px monospace'
      a.fillText(k === -1 ? 'THERMAL  /  01' : 'SYSTEM   /  05', 18, 26)
      a.lineWidth = 4
      a.strokeStyle = '#5cdfe9'
      if (k === -1) {
        a.beginPath()
        a.arc(152, 205, 134, 3.48, 5.93)
        a.stroke()
        for (let j = 0; j <= 18; j++) {
          a.save()
          a.translate(152, 205)
          a.rotate((j - 9) * 0.132)
          a.fillRect(-2, -126, 4, j % 3 === 0 ? 20 : 9)
          a.restore()
        }
        a.beginPath()
        a.moveTo(152, 205)
        a.lineTo(221, 121)
        a.stroke()
      } else {
        a.strokeRect(23, 49, 155, 134)
        for (let j = 0; j < 9; j++) {
          a.fillRect(195, 53 + j * 14, 30 + Math.sin(j * 1.52) * 20, 4)
          a.fillRect(275, 53 + j * 14, 17, 4)
        }
        a.beginPath()
        for (let j = 0; j < 147; j++)
          a.lineTo(
            26 + j,
            125 + Math.sin(j * 0.115) * 17 + Math.sin(j * 0.32) * 10,
          )
        a.stroke()
      }
      for (let j = 0; j < 12; j++) a.fillRect(20 + j * 23, 225, 17, 8)
    })
    screen(p, face, 0, 0.002, 0.039, 0.147, 0.127)
    bolts(p, 0, 0, 0.039, 0.168, 0.143, 0.004)
    for (let j = 0; j < 5; j++)
      box(
        p,
        j < 4 ? gold : steel,
        (j - 2) * 0.034,
        -0.083,
        0.032,
        0.025,
        0.008,
        0.006,
      )
    const side = group(root, k * 0.697, -0.328, -0.455)
    side.rotation.y = -k * 1.13
    side.rotation.x = -0.36
    panel(side, ink, 0, 0, 0, 0.24, 0.56, 0.112, 0.025)
    panel(side, steel, 0, 0, 0.052, 0.208, 0.522, 0.043, 0.012)
    panel(side, rubber, 0, 0, 0.073, 0.191, 0.506, 0.014, 0.012)
    for (let j = 0; j < 2; j++) {
      const x = (j - 0.5) * 0.085
      cylinder(side, silver, x, 0.18, 0.089, 0.037, 0.024, 0.037, Z, 32)
      mesh(
        side,
        new T.CircleGeometry(0.032, 32),
        new T.MeshBasicMaterial({ map: gauge() }),
        x,
        0.18,
        0.102,
      )
      box(
        side,
        ink,
        x + 0.006,
        0.182,
        0.103,
        0.0016,
        0.027,
        0.003,
        [0, 0, -0.46],
      )
      ring(side, brass, x, 0.18, 0.104, 0.033, 0.002)
    }
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.057
      cylinder(side, steel, x, 0.099, 0.092, 0.019, 0.017, 0.016, Z, 12)
      rod(side, brass, [x, 0.098, 0.094], [x, 0.071, 0.137], 0.004)
      ball(side, silver, x, 0.071, 0.137, 0.009)
      box(side, gold, x, 0.122, 0.092, 0.022, 0.004, 0.005)
      cylinder(side, silver, x, -0.037, 0.087, 0.021, 0.017, 0.021, Z, 16)
      cylinder(side, ink, x, -0.037, 0.106, 0.019, 0.031, 0.02, Z, 24)
      box(side, 0xd3c5a6, x, -0.025, 0.122, 0.003, 0.012, 0.002)
      box(side, steel, x, 0.014, 0.085, 0.051, 0.005, 0.003)
      cylinder(side, brass, x, -0.121, 0.096, 0.018, 0.03, 0.018, Z, 12)
      rod(
        side,
        j === -1 ? wire : rubber,
        [x, -0.121, 0.108],
        [x, -0.154, 0.167],
        0.012,
      )
      rod(
        side,
        j === -1 ? wire : rubber,
        [x, -0.154, 0.167],
        [x, -0.385, 0.167],
        0.012,
      )
    }
    bolts(side, 0, 0, 0.078, 0.192, 0.497, 0.006)
    for (let j = 0; j < 3; j++) {
      const x = k * (0.807 + j * 0.043)
      const nodes = [
        [x, -0.37, -0.514],
        [x, 0.14, -0.575],
        [x, 0.274, -0.62],
        [k * 0.58, 0.454, -0.802],
        [k * 0.421, 0.525, -0.861],
      ]
      const curve = new T.CatmullRomCurve3(
        nodes.map((v) => new T.Vector3(...v)),
      )
      emit(
        root,
        new T.TubeGeometry(curve, 24, 0.019, 12, false),
        j === 0 ? wire : j === 1 ? rubber : steel,
        0,
        0,
        0,
      )
      for (const v of [0.04, 0.26, 0.41, 0.68, 0.91])
        rod(
          root,
          silver,
          curve.getPoint(v).toArray(),
          curve.getPoint(v + 0.025).toArray(),
          0.024,
        )
    }
    // Heavy bolted viewport framing, with inset louvres and strip lighting.
    for (let i = 0; i < 3; i++) {
      const holder = group(
        root,
        k * (0.333 + 0.138 * i),
        0.412 - 0.048 * i,
        -0.854,
      )
      holder.rotation.z = -k * (0.16 + 0.271 * i)
      panel(holder, steel, 0, 0.006, 0, 0.172, 0.082, 0.102, 0.009)
      panel(holder, rubber, 0, 0.003, 0.049, 0.156, 0.062, 0.024, 0.007)
      panel(holder, brass, 0, 0, 0.064, 0.144, 0.047, 0.009, 0.004)
      box(holder, gold, 0, 0.003, 0.07, 0.127, 0.028, 0.008)
      box(holder, -0xfff4cb, 0, 0.003, 0.075, 0.094, 0.012, 0.002)
      for (let h = -2; h <= 2; h++)
        box(holder, ink, h * 0.027, 0, 0.076, 0.003, 0.033, 0.005)
    }
  }
}
