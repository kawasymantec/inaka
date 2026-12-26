// A few metres of sub-grid relief on the high shoulder opposite the
// southern bridge. The DEM still controls the crest, valley & drainage.
// Apply to the same lattice used by the camera, trees and foot contacts.
export function cutEscarpment({
  ground,
  adjustGround,
  roadMargin,
  riverMargin,
}) {
  const ramp = (t) => Math.min(1, Math.max(0, t))
  const { cos, sin, abs } = Math
  const deltas = []
  for (let x = -121; x < 143; x++)
    for (let z = 454; z < 600; z++) {
      const gx = (ground(x + 5, z) - ground(x - 5, z)) * 0.1
      const gz = (ground(x, z + 5) - ground(x, z - 5)) * 0.1
      let m = ramp((Math.hypot(gx, gz) - 0.685) / 0.56)
      if (m <= 0) continue
      m *= ramp(Math.min(143 - x, x + 121, z - 454, 600 - z) / 9)
      m *=
        ramp((-roadMargin(x, z) - 2.8) / 3.2) *
        ramp((-riverMargin(x, z) - 3) / 3)
      if (m < 0.003) continue
      const a = 0.754 * x - 0.64 * z
      const b = ground(x, z)
      const rib =
        0.5 +
        0.5 * cos(a * 0.349 + sin(a * 0.14 + b * 0.091) * 1.42 + b * 0.045)
      const bed = sin(b * 0.482 + 0.084 * a + sin(b * 0.177 + a * 0.33) * 0.58)
      // Shoulders split into pinnacles, flutes and much smaller steps.
      const cut =
        2.2 * cos(a * 0.234 + sin(b * 0.053) + 1.12 * sin(a * 0.32)) +
        2 * (rib * rib - 0.5) +
        1.04 * (1 - abs(bed)) +
        0.47 * sin(a * 1.58 - b * 0.163) +
        0.28 * cos(b * 1.32 + a * 0.29) +
        0.2 * sin(0.63 * x + 2.14 * z)
      deltas.push(x, z, m * cut)
    }
  for (let i = 0; i < deltas.length; i += 3)
    adjustGround(deltas[i], deltas[i + 1], deltas[i + 2])
}

// Use the same rock material on natural scarps throughout the map. Project
// from the two vertical planes so lichen and joints do not stretch downhill.
// Keep the direction of gravity while breaking up visible repeated patches.
export const scarpProgram = `
  uniform sampler2D scarp;
  vec3 cleftSample(vec2 coord,vec2 dx,vec2 dy,float mixValue){
    vec3 mainLayer=textureGrad(scarp,coord,dx,dy).rgb;
    vec2 alt=vec2(-.67,.76);
    vec3 back=textureGrad(scarp,coord*alt+vec2(.643,.256),dx*alt,dy*alt).rgb;
    return mix(mainLayer,back,mixValue);
  }
`
export const scarpColor = `
    vec3 shell=vec3(xz.x,altitude,xz.y);
    vec3 dRockX=dFdx(shell),dRockY=dFdy(shell);
    // 35–46 degrees. Loosen the edge over the benches at the foot of the
    // southern scarp. Do not grow it on walls, rice banks, streams or roads.
    float southern=smoothstep(446.,506.,xz.y)*(1.-smoothstep(104.,164.,abs(xz.x)));
    float fringe=(.105*(macro-.5)+.148*(sweep-.5)+.03*(fine-.5));
    float mineralGrade=1.-smoothstep(.645,.838,facet.y+fringe-.075*southern);
    float naked=mineralGrade*(1.-smoothstep(.02,.18,street+types.b+abs(pavingUV.z)+farm));
    float bumpHeight=0.;
    if(naked>.001){
      float orient=smoothstep(.29,.72,facet.z/max(.001,facet.z+facet.x));
      float vein=patchNoise(xz*.089+vec2(1.58,4.71));
      float crack=patchNoise(vec2(xz.x*.23-xz.y*.14,altitude*.045));
      vec3 warp=shell*vec3(.064,.054,.064);
      warp+=vec3(.051*(macro-.5)+.076*vein,.021*fine+.061*(sweep-.5),.083*vein);
      float spin=smoothstep(.24,.77,.55*crack+.45*vein);
      vec3 grainZ=cleftSample(warp.xy,dRockX.xy*vec2(.064,.054),dRockY.xy*vec2(.064,.054),spin);
      vec3 grainX=cleftSample(warp.zy,dRockX.zy*vec2(.064,.054),dRockY.zy*vec2(.064,.054),spin);
      vec3 cliff=mix(grainX,grainZ,orient);
      // The steepest ribs are pale and dry. Darker crevices carry green
      // growth, with small pockets hugging the shoulders between rock faces.
      float ash=dot(cliff,vec3(.28,.56,.16));
      float crease=.51*vein+.33*crack+.16*macro;
      float joins=smoothstep(.18,.42,crease);
      float ferns=smoothstep(.61,.832,facet.y+.29*(macro-.68)+.122*(sweep-.5)-.154*ash);
      // Smaller grain on the rock nearest the camera softens the jump from
      // the steep cut to the larger buttresses behind it.
      if(rangeM<21.){
        vec2 vertical=vec2(.63*xz.x-.77*xz.y,altitude)*.334;
        vec3 fleck=textureGrad(scarp,vertical,vec2(dot(dRockX.xz,vec2(.63,-.77)),dRockX.y)*.334,vec2(dot(dRockY.xz,vec2(.63,-.77)),dRockY.y)*.334).rgb;
        cliff=mix(cliff,fleck,.31*(1.-smoothstep(8.,21.,rangeM)));
      }
      cliff=(cliff*vec3(1.013,1.047,1.129)+.007)*(.67+.62*vein+.25*macro)*(.47+.53*joins);
      cliff=mix(cliff,cliff*vec3(.39,.637,.248)+.3*grass,ferns*.92);
      base=mix(base,cliff,naked);
      bumpHeight=naked*(.023*ash+.28*crease+.048*fine);
    }
`
export const scarpNormals = `
    // Screen-space height gradient converted back to a surface gradient.
    // Clamp its strength at grazing incidence and fade only the tiny relief.
    vec2 deltaRock=vec2(dFdx(bumpHeight),dFdy(bumpHeight));
    vec3 r1=cross(dRockY,normal*mat3(viewMatrix));
    vec3 r2=cross(normal*mat3(viewMatrix),dRockX);
    float detRock=dot(dRockX,r1);
    vec3 relief=(r1*deltaRock.x+r2*deltaRock.y)*sign(detRock)/max(abs(detRock),.00001);
    relief/=1.+2.61*length(relief);
    normal=normalize(normal-(mat3(viewMatrix)*relief)*naked*(1.-smoothstep(95.,182.,rangeM)));
`
