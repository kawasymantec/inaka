// Same tillering habit and planting pitch as riceLeaves.js / irrigation.js.
// Fit whole rows to the two 5 m trays. Keep a fixed root in tray space,
// while the wind and the shadow of a sliding lid move in world space.
import * as T from 'three'
import { random } from './modelParts.js'

function fan(detail) {
  const pos = [],
    rgb = [],
    uv = [],
    index = []
  const rand = random(6825)
  const count = detail ? 17 : 9
  const color = new T.Color()
  for (let i = 0; i < count; i++) {
    const outer = (i + 0.34) / count,
      a = i * 2.39996 + rand() * 0.48
    const twist = (rand() - 0.5) * 2.76
    const height = 0.743 - 0.203 * outer + 0.153 * (rand() - 0.5)
    const sag = (0.165 + 0.131 * rand()) * outer ** 1.84
    const reach = 0.024 + outer * (0.141 + 0.108 * rand())
    const width = (0.006 + 0.0045 * rand()) * (detail ? 1 : 2.05)
    const hue = (80 + 26 * rand()) / 360,
      value = 0.334 + 0.14 * rand() - 0.04 * outer
    const steps = detail ? (outer > 0.61 ? 5 : 3) : 2
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        r = 0.004 + 0.021 * outer + reach * (0.13 * t + 0.87 * t * t)
      const y = height * (1 - (1 - t) ** 1.39) - sag * t ** 3.3 - 0.009
      const heading = a + 0.22 * t * t * Math.sin(a * 7.39)
      const spin = heading + t * twist
      const w = width * (0.75 + 0.48 * Math.sin(Math.PI * t)) * (1 - t ** 3.2)
      const n = pos.length / 3
      for (const side of [-1, 1]) {
        pos.push(
          Math.sin(heading) * r + side * w * Math.cos(spin),
          y,
          Math.cos(heading) * r - side * w * Math.sin(spin),
        )
        uv.push(side, t)
        color.setHSL(
          hue + 0.021 * (0.5 - t),
          0.46 + 0.12 * (1 - outer),
          value * (0.49 + 0.69 * t + 0.058 * side),
          T.SRGBColorSpace,
        )
        rgb.push(color.r, color.g, color.b)
      }
      if (j) index.push(n - 2, n - 1, n)
      if (j && j < steps) index.push(n, n - 1, n + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return g
}

export function launchRice(scene, clock, uniforms, travel, riceMaterial) {
  const close = fan(true),
    middle = fan(false)
  const mat = riceMaterial(close, clock, uniforms)
  middle.setAttribute(
    'normal',
    new T.BufferAttribute(
      close.attributes.normal.array.slice(
        0,
        middle.attributes.position.count * 3,
      ),
      3,
    ),
  )
  mat.customProgramCacheKey = () => 'launch-sheaves'
  const shade = mat.onBeforeCompile
  mat.onBeforeCompile = (shader) => {
    shade(shader)
    shader.uniforms.travel = travel
    shader.vertexShader =
      'uniform float travel; varying vec4 riceLeaf;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec3 root=(modelMatrix*instanceMatrix[3]).xyz;
      float gust=sin(dot(root.xz,vec2(.538,.284))-time*1.86+.79*sin(root.z*.71-time*.694));
      float wave=sin(dot(root.xz,vec2(1.41,-.636))-time*3.44+.39*sin(root.x*2.13+time));
      float wind=.39+.45*gust+.21*wave;
      float tip=uv.y*uv.y;
      transformed=position;
      vColor.rgb=color*instanceColor;
      #include <project_vertex>
      vec2 drift=vec2(.137*wind-.036,.059*wind+.032*wave);
      vec3 bend=vec3(drift.x,-.042*wind*wind,drift.y)*tip*min(.93,position.y*1.39);
      // Push the standing crop below each moving tray before it passes.
      if(modelMatrix[3].z==0. && abs(root.z-20.)<5.){
        float edge=abs(root.x)-5.-travel;
        bend.y-=1.1*(1.-smoothstep(-.04,.11,edge));
      }
      mvPosition.xyz+=mat3(viewMatrix)*bend;
      gl_Position=projectionMatrix*mvPosition;
      riceLeaf=vec4(uv,wind,root.x);
      `,
      )
    shader.fragmentShader =
      'varying vec4 riceLeaf;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float midrib=1.-smoothstep(.03,.21,abs(riceLeaf.x));
      float leafRim=smoothstep(.75,1.,abs(riceLeaf.x));
      float nearLeaf=1.-smoothstep(1.4,3.8,length(vViewPosition));
      outgoingLight*=vec3(.98,.92,.9)*(.85+.26*riceLeaf.z+.14*riceLeaf.y);
      float striation=sin(riceLeaf.x*27.+riceLeaf.y*2.54);
      outgoingLight*=1.+nearLeaf*(.05*striation-.2*leafRim);
      outgoingLight+=nearLeaf*(.58*midrib+.31*leafRim)*vec3(.045,.081,.018)*(.37+.94*riceLeaf.y);
      outgoingLight+=vec3(.015,.026,.03)*exp(-abs(riceLeaf.w)*4.)*(1.-riceLeaf.y);
      #include <opaque_fragment>`,
      )
  }
  const rand = random(7917)
  function plant(parent, side) {
    const moving = !!side
    const bed = new T.InstancedMesh(
      moving ? close : middle,
      mat,
      moving ? 540 : 3694,
    )
    const m = new T.Matrix4(),
      color = new T.Color(),
      scale = new T.Vector3()
    let n = 0
    for (let i = -31; i < 31; i++) {
      if (moving && (i * 2 + 1) * side < 0) continue
      for (let j = -46; j < 31; j++) {
        const panel = i >= -15 && i < 15 && j >= -18 && j < 18
        if (panel !== moving) continue
        const x =
          (i + 0.5) / 3 +
          Math.sign(i + 0.5) * 0.095 * Math.exp(-Math.abs(i + 0.5)) +
          0.05 * Math.sin(0.17 * j + 0.19 * i) +
          (rand() - 0.5) * 0.063
        const z = ((j + 0.5) * 10) / 36 + (rand() - 0.5) * 0.068
        const vigor =
          0.1 * Math.sin(0.87 * x + 0.41 * z) +
          0.055 * Math.sin(1.7 * z - 0.7 * x) +
          0.23 * (rand() - 0.5)
        const height = 1 + vigor * 0.63 + 0.15 * (rand() - 0.5)
        const breadth = 0.92 + 0.24 * rand()
        m.makeRotationY(rand() * Math.PI * 2)
          .scale(scale.set(breadth, height, breadth))
          .setPosition(x, 0, z + (moving ? 0 : 20))
        bed.setMatrixAt(n, m)
        bed.setColorAt(
          n++,
          color.setRGB(1.14 - vigor, 1.11 + vigor, 1.12 + vigor),
        )
      }
    }
    bed.count = n
    bed.receiveShadow = true
    bed.name = moving ? '発進ハッチ／稲株' : '発進田／稲株'
    parent.add(bed)
  }
  plant(scene, 0)
  return plant
}

// Use the storm's existing noise field for small ripples and the reflected
// cloud bank. No extra render target, reflection pass or file to load.
export function paddyLight(water, travel, uniforms, seamLight) {
  const shade = water.onBeforeCompile
  water.customProgramCacheKey = () => 'launch-paddy'
  water.onBeforeCompile = (shader) => {
    shade(shader)
    shader.uniforms.travel = travel
    shader.uniforms.squall = uniforms.squall
    shader.uniforms.seamLight = seamLight
    shader.fragmentShader =
      'uniform sampler2D squall; uniform float travel,seamLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(abs(wet.x)<26.&&wet.z>-9.&&wet.z<37.){
        float t=brookClock;
        vec2 bed=wet.xz-vec2(0.,20.);
        if(abs(bed.y)<5. && abs(bed.x)<travel+5.)bed.x-=sign(bed.x)*travel;
        float gust=sin(dot(bed,vec2(.538,.284))-t*1.86+.79*sin(bed.y*.71-t*.694));
        float a=dot(bed,vec2(25.7,7.49))-3.1*t+.81*gust;
        float b=dot(bed,vec2(16.3,-18.61))-2.34*t;
        float c=dot(bed,vec2(-12.95,37.1))+4.17*t+1.27*sin(b*.37);
        vec2 slope=vec2(.89,.24)*sin(a)+vec2(.461,-.511)*sin(b)+vec2(-.129,.526)*sin(c);
        float grain=texture2D(squall,bed*.239).r;
        slope+=.24*(texture2D(squall,bed*.67+vec2(.061,.073)*t).rr-.5);
        slope*=(.025+.009*gust+.009*grain)*(1.-.57*smoothstep(.043,.4,length(fwidth(bed))));
        vec3 eye=normalize(cameraPosition-wet);
        vec3 wave=normalize(vec3(slope.x,1.,slope.y));
        vec3 mirror=reflect(-eye,wave);
        vec2 clouds=mirror.xz/max(.182,mirror.y+.089)*3.68+vec2(.146,.064)*t+vec2(71.,13.);
        float cover=.61*texture2D(squall,clouds/256.).r+.39*texture2D(squall,clouds*.0168).r;
        vec3 skyLight=mix(vec3(.205,.275,.358),vec3(.039,.059,.089),smoothstep(.18,.78,cover));
        skyLight+=afterglow*vec3(.3,.44,.68);
        float angle=pow(1.-clamp(dot(eye,wave),0.,1.),3.);
        vec2 pitch=vec2(3.,3.6);
        vec2 root=bed;
        root.x-=.049*sin(.17*root.y*3.6+.19*root.x*3.);
        root.x-=sign(root.x)*.095*exp(-abs(root.x)*3.);
        vec2 delta=(fract(root*pitch)-.5)/pitch;
        float stalk=length(delta);
        // A soft green reflection along the submerged stem. Resolve a wider
        // patch of silt towards the overhead view as the camera cranes up.
        vec2 thru=root+.26*mirror.xz/(.23+max(.0,mirror.y))+.47*slope;
        float tips=length(fract(thru*pitch)-.5);
        float shade=1.-smoothstep(.016,.15,stalk);
        vec3 silt=mix(vec3(.019,.021,.013),vec3(.072,.062,.038),grain);
        vec3 reflected=mix(vec3(.009,.032,.012),skyLight,smoothstep(.115,.49,tips));
        float tuft=1.-smoothstep(.002,.042,abs(delta.x+.022*sin(delta.y*79.+grain))+.5*abs(delta.y));
        reflected=mix(reflected,vec3(.019,.051,.016),tuft*.8);
        vec3 liquid=mix(silt,reflected,.339+.521*angle);
        liquid*=mix(.47,1.,visibility)*(1.-.58*shade);
        liquid+=seamLight*vec3(.06,.398,.537)*exp(-abs(bed.x)*29.)*(.39+.36*sin(123.*bed.y+3.*a))*(1.-smoothstep(4.94,5.,abs(bed.y)));
        float edgeFade=.82+.16*smoothstep(7.15,8.43,wet.z)*(1.-smoothstep(9.34,10.44,abs(wet.x)));
        outgoingLight=mix(outgoingLight,liquid,edgeFade*.94);
      }
      #include <opaque_fragment>`,
      )
  }
}
