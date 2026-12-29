// A self-contained stage keeps the damage to the evacuation zone out of the
// regular town's saved obstacle map. Units are metres, +Y is up.
import * as T from 'three'
import { retainTexture, isRetained } from './releaseSet.js'
import { sites } from './support.js'
import { buildBatteries } from './batteries.js'
import { stormLight, stormSky } from './storm.js'
import { launchRice, paddyLight } from './launchRice.js'
const V = T.Vector3
const { sin, cos, PI } = Math
const sunDir = new V(-0.207, 0.214, -0.97).normalize()

function sunset(scene, load, thunder) {
  const sun = new T.DirectionalLight(0xffd097, 3.68)
  sun.position.copy(sunDir).multiplyScalar(91)
  Object.assign(sun.shadow.camera, {
    left: -61,
    right: 61,
    top: 31,
    bottom: -31,
    near: 5,
    far: 177,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 1024)
  sun.castShadow = true
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.075
  const key = new T.DirectionalLight(0xffdfc9, 0.39)
  key.position.set(37, 14, 19)
  const hemisphere = new T.HemisphereLight(0xd3ddff, 0xbd9c93, 1.14)
  scene.add(sun, key, hemisphere)
  scene.fog = new T.FogExp2(0x998fa6, 0.0098)
  scene.background = new T.Color(0xe2ad97)
  const weather = stormLight(sun, key, hemisphere, scene.fog, thunder)
  const valley = load('yama'),
    peak = load('peak')
  valley.wrapS = T.MirroredRepeatWrapping
  const sky = new T.Mesh(
    new T.SphereGeometry(226, 42, 26),
    new T.ShaderMaterial({
      uniforms: {
        valley: { value: valley },
        peak: { value: peak },
        sun: { value: sunDir },
        airClock: { value: 0 },
        ...weather.uniforms,
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
      varying vec3 dir;
      uniform sampler2D valley,peak;
      uniform vec3 sun;
      uniform float airClock;
      ${stormSky}
      float hashCell(vec2 p){
        vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
        k+=dot(k,k.yzx+33.33);
        return fract((k.x+k.y)*k.z);
      }
      float mist(vec2 uv){
        vec2 a=floor(uv),v=fract(uv);
        v=v*v*(3.-2.*v);
        return mix(mix(hashCell(a),hashCell(a+vec2(1,0)),v.x),
                   mix(hashCell(a+vec2(0,1)),hashCell(a+1.),v.x),v.y);
      }
      float cloudField(vec2 st){
        mat2 wind=mat2(1.73,1.26,-1.25,1.84);
        float c=0.,w=.519;
        for(int i=0;i<5;i++){ c+=w*mist(st);w*=.49;st=wind*st+.31*c; }
        return c;
      }
      void main(){
        vec3 d=normalize(dir);
        float h=d.y/max(.05,length(d.xz)), u=(atan(d.x,d.z)-1.474)*.31831;
        // Maintain the small derivative across the northward wrap in atan.
        vec2 st=vec2(u,clamp(.332+h,.002,.998)),dx=dFdx(st),dy=dFdy(st);
        dx.x-=2.*round(dx.x*.5);dy.x-=2.*round(dy.x*.5);
        vec3 land=textureGrad(valley,st,dx,dy).rgb;
        float mask=smoothstep(.139,.355,land.b)*smoothstep(.095,.183,h);
        vec2 uv=vec2(.5)+vec2(d.x-.089,d.y-.145)*vec2(.74,1.68)/max(.1,-d.z);
        // Keep the cliff overlay inside its actual footprint. Sampling
        // the clamped border outside it can return NaN on mobile WebKit,
        // which even a zero blend weight would propagate into the clouds.
        vec2 gx=dFdx(uv),gy=dFdy(uv);
        if(abs(uv.x-.5)<.43 && uv.y>0. && uv.y<.944) {
          vec3 ridge=textureGrad(peak,uv,gx,gy).rgb;
          float cr=(1.-smoothstep(.32,.64,ridge.b)*smoothstep(.421,.603,uv.y))*
            (1.-smoothstep(.24,.43,abs(uv.x-.5)))*(1.-smoothstep(.835,.944,uv.y))*smoothstep(.0,.2,uv.y);
          land=mix(land,ridge,cr); mask*=1.-cr;
        }
        float mu=clamp(dot(d,sun),.0,1.);
        float glow=pow(mu,12.);
        float skyline=max(mask,smoothstep(.43,.64,h));
        vec3 sky=vec3(0.);
        if(stormLevel<1.) {
          // Dark evergreen ravines, exposed warmer stone, backlit crowns.
          float base=1.-smoothstep(-.03,.25,h);
          vec3 rock=land*vec3(.97,.61,.55)+vec3(.013,.021,.045)+base*vec3(.039,.026,.042);
          rock+=vec3(.28,.148,.023)*smoothstep(.16,.51,land.g);
          float haze=pow(mu,39.);
          // Low ridges sit in illuminated air, dark crests stand out above them.
          float humid=1.-smoothstep(.04,.35,h);
          vec3 air=mix(vec3(.166,.159,.222),vec3(.49,.229,.118),glow);
          rock=mix(rock*vec3(.53,.55,.66),air,.153+.42*humid+.053*haze);
          float lateral=(d.x*sun.z-d.z*sun.x);
          float shaft=mist(vec2(lateral*24.,.005*airClock+7.1));
          rock+=vec3(1.,.418,.116)*(.059+.113*shaft)*haze;
          vec3 up=mix(vec3(.91,.356,.16),vec3(.071,.116,.248),smoothstep(.139,.57,d.y));
          up=mix(up,vec3(.024,.063,.159),smoothstep(.56,1.,d.y));
          if(h>.112){
            vec2 p=d.xz/max(.133,d.y)*vec2(.94,1.63)+vec2(.0042*airClock+11.32,-1.63);
            float cover=cloudField(p);
            float body=smoothstep(.432,.68,cover);
            float edge=smoothstep(.399,.502,cover)-smoothstep(.502,.71,cover);
            vec3 cloud=mix(vec3(.103,.097,.181),vec3(.54,.21,.14),glow*.97);
            cloud+=vec3(.95,.397,.132)*edge*(.53+.89*glow);
            up=mix(up,cloud,smoothstep(.142,.31,h)*(.82*body+.12*edge));
          }
          up+=vec3(1.,.559,.214)*(.316*glow+.64*pow(mu,158.));
          sky=mix(rock,up,skyline);
          float unoccluded=1.-smoothstep(.13,.64,stormLevel);
          sky+=unoccluded*vec3(1.,.56,.212)*(.29*pow(mu,457.)+1.48*pow(mu,2599.)+3.4*smoothstep(.99988,.99994,mu));
        }
        sky=overcast(sky,d,h,skyline,land,glow);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = 3000
  scene.add(sky)
  return { sky, weather, shadow: sun.shadow }
}

// Thin backlit rice retains a warm translucent tip, but the sun must be
// occluded by roofs, chimneys and moving bodies on either side of the silo.
export function riceMaterial(geom, clock, uniforms) {
  const n = geom.getAttribute('position').count
  const normals = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) normals[i * 3 + 1] = 1
  geom.setAttribute('normal', new T.BufferAttribute(normals, 3))
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => (clock ? 'rice-field' : 'rice-door')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.stormLevel = uniforms?.stormLevel ?? { value: 0 }
    shader.uniforms.afterglow = uniforms?.afterglow ?? { value: 0 }
    shader.fragmentShader =
      'uniform float stormLevel,afterglow;\n' +
      shader.fragmentShader
        .replace(
          '#include <shadowmap_pars_fragment>',
          '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>',
        )
        .replace(
          '#include <opaque_fragment>',
          `
          float directSun=getShadowMask();
          vec3 softBlue=vec3(.134,.209,.283);
          vec3 rim=vec3(.875,.638,.282);
          vec3 d=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
          float sunward=pow(max(0.,dot(d,vec3(-.207,.214,-.97))),13.);
          vec3 clear=softBlue+directSun*rim*(.74+.58*sunward);
          vec3 shade=vec3(.169,.242,.333)+directSun*vec3(.185,.241,.317);
          outgoingLight=diffuseColor.rgb*(mix(clear,shade,stormLevel)+afterglow*vec3(.24,.29,.42));
          #include <opaque_fragment>
        `,
        )
    if (!clock) return
    shader.uniforms.time = clock
    shader.vertexShader =
      'uniform float time;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 row=instanceMatrix[3].xyz;
      float breeze=sin(row.x+row.z*.79-time*2.)*.65+sin(row.x*2.13+row.z*1.8-time*3.)*.35;
      transformed.x+=breeze*position.y*.149;
      vColor.rgb*=.76+.111*breeze+.21*position.y;
    `,
      )
  }
  return mat
}

function rice(scene, launch, rng, clock, weather) {
  // A whole clump is a single instanced triangle fan; different widths,
  // heights and lean avoid the appearance of rows of identical crosses.
  const blades = [],
    tints = []
  for (let j = 0; j < 8; j++) {
    const a = (2 * PI * j) / 8,
      dx = cos(a) * 0.046,
      dz = sin(a) * 0.046
    blades.push(
      -dx,
      0,
      -dz,
      dx,
      0,
      dz,
      dz * (j + 1) * 0.82,
      0.44 + rng() * 0.36,
      -dx * (j + 1) * 0.82,
    )
    tints.push(0.09, 0.13, 0.08, 0.32, 0.31, 0.28, 1.32, 1.09, 0.73)
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const mat = riceMaterial(geom, clock, weather.uniforms)
  const plants = new T.InstancedMesh(geom, mat, 17000),
    m = new T.Matrix4(),
    c = new T.Color()
  let n = 0
  for (let x = -25.6; x < 25.7; x += 0.39)
    for (let z = -8.8; z < 36.9; z += 0.38) {
      if (
        Math.abs(Math.abs(x) - 10.7) < 0.42 ||
        Math.abs(z - 0.1) < 0.41 ||
        Math.abs(z - 29) < 0.5
      )
        continue
      const h = 0.87 + rng() * 0.33,
        tone =
          sin(x * 0.86 + z * 0.57) * 0.041 +
          sin(x * 2 - z * 0.23) * 0.026 +
          rng() * 0.115
      m.makeRotationY(rng() * 5)
        .scale(new V(1, h, 1))
        .setPosition(x + rng() * 0.082, 0, z + rng() * 0.075)
      // Consume the same random samples with the launch doors open or
      // closed. The next part of this seed lays out all the houses.
      if (launch && Math.abs(x) < 10.4 && z > 7.15 && z < 29) continue
      plants.setMatrixAt(n, m)
      plants.setColorAt(
        n++,
        launch
          ? c.setHSL(0.248 + tone * 0.25, 0.599, 0.197 + tone)
          : c.setHSL(0.206 + tone * 0.39, 0.71, 0.299 + tone),
      )
    }
  plants.receiveShadow = true
  plants.count = n
  scene.add(plants)
  return plants
}

// Standalone sets can still use the synchronous loader. The episode waits
// for decoding, then owns its samplers independently of the town's copies.
const valleyFiles = ['yama', 'peak', 'land3', 'shop0', 'maple']
export function warmValley() {
  const loader = new T.TextureLoader(new T.LoadingManager())
  return new Map(
    valleyFiles.map((id) => [id, loader.load('./' + id + '.webp')]),
  )
}

export async function prepareValley(cachedPhoto) {
  const loader = new T.TextureLoader(new T.LoadingManager())
  const sources = await Promise.all(
    valleyFiles.map(async (id) => {
      let texture = cachedPhoto(id)
      if (texture?.image) {
        // Keep independent UVs and disposal, but share the Source and
        // sampler settings so Three can reuse the village's GPU upload.
        texture = texture.clone()
      } else {
        try {
          texture = await loader.loadAsync('./' + id + '.webp')
        } catch {
          // A missing picture should not strand the player on the TV screen.
          texture = new T.DataTexture(
            new Uint8Array([114, 127, 110, 255]),
            1,
            1,
          )
        }
        texture.anisotropy = 4
      }
      await texture.image?.decode?.().catch(() => {})
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.colorSpace = T.SRGBColorSpace
      texture.needsUpdate = true
      return [id, retainTexture(texture)]
    }),
  )
  return new Map(sources)
}

export function createArena(
  scene,
  {
    launch = false,
    detailedPaddy = launch,
    invasion = false,
    news = false,
    thunder,
    storm = thunder ? 1 : 0,
    valley = warmValley(),
    damaged,
  } = {},
) {
  let seed = 997
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function load(id) {
    const source = valley.get(id)
    if (isRetained(source)) return source
    const t = source.image ? source.clone() : source
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const { sky, weather, shadow } = sunset(scene, load, thunder)
  const { setStorm } = weather
  setStorm(storm)
  const water = new T.MeshPhongMaterial({
    color: 0x253449,
    shininess: 76,
    specular: 0xecc593,
  })
  const clock = { value: 0 }
  water.onBeforeCompile = (shader) => {
    shader.uniforms.brookClock = clock
    shader.uniforms.stormLevel = weather.uniforms.stormLevel
    shader.uniforms.afterglow = weather.uniforms.afterglow
    shader.vertexShader =
      'varying vec3 wet;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nwet=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <shadowmap_pars_fragment>',
      '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>',
    )
    shader.fragmentShader =
      'varying vec3 wet;uniform float brookClock,stormLevel,afterglow;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' +
          `
          vec3 v=normalize(cameraPosition-wet);
          float strength=1.-smoothstep(6.,28.,length(cameraPosition-wet));
          float swells=sin(wet.x*17.+wet.z*6.+brookClock)+.63*sin(wet.x*39.-wet.z*8.+brookClock*2.);
          float rip=.043*sin(wet.z*17.+swells+brookClock)+.036*sin(wet.z*38.-wet.x*7.-brookClock*1.5+swells);
          rip*=strength;
          normal=normalize(normal+vec3(rip*.61,rip,.37*rip));
          vec3 ray=reflect(-v,normalize(vec3(rip,1.,rip)));
          float glint=max(0.,dot(ray,normalize(vec3(-.207,.214,-.97))));
          float fresnel=pow(clamp(1.-v.y,0.,1.),2.);
          vec3 sheen=mix(vec3(.03,.036,.082),vec3(.38,.186,.152),smoothstep(.03,.21,ray.y));
          float visibility=getShadowMask();
          sheen=mix(sheen,vec3(.061,.082,.152)+afterglow*vec3(.178,.283,.474),stormLevel);
          totalEmissiveRadiance+=mix(vec3(.01,.017,.031),sheen,fresnel)*(.25+.75*visibility)+(1.-stormLevel)*visibility*vec3(1.,.57,.22)*(pow(glint,174.)+1.66*pow(glint,970.));
          `,
      )
  }
  const travel = { value: 0 },
    seamLight = { value: 0 }
  if (detailedPaddy) paddyLight(water, travel, weather.uniforms, seamLight)
  const tile = new T.PlaneGeometry()
  function floor(x, z, w, d, mat, y = 0) {
    const part = new T.Mesh(tile, mat)
    part.position.set(x, y, z)
    part.scale.set(w, d, 1)
    part.rotation.x = -PI / 2
    part.receiveShadow = true
    scene.add(part)
  }
  const turf = load('land3')
  turf.repeat.set(25, 25)
  const ground = new T.MeshLambertMaterial({ map: turf, color: 0xbaa48c })
  const split = (w, d, z, y, mat) => {
    if (!launch) {
      floor(0, z, w, d, mat, y)
      return
    }
    for (const k of [-1, 1])
      floor(k * (w + 10) * 0.25, z, (w - 10) / 2, d, mat, y)
    const l = 15 - z + d * 0.5,
      r = z + d * 0.5 - 25
    floor(0, 15 - l * 0.5, 10, l, mat, y)
    floor(0, 25 + r * 0.5, 10, r, mat, y)
  }
  split(242, 242, 0, -0.11, ground)
  split(52, 46, 14, 0, water)
  floor(0, -15, 157, 9, water, -0.023)
  const crops = rice(scene, detailedPaddy, rnd, clock, weather)
  const plant = detailedPaddy
    ? launchRice(scene, clock, weather.uniforms, riceMaterial)
    : null
  // On the victory pass the surface has already closed. Retain the close
  // rice rows without rebuilding the launch shaft or cutting the water.
  if (plant && !launch) {
    const field = new T.Group()
    field.position.z = 20
    scene.add(field)
    plant(field, -1)
    plant(field, 1)
  }
  const blocks = [],
    homes = []
  const blank = new T.Object3D()
  function box(color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tag = 0) {
    blank.position.set(x, y, z)
    blank.rotation.set(rx, ry, rz)
    blank.scale.set(w, h, d)
    blank.updateMatrix()
    blocks.push({ matrix: blank.matrix.clone(), color, tag })
  }
  for (let side of [-1, 1]) {
    for (let x of [10.7, 26.2])
      box(0x827640, x * side, 0.053, 14, 0.61, 0.19, 46)
    for (let z of [-9.45, 0.1, 29, 37.2])
      box(0x948657, side * 13, 0.049, z, 26, 0.19, 0.61)
    box(0x7b7671, 0, 0.05, -15 + side * 4.65, 122, 0.36, 0.56)
    box(0x988879, side * 29, 0.034, 13, 5.2, 0.22, 46)
    box(0xa99880, 0, 0.038, -15 + side * 7, 129, 0.22, 4.52)
    box(0x726259, side * 29, 0.19, -15, 5.2, 0.51, 9.54)
    for (let x of [side * 26.5, side * 31.5]) {
      box(0xa24328, x, 1.31, -15, 0.17, 0.22, 9.5)
      for (let i = 0; i < 7; i++)
        box(0x484349, x, 0.84, -19.44 + i * 1.48, 0.17, 1.05, 0.19)
    }
  }
  function house(x, z, n, accent = false, breakableRoof = false) {
    const start = blocks.length,
      w = 6.4 + rnd() * 2.1,
      d = 5.3 + rnd()
    const wall = [0xe8d9c3, 0xbfae99, 0x96705a, 0xe5d9c7][Math.floor(rnd() * 4)]
    const trim = 0x3f2c27,
      beam = 0x644633
    const roof = [0x424861, 0x4d5465, 0x3c404d][Math.floor(rnd() * 3)]
    const h = 0.48 + n * 2.78,
      style = Math.abs(Math.round(x * 4.2 + z * 8.91))
    const deep = 0x382922
    // Keep the lot and its debris in the same index range. The shader
    // material tag is independent of the geometry used for collapse.
    const piece = (kind, color, X, Y, Z, W, H, D, angle = 0) => {
      // In the close-up the tiles, gable, lintels and walls need to fracture
      // across the span. Keep the foundation in one piece and the struck
      // end of the ridge last so it can track the palm exactly.
      if (breakableRoof && W > w * 0.8 && Y > 0.6) {
        for (const section of [1, 0, -1])
          box(
            color,
            x + X + (section * W) / 3,
            Y,
            z + Z,
            W / 3,
            H,
            D,
            angle,
            0,
            0,
            kind,
          )
      } else box(color, x + X, Y, z + Z, W, H, D, angle, 0, 0, kind)
    }
    piece(2, 0x7d7670, 0, 0.203, 0, w + 0.48, 0.64, d + 0.43)
    piece(2, 0x917b68, 0, 0.076, 0, w + 1.41, 0.232, d + 2.66)
    piece(3, wall, 0, (h + 0.46) / 2, 0, w, h - 0.44, d)
    piece(5, 0x563c33, 0, 1.04, 0, w + 0.05, 1.07, d + 0.057)
    for (let f = 0; f < n; f++) {
      const y = f * 2.78 + 0.47
      piece(0, trim, 0, y + 0.062, 0, w + 0.21, 0.142, d + 0.19)
      for (const s of [-1, 1]) {
        // Preserve the seeded spacing of the following plots.
        const light = rnd()
        for (let r = 0; r < 8; r++) rnd()
        const front = s * (d * 0.5 + 0.052)
        const shop = !f && (style % 3 > 0 || accent)
        for (const k of [-1, 1]) {
          piece(
            0,
            trim,
            k * (w * 0.5 - 0.054),
            y + 1.34,
            s * d * 0.5,
            0.205,
            2.71,
            0.232,
          )
          piece(
            0,
            beam,
            k * w * 0.24,
            y + 1.36,
            front + s * 0.063,
            0.131,
            2.71,
            0.16,
          )
        }
        if (shop) {
          piece(6, 0xffebcd, 0, y + 1.095, front, w - 0.266, 2.165, 0.071)
          piece(0, beam, 0, y + 2.213, front, w + 0.19, 0.192, 0.24)
          piece(2, 0x8b7a66, 0, 0.282, front + s * 0.31, w * 0.91, 0.32, 0.56)
          piece(0, deep, 0, 0.476, front + s * 0.045, w, 0.139, 0.176)
          piece(
            0,
            trim,
            -s * w * 0.384,
            y + 1.23,
            front + s * 0.224,
            0.29,
            1.57,
            0.099,
          )
          for (let i = 0; i < 3; i++)
            piece(
              0,
              0xf4dcbb,
              -s * w * 0.384,
              y + 0.954 + i * 0.25,
              front + s * 0.279,
              0.108,
              0.15,
              0.035,
            )
        } else {
          const timber = style % 4 === 1 && f
          if (timber)
            piece(5, 0x714e39, 0, y + 1.344, front, w - 0.2, 2.54, 0.069)
          const wide = f ? w * 0.64 : w * 0.837
          piece(
            0,
            trim,
            0,
            y + 1.321,
            front + s * 0.054,
            wide + 0.22,
            1.653,
            0.163,
          )
          for (const k of [-1, 1])
            piece(
              light > 0.71 ? 8 : 4,
              light > 0.71 ? 0xffce8d : 0x797578,
              k * wide * 0.25,
              y + 1.32,
              front + s * 0.143,
              wide * 0.488,
              1.472,
              0.047,
            )
          piece(
            0,
            trim,
            0,
            y + 0.514,
            front + s * 0.169,
            wide + 0.309,
            0.101,
            0.14,
          )
          piece(
            0,
            beam,
            0,
            y + 1.449,
            front + s * 0.18,
            wide + 0.058,
            0.056,
            0.067,
          )
        }
        piece(0, trim, s * w * 0.5, y + 1.48, 0, 0.137, 1.34, d * 0.656)
        piece(
          4,
          light > 0.37 ? 0x60616e : 0xb4997e,
          s * (w * 0.5 + 0.073),
          y + 1.495,
          0,
          0.053,
          1.138,
          d * 0.623,
        )
        piece(
          0,
          beam,
          s * (w * 0.5 + 0.129),
          y + 1.328,
          0,
          0.116,
          0.102,
          d * 0.715,
        )
        piece(0, trim, s * (w * 0.5 + 0.086), y + 1.424, 0, 0.14, 2.898, 0.11)
        // Sloping tiled lean-to, exposed fascia, rafter ends.
        if (!f && (n > 1 || shop)) {
          piece(
            1,
            roof,
            0,
            y + 2.458,
            front + s * 0.591,
            w + 0.744,
            0.159,
            1.446,
            0.272 * s,
          )
          piece(
            0,
            deep,
            0,
            y + 2.184,
            front + s * 1.201,
            w + 0.72,
            0.146,
            0.106,
          )
          for (const k of [-1, 1])
            piece(
              0,
              beam,
              k * (w * 0.5 - 0.04),
              y + 2.225,
              front + s * 0.544,
              0.15,
              0.137,
              1.394,
              0.272 * s,
            )
        }
      }
    }
    const depth = d * 0.5 + 0.756,
      slope = 0.395 + (style % 3) * 0.024
    const rise = Math.tan(slope) * depth
    for (let j = 0; j < 6; j++)
      piece(
        3,
        wall,
        0,
        h + j * rise * 0.135,
        0,
        w - 0.032,
        rise * 0.16,
        d * (1 - j / 6),
      )
    for (const s of [-1, 1]) {
      const top = h - 0.18 + rise * 0.5
      piece(
        1,
        roof,
        0,
        top,
        s * depth * 0.5,
        w + 1.39,
        0.207,
        depth / Math.cos(slope) + 0.075,
        s * slope,
      )
      piece(0, trim, 0, h - 0.339, s * (depth - 0.109), w + 1.348, 0.226, 0.195)
      piece(0, 0x24232d, 0, h - 0.234, s * depth, w + 1.427, 0.135, 0.14)
      piece(0, trim, s * w * 0.5, h, 0, 0.17, 0.245, d + 0.8)
      piece(
        0,
        trim,
        s * w * 0.5,
        h + rise * 0.428,
        0,
        0.192,
        rise * 0.864,
        0.195,
      )
      piece(
        0,
        deep,
        -s * (w * 0.5 + 0.128),
        h * 0.5,
        s * (depth - 0.21),
        0.107,
        h - 0.449,
        0.105,
      )
      for (const k of [-1, 1])
        piece(
          0,
          beam,
          k * (w * 0.5 + 0.612),
          top - 0.114,
          s * depth * 0.5,
          0.17,
          0.206,
          depth / Math.cos(slope),
          s * slope,
        )
      for (let i = -8; i <= 8; i++)
        piece(
          0,
          0x5f6270,
          (i * (w + 1.1)) / 16,
          top + 0.102,
          s * depth * 0.5,
          0.093,
          0.088,
          depth / Math.cos(slope) + 0.116,
          s * slope,
        )
    }
    piece(0, 0x242431, 0, h - 0.091 + rise, 0, w + 1.53, 0.237, 0.477)
    piece(1, roof, 0, h + 0.068 + rise, 0, w + 1.72, 0.124, 0.289)
    if (accent) {
      const top = 12.77 + (style % 3),
        X = 2.32,
        Z = 1.33
      for (let j = 0; j < 5; j++) {
        const size = 1.591 - 0.122 * j
        piece(
          2,
          0xb15135,
          X,
          ((0.5 + j) * top) / 5,
          Z,
          size,
          top / 5 + 0.038,
          size,
        )
        piece(
          0,
          0x4e3730,
          X,
          ((j + 1) * top) / 5 - 0.17,
          Z,
          size + 0.059,
          0.112,
          size + 0.059,
        )
      }
      piece(2, 0x9c4f35, X, top - 0.193, Z, 1.317, 0.337, 1.317)
      piece(2, 0x76372a, X, top + 0.16, Z, 1.117, 0.398, 1.117)
      piece(0, 0x302331, X, top + 0.365, Z, 0.893, 0.039, 0.893)
    }
    homes.push({
      x,
      z,
      w,
      d,
      id: x + ',' + z,
      ridge: h + rise + 0.13,
      start,
      end: blocks.length,
      age: -1,
    })
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      house(s * (36 + rnd() * 2), -26 + i * 9, 1 + Number(rnd() > 0.3), i === 3)
    for (let i = 0; i < 6; i++)
      house(-26 + i * 10.45, s < 0 ? -28 : 43, 1 + Number(i % 3 === 0), i === 4)
    for (let i = 0; i < 4; i++) house(s * (17 + i * 10.4), -39, 2)
  }
  house(10, -5, 1, false, news)
  house(-16, -5, 1, true)
  house(19, 24, 1)
  house(-21, 22, 1)
  // A second row along the eastern lane frames the invasion march.
  if (invasion) {
    for (const z of [-1, 9, 16, 32]) house(22, z, z === 9 ? 2 : 1, z === 16)
  }
  // These outlying lots stand on stone terraces above the valley. They
  // never join the destructible street blocks, even during a beam sweep.
  const batteries = buildBatteries(scene, sites)
  for (const { x, y, z, yaw } of sites) {
    const part = (color, u, v, w, width, height, depth, tag = 0) =>
      box(
        color,
        x + u * cos(yaw) + w * sin(yaw),
        v,
        z - u * sin(yaw) + w * cos(yaw),
        width,
        height,
        depth,
        0,
        yaw,
        0,
        tag,
      )
    part(0x60594e, 0, y / 2 - 0.24, -1.8, 25, y + 0.32, 16.8)
    const rows = Math.ceil(y / 0.59)
    for (let i = 0; i < rows; i++) {
      const n = 13 + (i % 2)
      for (let j = 0; j < n; j++)
        part(
          [0x706964, 0x635f59, 0x7b7266, 0x6c6959][(i * 3 + j * 7) % 4],
          ((j + 0.5) / n - 0.5) * 25,
          ((i + 0.5) * y) / rows - 0.065,
          6.78 + (rows - i) * 0.137,
          25 / n - 0.017,
          y / rows - 0.02,
          1.18,
        )
    }
    part(0x978d74, 0, y - 0.086, -1.52, 25.2, 0.17, 17.9)
    for (const f of [-1, 1]) {
      part(0x525248, 11 * f, y + 0.24, 5.87, 3.15, 0.51, 0.72)
      part(0x445238, 11 * f, y + 0.67, 5.87, 3.1, 0.51, 0.78)
      part(0x44454e, 12.1 * f, y + 0.32, -1, 0.35, 0.65, 13.46)
    }
    for (let i = -8; i <= 8; i++) {
      part(0x565650, i * 1.1, y + 0.026, 5.09, 1.087, 0.052, 0.37)
    }
  }
  const rock = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ map: load('shop0') }),
    blocks.length,
  )
  rock.castShadow = rock.receiveShadow = true
  // Every material lives in one instanced draw. World-scale UVs keep the
  // brick, wood, lattice and ceramic tile courses independent of lot size.
  const surface = new T.InstancedBufferAttribute(
    new Float32Array(blocks.length),
    1,
  )
  rock.geometry.setAttribute('surface', surface)
  rock.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float surface; varying vec2 kind; varying vec2 size;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      kind=vec2(surface,abs(normal.y));
      float meterX=length(instanceMatrix[0].xyz),meterZ=length(instanceMatrix[2].xyz);
      size=vec2(mix(meterX,meterZ,abs(normal.x)),mix(length(instanceMatrix[1].xyz),meterZ,abs(normal.y)));
    `,
      )
    shader.fragmentShader =
      `
      varying vec2 kind;
      varying vec2 size;
      float speckle(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float seams(vec2 grid,vec2 thickness){
        vec2 d=abs(fract(grid+.5)-.5);
        vec2 a=1.-smoothstep(thickness,thickness+max(vec2(.001),.65*fwidth(grid)),d);
        return max(a.x,a.y);
      }
      ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        if(length(vViewPosition)<4.)discard;
        vec2 m=vMapUv*size;
        float surfaceId=kind.x;
        float rough=.94+.12*speckle(floor(m*23.));
        vec3 dye=vec3(rough);
        if(surfaceId>.5 && surfaceId<1.5){
          vec2 tiles=m*vec2(4.2,3.9);
          float spec=.92+.31*sin(tiles.x*6.283);
          dye*=spec*(1.-.46*seams(tiles,vec2(.045)));
          dye+=.136*speckle(floor(tiles));
          totalEmissiveRadiance+=vec3(.071,.058,.084)*kind.y*smoothstep(1.,1.35,spec);
        }else if(surfaceId>1.5&&surfaceId<2.5){
          vec2 brick=m*vec2(2.95,7.45);
          brick.x+=.5*mod(floor(brick.y),2.);
          dye*=.621+.673*speckle(floor(brick));
          totalEmissiveRadiance+=vec3(.058,.033,.028)*seams(brick,vec2(.018,.036));
        }else if(surfaceId>2.5&&surfaceId<3.5){
          dye*=.78+.22*sin(vMapUv.y*3.14);
        }else if(surfaceId>3.5&&surfaceId<4.5 || surfaceId>7.5){
          vec2 cell=m*vec2(5.,2.62);
          cell.x+=.36;
          float wood=seams(cell,vec2(.075,.031));
          dye*=1.-.765*wood;
          totalEmissiveRadiance+=(surfaceId>7.5?vec3(.549,.18,.023):vec3(.045,.039,.037))*
             (1.-wood)*(.35+vMapUv.y);
        }else if(surfaceId>4.5&&surfaceId<5.5){
          dye*=(.68+.44*speckle(vec2(floor(m.x*5.),1.)))*(1.-.6*seams(vec2(m.x*5.,.5),vec2(.036)));
        }else if(surfaceId>5.5&&surfaceId<6.5){
          dye=texture2D(map,vMapUv).rgb;
          totalEmissiveRadiance+=dye*vec3(.62,.396,.29);
        }
      `,
        )
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        diffuseColor.rgb*=dye;
      `,
        )
  }
  const tint = new T.Color()
  blocks.forEach(({ matrix, color, tag }, i) => {
    rock.setMatrixAt(i, matrix)
    rock.setColorAt(i, tint.set(color))
    surface.setX(i, tag)
  })
  scene.add(rock)
  // Layer broad canopies over darker, more distant woodland. Deepening
  // their roots and warming the upper leaves keeps the skyline legible.
  const tree = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: load('maple'),
      alphaTest: 0.37,
      side: T.DoubleSide,
    }),
    640,
  )
  tree.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float height=smoothstep(.21,.97,vMapUv.y);
      diffuseColor.rgb*=mix(vec3(.12,.22,.33),vec3(.78,.625,.48),height);
      diffuseColor.rgb+=vec3(.012,.026,.037)+height*height*diffuseColor.g*vec3(.37,.111,.021);
    `,
    )
  }
  for (let i = 0; i < 320; i++) {
    const a = rnd() * 2 * PI,
      r = i < 243 ? 55 + rnd() * 22 : 48 + rnd() * 13
    const h = i < 243 ? 7 + rnd() * 9.4 : 3 + rnd() * 5.3
    const color = tint.setHSL(0.156 + rnd() * 0.097, 0.21, 0.68 + rnd() * 0.26)
    for (let j = 0; j < 2; j++) {
      // Keep the sliding eaves, cameras and firing slots free of trees.
      const radius = sites.some(
        (q) => Math.hypot(r * cos(a) - q.x, r * sin(a) - q.z) < 21,
      )
        ? r + 33
        : r
      blank.position.set(radius * cos(a), h * 0.446, radius * sin(a))
      blank.rotation.set(0, (j * PI) / 2 - a, 0)
      blank.scale.set(h * 1.12, h, 1)
      blank.updateMatrix()
      tree.setMatrixAt(2 * i + j, blank.matrix)
      tree.setColorAt(2 * i + j, color)
    }
  }
  scene.add(tree)
  function smash(pos, r = 2.3) {
    let count = 0
    for (let b of homes) {
      const dx = Math.max(0, Math.abs(b.x - pos.x) - b.w * 0.5),
        dz = Math.max(0, Math.abs(b.z - pos.z) - b.d * 0.5)
      if (b.age < 0 && dx * dx + dz * dz < r * r) {
        b.age = 0
        damaged?.add(b.id)
        count++
      }
    }
    return count
  }
  // A scrubbed piece follows the same trajectory as its playable counterpart.
  // Keep the exact original transform at frame zero, including pitched rafters.
  const origin = new T.Vector3(),
    attitude = new T.Quaternion(),
    extent = new T.Vector3()
  function debris(b, progress, ceiling) {
    if ((b.collapse ?? 0) === progress) return
    b.collapse = progress
    for (let i = b.start; i < b.end; i++) {
      const { matrix } = blocks[i]
      const k =
        ceiling !== undefined
          ? progress
          : T.MathUtils.clamp(progress * 1.19 - 0.095 * (1 + sin(i * 71)), 0, 1)
      if (k === 0) {
        rock.setMatrixAt(i, matrix)
        continue
      }
      matrix.decompose(origin, attitude, extent)
      if (ceiling !== undefined) {
        // Carry the break across the roof from the left gable. The far
        // posts hold for a moment before the whole frame hits the ground.
        const contact = i === b.end - 1
        const delay = contact
          ? 0
          : 0.27 *
            T.MathUtils.smoothstep(origin.x, b.x + 0.49, b.x + b.w * 0.36)
        const fall = Math.max(0, (k - delay) / (1 - delay))
        const top = T.MathUtils.lerp(b.ridge, ceiling, fall / k)
        const ratio = top / b.ridge
        const scatter = contact ? 0 : fall * fall
        blank.position.set(
          origin.x + scatter * (0.46 + 1.11 * sin(i * 13)),
          origin.y * ratio,
          origin.z + scatter * (Math.sign(origin.z - b.z) * 1.55 + cos(i * 5)),
        )
        blank.rotation.set(
          scatter * 0.721 * sin(i * 0.62),
          scatter * 0.73 * cos(i * 0.47),
          scatter * 0.25 * sin(i * 1.8),
        )
        blank.quaternion.multiply(attitude)
        blank.scale.copy(extent).multiplyScalar(1 - 0.51 * scatter)
        blank.updateMatrix()
        const m = blank.matrix.elements
        m[1] *= ratio
        m[5] *= ratio
        m[9] *= ratio
        const half = (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) * 0.5
        m[13] = Math.min(m[13], top - half)
        rock.setMatrixAt(i, blank.matrix)
        continue
      }
      blank.position.set(
        origin.x + sin(i * 13) * k * 1.8,
        origin.y * (1 - k * k) + sin(PI * k) * (0.7 + 0.72 * cos(i)) + 0.28 * k,
        origin.z + cos(i * 5) * k * 1.7,
      )
      blank.rotation.set(
        k * 1.34 * sin(i * 0.62),
        k * 1.57 * cos(i * 0.47),
        k * 0.49 * sin(i * 1.8),
      )
      blank.quaternion.multiply(attitude)
      blank.scale.set(
        extent.x * (1 - k * 0.69),
        extent.y * (1 - k * 0.87),
        extent.z * (1 - k * 0.69),
      )
      blank.updateMatrix()
      rock.setMatrixAt(i, blank.matrix)
    }
    rock.instanceMatrix.needsUpdate = true
  }
  // The restoration wave returns fragments to their own footprint before
  // solid walls rise. Build upwards from the footing, finishing with tiles.
  // Only the victory reel invokes this. Combat keeps its ballistic debris.
  function restore(b, progress) {
    if (progress <= 0 || progress >= 1) {
      debris(b, progress <= 0 ? 1 : 0)
      return
    }
    b.collapse = 1 - progress
    const { smoothstep: S } = T.MathUtils
    const gather = S(progress, 0, 0.24)
    for (let i = b.start; i < b.end; i++) {
      const { matrix, tag } = blocks[i]
      matrix.decompose(origin, attitude, extent)
      const base = origin.y < 0.44
      const timber = tag === 0 && extent.y > 1.8
      const roof = origin.y > 2.76
      const start = base ? 0.04 : timber ? 0.13 : roof ? 0.52 : 0.29
      const rise = S(
        progress,
        start,
        start + (base ? 0.23 : roof ? 0.45 : 0.413),
      )
      const k = 1 - gather
      const x = origin.x + sin(i * 13) * 1.8 * k
      const z = origin.z + cos(i * 5) * 1.7 * k
      const floor = origin.y - extent.y * 0.5
      const y = 0.28 * k + gather * (floor + extent.y * 0.5 * rise)
      if (rise >= 1) {
        rock.setMatrixAt(i, matrix)
        continue
      }
      blank.position.set(x, y, z)
      blank.rotation.set(
        k * 1.34 * sin(i * 0.62),
        k * 1.57 * cos(i * 0.47),
        k * 0.49 * sin(i * 1.8),
      )
      blank.quaternion.multiply(attitude)
      const span = k * 0.31 + gather * S(rise, 0, 0.57) || 0.0001
      blank.scale.set(
        extent.x * span,
        extent.y * (k * 0.13 + rise * gather || 0.0001),
        extent.z * span,
      )
      blank.updateMatrix()
      rock.setMatrixAt(i, blank.matrix)
    }
    rock.instanceMatrix.needsUpdate = true
  }
  function update(dt, camera) {
    sky.position.copy(camera.position)
    clock.value += dt
    sky.material.uniforms.airClock.value = clock.value
    weather.update(dt, camera)
    for (const b of homes) {
      if (b.age < 0 || b.age >= 1) continue
      b.age = Math.min(1, b.age + dt * 1.75)
      debris(b, b.age)
    }
  }
  if (damaged)
    for (const b of homes)
      if (damaged.has(b.id)) {
        b.age = 1
        debris(b, 1)
      }
  return {
    update,
    smash,
    batteries,
    homes,
    crops,
    water,
    debris,
    restore,
    sky,
    shadow,
    setStorm,
    plant,
    travel,
    seamLight,
  }
}
