import * as T from 'three'

// The two cloud decks travel at different heights and speeds. Sample a small
// wrapping noise field rather than marching a volume on every phone pixel.
export const stormSky = `
  uniform sampler2D squall;
  uniform float stormLevel,discharge,afterglow;
  uniform vec3 strike;
  float air(vec2 p) {
    return textureLod(squall, p / 256., 0.).r;
  }
  float puffs(vec2 p) {
    float f=0.,a=.514;
    mat2 twist=mat2(1.67,1.17,-1.17,1.67);
    for(int i=0;i<5;i++){
      f+=a*air(p);
      p=twist*p+vec2(1.16*f,.91*f);
      a*=.504;
    }
    return f;
  }
  // Project the fork onto the sky dome. Anchor each branch to the parent
  // stroke at its own height and taper towards the distant ridge.
  float leader(float y, float seed){
    return .134*air(vec2(7.*y,seed))+.056*air(vec2(27.*y,seed+1.))
      +.018*air(vec2(81.*y,seed+2.))+.006*air(vec2(241.*y,seed+3.))-.107;
  }
  float filament(float x,float radius){
    float a=abs(x)/radius;
    return 2.6*exp(-a*a)+.43*exp(-.18*a)+.08*exp(-.039*a);
  }
  vec3 charge(vec3 d,float h,float thickness){
    vec2 ray=d.xz/max(.001,length(d.xz));
    float facing=dot(ray,strike.xz);
    if (afterglow<=0. || facing<.58) return vec3(0.);
    float x=dot(ray,vec2(strike.z,-strike.x));
    vec2 off=vec2(x,h-.51);
    float light=afterglow*(.094*exp(-5.*dot(off,off))+
      .71*exp(-18.*dot(off,off))*(1.16-.82*thickness));
    if(discharge>0. && abs(x)<.38 && h<.87) {
      float y=h-.27;
      float path=leader(y,strike.y);
      float bolt=filament(x-path,.00168);
      for(int i=0;i<3;i++){
        float root=.111*float(i)+.037;
        float t=root-y;
        if(t>0. && t<.243) {
          float side=i==1?1.:-1.;
          float f=leader(root,strike.y)+side*t*(i==0?.34:.69);
          f+=leader(t,strike.y+float(i)*7.+13.)*smoothstep(0.,.064,t);
          bolt+=.46*filament(x-f,.00112)*(1.-smoothstep(.012,.232,t));
        }
      }
      light+=discharge*bolt*(1.-smoothstep(.389,.708,h+.152*thickness));
    }
    return light*vec3(.562,.741,1.);
  }
  vec3 overcast(vec3 fair, vec3 d, float h, float mask, vec3 land, float glow) {
    if(stormLevel<=0.)return fair;
    float low=1.-smoothstep(.02,.362,h);
    vec3 veil=mix(vec3(.094,.126,.177),vec3(.226,.168,.173),glow);
    vec3 rock=land*vec3(.25,.31,.42)+vec3(.018,.028,.045);
    rock=mix(rock,veil,.18+.57*low)+vec3(.047,.072,.133)*afterglow;
    vec3 sky=rock;
    float transition=stormLevel;
    if(mask>0.){
      vec2 wind=vec2(.146,.064)*airClock;
      vec2 view=d.xz/max(.182,d.y+.089);
      vec2 p=view*3.68+wind+vec2(71.,13.)+cameraPosition.xz*.00183;
      vec2 curl=vec2(air(p*.43),air(p*.52+23.));
      p+=curl*.91;
      float high=puffs(view*2.51+.38*wind+curl+cameraPosition.xz*.000597);
      float body=puffs(p);
      float back=puffs(p+vec2(.37,.174));
      float density=smoothstep(.27,.733,body);
      float fringe=max(0.,back-body);
      float base=1.-smoothstep(.117,.508,h);
      vec3 rim=mix(vec3(.145,.198,.293),vec3(.386,.221,.191),glow);
      vec3 bank=mix(vec3(.084,.125,.214),vec3(.018,.027,.058),smoothstep(.23,.72,high));
      bank+=rim*(base*.86+.174);
      vec3 under=mix(vec3(.047,.067,.119),vec3(.008,.012,.024),density);
      under+=vec3(.161,.202,.265)*fringe;
      vec3 clouds=mix(bank,under,smoothstep(.27,.629,body+high*.16));
      clouds+=rim*base*(.27+.46*fringe)+charge(d,h,density);
      sky=mix(rock,clouds,mask);
      // The spreading front swallows the sunset last.
      float front=smoothstep(0.,1.,stormLevel+stormLevel*(1.-stormLevel)
                  *(2.1*(body-.48)+1.82*(d.y-.41)));
      transition=mix(stormLevel,front,smoothstep(0.,.24,mask));
    }
    return mix(fair,sky,transition);
  }
`

export function stormLight(sun, key, hemisphere, fog, thunder) {
  const { lerp, smoothstep, clamp } = T.MathUtils
  let seed = 721
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pixels = new Uint8Array(256 * 256)
  for (let i = 0; i < pixels.length; i++) pixels[i] = random() * 256
  const texture = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  const stormLevel = { value: 0 },
    discharge = { value: 0 },
    afterglow = { value: 0 },
    strike = { value: new T.Vector3() }
  const colors = [
    [sun.color, 0xb5caff],
    [key.color, 0xe4ecff],
    [hemisphere.color, 0x9eb6ea],
    [hemisphere.groundColor, 0x897780],
    [fog.color, 0x5a677f],
  ].map(([color, cool]) => [color, color.clone(), new T.Color(cool)])
  function setStorm(level) {
    level = clamp(level, 0, 1)
    stormLevel.value = level
    for (const [color, warm, cool] of colors)
      color.lerpColors(warm, cool, level)
    fog.density = lerp(0.0098, 0.0124, level)
    if (level < 0.75) {
      discharge.value = afterglow.value = 0
      age = Infinity
      delay = 1.65
    }
    illuminate(level)
  }
  function illuminate(k) {
    const f = afterglow.value
    sun.intensity = lerp(3.68, 1.76, k) + 1.53 * f
    key.intensity = lerp(0.39, 1.03, k) + 0.39 * f
    hemisphere.intensity = lerp(1.14, 1.08, k) + 0.71 * f
  }
  // One pulse per strike, spread out over several seconds. Both flash and
  // sound run on the battle clock so no sound survives a pause or disposal.
  const damp = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
    .matches
    ? 0.32
    : 1
  let delay = 1.65,
    age = Infinity,
    soundAt = 0,
    strength = 0,
    sign = 1
  function update(dt, camera) {
    if (!thunder || stormLevel.value < 0.75 || dt <= 0) return
    delay -= dt
    if (delay <= 0) {
      const dir = camera.getWorldDirection(strike.value)
      const offset = Math.min(0.57, camera.aspect * 0.36)
      const azimuth =
        Math.atan2(dir.x, dir.z) + sign * offset * (0.68 + 0.53 * random())
      dir.set(Math.sin(azimuth), random() * 217, Math.cos(azimuth))
      sign = -sign
      // Near and far banks of the valley in metres. A more distant
      // discharge is dimmer, quieter and reaches the pilot later.
      const distance = lerp(510, 230, random())
      strength = Math.sqrt(230 / distance)
      age = -delay
      delay = 6.7 + random() * 4.8
      soundAt = distance / 345
    } else if (age === Infinity) return
    else age += dt
    const power = damp * strength * smoothstep(age, 0, 0.084)
    afterglow.value = power * (1 - smoothstep(age, 0.088, 0.648))
    discharge.value = power * (1 - smoothstep(age, 0.092, 0.326))
    illuminate(stormLevel.value)
    if (age >= soundAt) {
      age = Infinity
      thunder(strength)
    }
  }
  return {
    uniforms: {
      squall: { value: texture },
      stormLevel,
      discharge,
      afterglow,
      strike,
    },
    setStorm,
    update,
  }
}
