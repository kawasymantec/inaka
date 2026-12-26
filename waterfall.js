// Two separate ballistic chutes. Travel in d is linear in time. The
// height, the surface normals, the pools and the wading bed share the
// acceleration profile in fallsProfile. Detail travels with the water.
import { T, scene, group, camera, renderer } from './engine.js'
import { falls, fallsPoint, fallsWidth, fallsLevel } from './fallsProfile.js'
import { readStream } from './riverSurface.js'
import { rockFace } from './ravine.js'
import { solar } from './vista.js'
import { riffles } from './landscape.js'

const { min, max, sin, cos, abs, sqrt, PI } = Math
const smooth = T.MathUtils.smoothstep
const lips = [
  [-4.3, -1.6, 3.02],
  [0.25, 3.85, 3.55],
]
function waterSkin(clock) {
  const mat = new T.MeshLambertMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  mat.forceSinglePass = true
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      seconds: clock,
      noiseTex: { value: riffles },
      dayRay: solar.sunRay,
      sunDown: solar.twilight,
    })
    shader.vertexShader =
      `
    uniform float seconds;
    attribute vec4 trace;
    attribute vec3 jet;
    varying vec4 flow;
    varying vec3 motion;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      flow=trace;motion=jet;
      vec3 transformed=position;
      float t=trace.y-seconds;
      float surge=.38*sin(22.*t+trace.x*5.4)+.62*sin(13.1*t+sin(trace.x*13.)+jet.x);
      transformed.y+=.019*surge*(.32+.68*trace.w);
      transformed.xz+=vec2(.91525,-.40288)*(.019*surge*trace.w);
    `,
      )
    shader.fragmentShader =
      `
      uniform float seconds,sunDown;
      uniform vec3 dayRay;
      uniform sampler2D noiseTex;
      varying vec4 flow;
      varying vec3 motion;
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // Each phase carries bubbles from the lip to the pool. At the
        // impact a slower outward sample takes over from the fast layer.
        float s=flow.x;
        float t=flow.y-seconds;
        float fall=flow.z;
        float foam=flow.w;
        float hit=motion.x;
        float cover=motion.y;
        float foamEdge=motion.z;
        float side=sin(7.1*s+1.6*sin(s*14.))*sin(5.1*t+4.6*s)+.329*sin(11.1*t+7.93*s);
        vec2 uv=vec2(s+.023*side,t);
        vec4 wash=texture2D(noiseTex,uv*vec2(.84,.41));
        vec4 sheet=texture2D(noiseTex,uv*vec2(1.381,.714)+.024*wash.rg);
        vec4 spray=texture2D(noiseTex,uv*vec2(3.261,1.291)+.033*sheet.rg);
        vec4 air=texture2D(noiseTex,uv*vec2(6.26,4.72)+.031*spray.rg);
        float n=wash.b*.424+sheet.b*.336+spray.b*.168+air.b*.072;
        float lift=fall*.43+.07*foamEdge+.11*foam;
        float ribbon=smoothstep(.33,.737,n+.2*(sheet.r-.5)+lift*.25);
        float gap=.5+.5*sin(18.6*s+1.4*sin(12.35*s)+.176*sin(t*4.));
        float strands=mix(.51,1.,gap)*ribbon;
        vec2 at=vec2(s,hit)*vec2(.556,.651);
        vec4 pool=texture2D(noiseTex,at+vec2(sin(seconds*1.527+s)*.041,-seconds*.127));
        vec4 belt=texture2D(noiseTex,at*1.862+.034*pool.rg-vec2(.027,.217)*seconds);
        float churn=.53*pool.b+.328*belt.b+.16*air.b;
        float froth=smoothstep(.246,.67,churn-.18*abs(hit)+.33*foam);
        float rapid=max(.182+lift*.424+strands*.772,foam*froth*1.24);
        float frothAlpha=smoothstep(.07,.72,foam*(.56+.863*froth));
        float curtain=smoothstep(.066,.587,n-.11+.16*fall+.116*gap);
        float coverage=cover*mix(.048,1.,curtain)*(.355+.559*ribbon)*(.66+.34*gap);
        // Seen from above the little standing waves are shallow and
        // transparent. From the pool the overlapping jets catch the light.
        float downstream=dot(normalize(vViewPosition),mat3(viewMatrix)*vec3(.91525,0.,-.40288));
        coverage*=1.-.49*smoothstep(.18,.81,-downstream);
        float a=max(coverage,frothAlpha);
        if(a<.013)discard;
        float weight=clamp(rapid+.213*(air.r+spray.g-1.)-.041*(1.-froth),0.,1.);
        vec3 blue=mix(vec3(.068,.237,.217),vec3(.309,.598,.577),n);
        diffuseColor=vec4(mix(blue,vec3(.887,.971,1.0),weight),min(.975,a));
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
        #include <normal_fragment_begin>
        vec2 ripple=mix(sheet.rg+spray.rg,pool.rg+belt.rg,foam)-1.;
        normal=normalize(normal+vec3(ripple*.391,0.));
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 view=normalize(vViewPosition);
        vec3 l=normalize(mat3(viewMatrix)*dayRay);
        float flash=pow(max(0.,dot(normal,normalize(l+view))),23.);
        float grey=dot(outgoingLight,vec3(.2126,.7152,.0722));
        vec3 skyLight=mix(vec3(.387,.55,.616),vec3(.032,.074,.134),sunDown);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*skyLight,.286)+
            (.036+flash*.426)*(1.-sunDown)*min(1.,grey*3.);
        #include <opaque_fragment>
    `,
        )
  }
  return mat
}

function pour(parent, clock) {
  const pos = [],
    attrs = [],
    jet = [],
    tri = [],
    sample = {}
  function layer(start, end, height, offset, span, phase, main = true) {
    const n = main ? 54 : 26,
      w = main ? 28 : 5
    const duration = sqrt((height * 2) / 9.81)
    for (let j = 0; j <= n; j++) {
      const f = main ? (1.715 * j) / n - 0.201 : (1.074 * j) / n - 0.025
      const d = start + f * (end - start)
      const q = max(0, min(1, f))
      const travel = duration * min(1, f) + max(0, f - 1) * 1.62
      const burst = 1 - smooth(abs(d - end), 0.05, main ? 0.94 : 0.47)
      const spread = fallsWidth(d) * 0.469
      const edge =
        smooth(f, main ? -0.2 : -0.025, main ? 0.12 : 0.188) *
        (1 - smooth(f, 0.966, main ? 1.238 : 1.049))
      for (let i = 0; i <= w; i++) {
        const v = (2 * i) / w - 1
        const s = offset + v * span + 0.016 * sin(11 * q + phase + v)
        const uneven =
          0.029 * sin(5 * v + phase) + 0.046 * sin(13.4 * v + 1.27 * phase)
        const u =
          spread * s + 0.036 * sin(6 * q + 8 * s) + 0.011 * cos(q * 5 + phase)
        const { x, y, z } = fallsPoint(d, u)
        const level = readStream(x, z, sample) ? sample.level : y
        const billow =
          max(0.04, 1 - abs(v) * 0.58) * sin(q * PI) * smooth(f, -0.02, 0.3)
        const aeration =
          0.529 +
          0.25 * sin(s * 22 + phase) * cos(s * 7.75) +
          0.165 * sin(3.12 * s + q * 12)
        const wave = main ? 0.101 + 0.079 * aeration : 0.113 + 0.114 * aeration
        const front = wave * billow * 0.711
        const k = pos.length / 3
        pos.push(
          x + falls.dx * front,
          min(y + 0.072, level) +
            0.045 +
            wave * billow +
            uneven * billow +
            0.047 * burst,
          z + falls.dz * front,
        )
        const wall = 1 - smooth(abs(v), 0.742, 1)
        const foam = burst * wall * (main ? 1 : 0.21)
        attrs.push(s + 0.031 * phase, travel + phase * 0.11, q, foam)
        jet.push(d - end, wall * edge * (main ? 0.906 : 1), aeration)
        if (i && j) tri.push(k - w - 2, k - 1, k - w - 1, k - w - 1, k - 1, k)
      }
    }
  }
  for (const [start, end, h] of lips) {
    layer(start, end, h, 0, 1, 0)
    layer(start, end, h, -0.377, 0.281, 6, false)
    layer(start, end, h, 0.353, 0.166, 2, false)
    layer(start, end, h, 0.784, 0.132, 9, false)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('trace', new T.Float32BufferAttribute(attrs, 4))
  g.setAttribute('jet', new T.Float32BufferAttribute(jet, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  const sheet = new T.Mesh(g, waterSkin(clock))
  sheet.receiveShadow = true
  sheet.name = 'Rock shelf and cascade'
  sheet.layers.set(1)
  sheet.renderOrder = 1
  parent.add(sheet)
}

function spray(parent, clock, random) {
  const pos = [],
    v = [],
    attrs = []
  const scale = { value: 1 }
  for (const [start, end] of lips) {
    for (let i = 0; i < 537; i++) {
      const mist = i < 43
      const angle = PI * 2 * random()
      const flight = mist ? 1.42 + random() * 0.853 : 0.193 + 0.596 * random()
      const width = mist
        ? 0.34 + 0.326 * random()
        : 0.005 + 0.019 * random() ** 2
      const s = (random() - 0.5) * fallsWidth(end) * 0.606
      const d = end + (random() - 0.5) * 0.38
      const { x, z } = fallsPoint(d, s)
      pos.push(x, fallsLevel(end) + random() * 0.106, z)
      const u = sin(angle) * (mist ? 0.65 : 1.65) * random()
      const a = (mist ? 0.351 : 1.56) * (0.652 + cos(angle) * random())
      v.push(
        falls.dx * a + falls.nx * u,
        mist ? 0.24 + random() * 0.42 : 4.905 * flight,
        falls.dz * a + falls.nz * u,
      )
      attrs.push(random(), mist ? -flight : flight, width)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('speed', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('droplet', new T.Float32BufferAttribute(attrs, 3))
  const m = new T.ShaderMaterial({
    uniforms: { seconds: clock, sunDown: solar.twilight, scale },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float seconds,scale;
      attribute vec3 speed,droplet;
      varying vec2 opacity;
      void main(){
        float age=fract(droplet.x+seconds/abs(droplet.y));
        float dt=age*abs(droplet.y);
        float mist=step(droplet.y,0.);
        vec3 p=position+speed*dt;
        p.y-=(1.-mist)*4.905*dt*dt;
        float size=droplet.z*(1.+mist*age);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(scale*size*projectionMatrix[1][1]/max(1.,-view.z),1.,219.);
        gl_Position=projectionMatrix*view;
        opacity=vec2(smoothstep(.0,.17,age)*(1.-smoothstep(.61,1.,age))*(1.-smoothstep(14.,53.,-view.z)),mist);
      }`,
    fragmentShader: `
      uniform float sunDown;
      varying vec2 opacity;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float d=dot(uv,uv);
        if(d>=1.)discard;
        float a=(1.-smoothstep(.0,1.,d))*opacity.x*mix(.824,.091,opacity.y);
        gl_FragColor=vec4(mix(vec3(.887,.952,.978),vec3(.129,.199,.247),sunDown),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const o = new T.Points(g, m)
  o.name = 'Plunge pool spray'
  o.layers.set(1)
  o.renderOrder = 2
  parent.add(o)
  g.computeBoundingSphere()
  g.boundingSphere.radius += 2.58
  return () => {
    scale.value = 0.5 * renderer.domElement.height
    o.visible =
      camera.position.distanceToSquared(g.boundingSphere.center) < 54 * 54
  }
}

export function waterfall() {
  const root = group(scene)
  let k = 892341
  const random = () =>
    (k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296
  const clock = { value: 0 }
  rockFace(root, random)
  pour(root, clock)
  const drift = spray(root, clock, random)
  return (t, p) => {
    root.visible = (p.x - falls.x) ** 2 + (p.z - falls.z) ** 2 < 127 * 127
    if (!root.visible) return
    clock.value = t
    drift()
  }
}
