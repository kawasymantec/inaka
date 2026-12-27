import * as T from 'three'
import { group, tau } from './modelParts.js'
import { canvas } from './instruments.js'

// Glass retains the curved reflection of the lighting rigs, even before
// ignition. A second layer underneath is the honeycomb of the bulb's diffuser.
export function pilotLens() {
  const lamp = { value: 0 },
    live = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { lamp, live },
    vertexShader: `varying vec3 n,at;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;at=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `uniform float lamp,live;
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
    gl_FragColor=vec4(base*mix(.018,1.,live),1.);
    #include <colorspace_fragment>
   }`,
  })
  return { material, lamp, live }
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
  bolts,
  emit,
  ink,
  rubber,
  brass,
  silver,
  steel,
  gold,
  Z,
}) {
  const wire = 0x663025,
    displays = []
  for (const k of [-1, 1]) {
    const panelGroup = group(root, k * 0.349, -0.233, -0.839)
    panelGroup.scale.set(1.102, 0.82, 0.796)
    panelGroup.rotation.y = -k * 0.114
    panelGroup.rotation.x = -0.125
    const p = panelGroup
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
    displays.push(screen(p, face, 0, 0.002, 0.039, 0.147, 0.127).material)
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
    const side = group(root, k * 0.697, -0.501, -0.455)
    side.rotation.y = -k * 1.13
    side.rotation.x = -0.36
    panel(side, ink, 0, 0, 0, 0.24, 0.56, 0.112, 0.025)
    panel(side, steel, 0, 0, 0.052, 0.208, 0.522, 0.043, 0.012)
    panel(side, rubber, 0, 0, 0.073, 0.191, 0.506, 0.014, 0.012)
    const feed = canvas(384, 160, (g, w, h) => {
      g.fillStyle = '#061925'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#82ffec'
      g.font = 'bold 21px monospace'
      g.fillText(k < 0 ? 'THERMAL  /  LOOP A' : 'HYDRAULIC  /  RH', 12, 32)
      g.fillRect(12, 45, 355, 2)
      g.fillStyle = '#edfffb'
      g.font = 'bold 44px monospace'
      g.fillText(k < 0 ? '24.8 °C' : '17.2 MPa', 12, 100)
      for (let j = 0; j < 29; j++) {
        g.fillStyle = j > (k < 0 ? 14 : 21) ? '#214254' : '#53f1d0'
        g.fillRect(12 + j * 12, 116, 9, 27)
      }
    })
    panel(side, steel, 0, 0.178, 0.091, 0.176, 0.088, 0.018, 0.008)
    panel(side, ink, 0, 0.178, 0.099, 0.169, 0.083, 0.011, 0.005)
    displays.push(screen(side, feed, 0, 0.178, 0.106, 0.155, 0.069).material)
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
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.49
        box(
          side,
          i === 8 ? gold : silver,
          x + 0.026 * Math.sin(a),
          -0.037 + 0.026 * Math.cos(a),
          0.087,
          0.0018,
          i % 2 ? 0.004 : 0.007,
          0.002,
          [0, 0, -a],
        )
      }
      for (let i = 0; i < 14; i++) {
        const a = (i * tau) / 14
        box(
          side,
          steel,
          x + 0.019 * Math.sin(a),
          -0.037 + 0.019 * Math.cos(a),
          0.106,
          0.002,
          0.002,
          0.022,
          [0, 0, -a],
        )
      }
      cylinder(side, brass, x, -0.121, 0.096, 0.018, 0.03, 0.018, Z, 12)
      rod(
        side,
        j === -1 ? wire : rubber,
        [x, -0.121, 0.108],
        [x, -0.154, 0.167],
        0.012,
      )
      const cord = new T.CatmullRomCurve3([
        new T.Vector3(x, -0.154, 0.167),
        new T.Vector3(x, -0.255, 0.173),
        new T.Vector3(x * 0.92, -0.343, 0.163),
        new T.Vector3(x * 0.85, -0.411, -0.117),
      ])
      emit(
        side,
        new T.TubeGeometry(cord, 12, 0.012, 8),
        j === -1 ? wire : rubber,
        0,
        0,
        0,
      )
      cylinder(side, steel, x, -0.16, 0.167, 0.014, 0.016, 0.014)
    }
    panel(side, ink, 0, -0.408, -0.166, 0.204, 0.075, 0.192)
    bolts(side, 0, 0, 0.078, 0.192, 0.497, 0.006)
  }

  return (stage, power = 1) => {
    for (const mat of displays) mat.color.setScalar(stage === 6 ? 0.07 : power)
  }
}
